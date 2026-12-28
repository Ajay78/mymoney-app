import { proxyToStagingApi, type StagingApiEnvironment } from "../../_shared/staging-api-proxy";
import { proxyToProductionApi, type ProductionApiEnvironment } from "../../_shared/production-api-proxy";

type ApiEnvironment = StagingApiEnvironment & ProductionApiEnvironment;

export function onRequest(context: { request: Request; env: ApiEnvironment }): Promise<Response> {
  if (context.env.MY_MONEY_API_ENV === "production") {
    return proxyToProductionApi(context.request, context.env, "/api/workspaces/");
  }
  return proxyToStagingApi(context.request, context.env, "/api/workspaces/");
}
