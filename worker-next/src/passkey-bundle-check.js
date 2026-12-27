import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from "@simplewebauthn/server";
import {
  createOwnerRegistrationOptions,
  verifyOwnerRegistration,
  createAuthenticationOptions,
  verifyAuthentication,
  resolveVerifiedSession,
  consumeRateLimit
} from "./passkey-auth.js";
import { handlePasskeyRequest } from "./passkey-routes.js";
import { handleWorkspaceRequest } from "./workspace-routes.js";

const passkeyEngineReady = [
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  createOwnerRegistrationOptions,
  verifyOwnerRegistration,
  createAuthenticationOptions,
  verifyAuthentication,
  resolveVerifiedSession,
  consumeRateLimit,
  handlePasskeyRequest,
  handleWorkspaceRequest
].every(method => typeof method === "function");

const BODY = JSON.stringify({
  error: "auth_bundle_check_only",
  message: "This build-check entry point is never deployed or used for authentication."
});

export default {
  async fetch() {
    return new Response(BODY, {
      status: 503,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-MyMoney-Passkey-Engine": passkeyEngineReady ? "bundled-disabled" : "unavailable"
      }
    });
  }
};
