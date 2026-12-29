export interface MutualFundValuation { schemeName:string; schemeCode:number; nav:string; units:string; effectiveDate:string; valuePaise:number; }
type SchemeSearchItem={schemeCode?:number;schemeName?:string};
const API_BASE="https://api.mfapi.in", AMFI_NAV_URL="/api/mutual-fund-nav";
let amfiFeedCache:{expiresAt:number;promise:Promise<string>}|null=null;
function normalizeSchemeName(value:string):string{return value.toLocaleLowerCase("en-IN").replace(/[^a-z0-9]+/g," ").replace(/\boption\b/g," ").trim().replace(/\s+/g," ");}
function parseNavDate(value:string):string{
 const m=/^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(value.trim()); if(!m)throw new Error("AMFI returned an invalid NAV date.");
 const months:Record<string,string>={jan:"01",feb:"02",mar:"03",apr:"04",may:"05",jun:"06",jul:"07",aug:"08",sep:"09",oct:"10",nov:"11",dec:"12"};
 const month=months[m[2].toLowerCase()];if(!month)throw new Error("AMFI returned an invalid NAV date.");
 const iso=`${m[3]}-${month}-${m[1]}`,parsed=new Date(`${iso}T00:00:00.000Z`);
 if(Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==iso)throw new Error("AMFI returned an invalid NAV date.");return iso;
}
async function getAmfiFeed(fetcher:typeof fetch):Promise<string>{
 if(fetcher!==fetch){const r=await fetcher(AMFI_NAV_URL,{headers:{Accept:"text/plain"}});if(!r.ok)throw new Error("The official AMFI NAV feed is temporarily unavailable.");return r.text();}
 const now=Date.now();if(amfiFeedCache&&amfiFeedCache.expiresAt>now)return amfiFeedCache.promise;
 const promise=fetcher(AMFI_NAV_URL,{headers:{Accept:"text/plain"}}).then(r=>{if(!r.ok)throw new Error("The official AMFI NAV feed is temporarily unavailable.");return r.text();});
 amfiFeedCache={expiresAt:now+300000,promise};promise.catch(()=>{if(amfiFeedCache?.promise===promise)amfiFeedCache=null;});return promise;
}
export function prefetchMutualFundNavFeed(): void { void getAmfiFeed(fetch).catch(() => undefined); }
export async function searchMutualFundSchemes(query:string,fetcher:typeof fetch=fetch):Promise<{schemeCode:number;schemeName:string}[]>{
 const normalized=normalizeSchemeName(query);
 if(normalized.length<3)return [];
 const compact=normalized.replace(/\s+/g,"");
 const feed=await getAmfiFeed(fetcher);
 const found=new Map<number,{schemeCode:number;schemeName:string}>();
 for(const line of feed.split(/\r?\n/)){
  const row=line.trim().split(";");
  if(row.length!==8)continue;
  const schemeCode=Number(row[0]);
  if(!Number.isSafeInteger(schemeCode)||schemeCode<=0||!row[3]||!row[4]||!row[5])continue;
  const schemeName=`${row[3]} - ${row[4]} - ${row[5]}`;
  const candidate=normalizeSchemeName(schemeName);
  if(candidate.includes(normalized)||candidate.replace(/\s+/g,"").includes(compact)){
   if(!found.has(schemeCode))found.set(schemeCode,{schemeCode,schemeName});
  }
 }
 return [...found.values()].sort((a,b)=>{
  const aName=normalizeSchemeName(a.schemeName),bName=normalizeSchemeName(b.schemeName);
  return Number(!aName.startsWith(normalized))-Number(!bName.startsWith(normalized))||a.schemeName.localeCompare(b.schemeName);
 }).slice(0,10);
}
export async function fetchMutualFundValuationBySchemeCode(schemeName:string,units:number,schemeCode:number,fetcher:typeof fetch=fetch):Promise<MutualFundValuation>{
 if(!schemeName.trim()||!Number.isFinite(units)||units<=0||!Number.isSafeInteger(schemeCode)||schemeCode<=0)throw new Error("Enter a valid fund name, scheme and positive units.");
 const feed=await getAmfiFeed(fetcher);
 const rows=feed.split(/\r?\n/).map(line=>line.trim().split(";")).filter(p=>p.length===8&&p[0]===String(schemeCode));
 const exact=rows.filter(p=>normalizeSchemeName(`${p[3]} ${p[4]} ${p[5]}`)===normalizeSchemeName(schemeName));
 if(exact.length!==1)throw new Error(exact.length?"AMFI returned duplicate rows for this exact scheme.":"The exact scheme was not found in the official AMFI NAV feed.");
 const row=exact[0],nav=Number(row[6]);if(!Number.isFinite(nav)||nav<=0||!row[3])throw new Error("AMFI returned an incomplete or invalid NAV.");
 const valuePaise=Math.round(nav*units*100);if(!Number.isSafeInteger(valuePaise)||valuePaise<0)throw new Error("Calculated valuation is outside the supported amount range.");
 return {schemeName:`${row[3]} - ${row[4]} - ${row[5]}`,schemeCode,nav:nav.toString(),units:units.toString(),effectiveDate:parseNavDate(row[7]),valuePaise};
}
export async function fetchMutualFundValuation(schemeName:string,units:number,fetcher:typeof fetch=fetch):Promise<MutualFundValuation>{
 if(!schemeName.trim()||!Number.isFinite(units)||units<=0)throw new Error("Enter a valid fund name and positive units.");
 const response=await fetcher(`${API_BASE}/mf/search?q=${encodeURIComponent(schemeName.trim())}`,{headers:{Accept:"application/json"}});
 if(!response.ok)throw new Error("Mutual fund scheme search is temporarily unavailable.");
 const matches=await response.json() as SchemeSearchItem[];if(!Array.isArray(matches))throw new Error("The scheme provider returned an unexpected response.");
 const exact=matches.filter(i=>typeof i.schemeCode==="number"&&normalizeSchemeName(i.schemeName??"")===normalizeSchemeName(schemeName));
 if(exact.length!==1)throw new Error(exact.length?"More than one exact scheme match was found; select the scheme explicitly.":"No exact scheme-name match was found; select the scheme or use manual valuation.");
 return fetchMutualFundValuationBySchemeCode(schemeName,units,exact[0].schemeCode!,fetcher);
}