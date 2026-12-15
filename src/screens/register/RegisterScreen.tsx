import React from 'react';
import { ScrollView } from 'react-native';
import { useForm, Controller, ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import { createStyles } from './RegisterScreen.styles';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppButton from '@/components/ui/appButton/AppButton';
import { useStyles } from '@/theme/useStyles';
import { RegisterFormValues, registerSchema } from './validate';

export default function RegisterScreen() {
  const styles = useStyles(createStyles);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (data: RegisterFormValues) => {
    if (__DEV__) {
      console.log('Dữ liệu hợp lệ chuẩn sàng để gọi API:', data);
    }
  };

  return (
    <AppScreen>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Controller
          control={control}
          name="fullName"
          render={({
            field: { onChange, onBlur, value },
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'fullName'>;
          }) => (
            <AppTextInput
              label="Họ và tên"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.fullName?.message}
              placeholder="Nhập họ và tên"
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({
            field: { onChange, onBlur, value },
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'email'>;
          }) => (
            <AppTextInput
              label="Email"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email?.message}
              placeholder="example@gmail.com"
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({
            field: { onChange, onBlur, value },
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'phone'>;
          }) => (
            <AppTextInput
              label="Số điện thoại"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="number-pad"
              maxLength={10}
              error={errors.phone?.message}
              placeholder="0912345678"
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({
            field: { onChange, onBlur, value },
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'password'>;
          }) => (
            <AppTextInput
              label="Mật khẩu"
              required
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              placeholder="Nhập mật khẩu"
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({
            field: { onChange, onBlur, value },
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'confirmPassword'>;
          }) => (
            <AppTextInput
              label="Xác nhận mật khẩu"
              required
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
              placeholder="Nhập lại mật khẩu"
            />
          )}
        />

        <AppButton style={styles.btnSubmit} onPress={handleSubmit(onSubmit)}>
          Đăng Ký Tài Khoản
        </AppButton>
      </ScrollView>
    </AppScreen>
  );
}
