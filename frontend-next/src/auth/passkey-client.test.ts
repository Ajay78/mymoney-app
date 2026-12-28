import { describe, expect, it, vi } from "vitest";
import { authenticateWithPlatformPasskey, createPlatformPasskey, PASSKEY_CLIENT_POLICY } from "./passkey-client";

const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
const bytes = (value: BufferSource) => value instanceof ArrayBuffer ? Array.from(new Uint8Array(value)) : Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));

describe("WebAuthn browser adapter", () => {
  it("decodes challenge and user IDs before platform registration", async () => {
    const response = {
      clientDataJSON: new Uint8Array([1,2]).buffer,
      attestationObject: new Uint8Array([3,4]).buffer,
      getTransports: () => ["internal"]
    };
    const credential = ({
      id: "credential-1", rawId: new Uint8Array([5,6]).buffer, type: "public-key",
      authenticatorAttachment: "platform", response,
      getClientExtensionResults: () => ({})
    } as unknown as PublicKeyCredential);
    const create = vi.fn(async (options: CredentialCreationOptions) => {
      const publicKey = options.publicKey!;
      expect(bytes(publicKey.challenge)).toEqual([1,2,3]);
      expect(bytes(publicKey.user.id)).toEqual([4,5]);
      expect(bytes(publicKey.excludeCredentials![0].id)).toEqual([6,7]);
      return credential;
    });
    const result = await createPlatformPasskey({
      challenge: b64([1,2,3]), user: { id: b64([4,5]), name: "owner" },
      excludeCredentials: [{ id: b64([6,7]), type: "public-key" }]
    }, { create, get: vi.fn() } as unknown as CredentialsContainer);
    expect(result.id).toBe("credential-1");
    expect((result.response as Record<string,string>).attestationObject).toBe(b64([3,4]));
  });

  it("serializes assertion fields for server verification", async () => {
    const response = {
      clientDataJSON: new Uint8Array([1]).buffer,
      authenticatorData: new Uint8Array([2]).buffer,
      signature: new Uint8Array([3]).buffer,
      userHandle: new Uint8Array([4]).buffer
    };
    const credential = ({
      id: "credential-2", rawId: new Uint8Array([5]).buffer, type: "public-key",
      authenticatorAttachment: "platform", response,
      getClientExtensionResults: () => ({})
    } as unknown as PublicKeyCredential);
    const get = vi.fn(async (options: CredentialRequestOptions) => {
      const publicKey = options.publicKey!;
      expect(bytes(publicKey.challenge)).toEqual([9,8]);
      expect(bytes(publicKey.allowCredentials![0].id)).toEqual([7,6]);
      return credential;
    });
    const result = await authenticateWithPlatformPasskey({
      challenge: b64([9,8]), allowCredentials: [{ id: b64([7,6]), type: "public-key" }]
    }, { create: vi.fn(), get } as unknown as CredentialsContainer);
    expect((result.response as Record<string,string>).signature).toBe(b64([3]));
    expect((result.response as Record<string,string>).userHandle).toBe(b64([4]));
  });

  it("rejects malformed option payloads and documents storage policy", async () => {
    await expect(createPlatformPasskey({ challenge: "!", user: { id: "a" } })).rejects.toThrow();
    await expect(authenticateWithPlatformPasskey({ challenge: "" })).rejects.toThrow();
    expect(PASSKEY_CLIENT_POLICY.usesPersistentBrowserStorage).toBe(false);
  });
});
