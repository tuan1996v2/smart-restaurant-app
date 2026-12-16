#!/usr/bin/env node

/**
 * Zero-Touch Firebase Bootstrap CLI
 * - Mặc định lấy Firebase Project ID theo Bundle ID của app (không bắt nhập tay, không tự thêm ký tự cuối nếu trùng).
 * - Ghi đè an toàn file config qua thư mục tạm (không bao giờ lỗi "already exists").
 * - Hỗ trợ Checkpoint / Resume (.firebase-setup-state.json) & Recovery tại bước lỗi (Thử lại / Bỏ qua / Dọn dẹp / Tạm dừng).
 * - Hỗ trợ dọn dẹp project rác (--cleanup).
 *
 * Usage:
 *   yarn setup:firebase
 *   yarn setup:firebase --non-interactive --name="MySuperApp" --bundleId="com.company.mysuperapp"
 *   yarn setup:firebase --useExisting --projectId="existing-firebase-id"
 *   yarn setup:firebase --devProjectId="my-app-dev" --projectId="my-app-prod"
 *   yarn setup:firebase --cleanup
 *   yarn setup:firebase --dryRun
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

interface FirebaseRunner {
  cmd: string;
  prefixArgs: string[];
  label: string;
}

interface FirebaseJsonOutput {
  status?: string;
  error?: string;
  result?: unknown;
}

interface FirebaseCommandResult {
  status: number;
  stdout: string;
  stderr: string;
  json: FirebaseJsonOutput | null;
}

interface FirebaseProject {
  projectId: string;
  displayName?: string;
}

interface FirebaseAppEntry {
  appId?: string;
  packageName?: string;
  bundleId?: string;
}

interface PreparedEnv {
  dir: string;
  projectId: string;
  suffix: string;
  appName: string;
  androidAppId: string;
  iosAppId: string;
}

interface SetupState {
  displayName: string;
  bundleId: string;
  prodProjectId: string;
  devProjectId: string;
  appStoreId: string;
  createdProjects: string[];
  completedSteps: string[];
  resolvedProdId?: string;
  resolvedDevId?: string;
  preparedEnvs?: PreparedEnv[];
  updatedAt?: string;
}

type RetryAttempt<T> = ({ ok: true } & T) | { ok: false; res?: FirebaseCommandResult };

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const STATE_FILE = path.join(ROOT, '.firebase-setup-state.json');
const TEMPLATE_BUNDLE_ID = 'com.tuanos.tuancore';

const getArg = (flag: string): string => {
  const found = process.argv.find(a => a.startsWith(`${flag}=`));
  return found ? found.slice(flag.length + 1).trim() : '';
};

const hasFlag = (flag: string): boolean => process.argv.includes(flag);

const printHelp = (): void => {
  console.log(`
🔥 Zero-Touch Firebase Bootstrap CLI

Usage:
  yarn setup:firebase [options]

Options:
  --projectId=<id>       Firebase Project ID cho Production (mặc định lấy theo Bundle ID app)
  --devProjectId=<id>    (Tuỳ chọn) Firebase Project ID riêng cho Development & Staging
  --name="<App Name>"    Tên hiển thị ứng dụng (mặc định đọc từ app.json)
  --bundleId="<id>"      Bundle ID / Application ID gốc (mặc định đọc từ android/app/build.gradle)
  --appStoreId="<id>"    (Tuỳ chọn) Apple App Store ID (vd: 123456789)
  --useExisting          Dùng Firebase Project đã tồn tại thay vì tạo mới
  --resume               Tự động tiếp tục từ checkpoint (.firebase-setup-state.json) nếu có
  --cleanup              Dọn dẹp / xoá các Firebase Project rác trên tài khoản và file state cục bộ
  --skipRemoteConfig     Bỏ qua bước deploy remote_config.json lên Firebase
  --non-interactive      Không dừng hỏi input; mặc định lấy Project ID theo Bundle ID app
  --dryRun               Kiểm tra cấu hình & kế hoạch chạy mà không gọi thay đổi lên Firebase
  --help, -h             Hiển thị hướng dẫn này
`);
};

const askQuestion = (query: string): Promise<string> => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve =>
    rl.question(query, ans => {
      rl.close();
      resolve(ans.trim());
    }),
  );
};

const replaceInFile = (relPath: string, replacer: (content: string) => string): boolean => {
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

const readState = (): SetupState | null => {
  if (!fs.existsSync(STATE_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as SetupState;
  } catch {
    return null;
  }
};

const writeState = (state: SetupState): void => {
  fs.writeFileSync(
    STATE_FILE,
    JSON.stringify({ ...state, updatedAt: new Date().toISOString() }, null, 2) + '\n',
    'utf8',
  );
};

const clearState = (): void => {
  if (fs.existsSync(STATE_FILE)) {
    fs.rmSync(STATE_FILE, { force: true });
  }
};

const markStepDone = (
  state: SetupState,
  stepName: string,
  patch: Partial<SetupState> = {},
): SetupState => {
  const completedSteps = Array.isArray(state.completedSteps) ? [...state.completedSteps] : [];
  if (!completedSteps.includes(stepName)) {
    completedSteps.push(stepName);
  }
  const next: SetupState = { ...state, ...patch, completedSteps };
  writeState(next);
  return next;
};

const detectCurrentAppInfo = (): { displayName: string; bundleId: string } => {
  let displayName = 'MyApp';
  let bundleId = '';

  const appJsonPath = path.join(ROOT, 'app.json');
  if (fs.existsSync(appJsonPath)) {
    try {
      const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8')) as {
        displayName?: string;
      };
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

const isValidProjectId = (id: string): boolean => /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(id);

const deriveProjectIdFromBundleId = (bundleId: string): string => {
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

const promptValidProjectId = async (label: string, defaultValue = ''): Promise<string> => {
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

const resolveFirebaseRunner = (): FirebaseRunner => {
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

const hasGcloudCli = (): boolean => {
  const res = spawnSync('gcloud', ['--version'], { encoding: 'utf8' });
  return res.status === 0;
};

const openBrowserUrl = (url: string): void => {
  const cmd =
    process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  spawnSync(cmd, args, { stdio: 'ignore' });
};

const parseFirebaseJson = (stdout: string): FirebaseJsonOutput | null => {
  const trimmed = (stdout || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as FirebaseJsonOutput;
  } catch {
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as FirebaseJsonOutput;
      } catch {
        return null;
      }
    }
    return null;
  }
};

const runFirebase = (
  runner: FirebaseRunner,
  fbArgs: string[],
  { inherit = false }: { inherit?: boolean } = {},
): FirebaseCommandResult => {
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

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

async function retry<T extends Record<string, unknown>>(
  fn: (attempt: number) => Promise<RetryAttempt<T>>,
  attempts = 3,
  delayMs = 2000,
): Promise<RetryAttempt<T>> {
  let lastResult: RetryAttempt<T> = { ok: false };
  for (let i = 0; i < attempts; i += 1) {
    lastResult = await fn(i + 1);
    if (lastResult.ok) return lastResult;
    if (i < attempts - 1) await sleep(delayMs);
  }
  return lastResult;
}

const checkLoggedInAccount = (runner: FirebaseRunner): { loggedIn: boolean; email: string } => {
  const res = runFirebase(runner, ['login:list', '--json']);
  const accounts = Array.isArray(res.json?.result)
    ? (res.json?.result as Array<{ user?: { email?: string } }>)
    : [];
  if (accounts.length > 0) {
    const firstEmail = accounts[0]?.user?.email || 'Firebase User';
    return { loggedIn: true, email: firstEmail };
  }
  return { loggedIn: false, email: '' };
};

const listUserProjects = (runner: FirebaseRunner): FirebaseProject[] => {
  const res = runFirebase(runner, ['projects:list', '--json']);
  if (res.status !== 0) return [];
  return Array.isArray(res.json?.result) ? (res.json?.result as FirebaseProject[]) : [];
};

async function cleanupProjectsFlow({
  runner,
  state,
  nonInteractive,
}: {
  runner?: FirebaseRunner;
  state: SetupState | null;
  nonInteractive: boolean;
}): Promise<void> {
  console.log('\n🧹 Chế độ Dọn Dẹp Firebase Project Rác & Tiến Độ Local\n');

  const trackedIds = new Set<string>();
  if (Array.isArray(state?.createdProjects)) {
    state.createdProjects.forEach(id => trackedIds.add(id));
  }
  if (state?.resolvedProdId) trackedIds.add(state.resolvedProdId);
  if (state?.resolvedDevId) trackedIds.add(state.resolvedDevId);

  const firebasercPath = path.join(ROOT, '.firebaserc');
  if (fs.existsSync(firebasercPath)) {
    try {
      const rc = JSON.parse(fs.readFileSync(firebasercPath, 'utf8')) as {
        projects?: Record<string, unknown>;
      };
      Object.values(rc?.projects || {}).forEach(id => {
        if (typeof id === 'string' && id) trackedIds.add(id);
      });
    } catch {
      // ignore
    }
  }

  let projects: FirebaseProject[] = [];
  if (runner) {
    const auth = checkLoggedInAccount(runner);
    if (auth.loggedIn) {
      projects = listUserProjects(runner);
    }
  }

  if (projects.length > 0) {
    console.log('📋 Các Firebase Project hiện có trên tài khoản của bạn:');
    projects.forEach((p, idx) => {
      const tag = trackedIds.has(p.projectId) ? ' [Dự án hiện tại/vừa tạo]' : '';
      console.log(`   ${idx + 1}. ${p.projectId} (${p.displayName || 'No name'})${tag}`);
    });
  } else if (trackedIds.size > 0) {
    console.log(`📋 Project liên quan ở local: ${[...trackedIds].join(', ')}`);
  } else {
    console.log('ℹ️  Không có project nào đang ghi nhận ở local.');
  }

  if (nonInteractive || !process.stdin.isTTY) {
    clearState();
    console.log('✅ Đã xóa checkpoint .firebase-setup-state.json.');
    return;
  }

  const targetIds: string[] = [];
  if (projects.length > 0) {
    const pick = await askQuestion(
      '\n👉 Nhập số thứ tự hoặc Project ID muốn xóa (cách nhau dấu phẩy, Enter chỉ dọn state local): ',
    );
    if (pick) {
      for (const token of pick
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)) {
        const idx = Number(token);
        if (Number.isInteger(idx) && idx >= 1 && idx <= projects.length) {
          targetIds.push(projects[idx - 1].projectId);
        } else {
          targetIds.push(token);
        }
      }
    }
  } else if (trackedIds.size > 0) {
    const confirmLocal = await askQuestion(
      `👉 Mở trang xóa project trên Firebase Console cho [${[...trackedIds].join(', ')}]? (y/N): `,
    );
    if (confirmLocal.toLowerCase() === 'y') {
      targetIds.push(...trackedIds);
    }
  }

  const gcloudAvailable = hasGcloudCli();
  for (const pid of targetIds) {
    if (gcloudAvailable) {
      const confirm = await askQuestion(
        `⚠️  Xác nhận XÓA VĨNH VIỄN project "${pid}" trên Google Cloud? Gõ lại đúng "${pid}" để xóa (Enter để bỏ qua): `,
      );
      if (confirm === pid) {
        console.log(`  ⏳ Đang xóa project "${pid}" qua gcloud...`);
        const delRes = spawnSync('gcloud', ['projects', 'delete', pid, '--quiet'], {
          stdio: 'inherit',
        });
        if (delRes.status === 0) {
          console.log(`  ✅ Đã xóa project "${pid}" khỏi tài khoản Google.`);
        } else {
          console.log(
            `  ⚠️  Không thể xóa tự động qua gcloud. Bạn có thể xóa trực tiếp tại: https://console.firebase.google.com/project/${pid}/settings/general`,
          );
        }
      } else {
        console.log(`  ⏭️  Bỏ qua xóa "${pid}".`);
      }
    } else {
      const url = `https://console.firebase.google.com/project/${pid}/settings/general`;
      console.log(
        `\nℹ️  Firebase CLI không có lệnh xóa project và máy chưa cài Google Cloud SDK (gcloud).`,
      );
      console.log(`   👉 Mở link này để bấm "Delete project" cho "${pid}":`);
      console.log(`      ${url}`);
      const openAns = await askQuestion('   Mở link này trên trình duyệt ngay bây giờ? (Y/n): ');
      if (openAns.toLowerCase() !== 'n') {
        openBrowserUrl(url);
      }
    }
  }

  if (fs.existsSync(firebasercPath)) {
    const rmRc = await askQuestion('\n👉 Xóa file .firebaserc local? (Y/n): ');
    if (rmRc.toLowerCase() !== 'n') {
      fs.rmSync(firebasercPath, { force: true });
      console.log('  ✅ Đã xóa .firebaserc');
    }
  }
  clearState();
  console.log('  ✅ Đã xóa checkpoint .firebase-setup-state.json\n');
}

async function ensureProject({
  runner,
  requestedId,
  displayName,
  useExisting,
  existingProjects,
  nonInteractive,
  state,
}: {
  runner: FirebaseRunner;
  requestedId: string;
  displayName: string;
  useExisting: boolean;
  existingProjects: FirebaseProject[];
  nonInteractive: boolean;
  state: SetupState;
}): Promise<{ projectId: string; newlyCreated: boolean }> {
  let currentId = requestedId;

  while (true) {
    const owned = existingProjects.find(p => p.projectId === currentId);
    if (owned) {
      console.log(`  ℹ️  Tìm thấy Firebase Project sẵn có trên tài khoản của bạn: ${currentId}`);
      return { projectId: currentId, newlyCreated: false };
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
      const createdProjects = Array.isArray(state.createdProjects)
        ? [...state.createdProjects]
        : [];
      if (!createdProjects.includes(currentId)) {
        createdProjects.push(currentId);
      }
      state.createdProjects = createdProjects;
      writeState(state);
      return { projectId: currentId, newlyCreated: true };
    }

    const combinedErr = `${res.stderr}\n${res.stdout}\n${res.json?.error || ''}`;
    const isTaken =
      /already exists|already a project|project with ID|unique project ID|ALREADY_EXISTS|409|taken|in use/i.test(
        combinedErr,
      );
    const isQuota = /quota|limit|maximum/i.test(combinedErr);
    const isTos = /terms of service|tos/i.test(combinedErr);

    if (nonInteractive || !process.stdin.isTTY) {
      if (isTaken) {
        throw new Error(
          `Project ID "${currentId}" đã bị trùng trên toàn cầu. Hãy chọn Project ID khác qua --projectId=<id-moi>.`,
        );
      }
      throw new Error(`Không thể tạo project "${currentId}": ${combinedErr.trim()}`);
    }

    if (isTaken) {
      console.log(
        `\n⚠️  Firebase Project ID "${currentId}" đã có người dùng trên hệ thống Google/Firebase toàn cầu.`,
      );
      currentId = await promptValidProjectId(
        '👉 Vui lòng nhập một Firebase Project ID khác (6-30 ký tự, a-z, 0-9, "-"): ',
      );
      continue;
    }

    if (isQuota) {
      console.log('\n⚠️  Tài khoản Google của bạn đã chạm giới hạn số lượng Project miễn phí.');
      if (existingProjects.length > 0) {
        console.log('📋 Bạn có thể chọn dùng lại một project sẵn có trên tài khoản:');
        existingProjects.forEach((p, i) => {
          console.log(`   ${i + 1}. ${p.projectId} (${p.displayName || ''})`);
        });
        const ans = await askQuestion(
          '👉 Nhập số thứ tự để dùng lại project đó, "d" để mở trang dọn bớt project, hoặc Enter để thử lại: ',
        );
        const num = Number(ans);
        if (Number.isInteger(num) && num >= 1 && num <= existingProjects.length) {
          return { projectId: existingProjects[num - 1].projectId, newlyCreated: false };
        }
        if (ans.toLowerCase() === 'd') {
          await cleanupProjectsFlow({ runner, state, nonInteractive: false });
          existingProjects.splice(0, existingProjects.length, ...listUserProjects(runner));
        }
        continue;
      }
    }

    if (isTos) {
      console.log('\n⚠️  Tài khoản Google này chưa chấp nhận Firebase Terms of Service lần đầu.');
      console.log('   👉 Mở https://console.firebase.google.com/ để bấm Accept 1 lần.');
      const openAns = await askQuestion('   Mở trình duyệt ngay bây giờ? (Y/n): ');
      if (openAns.toLowerCase() !== 'n') {
        openBrowserUrl('https://console.firebase.google.com/');
      }
      await askQuestion('   Sau khi Accept xong, bấm Enter để thử tạo lại project...');
      continue;
    }

    throw new Error(`Không thể tạo project "${currentId}": ${combinedErr.trim()}`);
  }
}

const listProjectApps = (
  runner: FirebaseRunner,
  projectId: string,
  platform: 'ANDROID' | 'IOS',
): FirebaseAppEntry[] => {
  const res = runFirebase(runner, [
    'apps:list',
    platform,
    '--project',
    projectId,
    '--non-interactive',
    '--json',
  ]);
  if (res.status !== 0) return [];
  return Array.isArray(res.json?.result) ? (res.json?.result as FirebaseAppEntry[]) : [];
};

async function ensureApp({
  runner,
  projectId,
  platform,
  displayName,
  identifier,
  appStoreId,
}: {
  runner: FirebaseRunner;
  projectId: string;
  platform: 'ANDROID' | 'IOS';
  displayName: string;
  identifier: string;
  appStoreId?: string;
}): Promise<string> {
  const existingApps = listProjectApps(runner, projectId, platform);
  const matched = existingApps.find(app =>
    platform === 'ANDROID' ? app.packageName === identifier : app.bundleId === identifier,
  );

  if (matched?.appId) {
    console.log(`  ℹ️  ${platform} app đã tồn tại: ${identifier} (${matched.appId})`);
    return matched.appId;
  }

  const cmdArgs = [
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
    cmdArgs.push('--app-store-id', appStoreId);
  }

  console.log(`  ⏳ Đang tạo ${platform} app: ${identifier}...`);
  const createAttempt = await retry<{ appId: string }>(async () => {
    const res = runFirebase(runner, cmdArgs);
    const appId = (res.json?.result as { appId?: string } | undefined)?.appId;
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

async function downloadSdkConfig({
  runner,
  projectId,
  platform,
  appId,
  outPath,
}: {
  runner: FirebaseRunner;
  projectId: string;
  platform: 'ANDROID' | 'IOS';
  appId: string;
  outPath: string;
}): Promise<void> {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-fb-sdk-'));
  const tempFile = path.join(
    tempDir,
    platform === 'ANDROID' ? 'google-services.json' : 'GoogleService-Info.plist',
  );

  try {
    const attempt = await retry<{ content: string }>(async () => {
      if (fs.existsSync(tempFile)) {
        fs.rmSync(tempFile, { force: true });
      }
      const res = runFirebase(runner, [
        'apps:sdkconfig',
        platform,
        appId,
        '--project',
        projectId,
        '--non-interactive',
        '-o',
        tempFile,
      ]);
      if (res.status === 0 && fs.existsSync(tempFile) && fs.statSync(tempFile).size > 50) {
        const content = fs.readFileSync(tempFile, 'utf8');
        if (platform === 'ANDROID') {
          JSON.parse(content);
        } else if (!content.includes('<plist')) {
          return { ok: false, res };
        }
        return { ok: true, content };
      }
      return { ok: false, res };
    }, 3);

    if (!attempt.ok) {
      const errText = `${attempt.res?.stderr || ''}\n${attempt.res?.stdout || ''}`;
      throw new Error(`Không thể tải SDK config (${platform} ${appId}): ${errText.trim()}`);
    }

    fs.writeFileSync(outPath, attempt.content, 'utf8');
    console.log(`  ✅ Đã tải & ghi đè: ${path.relative(ROOT, outPath)}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

const syncProjectIdentifiersInCode = ({
  displayName,
  bundleId,
  appStoreId,
}: {
  displayName: string;
  bundleId: string;
  appStoreId: string;
}): void => {
  console.log('\n🧩 Đang đồng bộ thông tin App & Remote Config trong source code...');

  replaceInFile('app.json', content => {
    const json = JSON.parse(content) as { displayName?: string };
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

const verifyConfigFiles = ({
  bundleId,
  devProjectId,
  prodProjectId,
}: {
  bundleId: string;
  devProjectId: string;
  prodProjectId: string;
}): string[] => {
  const envs = [
    { dir: 'development', suffix: '.dev', expectedProjectId: devProjectId },
    { dir: 'staging', suffix: '.staging', expectedProjectId: devProjectId },
    { dir: 'production', suffix: '', expectedProjectId: prodProjectId },
  ];

  const errors: string[] = [];

  for (const env of envs) {
    const pkg = `${bundleId}${env.suffix}`;
    const androidPath = path.join(ROOT, 'src', 'env', 'config', env.dir, 'google-services.json');
    const iosPath = path.join(ROOT, 'src', 'env', 'config', env.dir, 'GoogleService-Info.plist');

    if (!fs.existsSync(androidPath)) {
      errors.push(`Thiếu ${path.relative(ROOT, androidPath)}`);
    } else {
      try {
        const json = JSON.parse(fs.readFileSync(androidPath, 'utf8')) as {
          project_info?: { project_id?: string };
          client?: Array<{ client_info?: { android_client_info?: { package_name?: string } } }>;
        };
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
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${path.relative(ROOT, androidPath)} không hợp lệ JSON: ${msg}`);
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

async function runStepWithRecovery({
  stepName,
  label,
  state,
  runner,
  nonInteractive,
  allowSkip = false,
  fn,
}: {
  stepName: string;
  label: string;
  state: SetupState;
  runner: FirebaseRunner;
  nonInteractive: boolean;
  allowSkip?: boolean;
  fn: () => Promise<Partial<SetupState> | void>;
}): Promise<{ status: 'done' | 'skipped'; state: SetupState }> {
  if (Array.isArray(state.completedSteps) && state.completedSteps.includes(stepName)) {
    console.log(`⏭️  Bỏ qua "${label}" (đã hoàn tất ở checkpoint trước).`);
    return { status: 'done', state };
  }

  while (true) {
    try {
      const patch = (await fn()) || {};
      const nextState = markStepDone(state, stepName, patch);
      return { status: 'done', state: nextState };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\n❌ Lỗi ở bước "${label}": ${msg}`);
      if (nonInteractive || !process.stdin.isTTY) {
        writeState(state);
        console.error(
          '💾 Đã lưu tiến độ vào .firebase-setup-state.json. Sau khi khắc phục, chạy lại `yarn setup:firebase --resume` để đi tiếp từ bước lỗi.',
        );
        throw err;
      }

      const skipOption = allowSkip ? ' | [S] Bỏ qua' : '';
      const choice = (
        await askQuestion(
          `👉 Chọn hành động: [R] Thử lại (Enter)${skipOption} | [D] Dọn dẹp project vừa tạo | [Q] Tạm dừng giữ tiến độ: `,
        )
      ).toLowerCase();

      if (choice === 's' && allowSkip) {
        console.log(`⚠️  Đã bỏ qua "${label}".`);
        return { status: 'skipped', state };
      }
      if (choice === 'd') {
        await cleanupProjectsFlow({ runner, state, nonInteractive: false });
        process.exit(1);
      }
      if (choice === 'q') {
        writeState(state);
        console.log(
          '💾 Đã lưu tiến độ. Chạy lại `yarn setup:firebase` bất kỳ lúc nào để tiếp tục từ bước này.',
        );
        process.exit(1);
      }
      console.log(`🔄 Đang thử lại "${label}"...`);
    }
  }
}

async function main(): Promise<void> {
  if (hasFlag('--help') || hasFlag('-h')) {
    printHelp();
    return;
  }

  const nonInteractive = hasFlag('--non-interactive');
  const dryRun = hasFlag('--dryRun');
  const useExisting = hasFlag('--useExisting');
  const skipRemoteConfig = hasFlag('--skipRemoteConfig');
  const resumeFlag = hasFlag('--resume');
  const cleanupFlag = hasFlag('--cleanup');

  const runner = resolveFirebaseRunner();

  if (cleanupFlag) {
    await cleanupProjectsFlow({ runner, state: readState(), nonInteractive });
    return;
  }

  let state: SetupState | null = null;
  const savedState = !dryRun ? readState() : null;
  if (
    savedState &&
    Array.isArray(savedState.completedSteps) &&
    savedState.completedSteps.length > 0
  ) {
    if (resumeFlag) {
      state = savedState;
      console.log(
        `🔄 Tiếp tục từ checkpoint: Project "${
          state.resolvedProdId || state.prodProjectId
        }" (đã xong: ${state.completedSteps.join(', ')})\n`,
      );
    } else if (!nonInteractive && process.stdin.isTTY) {
      console.log(
        `\n🔄 Phát hiện phiên setup Firebase trước chưa hoàn tất (Project: ${
          savedState.resolvedProdId || savedState.prodProjectId
        }, đã xong: ${savedState.completedSteps.join(', ')}).`,
      );
      const ans = (
        await askQuestion(
          '👉 Bạn muốn làm gì? [Enter = Tiếp tục từ bước đang dở / n = Bắt đầu mới / d = Dọn dẹp]: ',
        )
      ).toLowerCase();

      if (ans === 'd') {
        await cleanupProjectsFlow({ runner, state: savedState, nonInteractive: false });
        return;
      }
      if (ans !== 'n') {
        state = savedState;
      } else {
        clearState();
      }
    }
  }

  let displayName = state?.displayName || '';
  let bundleId = state?.bundleId || '';
  let prodProjectId = state?.prodProjectId || '';
  let devProjectId = state?.devProjectId || '';
  let appStoreId = state?.appStoreId || '';

  if (!state) {
    const detected = detectCurrentAppInfo();
    const isStillTemplateId = detected.bundleId === TEMPLATE_BUNDLE_ID;

    displayName = getArg('--name') || detected.displayName;
    bundleId = getArg('--bundleId') || (isStillTemplateId ? '' : detected.bundleId);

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

    if (
      !bundleId ||
      (bundleId === TEMPLATE_BUNDLE_ID && !dryRun && !hasFlag('--allowTemplateId'))
    ) {
      console.error(
        '❌ Bundle ID không hợp lệ hoặc vẫn là ID mẫu (com.tuanos.tuancore). Hãy chạy `yarn init:project` trước hoặc truyền --bundleId="com.company.myapp".',
      );
      process.exit(1);
    }

    const defaultProjectId = deriveProjectIdFromBundleId(bundleId);
    prodProjectId = getArg('--projectId').toLowerCase();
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
    devProjectId = devProjectArg || prodProjectId;
    appStoreId = getArg('--appStoreId');

    if (!isValidProjectId(prodProjectId) || !isValidProjectId(devProjectId)) {
      console.error(
        `❌ Firebase Project ID không hợp lệ (cần 6-30 ký tự, chỉ gồm a-z, 0-9, '-', bắt đầu bằng chữ cái và không kết thúc bằng '-'): "${prodProjectId}"`,
      );
      process.exit(1);
    }

    state = {
      displayName,
      bundleId,
      prodProjectId,
      devProjectId,
      appStoreId,
      createdProjects: [],
      completedSteps: [],
    };
  }

  console.log('\n🔥 Kế hoạch tự động khởi tạo Firebase:');
  console.log(`   • App Display Name : ${displayName}`);
  console.log(`   • Bundle / App ID  : ${bundleId} (+ .dev, .staging)`);
  console.log(`   • Prod Project ID  : ${state.resolvedProdId || prodProjectId}`);
  console.log(
    `   • Dev/Stg Project  : ${state.resolvedDevId || devProjectId}${
      (state.resolvedDevId || devProjectId) === (state.resolvedProdId || prodProjectId)
        ? ' (dùng chung)'
        : ''
    }`,
  );
  console.log(
    `   • Remote Config    : ${skipRemoteConfig ? 'Bỏ qua' : 'Tự động deploy remote_config.json'}`,
  );
  console.log(`   • Firebase CLI     : ${runner.label}\n`);

  if (dryRun) {
    console.log('🧪 [DRY RUN] Đã kiểm tra xong tham số — không thực thi thay đổi lên Firebase.');
    return;
  }

  // Kiểm tra đăng nhập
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
  writeState(state);

  // Bước 1: Đồng bộ code trước khi tạo Firebase
  ({ state } = await runStepWithRecovery({
    stepName: 'sync_code',
    label: 'Bước 1/5: Đồng bộ Tên App / Bundle ID / Remote Config trong code',
    state,
    runner,
    nonInteractive,
    fn: async () => {
      syncProjectIdentifiersInCode({ displayName, bundleId, appStoreId });
      return {};
    },
  }));

  // Bước 2: Tạo hoặc lấy Firebase Project
  ({ state } = await runStepWithRecovery({
    stepName: 'project_ready',
    label: 'Bước 2/5: Khởi tạo Firebase Project',
    state,
    runner,
    nonInteractive,
    fn: async () => {
      console.log('\n📦 Bước 2/5: Khởi tạo Firebase Project...');
      const existingProjects = listUserProjects(runner);
      const prodRes = await ensureProject({
        runner,
        requestedId: state?.resolvedProdId || prodProjectId,
        displayName: devProjectId === prodProjectId ? displayName : `${displayName} Prod`,
        useExisting,
        existingProjects,
        nonInteractive,
        state: state as SetupState,
      });

      let resolvedDevId = prodRes.projectId;
      if (devProjectId !== prodProjectId) {
        const devRes = await ensureProject({
          runner,
          requestedId: state?.resolvedDevId || devProjectId,
          displayName: `${displayName} Dev`,
          useExisting,
          existingProjects,
          nonInteractive,
          state: state as SetupState,
        });
        resolvedDevId = devRes.projectId;
      }

      const firebaserc = {
        projects: {
          default: prodRes.projectId,
          ...(resolvedDevId !== prodRes.projectId ? { dev: resolvedDevId } : {}),
        },
      };
      fs.writeFileSync(
        path.join(ROOT, '.firebaserc'),
        JSON.stringify(firebaserc, null, 2) + '\n',
        'utf8',
      );
      console.log('  ✅ Đã cập nhật: .firebaserc');

      return { resolvedProdId: prodRes.projectId, resolvedDevId };
    },
  }));

  const resolvedProdId = state.resolvedProdId || prodProjectId;
  const resolvedDevId = state.resolvedDevId || devProjectId;

  // Bước 3: Tạo 6 Apps (dev, staging, prod)
  ({ state } = await runStepWithRecovery({
    stepName: 'apps_ready',
    label: 'Bước 3/5: Đăng ký 6 Firebase Apps (Android & iOS)',
    state,
    runner,
    nonInteractive,
    fn: async () => {
      console.log('\n📱 Bước 3/5: Đăng ký Android / iOS Apps (dev, staging, production)...');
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

      const preparedEnvs: PreparedEnv[] = [];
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
      return { preparedEnvs };
    },
  }));

  // Bước 4: Tải 6 file config & kích hoạt env mặc định (dev)
  ({ state } = await runStepWithRecovery({
    stepName: 'configs_downloaded',
    label: 'Bước 4/5: Tải 6 file Google Configs & kích hoạt môi trường dev',
    state,
    runner,
    nonInteractive,
    fn: async () => {
      console.log('\n⬇️  Bước 4/5: Tải cấu hình Android / iOS & kích hoạt môi trường dev...');
      for (const env of state?.preparedEnvs || []) {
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

      const switchRes = spawnSync('node', [path.join(ROOT, 'scripts', 'switchEnv.ts'), 'dev'], {
        cwd: ROOT,
        stdio: 'inherit',
      });
      if (switchRes.status !== 0) {
        throw new Error('Không thể chạy scripts/switchEnv.ts dev');
      }

      const verifyErrors = verifyConfigFiles({
        bundleId,
        devProjectId: resolvedDevId,
        prodProjectId: resolvedProdId,
      });
      if (verifyErrors.length > 0) {
        throw new Error(`Config không khớp:\n   - ${verifyErrors.join('\n   - ')}`);
      }
      return {};
    },
  }));

  // Bước 5: Deploy Remote Config (cho phép skip nếu cần)
  if (!skipRemoteConfig) {
    ({ state } = await runStepWithRecovery({
      stepName: 'remote_config_deployed',
      label: 'Bước 5/5: Deploy remote_config.json lên Firebase Remote Config',
      state,
      runner,
      nonInteractive,
      allowSkip: true,
      fn: async () => {
        console.log('\n🚦 Bước 5/5: Deploy remote_config.json lên Firebase Remote Config...');
        const targetProjects =
          resolvedDevId === resolvedProdId ? [resolvedProdId] : [resolvedProdId, resolvedDevId];

        for (const pid of targetProjects) {
          const deployAttempt = await retry<Record<string, unknown>>(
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
            const errText = `${deployAttempt.res?.stderr || ''}\n${
              deployAttempt.res?.stdout || ''
            }`;
            throw new Error(`Deploy Remote Config cho "${pid}" thất bại: ${errText.trim()}`);
          }
          console.log(
            `  ✅ Đã deploy Remote Config (maintenance_config, force_update_config) cho project: ${pid}`,
          );
        }
        return {};
      },
    }));
  } else {
    console.log('\n⏭️  Bước 5/5: Bỏ qua deploy Remote Config theo cờ --skipRemoteConfig.');
  }

  clearState();
  console.log('\n🎉 HOÀN TẤT THIẾT LẬP FIREBASE 100%!');
  console.log('   • Services sẵn sàng: Core App, FCM, Remote Config, Crashlytics, Analytics');
  console.log(
    '   • Firebase Console : https://console.firebase.google.com/project/' + resolvedProdId,
  );
  console.log('\n📌 Lưu ý duy nhất cho iOS Push Notification (FCM) trên máy thật / App Store:');
  console.log('   • Android FCM, Remote Config, Analytics, Crashlytics hoạt động NGAY LẬP TỨC.');
  console.log(
    '   • Riêng iOS Push Notification trên thiết bị thật cần upload APNs Auth Key (.p8) từ Apple Developer Portal vào Firebase Console -> Project Settings -> Cloud Messaging.',
  );
  console.log('\n👉 Chạy app ngay: yarn android  (hoặc yarn ios)\n');
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`\n❌ Lỗi setupFirebase: ${msg}`);
  process.exit(1);
});
