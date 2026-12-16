#!/usr/bin/env node

/**
 * Cross-platform Version & Build Number Bumper (Android + iOS + JS Env + package.json)
 * Thay thế phần tăng version/buildNumber trong build.sh cũ bằng Node.js đa nền tảng.
 *
 * Usage:
 *   yarn version:bump 1.2.0 15
 *   yarn version:bump            (chế độ hỏi đáp tương tác)
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');

const ask = (query: string): Promise<string> => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve =>
    rl.question(query, answer => {
      rl.close();
      resolve(answer.trim());
    }),
  );
};

const findFiles = (dir: string, matcher: (name: string, fullPath: string) => boolean): string[] => {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'Pods' || entry.name === 'build') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(full, matcher));
    } else if (matcher(entry.name, full)) {
      results.push(full);
    }
  }
  return results;
};

async function main(): Promise<void> {
  const pkgPath = path.join(ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version: string };

  let versionName = process.argv[2];
  let buildNumber = process.argv[3];

  if (!versionName) {
    versionName = await ask(`👉 Nhập Version Name mới (hiện tại: ${pkg.version}, vd: 1.1.0): `);
  }
  if (!buildNumber) {
    buildNumber = await ask('👉 Nhập Build Number (số nguyên dương, vd: 2): ');
  }

  if (!/^\d+\.\d+\.\d+$/.test(versionName)) {
    console.error(`❌ Version Name không hợp lệ: "${versionName}". Định dạng chuẩn: x.y.z`);
    process.exit(1);
  }
  if (!/^\d+$/.test(buildNumber) || Number(buildNumber) < 1) {
    console.error(`❌ Build Number phải là số nguyên dương: "${buildNumber}"`);
    process.exit(1);
  }

  console.log(`\n🔖 Đang đồng bộ Version ${versionName} (Build ${buildNumber})...\n`);

  // 1. package.json
  pkg.version = versionName;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  console.log(`  ✅ Updated package.json -> ${versionName}`);

  // 2. Android build.gradle
  const gradlePath = path.join(ROOT, 'android', 'app', 'build.gradle');
  if (fs.existsSync(gradlePath)) {
    let gradle = fs.readFileSync(gradlePath, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`);
    gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
    fs.writeFileSync(gradlePath, gradle, 'utf8');
    console.log(
      `  ✅ Updated android/app/build.gradle -> versionName "${versionName}", versionCode ${buildNumber}`,
    );
  }

  // 3. iOS Info.plist
  const iosDir = path.join(ROOT, 'ios');
  const plists = findFiles(
    iosDir,
    (name, full) => name === 'Info.plist' && !full.includes('Tests'),
  );
  for (const plistPath of plists) {
    const plist = fs.readFileSync(plistPath, 'utf8');
    const updated = plist
      .replace(
        /(<key>CFBundleShortVersionString<\/key>\s*<string>)[^<]*(<\/string>)/,
        `$1${versionName}$2`,
      )
      .replace(/(<key>CFBundleVersion<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${buildNumber}$2`);
    if (updated !== plist) {
      fs.writeFileSync(plistPath, updated, 'utf8');
      console.log(`  ✅ Updated ${path.relative(ROOT, plistPath)}`);
    }
  }

  // 4. iOS project.pbxproj (MARKETING_VERSION & CURRENT_PROJECT_VERSION if present)
  const pbxprojs = findFiles(iosDir, name => name === 'project.pbxproj');
  for (const pbxPath of pbxprojs) {
    const pbx = fs.readFileSync(pbxPath, 'utf8');
    const updated = pbx
      .replace(/(MARKETING_VERSION\s*=\s*)[^;]+;/g, `$1${versionName};`)
      .replace(/(CURRENT_PROJECT_VERSION\s*=\s*)[^;]+;/g, `$1${buildNumber};`);
    if (updated !== pbx) {
      fs.writeFileSync(pbxPath, updated, 'utf8');
      console.log(`  ✅ Updated ${path.relative(ROOT, pbxPath)}`);
    }
  }

  // 5. JS Env templates & active src/env/index.tsx
  const envFiles = [
    path.join(ROOT, 'src', 'env', 'index.tsx'),
    path.join(ROOT, 'src', 'env', 'scripts', 'environments', 'dev.txt'),
    path.join(ROOT, 'src', 'env', 'scripts', 'environments', 'staging.txt'),
    path.join(ROOT, 'src', 'env', 'scripts', 'environments', 'production.txt'),
  ];
  for (const envFile of envFiles) {
    if (!fs.existsSync(envFile)) continue;
    const content = fs.readFileSync(envFile, 'utf8');
    const updated = content.replace(
      /export const BUILD_VERSION = '[^']*';/,
      `export const BUILD_VERSION = '${versionName}';`,
    );
    if (updated !== content) {
      fs.writeFileSync(envFile, updated, 'utf8');
      console.log(`  ✅ Updated ${path.relative(ROOT, envFile)}`);
    }
  }

  console.log(`\n🎉 Đồng bộ thành công phiên bản ${versionName} (${buildNumber})!\n`);
}

main().catch((err: unknown) => {
  console.error('❌ Lỗi bumpVersion:', err);
  process.exit(1);
});
