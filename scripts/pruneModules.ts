#!/usr/bin/env node

/**
 * Modular Feature Prune CLI
 * Giữ 100% tính năng showcase khi clone template, nhưng cho phép gỡ sạch bất kỳ module nặng nào
 * chỉ bằng 1 lệnh khi khởi tạo dự án thật.
 *
 * Usage:
 *   yarn modules:list
 *   yarn modules:prune --remove=camera,qr-scan
 *   yarn modules:prune --core-only
 *   yarn modules:prune --remove=camera --dry-run
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

interface ModuleEntry {
  name: string;
  dirs: string[];
  packages: string[];
  androidPermissions: string[];
  i18nKeys: string[];
}

interface ModulesManifest {
  modules: Record<string, ModuleEntry>;
  markerFiles: string[];
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const MANIFEST_PATH = path.join(SCRIPT_DIR, 'modules.manifest.json');
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as ModulesManifest;

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const isListOnly = args.includes('--list');
const isCoreOnly = args.includes('--core-only');
const removeArg = args.find(a => a.startsWith('--remove='));

const isModuleInstalled = (mod: ModuleEntry): boolean =>
  mod.dirs.some(dir => fs.existsSync(path.join(ROOT, dir)));

const printModuleTable = (): void => {
  console.log('\n📦 Optional Feature Modules:\n');
  for (const [id, mod] of Object.entries(manifest.modules)) {
    const status = isModuleInstalled(mod) ? 'INSTALLED' : 'REMOVED  ';
    const pkgCount = mod.packages.length;
    console.log(`  [${status}] ${id.padEnd(20)} (${pkgCount} pkgs) — ${mod.name}`);
  }
  console.log(
    '\n💡 Dùng: yarn modules:prune --remove=camera,qr-scan [--dry-run] hoặc --core-only\n',
  );
};

const stripMarkerBlock = (content: string, moduleId: string): string => {
  const escapedId = moduleId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lineCommentRegex = new RegExp(
    `[ \\t]*// @module:${escapedId}:start[\\s\\S]*?// @module:${escapedId}:end\\r?\\n?`,
    'g',
  );
  const jsxCommentRegex = new RegExp(
    `[ \\t]*\\{/\\* @module:${escapedId}:start \\*/\\}[\\s\\S]*?\\{/\\* @module:${escapedId}:end \\*/\\}\\r?\\n?`,
    'g',
  );
  return content.replace(lineCommentRegex, '').replace(jsxCommentRegex, '');
};

const askQuestion = (query: string): Promise<string> => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve =>
    rl.question(query, answer => {
      rl.close();
      resolve(answer.trim());
    }),
  );
};

async function main(): Promise<void> {
  if (isListOnly) {
    printModuleTable();
    return;
  }

  let toRemove: string[] = [];
  if (isCoreOnly) {
    toRemove = Object.keys(manifest.modules).filter(id => isModuleInstalled(manifest.modules[id]));
  } else if (removeArg) {
    toRemove = removeArg
      .replace('--remove=', '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  } else {
    printModuleTable();
    const input = await askQuestion(
      '👉 Nhập danh sách module muốn gỡ (cách nhau bằng dấu phẩy, vd: camera,qr-scan hoặc all): ',
    );
    if (!input) {
      console.log('Đã hủy — không có thay đổi nào.');
      return;
    }
    toRemove =
      input.toLowerCase() === 'all'
        ? Object.keys(manifest.modules)
        : input
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
  }

  const invalid = toRemove.filter(id => !manifest.modules[id]);
  if (invalid.length > 0) {
    console.error(`❌ Module không hợp lệ: ${invalid.join(', ')}`);
    printModuleTable();
    process.exit(1);
  }

  if (toRemove.length === 0) {
    console.log('✅ Không có module nào cần gỡ.');
    return;
  }

  const remainingIds = Object.keys(manifest.modules).filter(
    id => !toRemove.includes(id) && isModuleInstalled(manifest.modules[id]),
  );
  const packagesNeededByRemaining = new Set(
    remainingIds.flatMap(id => manifest.modules[id].packages),
  );

  const dirsToDelete = new Set<string>();
  const pkgsToRemove = new Set<string>();
  const androidPermsToRemove = new Set<string>();
  const i18nKeysToRemove = new Set<string>();

  for (const id of toRemove) {
    const mod = manifest.modules[id];
    mod.dirs.forEach(d => dirsToDelete.add(d));
    mod.packages.forEach(p => {
      if (!packagesNeededByRemaining.has(p)) pkgsToRemove.add(p);
    });
    mod.androidPermissions.forEach(perm => androidPermsToRemove.add(perm));
    mod.i18nKeys.forEach(key => i18nKeysToRemove.add(key));
  }

  console.log(`\n🧹 ${isDryRun ? '[DRY RUN] ' : ''}Đang gỡ các module: ${toRemove.join(', ')}\n`);

  // 1. Xóa thư mục code của module
  for (const dir of dirsToDelete) {
    const fullPath = path.join(ROOT, dir);
    if (fs.existsSync(fullPath)) {
      console.log(`  - Remove dir: ${dir}`);
      if (!isDryRun) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      }
    }
  }

  // 2. Gỡ các block marker trong navigation/linking/types
  for (const relFile of manifest.markerFiles) {
    const fullPath = path.join(ROOT, relFile);
    if (!fs.existsSync(fullPath)) continue;
    let content = fs.readFileSync(fullPath, 'utf8');
    const original = content;
    for (const id of toRemove) {
      content = stripMarkerBlock(content, id);
    }
    if (content !== original) {
      console.log(`  - Clean markers in: ${relFile}`);
      if (!isDryRun) {
        fs.writeFileSync(fullPath, content, 'utf8');
      }
    }
  }

  // 3. Xóa npm dependencies thừa khỏi package.json
  if (pkgsToRemove.size > 0) {
    const pkgPath = path.join(ROOT, 'package.json');
    const pkgJson = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    let removedAny = false;
    for (const pkg of pkgsToRemove) {
      if (pkgJson.dependencies && pkgJson.dependencies[pkg]) {
        console.log(`  - Remove dependency: ${pkg}`);
        delete pkgJson.dependencies[pkg];
        removedAny = true;
      }
    }
    if (removedAny && !isDryRun) {
      fs.writeFileSync(pkgPath, JSON.stringify(pkgJson, null, 2) + '\n', 'utf8');
    }
  }

  // 4. Gỡ Android permissions thừa
  if (androidPermsToRemove.size > 0) {
    const manifestXmlPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
    if (fs.existsSync(manifestXmlPath)) {
      let xml = fs.readFileSync(manifestXmlPath, 'utf8');
      const original = xml;
      for (const perm of androidPermsToRemove) {
        const permRegex = new RegExp(`^[ \\t]*<uses-permission[^>]*${perm}[^>]*/>\\r?\\n?`, 'gm');
        xml = xml.replace(permRegex, '');
      }
      if (xml !== original) {
        console.log('  - Clean AndroidManifest.xml permissions');
        if (!isDryRun) {
          fs.writeFileSync(manifestXmlPath, xml, 'utf8');
        }
      }
    }
  }

  // 5. Dọn i18n keys thừa
  if (i18nKeysToRemove.size > 0) {
    for (const lang of ['vi.json', 'en.json']) {
      const localePath = path.join(ROOT, 'src', 'i18n', 'locales', lang);
      if (!fs.existsSync(localePath)) continue;
      const json = JSON.parse(fs.readFileSync(localePath, 'utf8')) as Record<string, unknown>;
      let changed = false;
      for (const key of i18nKeysToRemove) {
        if (key in json) {
          delete json[key];
          changed = true;
        }
      }
      if (changed) {
        console.log(`  - Clean i18n keys in: src/i18n/locales/${lang}`);
        if (!isDryRun) {
          fs.writeFileSync(localePath, JSON.stringify(json, null, 2) + '\n', 'utf8');
        }
      }
    }
  }

  console.log(`\n✅ ${isDryRun ? '[DRY RUN] Hoàn tất kiểm thử!' : 'Hoàn tất gỡ module!'}`);
  if (!isDryRun && pkgsToRemove.size > 0) {
    console.log('👉 Chạy tiếp: yarn install && cd ios && pod install');
  }
  console.log('👉 Chạy `yarn typecheck` để xác nhận toàn bộ source compile sạch 0 lỗi.\n');
}

main().catch((err: unknown) => {
  console.error('❌ Lỗi pruneModules:', err);
  process.exit(1);
});
