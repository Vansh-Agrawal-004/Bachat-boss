import { NextRequest, NextResponse } from "next/server";
import { authClient } from "@/platform/auth/context";
import { applicationOrigin } from "@/platform/auth/origin";
export async function GET(request: NextRequest) {
  const origin = applicationOrigin(request);
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (tokenHash && tokenHash.length <= 1024 && type === "email" && !code) {
    const { error } = await (
      await authClient()
    ).auth.verifyOtp({ token_hash: tokenHash, type: "email" });
    if (!error) return NextResponse.redirect(new URL("/", origin));
  }
  if (code && code.length <= 1024 && !tokenHash) {
    const { error } = await (
      await authClient()
    ).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", origin));
  }
  return NextResponse.redirect(new URL("/?auth=failed", origin));
}
