import React, { memo, useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OTPInput } from '@/components/ui/OTP/input';
import { REGEXP_ONLY_DIGITS } from '@/components/ui/OTP/regexp';
import Countdown from '@/components/ui/countdown/Countdown';
import AppText from '@/components/ui/appText/AppText';
import AppTag from '@/components/ui/appTag/AppTag';
import { useStyles } from '@/theme/useStyles';
import { createOtpCodeFieldStyles } from './OtpCodeField.styles';

interface OtpCodeFieldProps {
  value: string;
  onChange: (code: string) => void;
  countdownKey: number;
  canResend: boolean;
  onCountdownFinish: () => void;
  onResendOtp: () => void;
  helperText?: string;
}

const OtpCodeField: React.FC<OtpCodeFieldProps> = ({
  value,
  onChange,
  countdownKey,
  canResend,
  onCountdownFinish,
  onResendOtp,
  helperText,
}) => {
  const { t } = useTranslation();
  const styles = useStyles(createOtpCodeFieldStyles);

  const handleChange = useCallback(
    (code: string) => {
      onChange(code);
    },
    [onChange],
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <AppText variant="label" color="secondary">
          {t('auth.otp_label')}
        </AppText>
        {__DEV__ ? (
          <AppTag
            label={t('auth.otp_dev_hint')}
            tone="primary"
            variant="soft"
            size="sm"
            onPress={() => onChange('123456')}
          />
        ) : null}
      </View>

      <OTPInput
        value={value}
        onChange={handleChange}
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        keyboardType="number-pad"
        render={({ slots }) => (
          <View style={styles.slotsRow}>
            {slots.map((slot, index) => (
              <Pressable
                key={index}
                onPress={slot.focus}
                style={[
                  styles.slot,
                  slot.char !== null && styles.slotFilled,
                  slot.isActive && styles.slotActive,
                ]}>
                {slot.char !== null ? (
                  <Text style={styles.slotText}>{slot.char}</Text>
                ) : slot.hasFakeCaret ? (
                  <View style={styles.caret} />
                ) : null}
              </Pressable>
            ))}
          </View>
        )}
      />

      <View style={styles.footerRow}>
        {helperText ? (
          <AppText variant="caption" color="secondary">
            {helperText}
          </AppText>
        ) : (
          <View />
        )}

        {canResend ? (
          <AppTag
            label={t('auth.otp_resend')}
            tone="primary"
            variant="soft"
            size="sm"
            onPress={onResendOtp}
          />
        ) : (
          <View style={styles.countdownRow}>
            <Countdown
              key={countdownKey}
              initialSeconds={60}
              prefix={`${t('auth.otp_resend_in')} `}
              onFinished={onCountdownFinish}
              textStyle={styles.countdownText}
            />
          </View>
        )}
      </View>
    </View>
  );
};

export default memo(OtpCodeField);
