#!/usr/bin/env node

/**
 * Feature-Sliced Module Generator for Super App Architecture
 * Usage: yarn gen:feature <FeatureName>
 * Example: yarn gen:feature Wallet
 *
 * Scaffolds:
 *   src/features/<feature>/api/<feature>Api.ts
 *   src/features/<feature>/screens/<Feature>Screen.tsx
 *   src/features/<feature>/screens/<Feature>Screen.styles.ts
 *   src/features/<feature>/index.ts
 * + Auto-wires AppNavigation.tsx, types.ts, linking.ts, and i18n locales.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const toPascalCase = (str: string): string =>
  str
    .replace(/[-_\s]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, c => c.toUpperCase());

const toCamelCase = (str: string): string => {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};

const toKebabCase = (str: string): string =>
  str
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();

const toSnakeCase = (str: string): string =>
  str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '')
    .replace(/[-\s]+/g, '_');

const formatDisplayName = (str: string): string => str.replace(/([A-Z])/g, ' $1').trim();

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');

async function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve =>
    rl.question(query, ans => {
      rl.close();
      resolve(ans.trim());
    }),
  );
}

async function main(): Promise<void> {
  let rawName = process.argv[2];
  if (!rawName) {
    rawName = await askQuestion(
      '👉 Nhập tên Feature domain (vd: Wallet, Booking, Loyalty, Payments): ',
    );
  }
  if (!rawName) {
    console.error('❌ Tên feature không được để trống!');
    process.exit(1);
  }

  const cleanName = rawName.replace(/(Feature|Screen)$/i, '').trim();
  if (!/^[a-zA-Z][a-zA-Z0-9_\-\s]*$/.test(cleanName)) {
    console.error(
      `❌ Tên feature "${rawName}" không hợp lệ! Chỉ dùng chữ cái không dấu, số, gạch ngang/dưới và bắt đầu bằng chữ cái (vd: Wallet).`,
    );
    process.exit(1);
  }
  const pascalName = toPascalCase(cleanName);
  const camelName = toCamelCase(cleanName);
  const kebabName = toKebabCase(cleanName);
  const snakeKey = toSnakeCase(cleanName);
  const displayName = formatDisplayName(pascalName);
  const screenName = `${pascalName}Screen`;

  const featureDir = path.join(ROOT_DIR, 'src', 'features', camelName);
  if (fs.existsSync(featureDir)) {
    console.error(`❌ Feature "${camelName}" đã tồn tại tại: src/features/${camelName}`);
    process.exit(1);
  }

  const apiDir = path.join(featureDir, 'api');
  const screensDir = path.join(featureDir, 'screens');
  fs.mkdirSync(apiDir, { recursive: true });
  fs.mkdirSync(screensDir, { recursive: true });

  console.log(`\n🚀 Đang khởi tạo Feature-Sliced Module: src/features/${camelName}...\n`);

  // 1. API module
  const apiFilePath = path.join(apiDir, `${camelName}Api.ts`);
  const apiContent = `import apiClient from '@/api/apiClient';

export interface ${pascalName}Item {
  id: string;
  title: string;
}

export const ${camelName}Api = {
  getList: async (): Promise<${pascalName}Item[]> => {
    const { data } = await apiClient.get<${pascalName}Item[]>('/${kebabName}');
    return data;
  },
};
`;
  fs.writeFileSync(apiFilePath, apiContent, 'utf8');
  console.log(`  ✅ Tạo API: src/features/${camelName}/api/${camelName}Api.ts`);

  // 2. Screen styles
  const stylesFilePath = path.join(screensDir, `${screenName}.styles.ts`);
  const stylesContent = `import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { Spacing } from '@/theme/Tokens';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flex: 1,
      padding: Spacing.lg,
      justifyContent: 'center',
    },
  });
`;
  fs.writeFileSync(stylesFilePath, stylesContent, 'utf8');
  console.log(`  ✅ Tạo Styles: src/features/${camelName}/screens/${screenName}.styles.ts`);

  // 3. Screen component
  const screenFilePath = path.join(screensDir, `${screenName}.tsx`);
  const screenContent = `import React, { memo, useCallback } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { IconMore } from '@/assets/icon';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s } from '@/theme/Responsive';
import { toast } from '@/components/ui/alert/useAlertStore';
import useRenderLog from '@/hooks/useRenderLog';
import analytics from '@/utils/analytics';
import { createStyles } from './${screenName}.styles';

const ${screenName}: React.FC = () => {
  useRenderLog('${screenName}');
  const styles = useStyles(createStyles);
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const handleAction = useCallback(() => {
    analytics.trackEvent('${snakeKey}_primary_action');
    toast.success('${displayName} module đã sẵn sàng phát triển!');
  }, []);

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root}>
        <AppHeader
          title={t('${snakeKey}.title', { defaultValue: '${displayName}' })}
          subtitle="Feature-Sliced Module"
        />
        <View style={styles.content}>
          <EmptyState
            icon={<IconMore width={s(28)} height={s(28)} fill={theme.primary} />}
            title={t('${snakeKey}.title', { defaultValue: '${displayName}' })}
            description={t('${snakeKey}.description', {
              defaultValue: 'Module độc lập nằm tại src/features/${camelName}. Bắt đầu mở rộng API, screens và components tại đây.',
            })}
            actionLabel="Thử nghiệm"
            onAction={handleAction}
          />
        </View>
      </View>
    </AppScreen>
  );
};

export default memo(${screenName});
`;
  fs.writeFileSync(screenFilePath, screenContent, 'utf8');
  console.log(`  ✅ Tạo Screen: src/features/${camelName}/screens/${screenName}.tsx`);

  // 4. Barrel index.ts
  const indexFilePath = path.join(featureDir, 'index.ts');
  const indexContent = `export { default as ${screenName} } from './screens/${screenName}';
export { ${camelName}Api } from './api/${camelName}Api';
export type { ${pascalName}Item } from './api/${camelName}Api';
`;
  fs.writeFileSync(indexFilePath, indexContent, 'utf8');
  console.log(`  ✅ Tạo Barrel Export: src/features/${camelName}/index.ts`);

  // 5. Wire Navigation + Types + Deep Link
  const navPath = path.join(ROOT_DIR, 'src', 'navigation', 'AppNavigation.tsx');
  if (fs.existsSync(navPath)) {
    let navContent = fs.readFileSync(navPath, 'utf8');
    const importLine = `import { ${screenName} } from '@/features/${camelName}';\n`;
    if (!navContent.includes(importLine)) {
      const coreAnchor = navContent.indexOf("import { LoginScreen } from '@/features/auth';");
      const fallbackAnchor = navContent.indexOf(
        "import HomeScreen from '@/screens/home/HomeScreen';",
      );
      const anchorIdx =
        coreAnchor !== -1
          ? coreAnchor
          : fallbackAnchor !== -1
          ? fallbackAnchor
          : navContent.lastIndexOf('import ');
      const endOfAnchor = navContent.indexOf('\n', anchorIdx);
      navContent =
        navContent.slice(0, endOfAnchor + 1) + importLine + navContent.slice(endOfAnchor + 1);
    }

    const mainStackStart = navContent.indexOf('const MainStack = {');
    const mainStackEnd = mainStackStart !== -1 ? navContent.indexOf('};', mainStackStart) : -1;
    if (mainStackEnd !== -1 && !navContent.includes(`${screenName}: {`)) {
      const routeConfig = `  ${screenName}: {\n    screen: ${screenName},\n    options: { title: '${displayName}', headerShown: false },\n  },\n`;
      navContent = navContent.slice(0, mainStackEnd) + routeConfig + navContent.slice(mainStackEnd);
      fs.writeFileSync(navPath, navContent, 'utf8');
      console.log('  ✅ Đã đăng ký route vào: src/navigation/AppNavigation.tsx');
    }
  }

  const navTypesPath = path.join(ROOT_DIR, 'src', 'navigation', 'types.ts');
  if (fs.existsSync(navTypesPath)) {
    let typesContent = fs.readFileSync(navTypesPath, 'utf8');
    const startIdx = typesContent.indexOf('export type RootStackParamList = {');
    const endIdx = startIdx !== -1 ? typesContent.indexOf('};', startIdx) : -1;
    if (endIdx !== -1 && !typesContent.includes(`${screenName}:`)) {
      typesContent =
        typesContent.slice(0, endIdx) +
        `  ${screenName}: undefined;\n` +
        typesContent.slice(endIdx);
      fs.writeFileSync(navTypesPath, typesContent, 'utf8');
      console.log('  ✅ Đã đăng ký type vào: src/navigation/types.ts');
    }
  }

  const linkingPath = path.join(ROOT_DIR, 'src', 'navigation', 'linking.ts');
  if (fs.existsSync(linkingPath)) {
    let linkingContent = fs.readFileSync(linkingPath, 'utf8');
    const screensIdx = linkingContent.indexOf('screens: {');
    const screensEnd = screensIdx !== -1 ? linkingContent.indexOf('    },', screensIdx) : -1;
    if (screensEnd !== -1 && !linkingContent.includes(`${screenName}:`)) {
      linkingContent =
        linkingContent.slice(0, screensEnd) +
        `      ${screenName}: '${kebabName}',\n` +
        linkingContent.slice(screensEnd);
      fs.writeFileSync(linkingPath, linkingContent, 'utf8');
      console.log(`  ✅ Đã thêm Deep Link: template://${kebabName}`);
    }
  }

  // 6. i18n
  for (const [lang, desc] of [
    ['vi.json', `Module ${displayName} theo kiến trúc Feature-Sliced.`],
    ['en.json', `${displayName} module following Feature-Sliced architecture.`],
  ] as const) {
    const localePath = path.join(ROOT_DIR, 'src', 'i18n', 'locales', lang);
    if (!fs.existsSync(localePath)) continue;
    const json = JSON.parse(fs.readFileSync(localePath, 'utf8')) as Record<string, unknown>;
    if (!json[snakeKey]) {
      json[snakeKey] = { title: displayName, description: desc };
      fs.writeFileSync(localePath, JSON.stringify(json, null, 2) + '\n', 'utf8');
      console.log(`  ✅ Đã thêm bản dịch vào: src/i18n/locales/${lang}`);
    }
  }

  // 7. Prettier format
  try {
    execSync(
      `npx prettier --write "${apiFilePath}" "${screenFilePath}" "${stylesFilePath}" "${indexFilePath}"`,
      { stdio: 'ignore' },
    );
    console.log('  ✨ Đã định dạng mã nguồn chuẩn Prettier');
  } catch {
    // ignore
  }

  console.log(`\n🎉 Hoàn tất tạo Feature-Sliced Module "${camelName}"!`);
  console.log(`💡 Điều hướng: NavigationService.navigate('${screenName}');\n`);
}

main().catch((err: unknown) => {
  console.error('❌ Lỗi genFeature:', err);
  process.exit(1);
});
