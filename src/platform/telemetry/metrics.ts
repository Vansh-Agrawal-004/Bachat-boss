import { metrics } from "@opentelemetry/api";
const meter = metrics.getMeter("bachat-boss");
export const requests = meter.createCounter("bachat.http.requests", {
  description: "Completed application requests",
});
export const requestDuration = meter.createHistogram("bachat.http.duration", {
  unit: "ms",
});
export const providerCalls = meter.createCounter("bachat.ai.calls", {
  description: "Sarvam calls by safe outcome",
});
export const providerDuration = meter.createHistogram("bachat.ai.duration", {
  unit: "ms",
});
