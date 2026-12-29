import { trace } from "@opentelemetry/api";
import { requests, requestDuration } from "@/platform/telemetry/metrics";
import { body, readBytes } from "./read-body";
import { assertSameOrigin } from "@/platform/auth/origin";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { context, mode, authClient } from "@/platform/auth/context";
import { AppError, RetryableError } from "@/platform/errors";
import { signInJudge } from "@/platform/auth/judge-sign-in";
import { requestEmailSignIn } from "@/platform/auth/sign-in";
import { log } from "@/platform/telemetry/log";
import { rateLimit } from "@/platform/telemetry/rate-limit";
import { summarize } from "@/modules/money/domain/money";
import { emptyState, categories } from "@/modules/money/domain/types";
import { discover } from "@/modules/insights/domain/discover";
import {
  previewImport,
  commitImport,
} from "@/modules/imports/application/import-service";
import { sampleCsv } from "@/modules/imports/application/sample";
import {
  acceptQuest,
  checkIn,
} from "@/modules/quests/application/quest-service";
import { coach } from "@/modules/coach/application/coach-service";
import { transcribe, synthesize } from "@/integrations/sarvam/client";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const mappingSchema = z.object({
  date: z.string().max(100),
  description: z.string().max(100),
  amount: z.string().max(100),
  direction: z.string().max(100),
  category: z.string().max(100).optional(),
  dateFormat: z.enum(["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"]),
});
async function execute(
  request: NextRequest,
  routeContext: { params: Promise<{ path: string[] }> },
  requestId: string,
) {
  const started = Date.now();
  const { path } = await routeContext.params;
  const route = path.join("/");
  try {
    if (request.method !== "GET")
      assertSameOrigin(
        request.headers.get("origin"),
        request.headers.get("host"),
      );
    if (route === "config" && request.method === "GET")
      return NextResponse.json(
        {
          mode: mode(),
          aiConnected: Boolean(process.env.SARVAM_API_KEY),
          judgeLoginEnabled:
            mode() === "supabase" &&
            Boolean(process.env.JUDGE_LOGIN_EMAIL?.trim()) &&
            process.env.PUBLIC_PLAYGROUND_ONLY !== "1",
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    if (route === "demo-sample" && request.method === "GET")
      return NextResponse.json(
        previewImport(emptyState(), sampleCsv, {
          date: "date",
          description: "description",
          amount: "amount",
          direction: "direction",
          category: "category",
          dateFormat: "YYYY-MM-DD",
        }),
        { headers: { "Cache-Control": "public, max-age=3600" } },
      );
    if (process.env.PUBLIC_PLAYGROUND_ONLY === "1")
      throw new AppError(
        "PLAYGROUND_ONLY",
        "This release is a sample playground. Private accounts are not enabled here.",
        503,
      );
    if (route === "auth/judge" && request.method === "POST") {
      if (mode() !== "supabase")
        throw new AppError(
          "JUDGE_LOGIN_DISABLED",
          "Judge sign-in is not enabled.",
          503,
        );
      const input = z
        .object({
          email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
          password: z.string().min(1).max(1024),
        })
        .parse(await body(request, 5000));
      const client = await authClient();
      return NextResponse.json(
        await signInJudge(client.auth, input.email, input.password),
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (route === "auth/login" && request.method === "POST") {
      const { email } = z
        .object({
          email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
        })
        .parse(await body(request, 1000));
      const client = await authClient();
      const result = await requestEmailSignIn(
        client.auth,
        email,
        assertSameOrigin(
          request.headers.get("origin"),
          request.headers.get("host"),
        ),
      );
      return NextResponse.json(result);
    }
    const ctx = await context(requestId);
    rateLimit(`requests:${ctx.userId}`, 120);
    if (route === "account/data" && request.method === "DELETE") {
      await ctx.repository.clear();
      return NextResponse.json({ deleted: true });
    }
    if (route === "auth/logout" && request.method === "POST") {
      if (!ctx.demo) {
        const { error } = await (
          await authClient()
        ).auth.signOut({ scope: "local" });
        if (error)
          throw new AppError(
            "LOGOUT_UNAVAILABLE",
            "Sign-out could not be completed. Please retry.",
            503,
          );
      }
      return NextResponse.json({ signedOut: true });
    }
    const state = await ctx.repository.read();
    if (
      request.method === "GET" &&
      ["overview", "insights", "account/export"].includes(route)
    ) {
      const summary = summarize(state.transactions);
      const data =
        route === "account/export"
          ? state
          : {
              mode: ctx.judge ? "judge" : ctx.demo ? "demo" : "supabase",
              revision: state.revision,
              summary,
              transactions: state.transactions,
              insights: discover(state.transactions),
              quests: state.quests,
              savings: state.savings,
              rewards: state.rewards,
              xp: state.rewards.reduce((sum, r) => sum + r.xp, 0),
              aiConnected: Boolean(process.env.SARVAM_API_KEY),
            };
      return NextResponse.json(data, {
        headers: {
          "Cache-Control": "private, no-store",
          "X-Request-ID": requestId,
        },
      });
    }
    let data: unknown;
    if (route === "imports/preview" && request.method === "POST") {
      const input = z
        .object({ csv: z.string().max(1_000_000), mapping: mappingSchema })
        .parse(await body(request));
      if ((ctx.demo || ctx.judge) && input.csv !== sampleCsv)
        throw new AppError(
          "SYNTHETIC_ONLY",
          "Sample and judge workspaces accept the sample CSV only. Use your own private account for personal imports.",
        );
      try {
        data = previewImport(state, input.csv, input.mapping);
      } catch (e) {
        if (e instanceof AppError) throw e;
        throw new AppError(
          "INVALID_CSV",
          e instanceof Error ? e.message : "Invalid CSV.",
        );
      }
    } else if (
      path[0] === "imports" &&
      path[2] === "commit" &&
      request.method === "POST"
    ) {
      const input = z
        .object({ includedRows: z.array(z.number().int().min(2)).max(1000) })
        .parse(await body(request, 20_000));
      data = commitImport(state, path[1], input.includedRows);
    } else if (route === "quests" && request.method === "POST") {
      data = acceptQuest(
        state,
        z
          .object({ insightId: z.string().max(400) })
          .parse(await body(request, 2000)).insightId,
      );
    } else if (
      path[0] === "quests" &&
      path[2] === "check-ins" &&
      request.method === "POST"
    ) {
      const input = z
        .object({
          version: z.number().int().positive(),
          action: z.enum(["reviewed", "cancelled", "skipped"]),
          amountPaise: z.number().int().positive().max(100_000_000).optional(),
          period: z.enum(["one_off", "monthly"]).optional(),
          confirmed: z.literal(true),
        })
        .parse(await body(request, 2000));
      data = checkIn(state, path[1], input);
    } else if (
      path[0] === "transactions" &&
      path[2] === "category" &&
      request.method === "PATCH"
    ) {
      const input = z
        .object({ category: z.enum(categories), revision: z.number().int() })
        .parse(await body(request, 1000));
      if (input.revision !== state.revision)
        throw new AppError(
          "CONFLICT",
          "Your data changed. Refresh and retry.",
          409,
        );
      const transaction = state.transactions.find((t) => t.id === path[1]);
      if (!transaction)
        throw new AppError("NOT_FOUND", "Transaction not found.", 404);
      if (input.category === "Refund" && transaction.direction !== "credit")
        throw new AppError("INVALID_CATEGORY", "A refund must be a credit.");
      transaction.category = input.category;
      data = transaction;
    } else if (route === "coach/messages" && request.method === "POST") {
      rateLimit(`ai:${ctx.userId}`, 10);
      const input = z
        .object({
          message: z.string().min(1).max(1000),
          language: z.enum(["en", "hi"]),
          consent: z.literal(true),
        })
        .parse(await body(request, 5000));
      data = await coach(state, input.message, input.language);
    } else if (route === "voice/transcribe" && request.method === "POST") {
      rateLimit(`voice:${ctx.userId}`, 5);
      if (Number(request.headers.get("content-length") ?? 0) > 2_100_000)
        throw new AppError("TOO_LARGE", "Audio must be under 2 MB.", 413);
      const bytes = await readBytes(request, 2_100_000);
      if (bytes.byteLength > 2_100_000)
        throw new AppError("TOO_LARGE", "Audio must be under 2 MB.", 413);
      const form = await new Response(new Uint8Array(bytes), {
        headers: { "Content-Type": request.headers.get("content-type") ?? "" },
      }).formData();
      const file = form.get("file");
      if (
        form.get("consent") !== "true" ||
        !(file instanceof File) ||
        file.size > 2_000_000 ||
        !/^audio\/(webm|ogg|wav|mpeg|mp4)/.test(file.type)
      )
        throw new AppError(
          "INVALID_AUDIO",
          "Confirm consent and provide a supported audio file under 2 MB.",
        );
      return NextResponse.json({ transcript: await transcribe(file) });
    } else if (route === "voice/speak" && request.method === "POST") {
      rateLimit(`voice:${ctx.userId}`, 5);
      const input = z
        .object({
          text: z.string().max(1600),
          language: z.enum(["en", "hi"]),
          consent: z.literal(true),
        })
        .parse(await body(request, 10_000));
      return NextResponse.json({
        audio: await synthesize(input.text, input.language),
      });
    } else throw new AppError("NOT_FOUND", "Endpoint not found.", 404);
    state.audit.push({
      id: crypto.randomUUID(),
      action: route,
      entityId:
        typeof data === "object" && data && "id" in data
          ? String(data.id)
          : "workspace",
      requestId,
      createdAt: new Date().toISOString(),
    });
    await ctx.repository.save(state, state.revision);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Request-ID": requestId,
      },
    });
  } catch (error) {
    const appError =
      error instanceof AppError
        ? error
        : error instanceof z.ZodError
          ? new AppError("VALIDATION", "Check the submitted fields.")
          : new AppError(
              "INTERNAL",
              "Something went wrong. Retry using this request ID.",
              500,
            );
    log("request.failed", {
      requestId,
      code: appError.code,
      status: appError.status,
      durationMs: Date.now() - started,
    });
    return NextResponse.json(
      {
        error: {
          code: appError.code,
          message: appError.message,
          requestId,
          ...(appError instanceof RetryableError
            ? { retryAfterSeconds: appError.retryAfterSeconds }
            : {}),
        },
      },
      {
        status: appError.status,
        headers: {
          "Cache-Control": "no-store",
          "X-Request-ID": requestId,
          ...(appError instanceof RetryableError
            ? { "Retry-After": String(appError.retryAfterSeconds) }
            : {}),
        },
      },
    );
  }
}
async function handle(
  request: NextRequest,
  routeContext: { params: Promise<{ path: string[] }> },
) {
  const requestId = crypto.randomUUID();
  const path = (await routeContext.params).path;
  const allowed = new Set([
    "overview",
    "insights",
    "account",
    "export",
    "data",
    "auth",
    "login",
    "logout",
    "imports",
    "preview",
    "commit",
    "quests",
    "check-ins",
    "transactions",
    "category",
    "coach",
    "messages",
    "voice",
    "transcribe",
    "speak",
    "config",
  ]);
  const route = path
    .map((part) => (allowed.has(part) ? part : ":id"))
    .join("/");
  return trace
    .getTracer("bachat-boss")
    .startActiveSpan(`${request.method} ${route}`, async (span) => {
      const started = Date.now();
      try {
        const response = await execute(request, routeContext, requestId);
        const durationMs = Date.now() - started;
        const attributes = {
          route,
          method: request.method,
          status: response.status,
        };
        span.setAttributes(attributes);
        requests.add(1, attributes);
        requestDuration.record(durationMs, attributes);
        response.headers.set("X-Request-ID", requestId);
        response.headers.set("Cache-Control", "private, no-store");
        log("request.completed", {
          requestId,
          route,
          durationMs,
          status: response.status,
        });
        return response;
      } finally {
        span.end();
      }
    });
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
