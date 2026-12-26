export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      `${result.error?.message ?? "Request failed."}${result.error?.requestId ? ` (ref ${result.error.requestId.slice(0, 8)})` : ""}`,
    );
  return result;
}
