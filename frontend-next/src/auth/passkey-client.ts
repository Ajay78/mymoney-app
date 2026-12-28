export type JsonRecord = Record<string, unknown>;
type CredentialApi = Pick<CredentialsContainer, "create" | "get">;
export type CreationOptions = JsonRecord & {
  challenge: string;
  user: JsonRecord & { id: string };
  excludeCredentials?: Array<JsonRecord & { id: string }>;
};
export type RequestOptions = JsonRecord & {
  challenge: string;
  allowCredentials?: Array<JsonRecord & { id: string }>;
};

function decodeBase64Url(value: string): ArrayBuffer {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]*$/.test(value)) throw new TypeError("Invalid WebAuthn binary value.");
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return bytes.buffer;
}
function encodeBase64Url(value: ArrayBuffer | ArrayBufferView): string {
  const bytes = value instanceof ArrayBuffer
    ? new Uint8Array(value)
    : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function binaryDescriptor<T extends { id: string }>(descriptor: T): Omit<T, "id"> & { id: ArrayBuffer } {
  return { ...descriptor, id: decodeBase64Url(descriptor.id) };
}
function credentialApi(): CredentialApi {
  if (typeof window === "undefined" || !window.isSecureContext ||
      !("PublicKeyCredential" in window) || !navigator.credentials) {
    throw new Error("Passkeys require a supported browser in a secure context.");
  }
  return navigator.credentials;
}
function serializeResponse(credential: PublicKeyCredential): JsonRecord {
  const response = credential.response;
  const common = {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment
  };
  if ("attestationObject" in response) {
    const attestation = response as AuthenticatorAttestationResponse;
    return {
      ...common,
      response: {
        clientDataJSON: encodeBase64Url(attestation.clientDataJSON),
        attestationObject: encodeBase64Url(attestation.attestationObject),
        transports: typeof attestation.getTransports === "function" ? attestation.getTransports() : []
      },
      clientExtensionResults: credential.getClientExtensionResults()
    };
  }
  if ("authenticatorData" in response && "signature" in response) {
    const assertion = response as AuthenticatorAssertionResponse;
    return {
      ...common,
      response: {
        clientDataJSON: encodeBase64Url(assertion.clientDataJSON),
        authenticatorData: encodeBase64Url(assertion.authenticatorData),
        signature: encodeBase64Url(assertion.signature),
        userHandle: assertion.userHandle ? encodeBase64Url(assertion.userHandle) : null
      },
      clientExtensionResults: credential.getClientExtensionResults()
    };
  }
  throw new Error("The browser returned an unsupported passkey response.");
}

export async function createPlatformPasskey(options: CreationOptions, api: CredentialApi = credentialApi()): Promise<JsonRecord> {
  if (!options || typeof options.challenge !== "string" || !options.user || typeof options.user.id !== "string") {
    throw new TypeError("The passkey registration options are invalid.");
  }
  const publicKey = {
    ...options,
    challenge: decodeBase64Url(options.challenge),
    user: { ...options.user, id: decodeBase64Url(options.user.id) },
    excludeCredentials: options.excludeCredentials?.map(binaryDescriptor)
  } as unknown as PublicKeyCredentialCreationOptions;
  const credential = await api.create({ publicKey });
  if (!credential || typeof credential !== "object" || typeof credential.id !== "string" || !("rawId" in credential)) throw new Error("Passkey registration was cancelled or unavailable.");
  return serializeResponse(credential as PublicKeyCredential);
}

export async function authenticateWithPlatformPasskey(options: RequestOptions, api: CredentialApi = credentialApi()): Promise<JsonRecord> {
  if (!options || typeof options.challenge !== "string") throw new TypeError("The passkey login options are invalid.");
  const publicKey = {
    ...options,
    challenge: decodeBase64Url(options.challenge),
    allowCredentials: options.allowCredentials?.map(binaryDescriptor)
  } as unknown as PublicKeyCredentialRequestOptions;
  const credential = await api.get({ publicKey });
  if (!credential || typeof credential !== "object" || typeof credential.id !== "string" || !("rawId" in credential)) throw new Error("Passkey login was cancelled or unavailable.");
  return serializeResponse(credential as PublicKeyCredential);
}

export const PASSKEY_CLIENT_POLICY = Object.freeze({ requiresSecureContext: true, usesPersistentBrowserStorage: false });
