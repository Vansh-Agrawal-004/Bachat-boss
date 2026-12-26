export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public retryAfterSeconds: number | null,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  if (typeof window !== "undefined" && window.location.pathname === "/demo") {
    const { playgroundApi } = await import("@/platform/playground/client");
    return playgroundApi<T>(path, method, data);
  }
  const response = await fetch(`/api/${path}`, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok)
    throw new ApiError(
      `${result.error?.message ?? "Request failed."}${result.error?.requestId ? ` (ref ${result.error.requestId.slice(0, 8)})` : ""}`,
      result.error?.code ?? "REQUEST_FAILED",
      response.status,
      Number.isFinite(result.error?.retryAfterSeconds)
        ? result.error.retryAfterSeconds
        : response.headers.has("Retry-After") &&
            Number.isFinite(Number(response.headers.get("Retry-After")))
          ? Number(response.headers.get("Retry-After"))
          : null,
    );
  return result;
}
