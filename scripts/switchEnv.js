#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Cross-platform Environment Switcher (macOS / Linux / Windows)
 * Usage: node scripts/switchEnv.js <dev|staging|production>
 *
 * Updates src/env/index.tsx and copies optional Firebase config files if present,
 * without mutating git-tracked Android/iOS native files (use Gradle productFlavors & iOS xcconfig).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const rawEnv = (process.argv[2] || 'dev').toLowerCase();

const ENV_MAP = {
  dev: { file: 'dev.txt', firebaseDirs: ['development'] },
  development: { file: 'dev.txt', firebaseDirs: ['development'] },
  staging: { file: 'staging.txt', firebaseDirs: ['staging', 'development'] },
  prod: { file: 'production.txt', firebaseDirs: ['production'] },
  production: { file: 'production.txt', firebaseDirs: ['production'] },
};

const target = ENV_MAP[rawEnv];
if (!target) {
  console.error(`Invalid environment "${rawEnv}". Use: dev | staging | production`);
  process.exit(1);
}

const sourceEnvFile = path.join(ROOT, 'src', 'env', 'scripts', 'environments', target.file);
const destEnvFile = path.join(ROOT, 'src', 'env', 'index.tsx');

if (!fs.existsSync(sourceEnvFile)) {
  console.error(`Missing environment template: ${sourceEnvFile}`);
  process.exit(1);
}

fs.copyFileSync(sourceEnvFile, destEnvFile);
console.log(`Switched JS env -> ${rawEnv} (${path.relative(ROOT, destEnvFile)})`);

// Copy Firebase config if real (gitignored) files exist in src/env/config/<env>/
const firebaseTargets = [
  {
    fileName: 'google-services.json',
    dest: path.join(ROOT, 'android', 'app', 'google-services.json'),
  },
  {
    fileName: 'GoogleService-Info.plist',
    dest: path.join(ROOT, 'ios', 'GoogleService-Info.plist'),
  },
];

for (const item of firebaseTargets) {
  const matchedSrc = target.firebaseDirs
    .map(dir => path.join(ROOT, 'src', 'env', 'config', dir, item.fileName))
    .find(candidate => fs.existsSync(candidate));

  if (matchedSrc) {
    fs.copyFileSync(matchedSrc, item.dest);
    console.log(
      `Synced Firebase config -> ${path.relative(ROOT, item.dest)} (from ${path.relative(
        ROOT,
        matchedSrc,
      )})`,
    );
  } else if (!fs.existsSync(item.dest)) {
    console.log(
      `[Info] Chưa có ${path.relative(
        ROOT,
        item.dest,
      )} — copy file thật từ Firebase Console (xem mẫu ${path.relative(ROOT, item.dest)}.example).`,
    );
  }
}
