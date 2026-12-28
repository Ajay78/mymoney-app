import { consumeRateLimit, PASSKEY_SESSION_COOKIE_NAME, resolveVerifiedSession, assertTrustedOrigin } from "./passkey-auth.js";
import { readWorkspaceSnapshot, readWorkspaceAuditEvents } from "./workspace-read.js";
import { mutateWorkspace } from "./workspace-mutation.js";
import { readWorkspaceIdempotencyResult } from "./workspace-idempotency.js";
import { terminalizeWorkspaceMutation } from "./workspace-mutation-fence.js";

const CSRF_COOKIE = "__Host-mymoney_csrf";
const MAX_BODY_BYTES = 256 * 1024;
const HEADERS = { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store, max-age=0", "Pragma":"no-cache", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer" };
function reply(body,status=200){return new Response(JSON.stringify(body),{status,headers:HEADERS});}
function fail(code,message,status){throw Object.assign(new Error(message),{code,status});}
function cookie(request,name){for(const part of (request.headers.get("Cookie")||"").split(";")){const at=part.indexOf("=");if(at>0&&part.slice(0,at).trim()===name)return part.slice(at+1).trim();}return "";}
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function csrf(request){const c=cookie(request,CSRF_COOKIE),h=request.headers.get("X-MyMoney-CSRF");if(!c||!h||!equal(c,h))fail("csrf_forbidden","This request is not allowed.",403);}
function readOrigin(request,env){const o=request.headers.get("Origin"),s=request.headers.get("Sec-Fetch-Site");if((o&&o!==env.AUTH_ORIGIN)||(!o&&s!=="same-origin")||new URL(request.url).origin!==env.AUTH_ORIGIN||(s&&s!=="same-origin"))fail("origin_forbidden","This request origin is not allowed.",403);}
function ip(request){const v=request.headers.get("CF-Connecting-IP");if(!v||v.length>64||/[,\s]/.test(v))fail("client_ip_unavailable","Workspace service is temporarily unavailable.",503);return v;}
async function limit(request,env,deps,scope,max){await(deps.consumeRateLimit||consumeRateLimit)({db:env.DB,scope,subject:ip(request),maxAttempts:max,windowMs:60000});}
function token(request){const v=cookie(request,PASSKEY_SESSION_COOKIE_NAME);return /^[A-Za-z0-9_-]{40,64}$/.test(v)?v:"";}
async function body(request){const n=Number(request.headers.get("Content-Length")||0);if(n>MAX_BODY_BYTES)fail("body_too_large","Request body is too large.",413);if(request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="application/json")fail("invalid_content_type","Content-Type must be application/json.",415);const reader=request.body?.getReader();if(!reader)fail("invalid_json","A JSON object is required.",400);const chunks=[];let total=0;try{while(true){const{done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY_BYTES){await reader.cancel();fail("body_too_large","Request body is too large.",413);}chunks.push(value);}}finally{reader.releaseLock();}if(!total)fail("invalid_json","A JSON object is required.",400);const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}try{const value=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));if(!value||typeof value!=="object"||Array.isArray(value))throw Error();return value;}catch{fail("invalid_json","Request body must be a JSON object.",400);}}
function errorResponse(error){const status=Number.isInteger(error?.status)?error.status:500;const codes=new Set(["storage_write_failed","authentication_required","workspace_forbidden","invalid_workspace","workspace_not_found","revision_required","revision_conflict","workspace_revision_conflict","record_not_found","record_conflict","duplicate_mutation_target","invalid_mutation","invalid_request","workspace_validation_failed","idempotency_conflict","idempotency_in_progress","origin_forbidden","csrf_forbidden","body_too_large","invalid_json","client_ip_unavailable","rate_limited","rate_limit_unavailable"]);const code=codes.has(error?.code)?error.code:"workspace_request_failed";const message=status>=500?"Workspace service is temporarily unavailable.":code==="rate_limited"?"Too many requests. Try again later.":code==="origin_forbidden"||code==="csrf_forbidden"?"This request is not allowed.":error?.message||"The workspace request could not be completed.";return reply({error:code,message},status);}

/** Protected workspace API. Principal identity comes only from a verified passkey session.
 * The current-workspace response exposes only the authenticated principal’s opaque self ID for local journal scoping.
 */
export async function handleWorkspaceRequest(request,env,deps={}){
 try{
  if(!env?.DB||!env?.AUTH_ORIGIN)return reply({error:"backend_not_ready",message:"Workspace service is not configured."},503);
  const url=new URL(request.url);
  const method=request.method.toUpperCase();
  if(method==="GET"&&url.pathname==="/api/workspaces/current"){
   readOrigin(request,env);await limit(request,env,deps,"workspace-read",120);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   const result=await env.DB.prepare(
    "SELECT w.id AS workspace_id,w.revision,m.role FROM workspace_memberships m JOIN workspaces w ON w.id=m.workspace_id WHERE m.principal_id=? ORDER BY w.created_at LIMIT 2"
   ).bind(principal.id).all();
   if(!result||result.success===false||!Array.isArray(result.results))fail("storage_read_failed","Workspace identity could not be loaded.",500);
   if(result.results.length!==1)fail("workspace_unavailable","The owner workspace is missing or ambiguous.",503);
   const row=result.results[0];
   if(typeof row.workspace_id!=="string"||!Number.isSafeInteger(row.revision)||row.revision<1||row.role!=="owner")fail("workspace_unavailable","The owner workspace is not ready.",503);
   return reply({ownerId:principal.id,workspaceId:row.workspace_id,role:row.role,workspaceRevision:row.revision});
  }
  const match=/^\/api\/workspaces\/([^/]+)(?:\/(mutations|audit|idempotency\/([^/]+)|import-recovery\/([^/]+)\/terminalize))?$/.exec(url.pathname);
  if(!match)return reply({error:"not_found",message:"Not found."},404);
  let workspaceId;try{workspaceId=decodeURIComponent(match[1]);}catch{fail("invalid_workspace","A valid workspace identifier is required.",400);}
  if(method==="GET"&&!match[2]){
   readOrigin(request,env);await limit(request,env,deps,"workspace-read",120);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   return reply(await(deps.readWorkspaceSnapshot||readWorkspaceSnapshot)({db:env.DB,principal,workspaceId}));
  }
  if(method==="GET"&&match[2]==="audit"){
   readOrigin(request,env);await limit(request,env,deps,"workspace-audit-read",60);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   const requested=Number(url.searchParams.get("limit")||100);
   const auditLimit=Number.isSafeInteger(requested)?Math.min(200,Math.max(1,requested)):100;
   return reply(await(deps.readWorkspaceAuditEvents||readWorkspaceAuditEvents)({db:env.DB,principal,workspaceId,limit:auditLimit}));
  }
  if(method==="GET"&&match[2]?.startsWith("idempotency/")){
   readOrigin(request,env);await limit(request,env,deps,"workspace-idempotency-read",60);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   let idempotencyKey;try{idempotencyKey=decodeURIComponent(match[3]);}catch{fail("invalid_request","A valid idempotency key is required.",400);}
   return reply(await(deps.readWorkspaceIdempotencyResult||readWorkspaceIdempotencyResult)({db:env.DB,principal,workspaceId,idempotencyKey}));
  }
  if(method==="POST"&&match[2]?.startsWith("import-recovery/")){
   assertTrustedOrigin(request,env);csrf(request);await limit(request,env,deps,"workspace-import-recovery",10);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   let idempotencyKey;try{idempotencyKey=decodeURIComponent(match[4]);}catch{fail("invalid_request","A valid idempotency key is required.",400);}
   const input=await body(request);
   return reply(await(deps.terminalizeWorkspaceMutation||terminalizeWorkspaceMutation)({
    db:env.DB,principal,workspaceId,idempotencyKey,
    requestSha256:input.requestSha256,
    expectedWorkspaceRevision:input.expectedWorkspaceRevision
   }));
  }
  if(method==="POST"&&match[2]==="mutations"){
   assertTrustedOrigin(request,env);csrf(request);await limit(request,env,deps,"workspace-mutate",30);
   const principal=await(deps.resolveVerifiedSession||resolveVerifiedSession)({db:env.DB,sessionToken:token(request)});
   if(!principal)fail("authentication_required","A verified session is required.",401);
   const input=await body(request);
   return reply(await(deps.mutateWorkspace||mutateWorkspace)({db:env.DB,principal,workspaceId,expectedWorkspaceRevision:input.expectedWorkspaceRevision,changes:input.changes,settingsChanges:input.settings,idempotencyKey:input.idempotencyKey}));
  }
  return reply({error:"method_or_route_not_allowed",message:"This workspace route is not available."},405);
 }catch(error){return errorResponse(error);}
}
export const WORKSPACE_ROUTE_POLICY=Object.freeze({maxBodyBytes:MAX_BODY_BYTES,csrfCookieName:CSRF_COOKIE,sessionCookieName:PASSKEY_SESSION_COOKIE_NAME,readRateLimitPerMinute:120,idempotencyReadRateLimitPerMinute:60,mutationRateLimitPerMinute:30});
