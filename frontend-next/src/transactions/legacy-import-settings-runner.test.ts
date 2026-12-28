import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertLegacyImportPolicy } from "./legacy-import-settings-runner.ts";
describe("legacy import origin and source policy", () => {
 it("allows only the exact synthetic fixture on stable staging",()=>assert.doesNotThrow(()=>assertLegacyImportPolicy({mode:"staging-synthetic",hostname:"staging-next.mymoney-next-staging.pages.dev",testDataMode:false,testWorkspaceEnabled:false,sourceIsSyntheticFixture:true})));
 it("rejects personal backups on staging",()=>assert.throws(()=>assertLegacyImportPolicy({mode:"staging-synthetic",hostname:"staging-next.mymoney-next-staging.pages.dev",testDataMode:false,testWorkspaceEnabled:false,sourceIsSyntheticFixture:false}),/exact built-in synthetic/));
 it("allows non-synthetic backups only on exact production origin",()=>assert.doesNotThrow(()=>assertLegacyImportPolicy({mode:"production-personal",hostname:"mymoney-next.pages.dev",testDataMode:false,testWorkspaceEnabled:false,sourceIsSyntheticFixture:false})));
 it("rejects preview and staging origins for personal imports",()=>{for(const hostname of ["staging-next.mymoney-next-staging.pages.dev","mymoney-next.pages.dev.example","feat-preview.mymoney-next-staging.pages.dev"])assert.throws(()=>assertLegacyImportPolicy({mode:"production-personal",hostname,testDataMode:false,testWorkspaceEnabled:false,sourceIsSyntheticFixture:false}),/authenticated production origin/);});
 it("rejects synthetic fixtures on production",()=>assert.throws(()=>assertLegacyImportPolicy({mode:"production-personal",hostname:"mymoney-next.pages.dev",testDataMode:false,testWorkspaceEnabled:false,sourceIsSyntheticFixture:true}),/personal legacy backup/));
 it("rejects test data mode in either environment",()=>{for(const mode of ["staging-synthetic","production-personal"] as const)assert.throws(()=>assertLegacyImportPolicy({mode,hostname:mode==="staging-synthetic"?"staging-next.mymoney-next-staging.pages.dev":"mymoney-next.pages.dev",testDataMode:true,testWorkspaceEnabled:false,sourceIsSyntheticFixture:mode==="staging-synthetic"}),/isolated browser-only test workspace/);});
});
