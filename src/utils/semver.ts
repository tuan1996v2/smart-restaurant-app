const parseSemverParts = (version: string): [number, number, number] => {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0] || '';
  const segments = cleaned.split('.');
  const major = Number.parseInt(segments[0] ?? '0', 10);
  const minor = Number.parseInt(segments[1] ?? '0', 10);
  const patch = Number.parseInt(segments[2] ?? '0', 10);

  return [
    Number.isNaN(major) ? 0 : major,
    Number.isNaN(minor) ? 0 : minor,
    Number.isNaN(patch) ? 0 : patch,
  ];
};

/**
 * So sánh 2 chuỗi phiên bản Semver (ví dụ: "1.0.0" vs "1.2.0").
 * Trả về: -1 nếu current < target, 0 nếu bằng nhau, 1 nếu current > target.
 */
export const compareSemver = (current: string, target: string): number => {
  const [cMajor, cMinor, cPatch] = parseSemverParts(current);
  const [tMajor, tMinor, tPatch] = parseSemverParts(target);

  if (cMajor !== tMajor) return cMajor < tMajor ? -1 : 1;
  if (cMinor !== tMinor) return cMinor < tMinor ? -1 : 1;
  if (cPatch !== tPatch) return cPatch < tPatch ? -1 : 1;
  return 0;
};

/**
 * Trả về `true` nếu phiên bản ứng dụng hiện tại thấp hơn phiên bản tối thiểu bắt buộc.
 */
export const isVersionOutdated = (
  currentVersion: string | undefined,
  minRequiredVersion: string | undefined,
): boolean => {
  const cur = currentVersion?.trim() ?? '';
  const min = minRequiredVersion?.trim() ?? '';
  if (!cur || !min) {
    return false;
  }
  return compareSemver(cur, min) < 0;
};
