export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const RETRIES = 2;

/** Bodies carry client-generated ids, so retrying a network failure cannot create duplicates. */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    let res: Response;
    try {
      res = await fetch(path, {
        method: init?.method ?? "GET",
        headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
        cache: "no-store",
      });
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      continue;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(data.error ?? "HTTP", data.message ?? "خطا", res.status);
    return data as T;
  }
  throw lastError instanceof Error ? new ApiError("NETWORK", "اتصال برقرار نشد", 0) : lastError;
}

export function newId(): string {
  return crypto.randomUUID();
}
