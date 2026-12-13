export interface PageParams {
  page: number;
  limit: number;
  offset: number;
}

export function parsePage(page?: string, limit?: string, maxLimit = 100): PageParams {
  const p = Math.max(1, parseInt(page ?? '1', 10) || 1);
  const l = Math.min(maxLimit, Math.max(1, parseInt(limit ?? '20', 10) || 20));
  return { page: p, limit: l, offset: (p - 1) * l };
}

export function pageMeta(total: number, params: PageParams) {
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}
