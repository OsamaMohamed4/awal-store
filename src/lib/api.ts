export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}, public code?: string) { super(message); }
}
/** كل طلبات الواجهة للـ API بتعدي من هنا */
export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    const isForm = init.body instanceof FormData;
    res = await fetch(path, { method: init.method ?? "GET", signal: init.signal, headers: init.body && !isForm ? { "Content-Type": "application/json" } : undefined, body: init.body ? (isForm ? (init.body as FormData) : JSON.stringify(init.body)) : undefined });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("مفيش اتصال بالإنترنت. راجع الشبكة وجرب تاني.", 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error?.message ?? "حصلت مشكلة. جرب تاني.", res.status, json?.error?.fields, json?.error?.code);
  return json.data as T;
}
