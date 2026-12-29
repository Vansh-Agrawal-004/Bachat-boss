import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { isJudgeEmail } from "./judge-sign-in";
import { demoRepository } from "@/platform/database/demo";
import { supabaseRepository } from "@/platform/database/supabase";
import { AppError } from "@/platform/errors";
export const mode = () => {
  const value = process.env.APP_MODE ?? "demo";
  if (!["demo", "supabase"].includes(value))
    throw new AppError("CONFIGURATION", "Invalid application mode.", 503);
  return value;
};
export async function authClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new AppError(
      "CONFIGURATION",
      "Account storage is not configured.",
      503,
    );
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        values.forEach(({ name, value, options }) =>
          jar.set(name, value, options),
        );
      },
    },
  });
}
export async function context(requestId: string) {
  if (mode() === "supabase") {
    const client = await authClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data.user)
      throw new AppError(
        "UNAUTHENTICATED",
        "Sign in to access your money workspace.",
        401,
      );
    return {
      requestId,
      userId: data.user.id,
      demo: false,
      judge: isJudgeEmail(data.user.email),
      repository: supabaseRepository(client),
    };
  }
  const jar = await cookies();
  let session = jar.get("bb_demo")?.value;
  if (!session || !/^[a-f0-9-]{36}$/.test(session)) {
    session = crypto.randomUUID();
    jar.set("bb_demo", session, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 86400,
      path: "/",
    });
  }
  return {
    requestId,
    userId: session,
    demo: true,
    judge: false,
    repository: demoRepository(session),
  };
}
export type Context = Awaited<ReturnType<typeof context>>;
