import { proxyToStagingApi, type StagingApiEnvironment } from "../../_shared/staging-api-proxy";

/**
 * AI help is intentionally staging-only. Production Pages deployments have no
 * staging environment marker or service binding and therefore fail closed.
 */
export function onRequest(context: { request: Request; env: StagingApiEnvironment }): Promise<Response> {
  return proxyToStagingApi(context.request, context.env, "/api/assistant/");
}
