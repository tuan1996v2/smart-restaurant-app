import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';
import { Typography } from '@/theme/Tokens';

export const createAppTextStyles = (theme: AppTheme) =>
  StyleSheet.create({
    // Variants
    display: Typography.display,
    h1: Typography.h1,
    h2: Typography.h2,
    h3: Typography.h3,
    subtitle: Typography.subtitle,
    body: Typography.body,
    bodySm: Typography.bodySm,
    caption: Typography.caption,
    label: Typography.label,

    // Semantic Colors
    colorPrimary: { color: theme.text },
    colorSecondary: { color: theme.textSecondary },
    colorMuted: { color: theme.textMuted },
    colorAccent: { color: theme.primary },
    colorSuccess: { color: theme.success },
    colorError: { color: theme.error },
    colorWarning: { color: theme.warning },
    colorInfo: { color: theme.info },
    colorInverted: { color: theme.textInverted },

    // Weights
    weightRegular: { fontWeight: '400' },
    weightMedium: { fontWeight: '500' },
    weightSemibold: { fontWeight: '600' },
    weightBold: { fontWeight: '700' },

    // Alignment
    alignLeft: { textAlign: 'left' },
    alignCenter: { textAlign: 'center' },
    alignRight: { textAlign: 'right' },
  });
