import { authenticateWithPlatformPasskey, createPlatformPasskey, type CreationOptions, type RequestOptions, type JsonRecord } from "./passkey-client";

type Ceremony<T> = { challengeId: string; options: T };
type AuthResult = { authenticated: true; recoveryCode?: string };
async function request<T>(path: string, body?: JsonRecord, bootstrapSecret?: string): Promise<T> {
  const response = await fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(bootstrapSecret ? { "X-MyMoney-Bootstrap": bootstrapSecret } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof payload.message === "string" ? payload.message : "The secure sign-in service is unavailable.";
    throw new Error(message);
  }
  return payload as T;
}
export async function getPasskeySession(): Promise<boolean> {
  const result = await request<{ authenticated: boolean }>("/auth/session");
  return result.authenticated === true;
}
export async function signInWithPasskey(): Promise<void> {
  const ceremony = await request<Ceremony<RequestOptions>>("/auth/login/options", {});
  const response = await authenticateWithPlatformPasskey(ceremony.options);
  await request<AuthResult>("/auth/login/verify", { challengeId: ceremony.challengeId, response });
}
export async function enrollOwnerPasskey(bootstrapSecret: string): Promise<string> {
  const ceremony = await request<Ceremony<CreationOptions>>("/auth/register/options", {}, bootstrapSecret);
  const response = await createPlatformPasskey(ceremony.options);
  const result = await request<AuthResult>("/auth/register/verify", { challengeId: ceremony.challengeId, response }, bootstrapSecret);
  if (!result.recoveryCode) throw new Error("Enrollment did not return a recovery code. Do not close this page; contact support before continuing.");
  return result.recoveryCode;
}
export async function recoverOwnerPasskey(recoveryCode: string): Promise<string> {
  const ceremony = await request<Ceremony<CreationOptions>>("/auth/recovery/options", { recoveryCode });
  const response = await createPlatformPasskey(ceremony.options);
  const result = await request<AuthResult>("/auth/recovery/verify", { recoveryCode, challengeId: ceremony.challengeId, response });
  if (!result.recoveryCode) throw new Error("Recovery did not return a replacement recovery code. Do not close this page.");
  return result.recoveryCode;
}
export async function signOutPasskey(): Promise<void> {
  const csrf = document.cookie.split(";").map(part => part.trim()).find(part => part.startsWith("__Host-mymoney_csrf="))?.slice("__Host-mymoney_csrf=".length);
  if (!csrf) throw new Error("The security token is missing. Refresh and try again.");
  const response = await fetch("/auth/logout", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "X-MyMoney-CSRF": decodeURIComponent(csrf) }
  });
  if (!response.ok) throw new Error("Sign-out could not be completed.");
}
