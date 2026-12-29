import {describe,expect,it,vi} from "vitest";
import {fetchMutualFundValuation,fetchMutualFundValuationBySchemeCode,searchMutualFundSchemes} from "./mutual-fund-nav";
const row="147445;INF769K01FA9;-;Mirae Asset Midcap Fund;Direct Plan;Growth Option;43.1280;28-Dec-2026";
describe("official AMFI mutual fund NAV lookup",()=>{
 it("finds Mirae Asset Midcap schemes from the official feed, including compact name queries",async()=>{
  const feed=[row,"147446;INF769K01FB7;-;Mirae Asset Midcap Fund;Regular Plan;Growth Option;42.0000;28-Dec-2026"].join("\n");
  const f=vi.fn().mockResolvedValue({ok:true,text:async()=>feed});
  const matches=await searchMutualFundSchemes("Mirae Asset Midcap",f as unknown as typeof fetch);
  expect(matches).toHaveLength(2);
  expect(matches[0]).toMatchObject({schemeCode:147445,schemeName:"Mirae Asset Midcap Fund - Direct Plan - Growth Option"});
  expect(f).toHaveBeenCalledTimes(1);
 });
 it("uses exact AMFI scheme row and calculates value from latest NAV",async()=>{
  const f=vi.fn().mockResolvedValueOnce({ok:true,text:async()=>row});
  const r=await fetchMutualFundValuationBySchemeCode("Mirae Asset Midcap Fund - Direct Plan - Growth",10,147445,f as unknown as typeof fetch);
  expect(r).toMatchObject({schemeCode:147445,effectiveDate:"2026-12-28",valuePaise:43128,nav:"43.128",units:"10"}); expect(r.nav).not.toBe("43.082"); expect(f).toHaveBeenCalledTimes(1);
 });
 it("resolves a unique scheme then reads AMFI NAV",async()=>{
  const f=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>[{schemeCode:147445,schemeName:"Mirae Asset Midcap Fund - Direct Plan - Growth"}]}).mockResolvedValueOnce({ok:true,text:async()=>row});
  const r=await fetchMutualFundValuation("Mirae Asset Midcap Fund - Direct Plan - Growth",10,f as unknown as typeof fetch);
  expect(r.nav).toBe("43.128");expect(r.effectiveDate).toBe("2026-12-28");expect(f).toHaveBeenCalledTimes(2);
 });
 it("rejects duplicate exact scheme matches before NAV request",async()=>{
  const f=vi.fn().mockResolvedValue({ok:true,json:async()=>[{schemeCode:1,schemeName:"Example Fund - Direct Plan - Growth"},{schemeCode:2,schemeName:"Example Fund - Direct Plan - Growth"}]});
  await expect(fetchMutualFundValuation("Example Fund - Direct Plan - Growth",10,f as unknown as typeof fetch)).rejects.toThrow(/More than one exact/);expect(f).toHaveBeenCalledTimes(1);
 });
 it("rejects invalid NAV rows and units",async()=>{
  const f=vi.fn().mockResolvedValueOnce({ok:true,text:async()=>"147445;A;-;Mirae Asset Midcap Fund;Direct Plan;Growth Option;NaN;28-Dec-2026"});
  await expect(fetchMutualFundValuationBySchemeCode("Mirae Asset Midcap Fund - Direct Plan - Growth",10,147445,f as unknown as typeof fetch)).rejects.toThrow(/invalid NAV/);
  await expect(fetchMutualFundValuationBySchemeCode("Fund",0,147445,f as unknown as typeof fetch)).rejects.toThrow(/positive units/);
 });
});