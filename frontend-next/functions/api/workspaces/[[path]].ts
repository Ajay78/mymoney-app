import { proxyToStagingApi, type StagingApiEnvironment } from "../../../_shared/staging-api-proxy";

export function onRequest(context: { request: Request; env: StagingApiEnvironment }): Promise<Response> {
  return proxyToStagingApi(context.request, context.env, "/api/workspaces/");
}
