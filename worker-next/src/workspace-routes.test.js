import {describe,it} from "node:test";
import assert from "node:assert/strict";
import {VERIFIED_PRINCIPAL_ISSUER} from "./workspace-access.js";
import {handleWorkspaceRequest,WORKSPACE_ROUTE_POLICY} from "./workspace-routes.js";
const principal=Object.freeze({issuer:VERIFIED_PRINCIPAL_ISSUER,id:"owner-1"});
const env={DB:{},AUTH_ORIGIN:"https://staging.example.test",AUTH_RP_ID:"staging.example.test"};
const session="A".repeat(43),sessionCookie="__Host-mymoney_session="+session,csrfCookie="__Host-mymoney_csrf=token-123";
const deps={resolveVerifiedSession:async({sessionToken})=>sessionToken===session?principal:null,consumeRateLimit:async()=>({allowed:true}),readWorkspaceSnapshot:async({principal:p,workspaceId})=>({principalId:p.id,workspaceId}),mutateWorkspace:async a=>({principalId:a.principal.id,workspaceId:a.workspaceId,expectedWorkspaceRevision:a.expectedWorkspaceRevision,changes:a.changes})};
describe("protected workspace HTTP boundary",()=>{
 it("keeps bounded, no-store policy",()=>{assert.equal(WORKSPACE_ROUTE_POLICY.maxBodyBytes,256*1024);assert.equal(WORKSPACE_ROUTE_POLICY.sessionCookieName,"__Host-mymoney_session");});
 it("requires same-origin context and verified session for reads",async()=>{
  const cross=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1",{headers:{"Sec-Fetch-Site":"cross-site",Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);assert.equal(cross.status,403);
  const anon=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1",{headers:{Origin:env.AUTH_ORIGIN,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);assert.equal(anon.status,401);
  const ok=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1",{headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{principalId:"owner-1",workspaceId:"ws-1"});assert.equal(ok.headers.get("Access-Control-Allow-Origin"),null);assert.equal(ok.headers.get("Cache-Control"),"no-store, max-age=0");
 });
 it("serves bounded read-only audit history only to a verified same-origin session",async()=>{
  let args;
  const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/audit?limit=25",{headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),env,{
   ...deps,readWorkspaceAuditEvents:async value=>{args=value;return {workspaceId:value.workspaceId,events:[{id:"event-1",action:"create"}]};}
  });
  assert.equal(result.status,200);
  assert.equal(args.limit,25);
  assert.equal(args.principal.id,"owner-1");
  assert.deepEqual(await result.json(),{workspaceId:"ws-1",events:[{id:"event-1",action:"create"}]});
  const denied=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/audit",{headers:{Origin:env.AUTH_ORIGIN,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);
  assert.equal(denied.status,401);
 });
 it("does not route audit POST requests into financial mutations",async()=>{
  const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/audit",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie+"; "+csrfCookie,"X-MyMoney-CSRF":"token-123","CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"},body:"{}"}),env,deps);
  assert.equal(result.status,405);
 });
 it("requires authenticated same-origin CSRF to terminalize one import key",async()=>{
  let args;
  const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/import-recovery/import-key-123/terminalize",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie+"; "+csrfCookie,"X-MyMoney-CSRF":"token-123","CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"},body:JSON.stringify({requestSha256:"a".repeat(64),expectedWorkspaceRevision:1})}),env,{
   ...deps,terminalizeWorkspaceMutation:async value=>{args=value;return {workspaceId:value.workspaceId,idempotencyKey:value.idempotencyKey,requestSha256:value.requestSha256,status:"rejected"};}
  });
  assert.equal(result.status,200);
  assert.equal(args.workspaceId,"ws-1");
  assert.equal(args.idempotencyKey,"import-key-123");
  assert.equal(args.principal.id,"owner-1");
  assert.equal(args.expectedWorkspaceRevision,1);
  assert.equal((await result.json()).status,"rejected");
  const noCsrf=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/import-recovery/import-key-123/terminalize",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"},body:"{}"}),env,deps);
  assert.equal(noCsrf.status,403);
 });
 it("requires exact origin and double-submit CSRF before mutation",async()=>{
  const missing=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/mutations",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"},body:"{}"}),env,deps);assert.equal(missing.status,403);
  const ok=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/mutations",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie+"; "+csrfCookie,"X-MyMoney-CSRF":"token-123","CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"},body:JSON.stringify({expectedWorkspaceRevision:4,idempotencyKey:"idem-1",changes:[{operation:"insert",collection:"accounts",recordId:"a-1",expectedRevision:0,payload:{id:"a-1"}}]})}),env,deps);assert.equal(ok.status,200);const value=await ok.json();assert.equal(value.principalId,"owner-1");assert.equal(value.expectedWorkspaceRevision,4);assert.equal(value.changes[0].recordId,"a-1");
 });
 it("rejects cross-origin writes before resolving sessions",async()=>{let calls=0;const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/mutations",{method:"POST",headers:{Origin:"https://evil.example",Cookie:sessionCookie+"; "+csrfCookie,"X-MyMoney-CSRF":"token-123","CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"},body:"{}"}),env,{...deps,resolveVerifiedSession:async()=>{calls++;return principal;}});assert.equal(result.status,403);assert.equal(calls,0);});
 it("rejects oversized and malformed JSON bodies",async()=>{
  const headers={Origin:env.AUTH_ORIGIN,Cookie:sessionCookie+"; "+csrfCookie,"X-MyMoney-CSRF":"token-123","CF-Connecting-IP":"192.0.2.1","Content-Type":"application/json"};
  const large=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/mutations",{method:"POST",headers:{"Content-Length":String(WORKSPACE_ROUTE_POLICY.maxBodyBytes+1),...headers},body:"x".repeat(WORKSPACE_ROUTE_POLICY.maxBodyBytes+1)}),env,deps);assert.equal(large.status,413);
  const malformed=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/mutations",{method:"POST",headers,body:"{"}),env,deps);assert.equal(malformed.status,400);
 });

 it("serves authenticated read-only idempotency lookup without accepting mutation methods",async()=>{
  let args;
  const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/idempotency/import-key-123",{headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),env,{
   ...deps,readWorkspaceIdempotencyResult:async value=>{args=value;return {workspaceId:value.workspaceId,status:"committed",idempotencyKey:value.idempotencyKey,requestSha256:"a".repeat(64),response:{workspaceRevision:9}};}
  });
  assert.equal(result.status,200);
  assert.equal(args.workspaceId,"ws-1");
  assert.equal(args.idempotencyKey,"import-key-123");
  assert.deepEqual(await result.json(),{workspaceId:"ws-1",status:"committed",idempotencyKey:"import-key-123",requestSha256:"a".repeat(64),response:{workspaceRevision:9}});
  const denied=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/idempotency/import-key-123",{headers:{Origin:env.AUTH_ORIGIN,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);
  assert.equal(denied.status,401);
  const write=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/ws-1/idempotency/import-key-123",{method:"POST",headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),env,deps);
  assert.equal(write.status,405);
 });

 it("returns only the authenticated principal self-ID for local journal scoping",async()=>{
  let boundPrincipalId;
  const currentEnv={...env,DB:{prepare(sql){assert.match(sql,/principal_id=\\?/);return {bind(id){boundPrincipalId=id;return {async all(){return {success:true,results:[{workspace_id:"ws-1",revision:7,role:"owner"}]};}};}};}}};
  const result=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/current",{headers:{Origin:env.AUTH_ORIGIN,Cookie:sessionCookie,"CF-Connecting-IP":"192.0.2.1"}}),currentEnv,deps);
  assert.equal(result.status,200);
  assert.equal(boundPrincipalId,principal.id);
  assert.deepEqual(await result.json(),{ownerId:"owner-1",workspaceId:"ws-1",role:"owner",workspaceRevision:7});
  const anonymous=await handleWorkspaceRequest(new Request(env.AUTH_ORIGIN+"/api/workspaces/current",{headers:{Origin:env.AUTH_ORIGIN,"CF-Connecting-IP":"192.0.2.1"}}),currentEnv,deps);
  assert.equal(anonymous.status,401);
 });
});
