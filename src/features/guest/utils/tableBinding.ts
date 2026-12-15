import { guestApi } from '../api/guestApi';
import type { TableResponse } from '@/api/types';

export interface QuickCodeLookupResult {
  exactMatch: TableResponse | null;
  candidates: TableResponse[];
}

/**
 * Looks up tables by full or short code/name via GET /api/tables/search.
 */
export const lookupTablesByCode = async (rawCode: string): Promise<QuickCodeLookupResult> => {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { exactMatch: null, candidates: [] };
  }

  const page = await guestApi.searchTables({
    keyword: normalized,
    page: 0,
    size: 10,
  });

  const exactMatch =
    page.content.find(item => item.code.trim().toUpperCase() === normalized) ??
    (page.content.length === 1 ? page.content[0] : null);

  return {
    exactMatch,
    candidates: page.content,
  };
};
