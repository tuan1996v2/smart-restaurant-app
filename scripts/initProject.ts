#!/usr/bin/env node

/**
 * Project Bootstrap CLI — Đổi tên dự án, Bundle ID, Application ID & URL Scheme khi khởi tạo từ template.
 * Usage:
 *   yarn init:project
 *   yarn init:project --name="MySuperApp" --bundleId="com.company.mysuperapp" --scheme="mysuperapp"
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');

const getArg = (flag: string): string => {
  const found = process.argv.find(a => a.startsWith(`${flag}=`));
  return found ? found.slice(flag.length + 1).trim() : '';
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

const replaceInFile = (relPath: string, replacer: (content: string) => string): void => {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) return;
  const original = fs.readFileSync(fullPath, 'utf8');
  const next = replacer(original);
  if (next !== original) {
    fs.writeFileSync(fullPath, next, 'utf8');
    console.log(`  ✅ Updated: ${relPath}`);
  }
};

async function main(): Promise<void> {
  const displayName =
    getArg('--name') || (await askQuestion('👉 Tên ứng dụng hiển thị (vd: MySuperApp): '));
  const bundleId =
    getArg('--bundleId') ||
    (await askQuestion('👉 Bundle ID / Application ID (vd: com.company.mysuperapp): '));
  const scheme =
    getArg('--scheme') ||
    (await askQuestion('👉 Deep Link URL Scheme (vd: mysuperapp, Enter để bỏ qua): '));

  if (!displayName || !bundleId) {
    console.error('❌ Cần nhập đủ tên ứng dụng và Bundle ID / Application ID.');
    process.exit(1);
  }

  const slug = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const cleanScheme = (scheme || slug.replace(/-/g, '')).toLowerCase();

  console.log(`\n🚀 Đang khởi tạo dự án "${displayName}" (${bundleId})...\n`);

  replaceInFile('package.json', content => {
    const json = JSON.parse(content) as {
      name: string;
      scripts?: Record<string, string>;
    };
    json.name = slug || 'my-app';
    if (json.scripts && typeof json.scripts['android-build-APK'] === 'string') {
      const safeFilePrefix = displayName.replace(/[^a-zA-Z0-9_-]+/g, '') || 'App';
      json.scripts['android-build-APK'] = json.scripts['android-build-APK'].replace(
        /Template-\$DATE\.apk/g,
        `${safeFilePrefix}-$DATE.apk`,
      );
    }
    return JSON.stringify(json, null, 2) + '\n';
  });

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

  replaceInFile('src/storage/mmkv.ts', content =>
    content.replace(
      /const DEFAULT_SECURE_KEY = '[^']*';/,
      `const DEFAULT_SECURE_KEY = '${slug || 'app'}-secure-storage-v1';`,
    ),
  );

  replaceInFile('src/navigation/linking.ts', content =>
    content.replace(/prefixes:\s*\[\s*'[^']+:\/\/'/, `prefixes: ['${cleanScheme}://'`),
  );

  replaceInFile('src/firebase/remoteConfigService.ts', content =>
    content.replace(
      /(storeUrlAndroid:\s*'https:\/\/play\.google\.com\/store\/apps\/details\?id=)[^']+'/,
      `$1${bundleId}'`,
    ),
  );

  replaceInFile('remote_config.json', content =>
    content.replace(
      /(https:\/\/play\.google\.com\/store\/apps\/details\?id=)[^"\\]+/g,
      `$1${bundleId}`,
    ),
  );

  replaceInFile('__tests__/remoteConfig.test.ts', content =>
    content.replace(
      /(storeUrlAndroid:\s*'https:\/\/play\.google\.com\/store\/apps\/details\?id=)[^']+'/,
      `$1${bundleId}'`,
    ),
  );

  replaceInFile('src/screens/settings/SettingsScreen.tsx', content =>
    content.replace(/(Application\.applicationId\s*\|\|\s*)'[^']+'/, `$1'${bundleId}'`),
  );

  console.log('\n🎉 Hoàn tất cập nhật cấu hình dự án!');
  console.log('💡 Bước tiếp theo:');
  console.log(
    '   1. Đăng nhập & tự động khởi tạo Firebase (Project + Android/iOS configs + Remote Config):',
  );
  console.log('      firebase login && yarn setup:firebase');
  console.log('   2. (Tùy chọn) Gỡ module không dùng: yarn modules:prune');
  console.log('   3. Chạy: yarn install && cd ios && pod install\n');
}

main().catch((err: unknown) => {
  console.error('❌ Lỗi initProject:', err);
  process.exit(1);
});
