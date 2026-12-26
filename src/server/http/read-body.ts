import { AppError } from "@/platform/errors";
/** Enforce limits while streaming, including requests without Content-Length. */
export async function readBytes(request: Request, max: number) {
  const reader = request.body?.getReader();
  if (!reader)
    throw new AppError("INVALID_REQUEST", "Request body is required.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    length += result.value.byteLength;
    if (length > max) {
      await reader.cancel();
      throw new AppError("TOO_LARGE", "Request is too large.", 413);
    }
    chunks.push(result.value);
  }
  return Buffer.concat(chunks);
}
export async function body(request: Request, max = 1_100_000) {
  const bytes = await readBytes(request, max);
  try {
    return JSON.parse(bytes.toString());
  } catch {
    throw new AppError("INVALID_JSON", "Invalid JSON body.");
  }
}
