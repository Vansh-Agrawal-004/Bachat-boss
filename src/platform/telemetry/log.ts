import { trace } from "@opentelemetry/api";
export function log(
  event: string,
  data: {
    requestId: string;
    route?: string;
    durationMs?: number;
    status?: number;
    code?: string;
    outcome?: string;
  },
) {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event,
      ...data,
      traceId: trace.getActiveSpan()?.spanContext().traceId,
    }),
  );
}
