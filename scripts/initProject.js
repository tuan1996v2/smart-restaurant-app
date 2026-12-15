#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Project Bootstrap CLI — Đổi tên dự án, Bundle ID, Application ID & URL Scheme khi khởi tạo từ template.
 * Usage:
 *   yarn init:project
 *   yarn init:project --name="MySuperApp" --bundleId="com.company.mysuperapp" --scheme="mysuperapp"
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT = path.resolve(__dirname, '..');

const getArg = flag => {
  const found = process.argv.find(a => a.startsWith(`${flag}=`));
  return found ? found.slice(flag.length + 1).trim() : '';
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
  if (!fs.existsSync(fullPath)) return;
  const original = fs.readFileSync(fullPath, 'utf8');
  const next = replacer(original);
  if (next !== original) {
    fs.writeFileSync(fullPath, next, 'utf8');
    console.log(`  ✅ Updated: ${relPath}`);
  }
};

async function main() {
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
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const cleanScheme = (scheme || slug.replace(/-/g, '')).toLowerCase();

  console.log(`\n🚀 Đang khởi tạo dự án "${displayName}" (${bundleId})...\n`);

  replaceInFile('package.json', content => {
    const json = JSON.parse(content);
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
    const json = JSON.parse(content);
    json.displayName = displayName;
    return JSON.stringify(json, null, 2) + '\n';
  });

  replaceInFile('android/app/build.gradle', content =>
    content
      .replace(/applicationId "[^"]+"/, `applicationId "${bundleId}"`)
      .replace(
        /resValue "string", "app_name", "Template Dev"/,
        `resValue "string", "app_name", "${displayName} Dev"`,
      )
      .replace(
        /resValue "string", "app_name", "Template Staging"/,
        `resValue "string", "app_name", "${displayName} Staging"`,
      )
      .replace(
        /resValue "string", "app_name", "Template"/,
        `resValue "string", "app_name", "${displayName}"`,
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
    content.replace(/template:\/\//g, `${cleanScheme}://`),
  );

  console.log('\n🎉 Hoàn tất cập nhật cấu hình dự án!');
  console.log('💡 Bước tiếp theo:');
  console.log(
    '   1. Copy google-services.json & GoogleService-Info.plist thật từ Firebase vào src/env/config/',
  );
  console.log('   2. (Tùy chọn) Gỡ module không dùng: yarn modules:prune');
  console.log('   3. Chạy: yarn install && cd ios && pod install\n');
}

main().catch(err => {
  console.error('❌ Lỗi initProject:', err);
  process.exit(1);
});
