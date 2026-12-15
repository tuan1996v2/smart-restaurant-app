#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * App Store & Google Play Compliance Runner
 * Tự động kiểm tra/clone repo https://github.com/mjmirza/app-store-compliance nếu máy chưa có,
 * sau đó chạy pre-submission guard, deadline checker hoặc cài đặt hook/skill cho AI tools.
 *
 * Usage:
 *   node scripts/complianceCheck.js               # Auto-clone nếu thiếu & quét project
 *   node scripts/complianceCheck.js --update      # Pull rule pack mới nhất & quét lại
 *   node scripts/complianceCheck.js --deadlines   # Xem chi tiết Regulatory Deadlines
 *   node scripts/complianceCheck.js --readiness   # Tạo .app-review-readiness.json từ template
 *   node scripts/complianceCheck.js --install-ai  # Cài guard + skill vào các AI coding tools (--tool all)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const REPO_URL = 'https://github.com/mjmirza/app-store-compliance.git';
const PLAYBOOK_DIR = process.env.APP_STORE_COMPLIANCE_DIR
  ? path.resolve(process.env.APP_STORE_COMPLIANCE_DIR)
  : path.join(os.homedir(), 'repositories', 'app-store-compliance');

const args = process.argv.slice(2);
const shouldUpdate = args.includes('--update');
const showDeadlines = args.includes('--deadlines');
const initReadiness = args.includes('--readiness');
const installAi = args.includes('--install-ai');

const run = (cmd, cmdArgs, options = {}) => {
  const result = spawnSync(cmd, cmdArgs, {
    stdio: 'inherit',
    ...options,
  });
  if (result.error) {
    throw result.error;
  }
  return result.status ?? 0;
};

const ensurePlaybookRepo = () => {
  const guardPath = path.join(PLAYBOOK_DIR, 'agent-os', 'hooks', 'app-store-compliance-guard.sh');

  if (!fs.existsSync(guardPath)) {
    console.log(`\n📦 Chưa tìm thấy app-store-compliance tại: ${PLAYBOOK_DIR}`);
    console.log(`⬇️  Đang tự động clone từ ${REPO_URL}...\n`);

    fs.mkdirSync(path.dirname(PLAYBOOK_DIR), { recursive: true });
    const cloneStatus = run('git', ['clone', '--depth', '1', REPO_URL, PLAYBOOK_DIR]);
    if (cloneStatus !== 0 || !fs.existsSync(guardPath)) {
      console.error('\n❌ Không thể clone app-store-compliance. Kiểm tra git và kết nối mạng.');
      process.exit(cloneStatus || 1);
    }
    console.log(`\n✅ Đã clone xong tại: ${PLAYBOOK_DIR}\n`);
    return;
  }

  if (shouldUpdate) {
    console.log(`\n🔄 Đang cập nhật rule pack tại: ${PLAYBOOK_DIR}...\n`);
    const pullStatus = run('git', ['-C', PLAYBOOK_DIR, 'pull', '--ff-only']);
    if (pullStatus !== 0) {
      console.warn('\n⚠️  Không pull được rule pack mới, tiếp tục dùng bản hiện tại.\n');
    }
  }
};

function main() {
  ensurePlaybookRepo();

  if (installAi) {
    const installScript = path.join(PLAYBOOK_DIR, 'scripts', 'install.sh');
    console.log('🤖 Đang cài đặt App Store Compliance hook & skill cho các AI coding tools...\n');
    const status = run('bash', [installScript, '--tool', 'all']);
    process.exit(status);
  }

  if (initReadiness) {
    const srcTemplate = path.join(PLAYBOOK_DIR, 'templates', 'app-review-readiness.json');
    const destReadiness = path.join(ROOT, '.app-review-readiness.json');
    if (fs.existsSync(destReadiness)) {
      console.log(`ℹ️  File đã tồn tại: ${destReadiness}`);
    } else if (fs.existsSync(srcTemplate)) {
      fs.copyFileSync(srcTemplate, destReadiness);
      console.log(`✅ Đã tạo ${destReadiness} từ template của playbook.`);
    } else {
      console.error(`❌ Không tìm thấy template tại ${srcTemplate}`);
      process.exit(1);
    }
    process.exit(0);
  }

  if (showDeadlines) {
    const deadlineScript = path.join(PLAYBOOK_DIR, 'scripts', 'deadline-checker.py');
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    const status = run(pythonCmd, [deadlineScript]);
    process.exit(status);
  }

  const guardScript = path.join(PLAYBOOK_DIR, 'agent-os', 'hooks', 'app-store-compliance-guard.sh');
  console.log(`🛡️  Đang quét App Store & Google Play Compliance cho: ${ROOT}\n`);
  const status = run('bash', [guardScript, ROOT]);

  if (status === 2) {
    console.error(
      '\n⛔ Phát hiện lỗi CRITICAL có nguy cơ bị Store từ chối. Xem hướng dẫn fix ở trên.',
    );
  }
  process.exit(status);
}

try {
  main();
} catch (err) {
  console.error(`\n❌ Lỗi chạy compliance check: ${err.message}`);
  if (process.platform === 'win32') {
    console.error('💡 Trên Windows, hãy chạy lệnh này trong Git Bash hoặc WSL có cài git & bash.');
  }
  process.exit(1);
}
