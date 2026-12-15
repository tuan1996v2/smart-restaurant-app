#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Zero-Touch Firebase Bootstrap CLI
 * Tự động kiểm tra đăng nhập Firebase CLI, tạo Firebase Project (hoặc dùng project có sẵn),
 * đăng ký đủ 6 Apps (Android + iOS cho dev / staging / production),
 * tải google-services.json & GoogleService-Info.plist về đúng thư mục src/env/config/<env>/,
 * đồng bộ cấu hình code + Remote Config, và deploy remote_config.json lên Firebase.
 *
 * Usage:
 *   yarn setup:firebase
 *   yarn setup:firebase --projectId="my-super-app" --name="MySuperApp" --bundleId="com.company.mysuperapp"
 *   yarn setup:firebase --useExisting --projectId="existing-firebase-id"
 *   yarn setup:firebase --devProjectId="my-app-dev" --projectId="my-app-prod"
 *   yarn setup:firebase --dryRun
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TEMPLATE_BUNDLE_ID = 'com.tuanos.tuancore';

const getArg = flag => {
  const found = process.argv.find(a => a.startsWith(`${flag}=`));
  return found ? found.slice(flag.length + 1).trim() : '';
};

const hasFlag = flag => process.argv.includes(flag);

const printHelp = () => {
  console.log(`
🔥 Zero-Touch Firebase Bootstrap CLI

Usage:
  yarn setup:firebase [options]

Options:
  --projectId=<id>       Firebase Project ID cho Production (hoặc dùng chung cho cả 3 env)
  --devProjectId=<id>    (Tuỳ chọn) Firebase Project ID riêng cho Development & Staging
  --name="<App Name>"    Tên hiển thị ứng dụng (mặc định đọc từ app.json)
  --bundleId="<id>"      Bundle ID / Application ID gốc (mặc định đọc từ android/app/build.gradle)
  --appStoreId="<id>"    (Tuỳ chọn) Apple App Store ID (vd: 123456789)
  --useExisting          Dùng Firebase Project đã tồn tại thay vì tạo mới
  --skipRemoteConfig     Bỏ qua bước deploy remote_config.json lên Firebase
  --non-interactive      Không dừng hỏi input; mặc định lấy Project ID theo Bundle ID app
  --dryRun               Kiểm tra cấu hình & kế hoạch chạy mà không gọi thay đổi lên Firebase
  --help, -h             Hiển thị hướng dẫn này
`);
};

const askQuestion = query => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve =>
    rl.question(query, ans => {
      rl.close();
      resolve(ans.trim());
    }),
  );
};

const replaceInFile = (relPath, replacer) => {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) return false;
  const original = fs.readFileSync(fullPath, 'utf8');
  const next = replacer(original);
  if (next !== original) {
    fs.writeFileSync(fullPath, next, 'utf8');
    console.log(`  ✅ Updated: ${relPath}`);
    return true;
  }
  return false;
};

const detectCurrentAppInfo = () => {
  let displayName = 'MyApp';
  let bundleId = '';

  const appJsonPath = path.join(ROOT, 'app.json');
  if (fs.existsSync(appJsonPath)) {
    try {
      const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
      if (appJson.displayName) displayName = String(appJson.displayName).trim();
    } catch {
      // ignore
    }
  }

  const gradlePath = path.join(ROOT, 'android', 'app', 'build.gradle');
  if (fs.existsSync(gradlePath)) {
    const gradle = fs.readFileSync(gradlePath, 'utf8');
    const match = gradle.match(/applicationId\s+"([^"]+)"/);
    if (match?.[1]) bundleId = match[1].trim();
  }

  if (!bundleId) {
    const prodXcconfig = path.join(ROOT, 'ios', 'Config', 'Prod.xcconfig');
    if (fs.existsSync(prodXcconfig)) {
      const xcconfig = fs.readFileSync(prodXcconfig, 'utf8');
      const match = xcconfig.match(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*([^\s]+)/);
      if (match?.[1]) bundleId = match[1].trim();
    }
  }

  return { displayName, bundleId };
};

const isValidProjectId = id => /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(id);

const deriveProjectIdFromBundleId = bundleId => {
  let slug = String(bundleId || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!/^[a-z]/.test(slug)) {
    slug = `app-${slug}`;
  }
  if (slug.length > 30) {
    const withoutFirstSegment = slug.replace(/^[a-z0-9]+-/, '');
    slug = (
      withoutFirstSegment.length >= 6 && withoutFirstSegment.length <= 30
        ? withoutFirstSegment
        : slug.slice(0, 30)
    ).replace(/-+$/g, '');
  }
  return slug;
};

const promptValidProjectId = async (label, defaultValue = '') => {
  while (true) {
    const raw = await askQuestion(label);
    const cleaned = (raw.trim() || defaultValue).toLowerCase();
    if (isValidProjectId(cleaned)) {
      return cleaned;
    }
    console.log(
      '  ⚠️  Project ID không hợp lệ (cần 6-30 ký tự, chỉ gồm a-z, 0-9, "-", bắt đầu bằng chữ cái và không kết thúc bằng "-"). Vui lòng nhập lại.',
    );
  }
};

const resolveFirebaseRunner = () => {
  const localCheck = spawnSync('firebase', ['--version'], {
    encoding: 'utf8',
    env: { ...process.env, NO_UPDATE_NOTIFIER: '1' },
  });
  if (localCheck.status === 0) {
    return { cmd: 'firebase', prefixArgs: [], label: `firebase (${localCheck.stdout.trim()})` };
  }
  return {
    cmd: 'npx',
    prefixArgs: ['-y', 'firebase-tools@latest'],
    label: 'npx -y firebase-tools@latest',
  };
};

const parseFirebaseJson = stdout => {
  const trimmed = (stdout || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
};

const runFirebase = (runner, fbArgs, { inherit = false } = {}) => {
  const fullArgs = [...runner.prefixArgs, ...fbArgs];
  const result = spawnSync(runner.cmd, fullArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : 'pipe',
    env: { ...process.env, NO_UPDATE_NOTIFIER: '1' },
  });

  if (result.error) {
    throw result.error;
  }

  return {
    status: result.status ?? 1,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    json: inherit ? null : parseFirebaseJson(result.stdout),
  };
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function retry(fn, attempts = 3, delayMs = 2000) {
  let lastResult;
  for (let i = 0; i < attempts; i += 1) {
    lastResult = await fn(i + 1);
    if (lastResult.ok) return lastResult;
    if (i < attempts - 1) await sleep(delayMs);
  }
  return lastResult;
}

const checkLoggedInAccount = runner => {
  const res = runFirebase(runner, ['login:list', '--json']);
  const accounts = Array.isArray(res.json?.result) ? res.json.result : [];
  if (accounts.length > 0) {
    const firstEmail = accounts[0]?.user?.email || 'Firebase User';
    return { loggedIn: true, email: firstEmail };
  }
  return { loggedIn: false, email: '' };
};

const listUserProjects = runner => {
  const res = runFirebase(runner, ['projects:list', '--json']);
  if (res.status !== 0) return [];
  return Array.isArray(res.json?.result) ? res.json.result : [];
};

async function ensureProject({
  runner,
  requestedId,
  displayName,
  useExisting,
  existingProjects,
  nonInteractive,
}) {
  let currentId = requestedId;

  while (true) {
    const owned = existingProjects.find(p => p.projectId === currentId);
    if (owned) {
      console.log(`  ℹ️  Tìm thấy Firebase Project sẵn có trên tài khoản của bạn: ${currentId}`);
      return currentId;
    }

    if (useExisting) {
      if (nonInteractive || !process.stdin.isTTY) {
        throw new Error(
          `Không tìm thấy project "${currentId}" trong tài khoản Firebase đang đăng nhập.`,
        );
      }
      console.log(`  ⚠️  Không tìm thấy project "${currentId}" trong tài khoản đang đăng nhập.`);
      currentId = await promptValidProjectId('👉 Nhập lại Firebase Project ID sẵn có của bạn: ');
      continue;
    }

    console.log(`  ⏳ Đang tạo Firebase Project "${currentId}" (${displayName})...`);
    const res = runFirebase(runner, [
      'projects:create',
      currentId,
      '--display-name',
      displayName,
      '--non-interactive',
      '--json',
    ]);

    if (res.status === 0 && res.json?.status !== 'error' && !res.json?.error) {
      console.log(`  ✅ Đã tạo Firebase Project: ${currentId}`);
      return currentId;
    }

    const combinedErr = `${res.stderr}\n${res.stdout}\n${res.json?.error || ''}`;
    const isTaken =
      /already exists|already a project|project with ID|unique project ID|ALREADY_EXISTS|409|taken|in use/i.test(
        combinedErr,
      );

    if (!isTaken) {
      throw new Error(`Không thể tạo project "${currentId}": ${combinedErr.trim()}`);
    }

    console.log(
      `\n⚠️  Firebase Project ID "${currentId}" đã có người dùng trên hệ thống Google/Firebase toàn cầu.`,
    );
    if (nonInteractive || !process.stdin.isTTY) {
      throw new Error(
        `Project ID "${currentId}" đã bị trùng trên toàn cầu. Vui lòng hỏi/chọn một Project ID khác và truyền lại qua --projectId=<id-moi>.`,
      );
    }

    currentId = await promptValidProjectId(
      '👉 Vui lòng nhập một Firebase Project ID khác (6-30 ký tự, a-z, 0-9, "-"): ',
    );
  }
}

const listProjectApps = (runner, projectId, platform) => {
  const res = runFirebase(runner, [
    'apps:list',
    platform,
    '--project',
    projectId,
    '--non-interactive',
    '--json',
  ]);
  if (res.status !== 0) return [];
  return Array.isArray(res.json?.result) ? res.json.result : [];
};

async function ensureApp({ runner, projectId, platform, displayName, identifier, appStoreId }) {
  const existingApps = listProjectApps(runner, projectId, platform);
  const matched = existingApps.find(app =>
    platform === 'ANDROID' ? app.packageName === identifier : app.bundleId === identifier,
  );

  if (matched?.appId) {
    console.log(`  ℹ️  ${platform} app đã tồn tại: ${identifier} (${matched.appId})`);
    return matched.appId;
  }

  const args = [
    'apps:create',
    platform,
    displayName,
    platform === 'ANDROID' ? '--package-name' : '--bundle-id',
    identifier,
    '--project',
    projectId,
    '--non-interactive',
    '--json',
  ];

  if (platform === 'IOS' && appStoreId) {
    args.push('--app-store-id', appStoreId);
  }

  console.log(`  ⏳ Đang tạo ${platform} app: ${identifier}...`);
  const createAttempt = await retry(async () => {
    const res = runFirebase(runner, args);
    const appId = res.json?.result?.appId;
    if (res.status === 0 && appId) {
      return { ok: true, appId };
    }
    return { ok: false, res };
  }, 3);

  if (!createAttempt.ok) {
    const errText = `${createAttempt.res?.stderr || ''}\n${createAttempt.res?.stdout || ''}`;
    throw new Error(`Không thể tạo ${platform} app "${identifier}": ${errText.trim()}`);
  }

  console.log(`  ✅ Đã tạo ${platform} app: ${identifier} (${createAttempt.appId})`);
  return createAttempt.appId;
}

async function downloadSdkConfig({ runner, projectId, platform, appId, outPath }) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const attempt = await retry(async () => {
    const res = runFirebase(runner, [
      'apps:sdkconfig',
      platform,
      appId,
      '--project',
      projectId,
      '--non-interactive',
      '-o',
      outPath,
    ]);
    if (res.status === 0 && fs.existsSync(outPath) && fs.statSync(outPath).size > 50) {
      return { ok: true };
    }
    return { ok: false, res };
  }, 3);

  if (!attempt.ok) {
    const errText = `${attempt.res?.stderr || ''}\n${attempt.res?.stdout || ''}`;
    throw new Error(`Không thể tải SDK config (${platform} ${appId}): ${errText.trim()}`);
  }

  console.log(`  ✅ Đã tải: ${path.relative(ROOT, outPath)}`);
}

const syncProjectIdentifiersInCode = ({ displayName, bundleId, appStoreId }) => {
  console.log('\n🧩 Đang đồng bộ thông tin App & Remote Config trong source code...');

  replaceInFile('app.json', content => {
    const json = JSON.parse(content);
    json.displayName = displayName;
    return JSON.stringify(json, null, 2) + '\n';
  });

  replaceInFile('android/app/build.gradle', content =>
    content
      .replace(/applicationId "[^"]+"/, `applicationId "${bundleId}"`)
      .replace(
        /(dev\s*\{[\s\S]*?resValue\s+"string",\s+"app_name",\s*)"[^"]+"/,
        `$1"${displayName} Dev"`,
      )
      .replace(
        /(staging\s*\{[\s\S]*?resValue\s+"string",\s+"app_name",\s*)"[^"]+"/,
        `$1"${displayName} Staging"`,
      )
      .replace(
        /(prod\s*\{[\s\S]*?resValue\s+"string",\s+"app_name",\s*)"[^"]+"/,
        `$1"${displayName}"`,
      ),
  );

  replaceInFile('ios/Config/Dev.xcconfig', content =>
    content
      .replace(/APP_DISPLAY_NAME = .*/, `APP_DISPLAY_NAME = ${displayName} Dev`)
      .replace(/PRODUCT_BUNDLE_IDENTIFIER = .*/, `PRODUCT_BUNDLE_IDENTIFIER = ${bundleId}.dev`),
  );
  replaceInFile('ios/Config/Staging.xcconfig', content =>
    content
      .replace(/APP_DISPLAY_NAME = .*/, `APP_DISPLAY_NAME = ${displayName} Staging`)
      .replace(/PRODUCT_BUNDLE_IDENTIFIER = .*/, `PRODUCT_BUNDLE_IDENTIFIER = ${bundleId}.staging`),
  );
  replaceInFile('ios/Config/Prod.xcconfig', content =>
    content
      .replace(/APP_DISPLAY_NAME = .*/, `APP_DISPLAY_NAME = ${displayName}`)
      .replace(/PRODUCT_BUNDLE_IDENTIFIER = .*/, `PRODUCT_BUNDLE_IDENTIFIER = ${bundleId}`),
  );

  replaceInFile('ios/template/Info.plist', content =>
    content.replace(
      /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
      `$1${displayName}$2`,
    ),
  );

  replaceInFile('ios/template.xcodeproj/project.pbxproj', content =>
    content.replace(/(PRODUCT_BUNDLE_IDENTIFIER\s*=\s*)[^;]+;/g, `$1"${bundleId}";`),
  );

  replaceInFile('src/screens/settings/SettingsScreen.tsx', content =>
    content.replace(/(Application\.applicationId\s*\|\|\s*)'[^']+'/, `$1'${bundleId}'`),
  );

  const storeUrlAndroid = `https://play.google.com/store/apps/details?id=${bundleId}`;
  const storeUrlIos = appStoreId ? `https://apps.apple.com/app/id${appStoreId}` : '';

  replaceInFile('src/firebase/remoteConfigService.ts', content => {
    let next = content.replace(/(storeUrlAndroid:\s*')[^']+(')/, `$1${storeUrlAndroid}$2`);
    if (storeUrlIos) {
      next = next.replace(/(storeUrlIos:\s*')[^']+(')/, `$1${storeUrlIos}$2`);
    }
    return next;
  });

  replaceInFile('remote_config.json', content => {
    let next = content.replace(
      /(https:\/\/play\.google\.com\/store\/apps\/details\?id=)[^"\\]+/g,
      `$1${bundleId}`,
    );
    if (storeUrlIos) {
      next = next.replace(/(https:\/\/apps\.apple\.com[^"\\]*)/g, storeUrlIos);
    }
    return next;
  });

  replaceInFile('__tests__/remoteConfig.test.ts', content =>
    content.replace(/(storeUrlAndroid:\s*')[^']+(')/, `$1${storeUrlAndroid}$2`),
  );
};

const verifyConfigFiles = ({ bundleId, devProjectId, prodProjectId }) => {
  const envs = [
    { dir: 'development', suffix: '.dev', expectedProjectId: devProjectId },
    { dir: 'staging', suffix: '.staging', expectedProjectId: devProjectId },
    { dir: 'production', suffix: '', expectedProjectId: prodProjectId },
  ];

  const errors = [];

  for (const env of envs) {
    const pkg = `${bundleId}${env.suffix}`;
    const androidPath = path.join(ROOT, 'src', 'env', 'config', env.dir, 'google-services.json');
    const iosPath = path.join(ROOT, 'src', 'env', 'config', env.dir, 'GoogleService-Info.plist');

    if (!fs.existsSync(androidPath)) {
      errors.push(`Thiếu ${path.relative(ROOT, androidPath)}`);
    } else {
      try {
        const json = JSON.parse(fs.readFileSync(androidPath, 'utf8'));
        if (json?.project_info?.project_id !== env.expectedProjectId) {
          errors.push(
            `${path.relative(ROOT, androidPath)}: project_id="${
              json?.project_info?.project_id
            }" khác "${env.expectedProjectId}"`,
          );
        }
        const clients = Array.isArray(json?.client) ? json.client : [];
        const hasPackage = clients.some(
          c => c?.client_info?.android_client_info?.package_name === pkg,
        );
        if (!hasPackage) {
          errors.push(`${path.relative(ROOT, androidPath)}: thiếu client "${pkg}"`);
        }
      } catch (err) {
        errors.push(`${path.relative(ROOT, androidPath)} không hợp lệ JSON: ${err.message}`);
      }
    }

    if (!fs.existsSync(iosPath)) {
      errors.push(`Thiếu ${path.relative(ROOT, iosPath)}`);
    } else {
      const plist = fs.readFileSync(iosPath, 'utf8');
      if (!plist.includes(`<string>${pkg}</string>`)) {
        errors.push(`${path.relative(ROOT, iosPath)}: BUNDLE_ID không khớp "${pkg}"`);
      }
      if (!plist.includes(`<string>${env.expectedProjectId}</string>`)) {
        errors.push(
          `${path.relative(ROOT, iosPath)}: PROJECT_ID không khớp "${env.expectedProjectId}"`,
        );
      }
    }
  }

  return errors;
};

async function main() {
  if (hasFlag('--help') || hasFlag('-h')) {
    printHelp();
    return;
  }

  const nonInteractive = hasFlag('--non-interactive');
  const dryRun = hasFlag('--dryRun');
  const useExisting = hasFlag('--useExisting');
  const skipRemoteConfig = hasFlag('--skipRemoteConfig');

  const detected = detectCurrentAppInfo();
  const isStillTemplateId = detected.bundleId === TEMPLATE_BUNDLE_ID;

  let displayName = getArg('--name') || detected.displayName;
  let bundleId = getArg('--bundleId') || (isStillTemplateId ? '' : detected.bundleId);

  if (!dryRun && isStillTemplateId && !getArg('--bundleId')) {
    console.log(
      '\n⚠️  Dự án vẫn đang dùng Bundle ID gốc của template (com.tuanos.tuancore).\n   Bạn BẮT BUỘC phải đổi tên dự án & Bundle ID trước rồi mới tạo app trên Firebase!\n',
    );
    if (nonInteractive || !process.stdin.isTTY) {
      console.error(
        '❌ Chưa đổi tên dự án & Bundle ID.\n👉 Hãy chạy theo đúng thứ tự:\n   1. yarn init:project\n   2. yarn setup:firebase\n(Hoặc truyền trực tiếp --name="MySuperApp" --bundleId="com.company.mysuperapp")',
      );
      process.exit(1);
    }
  }

  if (!getArg('--name') && !nonInteractive && process.stdin.isTTY) {
    const promptLabel = isStillTemplateId
      ? '👉 Tên ứng dụng mới (vd: MySuperApp): '
      : `👉 Tên ứng dụng hiển thị (Enter giữ "${displayName}"): `;
    const input = await askQuestion(promptLabel);
    if (input) displayName = input;
  }

  if (!getArg('--bundleId') && !nonInteractive && process.stdin.isTTY) {
    const promptLabel = bundleId
      ? `👉 Bundle ID / Application ID (Enter giữ "${bundleId}"): `
      : '👉 Bundle ID / Application ID mới (vd: com.company.mysuperapp): ';
    const input = await askQuestion(promptLabel);
    if (input) bundleId = input;
  }

  if (dryRun && !bundleId) {
    bundleId = detected.bundleId;
  }

  if (!bundleId || (bundleId === TEMPLATE_BUNDLE_ID && !dryRun && !hasFlag('--allowTemplateId'))) {
    console.error(
      '❌ Bundle ID không hợp lệ hoặc vẫn là ID mẫu (com.tuanos.tuancore). Hãy chạy `yarn init:project` trước hoặc truyền --bundleId="com.company.myapp".',
    );
    process.exit(1);
  }

  const defaultProjectId = deriveProjectIdFromBundleId(bundleId);
  let prodProjectId = getArg('--projectId').toLowerCase();
  if (!prodProjectId) {
    if (!nonInteractive && process.stdin.isTTY) {
      prodProjectId = await promptValidProjectId(
        `👉 Firebase Project ID (Enter để dùng theo ID app "${defaultProjectId}"): `,
        defaultProjectId,
      );
    } else {
      prodProjectId = defaultProjectId;
    }
  }

  const devProjectArg = getArg('--devProjectId').toLowerCase();
  const devProjectId = devProjectArg || prodProjectId;
  const appStoreId = getArg('--appStoreId');

  if (!isValidProjectId(prodProjectId) || !isValidProjectId(devProjectId)) {
    console.error(
      `❌ Firebase Project ID không hợp lệ (cần 6-30 ký tự, chỉ gồm a-z, 0-9, '-', bắt đầu bằng chữ cái và không kết thúc bằng '-'): "${prodProjectId}"`,
    );
    process.exit(1);
  }

  console.log('\n🔥 Kế hoạch tự động khởi tạo Firebase:');
  console.log(`   • App Display Name : ${displayName}`);
  console.log(`   • Bundle / App ID  : ${bundleId} (+ .dev, .staging)`);
  console.log(`   • Prod Project ID  : ${prodProjectId}`);
  console.log(
    `   • Dev/Stg Project  : ${devProjectId}${
      devProjectId === prodProjectId ? ' (dùng chung)' : ''
    }`,
  );
  console.log(
    `   • Remote Config    : ${skipRemoteConfig ? 'Bỏ qua' : 'Tự động deploy remote_config.json'}`,
  );

  const runner = resolveFirebaseRunner();
  console.log(`   • Firebase CLI     : ${runner.label}\n`);

  if (dryRun) {
    console.log('🧪 [DRY RUN] Đã kiểm tra xong tham số — không thực thi thay đổi lên Firebase.');
    return;
  }

  // 1. Kiểm tra đăng nhập
  let auth = checkLoggedInAccount(runner);
  if (!auth.loggedIn) {
    if (!nonInteractive && process.stdin.isTTY) {
      console.log('🔐 Bạn chưa đăng nhập Firebase CLI. Đang mở trình duyệt đăng nhập...\n');
      const loginRes = runFirebase(runner, ['login'], { inherit: true });
      if (loginRes.status !== 0) {
        console.error('❌ Đăng nhập Firebase thất bại.');
        process.exit(2);
      }
      auth = checkLoggedInAccount(runner);
    }

    if (!auth.loggedIn) {
      console.error(
        '❌ Chưa đăng nhập Firebase CLI.\n👉 Hãy chạy đúng 1 lệnh sau rồi chạy lại:\n   firebase login\n   (Nếu máy không mở được trình duyệt: firebase login --no-localhost)',
      );
      process.exit(2);
    }
  }
  console.log(`✅ Đã đăng nhập Firebase với tài khoản: ${auth.email}\n`);

  // 2. Đồng bộ tên dự án & Bundle ID trong code TRƯỚC khi tạo Firebase Project & Apps
  console.log('🧩 Bước 1/5: Xác nhận & đồng bộ Tên App / Bundle ID / Remote Config trong code...');
  syncProjectIdentifiersInCode({ displayName, bundleId, appStoreId });

  // 3. Tạo hoặc lấy Project
  console.log('\n📦 Bước 2/5: Khởi tạo Firebase Project...');
  const existingProjects = listUserProjects(runner);
  const resolvedProdId = await ensureProject({
    runner,
    requestedId: prodProjectId,
    displayName: devProjectId === prodProjectId ? displayName : `${displayName} Prod`,
    useExisting,
    existingProjects,
    nonInteractive,
  });

  let resolvedDevId = resolvedProdId;
  if (devProjectId !== prodProjectId) {
    resolvedDevId = await ensureProject({
      runner,
      requestedId: devProjectId,
      displayName: `${displayName} Dev`,
      useExisting,
      existingProjects,
      nonInteractive,
    });
  }

  // 3. Ghi .firebaserc
  const firebaserc = {
    projects: {
      default: resolvedProdId,
      ...(resolvedDevId !== resolvedProdId ? { dev: resolvedDevId } : {}),
    },
  };
  fs.writeFileSync(
    path.join(ROOT, '.firebaserc'),
    JSON.stringify(firebaserc, null, 2) + '\n',
    'utf8',
  );
  console.log('  ✅ Đã cập nhật: .firebaserc');

  // 5. Tạo đủ 6 Apps & tải SDK config cho dev / staging / production
  console.log('\n📱 Bước 3/5: Tạo & tải cấu hình Android / iOS (dev, staging, production)...');
  const envConfigs = [
    {
      dir: 'development',
      projectId: resolvedDevId,
      suffix: '.dev',
      appName: `${displayName} Dev`,
    },
    {
      dir: 'staging',
      projectId: resolvedDevId,
      suffix: '.staging',
      appName: `${displayName} Staging`,
    },
    {
      dir: 'production',
      projectId: resolvedProdId,
      suffix: '',
      appName: displayName,
    },
  ];

  const preparedEnvs = [];
  for (const env of envConfigs) {
    const pkg = `${bundleId}${env.suffix}`;
    const androidAppId = await ensureApp({
      runner,
      projectId: env.projectId,
      platform: 'ANDROID',
      displayName: env.appName,
      identifier: pkg,
    });
    const iosAppId = await ensureApp({
      runner,
      projectId: env.projectId,
      platform: 'IOS',
      displayName: env.appName,
      identifier: pkg,
      appStoreId: env.suffix === '' ? appStoreId : '',
    });
    preparedEnvs.push({ ...env, androidAppId, iosAppId });
  }

  // Tải config sau khi tạo xong toàn bộ apps để google-services.json chứa đủ mọi Android clients
  for (const env of preparedEnvs) {
    await downloadSdkConfig({
      runner,
      projectId: env.projectId,
      platform: 'ANDROID',
      appId: env.androidAppId,
      outPath: path.join(ROOT, 'src', 'env', 'config', env.dir, 'google-services.json'),
    });
    await downloadSdkConfig({
      runner,
      projectId: env.projectId,
      platform: 'IOS',
      appId: env.iosAppId,
      outPath: path.join(ROOT, 'src', 'env', 'config', env.dir, 'GoogleService-Info.plist'),
    });
  }

  // 6. Đồng bộ file Firebase môi trường mặc định (dev)
  console.log('\n🔄 Bước 4/5: Kích hoạt cấu hình Firebase mặc định (dev)...');

  const switchRes = spawnSync('node', [path.join(ROOT, 'scripts', 'switchEnv.js'), 'dev'], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (switchRes.status !== 0) {
    throw new Error('Không thể chạy scripts/switchEnv.js dev');
  }

  // 7. Deploy Remote Config
  if (!skipRemoteConfig) {
    console.log('\n🚦 Bước 5/5: Deploy remote_config.json lên Firebase Remote Config...');
    const targetProjects =
      resolvedDevId === resolvedProdId ? [resolvedProdId] : [resolvedProdId, resolvedDevId];

    for (const pid of targetProjects) {
      const deployAttempt = await retry(
        async () => {
          const res = runFirebase(runner, [
            'deploy',
            '--only',
            'remoteconfig',
            '--project',
            pid,
            '--non-interactive',
          ]);
          if (res.status === 0) return { ok: true };
          return { ok: false, res };
        },
        3,
        4000,
      );

      if (!deployAttempt.ok) {
        const errText = `${deployAttempt.res?.stderr || ''}\n${deployAttempt.res?.stdout || ''}`;
        console.warn(
          `  ⚠️  Deploy Remote Config cho "${pid}" chưa thành công ngay (${errText.trim()}). Bạn có thể chạy lại: firebase deploy --only remoteconfig --project ${pid}`,
        );
      } else {
        console.log(
          `  ✅ Đã deploy Remote Config (maintenance_config, force_update_config) cho project: ${pid}`,
        );
      }
    }
  } else {
    console.log('\n⏭️  Bước 5/5: Bỏ qua deploy Remote Config theo cờ --skipRemoteConfig.');
  }

  // 8. Verify toàn bộ file config
  console.log('\n🔍 Kiểm tra chéo 6 file Firebase config...');
  const verifyErrors = verifyConfigFiles({
    bundleId,
    devProjectId: resolvedDevId,
    prodProjectId: resolvedProdId,
  });

  if (verifyErrors.length > 0) {
    console.error('❌ Phát hiện lỗi cấu hình:');
    verifyErrors.forEach(err => console.error(`   - ${err}`));
    process.exit(1);
  }

  console.log('  ✅ Tất cả 6 file google-services.json & GoogleService-Info.plist đều hợp lệ!');
  console.log('\n🎉 HOÀN TẤT THIẾT LẬP FIREBASE 100%!');
  console.log('   • Services sẵn sàng: Core App, FCM, Remote Config, Crashlytics, Analytics');
  console.log(
    '   • Firebase Console : https://console.firebase.google.com/project/' + resolvedProdId,
  );
  console.log('\n📌 Lưu ý duy nhất cho iOS Push Notification (FCM) trên máy thật / App Store:');
  console.log('   • Android FCM, Remote Config, Analytics, Crashlytics hoạt động NGAY LẬP TỨC.');
  console.log(
    '   • Riêng iOS Push Notification trên thiết bị thật cần upload APNs Auth Key (.p8) từ Apple Developer Portal vào Firebase Console -> Project Settings -> Cloud Messaging (việc này phụ thuộc tài khoản Apple Developer).',
  );
  console.log('\n👉 Chạy app ngay: yarn android  (hoặc yarn ios)\n');
}

main().catch(err => {
  console.error(`\n❌ Lỗi setupFirebase: ${err.message}`);
  process.exit(1);
});
