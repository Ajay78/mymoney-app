import { afterEach, describe, expect, it, vi } from "vitest";

const { authenticateWithPlatformPasskey, createPlatformPasskey } = vi.hoisted(() => ({
  authenticateWithPlatformPasskey: vi.fn(),
  createPlatformPasskey: vi.fn()
}));

vi.mock("./passkey-client", () => ({
  authenticateWithPlatformPasskey,
  createPlatformPasskey
}));

import {
  enrollOwnerPasskey,
  getPasskeySession,
  recoverOwnerPasskey,
  signInWithPasskey
} from "./passkey-api";

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  } as Response;
}

describe("same-origin passkey API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("checks the session without sending credentials to another origin", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ authenticated: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getPasskeySession()).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith("/auth/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: {},
      body: undefined
    });
  });

  it("completes login with a server challenge and browser assertion", async () => {
    const assertion = { id: "credential", response: { signature: "signed" } };
    authenticateWithPlatformPasskey.mockResolvedValue(assertion);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ challengeId: "challenge-1", options: { challenge: "abc" } }))
      .mockResolvedValueOnce(jsonResponse({ authenticated: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(signInWithPasskey()).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/auth/login/options", expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      body: "{}"
    }));
    expect(authenticateWithPlatformPasskey).toHaveBeenCalledWith({ challenge: "abc" });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/auth/login/verify", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ challengeId: "challenge-1", response: assertion })
    }));
  });

  it("sends the one-time bootstrap secret only to the enrollment ceremony", async () => {
    const attestation = { id: "new-credential" };
    createPlatformPasskey.mockResolvedValue(attestation);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ challengeId: "register-1", options: { challenge: "abc", user: { id: "owner" } } }))
      .mockResolvedValueOnce(jsonResponse({ authenticated: true, recoveryCode: "offline-recovery-code" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(enrollOwnerPasskey("one-time-bootstrap-secret")).resolves.toBe("offline-recovery-code");

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/auth/register/options", expect.objectContaining({
      headers: expect.objectContaining({ "X-MyMoney-Bootstrap": "one-time-bootstrap-secret" })
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/auth/register/verify", expect.objectContaining({
      headers: expect.objectContaining({ "X-MyMoney-Bootstrap": "one-time-bootstrap-secret" }),
      body: JSON.stringify({ challengeId: "register-1", response: attestation })
    }));
  });

  it("does not accept a successful enrollment response without a recovery code", async () => {
    createPlatformPasskey.mockResolvedValue({ id: "new-credential" });
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(jsonResponse({ challengeId: "register-2", options: { challenge: "abc", user: { id: "owner" } } }))
      .mockResolvedValueOnce(jsonResponse({ authenticated: true })));

    await expect(enrollOwnerPasskey("one-time-bootstrap-secret")).rejects.toThrow(/recovery code/i);
  });

  it("requires a replacement recovery code after account recovery", async () => {
    createPlatformPasskey.mockResolvedValue({ id: "replacement-credential" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ challengeId: "recovery-1", options: { challenge: "abc", user: { id: "owner" } } }))
      .mockResolvedValueOnce(jsonResponse({ authenticated: true, recoveryCode: "rotated-recovery-code" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(recoverOwnerPasskey("old-offline-code")).resolves.toBe("rotated-recovery-code");
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/auth/recovery/options", expect.objectContaining({
      body: JSON.stringify({ recoveryCode: "old-offline-code" })
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/auth/recovery/verify", expect.objectContaining({
      body: JSON.stringify({
        recoveryCode: "old-offline-code",
        challengeId: "recovery-1",
        response: { id: "replacement-credential" }
      })
    }));
  });

  it("surfaces safe server error messages without treating a failed response as success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ message: "Authentication is unavailable." }, 503)));

    await expect(getPasskeySession()).rejects.toThrow("Authentication is unavailable.");
  });
});
