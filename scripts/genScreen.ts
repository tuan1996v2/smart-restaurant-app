#!/usr/bin/env node

/**
 * Scaffolding Screen Generator for Smart Restaurant App
 * Usage: yarn gen:screen <ScreenName>
 * Example: yarn gen:screen OrderDetail
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Helpers for string case conversion
const toPascalCase = (str: string): string =>
  str
    .replace(/[-_\s]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, c => c.toUpperCase());

const toCamelCase = (str: string): string => {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};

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
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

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
    rawName = await askQuestion('👉 Nhập tên màn hình (vd: OrderDetail, UserProfile, Voucher): ');
  }

  if (!rawName) {
    console.error('❌ Tên màn hình không được để trống!');
    process.exit(1);
  }

  // Normalize: Strip trailing 'Screen' if user provided it
  const cleanName = rawName.replace(/Screen$/i, '').trim();
  if (!/^[a-zA-Z][a-zA-Z0-9_\-\s]*$/.test(cleanName)) {
    console.error(
      `❌ Tên màn hình "${rawName}" không hợp lệ! Chỉ dùng chữ cái không dấu, số, gạch ngang/dưới và bắt đầu bằng chữ cái (vd: OrderDetail).`,
    );
    process.exit(1);
  }
  const pascalName = toPascalCase(cleanName);
  const screenName = `${pascalName}Screen`;
  const folderName = toCamelCase(cleanName);
  const snakeKey = toSnakeCase(cleanName);
  const displayName = formatDisplayName(pascalName);

  console.log(`\n🚀 Đang khởi tạo màn hình mới: ${screenName}...`);

  const screenDir = path.join(ROOT_DIR, 'src', 'screens', folderName);
  const screenFilePath = path.join(screenDir, `${screenName}.tsx`);
  const stylesFilePath = path.join(screenDir, `${screenName}.styles.ts`);

  if (fs.existsSync(screenFilePath)) {
    console.error(`❌ Màn hình ${screenName} đã tồn tại tại: ${screenFilePath}`);
    process.exit(1);
  }

  if (!fs.existsSync(screenDir)) {
    fs.mkdirSync(screenDir, { recursive: true });
  }

  // 1. Tạo file Styles (chuẩn Design System Tokens + AppTheme)
  const stylesContent = `import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { Radius, Shadows, Spacing } from '@/theme/Tokens';

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flex: 1,
      padding: Spacing.lg,
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: Radius.lg,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: vs(16),
      ...Shadows.sm,
    },
    title: {
      marginBottom: vs(8),
    },
    actionButton: {
      marginTop: vs(12),
    },
  });
`;

  fs.writeFileSync(stylesFilePath, stylesContent, 'utf8');
  console.log(`  ✅ Đã tạo: src/screens/${folderName}/${screenName}.styles.ts`);

  // 2. Tạo file Component (chuẩn Design System: AppScreen, AppHeader, AppText, AppButton)
  const screenContent = `import React, { memo, useCallback } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import useRenderLog from '@/hooks/useRenderLog';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppHeader from '@/components/ui/appHeader/AppHeader';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import { toast } from '@/components/ui/alert/useAlertStore';
import { createStyles } from './${screenName}.styles';

const ${screenName}: React.FC = () => {
  useRenderLog('${screenName}');
  const styles = useStyles(createStyles);
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const handleAction = useCallback(() => {
    toast.success('Hành động thành công trên ${displayName}!');
  }, []);

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root}>
        <AppHeader title={t('${snakeKey}.title', { defaultValue: '${displayName}' })} />
        <View style={styles.content}>
          <View style={styles.card}>
            <AppText variant="h2" style={styles.title}>
              {t('${snakeKey}.title', { defaultValue: '${displayName}' })}
            </AppText>
            <AppText variant="body" color="secondary">
              {t('${snakeKey}.description', {
                defaultValue: 'Màn hình được sinh tự động theo chuẩn Design System & Best Performance.',
              })}
            </AppText>
          </View>

          <AppButton
            title="Bấm thử nghiệm"
            onPress={handleAction}
            style={styles.actionButton}
          />
        </View>
      </View>
    </AppScreen>
  );
};

export default memo(${screenName});
`;

  fs.writeFileSync(screenFilePath, screenContent, 'utf8');
  console.log(`  ✅ Đã tạo: src/screens/${folderName}/${screenName}.tsx`);

  // 3. Đăng ký vào AppNavigation.tsx (Static API v8)
  const navPath = path.join(ROOT_DIR, 'src', 'navigation', 'AppNavigation.tsx');
  if (fs.existsSync(navPath)) {
    let navContent = fs.readFileSync(navPath, 'utf8');

    const importStatement = `import ${screenName} from '@/screens/${folderName}/${screenName}';\n`;
    if (!navContent.includes(`import ${screenName} `)) {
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
        navContent.slice(0, endOfAnchor + 1) + importStatement + navContent.slice(endOfAnchor + 1);
    }

    const mainStackEndMarker = '};';
    const mainStackStart = navContent.indexOf('const MainStack = {');
    const mainStackEnd =
      mainStackStart !== -1 ? navContent.indexOf(mainStackEndMarker, mainStackStart) : -1;
    if (mainStackEnd !== -1 && !navContent.includes(`${screenName}: {`)) {
      const routeConfig = `  ${screenName}: {\n    screen: ${screenName},\n    options: { title: '${displayName}', headerShown: false },\n  },\n`;
      navContent = navContent.slice(0, mainStackEnd) + routeConfig + navContent.slice(mainStackEnd);
      fs.writeFileSync(navPath, navContent, 'utf8');
      console.log(`  ✅ Đã đăng ký route vào: src/navigation/AppNavigation.tsx`);
    }
  }

  // 3b. Đăng ký type route vào src/navigation/types.ts
  const navTypesPath = path.join(ROOT_DIR, 'src', 'navigation', 'types.ts');
  if (fs.existsSync(navTypesPath)) {
    let typesContent = fs.readFileSync(navTypesPath, 'utf8');
    const endMarker = '};';
    const startIdx = typesContent.indexOf('export type RootStackParamList = {');
    const endIdx = startIdx !== -1 ? typesContent.indexOf(endMarker, startIdx) : -1;
    if (endIdx !== -1 && !typesContent.includes(`${screenName}:`)) {
      typesContent =
        typesContent.slice(0, endIdx) +
        `  ${screenName}: undefined;\n` +
        typesContent.slice(endIdx);
      fs.writeFileSync(navTypesPath, typesContent, 'utf8');
      console.log(`  ✅ Đã đăng ký type vào: src/navigation/types.ts`);
    }
  }

  // 4. Inject key vào vi.json & en.json
  const viPath = path.join(ROOT_DIR, 'src', 'i18n', 'locales', 'vi.json');
  const enPath = path.join(ROOT_DIR, 'src', 'i18n', 'locales', 'en.json');

  const updateLocaleJson = (filePath: string, langTitle: string, langDesc: string): void => {
    if (fs.existsSync(filePath)) {
      try {
        const json = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
        if (!json[snakeKey]) {
          json[snakeKey] = {
            title: langTitle,
            description: langDesc,
          };
          fs.writeFileSync(filePath, JSON.stringify(json, null, 2) + '\n', 'utf8');
          console.log(`  ✅ Đã thêm bản dịch vào: ${path.relative(ROOT_DIR, filePath)}`);
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.warn(`  ⚠️ Không thể cập nhật i18n file ${filePath}: ${msg}`);
      }
    }
  };

  updateLocaleJson(
    viPath,
    displayName,
    'Màn hình được sinh tự động theo chuẩn Design System & Best Performance.',
  );
  updateLocaleJson(
    enPath,
    displayName,
    'Screen automatically generated following Design System & Best Performance guidelines.',
  );

  // 5. Tự động format code theo Prettier chuẩn dự án
  try {
    execSync(`npx prettier --write "${screenFilePath}" "${stylesFilePath}"`, { stdio: 'ignore' });
    console.log('  ✨ Đã tự động định dạng mã nguồn chuẩn Prettier');
  } catch {
    // Bỏ qua nếu prettier không chạy được
  }

  console.log(`\n🎉 Hoàn thành sinh màn hình ${screenName}!`);
  console.log(`💡 Điều hướng tới màn hình:`);
  console.log(`   NavigationService.navigate('${screenName}');\n`);
}

main().catch((err: unknown) => {
  console.error('❌ Lỗi generator:', err);
  process.exit(1);
});
