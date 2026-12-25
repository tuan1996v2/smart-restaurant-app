import { useMemo } from 'react';
import { PixelRatio, Dimensions, useWindowDimensions } from 'react-native';

// iPhone 14 chuẩn (390x844); giới hạn trần scale để giao diện Tablet không bị phóng to quá cỡ
const DESIGN_WIDTH = 390;
const DESIGN_HEIGHT = 844;
const MAX_SCALE_WIDTH = 520;
const MAX_SCALE_HEIGHT = 1000;

const getCurrentWindow = () => Dimensions.get('window');

const scaleWidth = (size: number, width: number) =>
  PixelRatio.roundToNearestPixel((Math.min(width, MAX_SCALE_WIDTH) / DESIGN_WIDTH) * size);

const scaleHeight = (size: number, height: number) =>
  PixelRatio.roundToNearestPixel((Math.min(height, MAX_SCALE_HEIGHT) / DESIGN_HEIGHT) * size);

const moderateScale = (size: number, width: number, factor = 0.5) =>
  size + (scaleWidth(size, width) - size) * factor;

/**
 * Scale theo chiều ngang (Width)
 * Dùng cho: width, paddingHorizontal, marginHorizontal, borderRadius...
 */
export const s = (size: number) => scaleWidth(size, getCurrentWindow().width);

/**
 * Scale theo chiều dọc (Height)
 * Dùng cho: height, paddingTop, marginBottom...
 */
export const vs = (size: number) => scaleHeight(size, getCurrentWindow().height);

/**
 * Moderate Scale
 * Giúp kích thước/font không bị quá to trên màn hình lớn hoặc quá nhỏ trên màn hình bé.
 */
export const ms = (size: number, factor = 0.5) =>
  moderateScale(size, getCurrentWindow().width, factor);

/**
 * Scale cho Font chữ.
 * Lưu ý: React Native <Text> mặc định đã tự nhân với system fontScale (allowFontScaling={true}),
 * nên KHÔNG nhân thêm PixelRatio.getFontScale() để tránh double-scaling gây vỡ layout.
 */
export const fs = (size: number) => PixelRatio.roundToNearestPixel(ms(size));

/**
 * Hook reactive theo kích thước cửa sổ thực tế — dùng cho màn hình hỗ trợ xoay ngang,
 * Tablet, iPad Split View hoặc điện thoại gập (foldable).
 */
export const useResponsive = () => {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isLandscape = width > height;
    const isTablet = Math.min(width, height) >= 600 || (width >= 720 && height >= 560);
    const isTabletPortrait = isTablet && !isLandscape;
    const isTabletLandscape = isTablet && isLandscape;
    const sw = (size: number) => scaleWidth(size, width);
    const sh = (size: number) => scaleHeight(size, height);
    const sm = (size: number, factor = 0.5) => moderateScale(size, width, factor);
    const sf = (size: number) => PixelRatio.roundToNearestPixel(sm(size));

    return {
      width,
      height,
      isLandscape,
      isTablet,
      isTabletPortrait,
      isTabletLandscape,
      s: sw,
      vs: sh,
      ms: sm,
      fs: sf,
    };
  }, [width, height]);
};
