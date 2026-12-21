export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  stores: { id: string; name: string; slug: string; role: string; status: string; plan: string }[];
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export async function clientFetch<T>(
  path: string,
  opts: { storeId?: string; method?: string; body?: unknown; formData?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (opts.formData) {
    body = opts.formData;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(`/api${path}`, {
    method: opts.method ?? 'GET',
    headers: {
      ...headers,
      ...(opts.storeId ? { 'x-store-id': opts.storeId } : {}),
    },
    body,
  });
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    try {
      const data = (await res.json()) as { message?: string | string[] };
      if (typeof data.message === 'string') code = data.message;
      else if (Array.isArray(data.message)) code = data.message.join(', ');
    } catch {
      /* non-json error body */
    }
    throw new ApiError(res.status, code);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}
