/**
 * Định dạng tiền tệ (mặc định VND, hỗ trợ đa loại tiền).
 */
export const formatCurrency = (
  amount: number,
  options?: { currency?: string; locale?: string; showSymbol?: boolean },
): string => {
  if (!Number.isFinite(amount)) return '0';
  const currency = options?.currency ?? 'VND';
  const locale = options?.locale ?? 'vi-VN';
  const showSymbol = options?.showSymbol ?? true;

  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: currency === 'VND' ? 0 : 2,
  }).format(amount);

  if (!showSymbol) return formatted;
  return currency === 'VND' ? `${formatted} ₫` : `${formatted} ${currency}`;
};

/**
 * Định dạng số có dấu phân cách hàng nghìn.
 */
export const formatNumber = (value: number, locale = 'vi-VN'): string => {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat(locale).format(value);
};

/**
 * Định dạng ngày/giờ gọn nhẹ (không phụ thuộc moment/dayjs).
 */
export const formatDate = (
  input: Date | number | string,
  pattern: 'DD/MM/YYYY' | 'DD/MM/YYYY HH:mm' | 'YYYY-MM-DD' = 'DD/MM/YYYY',
): string => {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';

  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');

  if (pattern === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  if (pattern === 'DD/MM/YYYY HH:mm') return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  return `${dd}/${mm}/${yyyy}`;
};

/**
 * Định dạng thời gian tương đối (ví dụ: "Vừa xong", "5 phút trước", "2 giờ trước").
 */
export const formatRelativeTime = (input: Date | number | string, now = Date.now()): string => {
  const ts = input instanceof Date ? input.getTime() : new Date(input).getTime();
  if (Number.isNaN(ts)) return '';

  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return formatDate(ts, 'DD/MM/YYYY');
};

/**
 * Ẩn một phần số điện thoại (ví dụ: "0912345678" -> "091***5678").
 */
export const maskPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)}***${digits.slice(-4)}`;
};
