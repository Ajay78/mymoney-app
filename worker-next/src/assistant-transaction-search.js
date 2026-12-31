const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const rows = (collections, key) => Array.isArray(collections?.[key]) ? collections[key] : [];
const validDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00Z"));
const paise = value => {
  const n = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  const scaled = n * 100, rounded = Math.round(scaled);
  return Number.isFinite(n) && Number.isSafeInteger(rounded) && Math.abs(scaled-rounded)<1e-6 ? rounded : null;
};
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100);
const norm = value => String(value ?? "").toLocaleLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const dateAt = (date, days) => { const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10); };
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
function strictISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
function dateFromRangeToken(token, defaultYear) {
  const iso = token.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (iso) return strictISODate(iso[1]) ? iso[1] : null;
  const named = token.match(/^(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(20\d{2}))?$/i);
  if (!named) return null;
  const month = MONTHS.indexOf(named[2].toLowerCase());
  const year = Number(named[3] ?? defaultYear);
  const date = new Date(Date.UTC(year, month, Number(named[1])));
  const result = date.toISOString().slice(0,10);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === Number(named[1]) ? result : null;
}
function explicitDateRange(query, asOfDate) {
  const match = query.match(/\b(?:between\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+20\d{2})?)\s+and\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+20\d{2})?)|from\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+20\d{2})?)\s+to\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+20\d{2})?))\b/i);
  if (!match) return null;
  const startToken = match[1] ?? match[3], endToken = match[2] ?? match[4];
  const year = Number(asOfDate.slice(0,4));
  const start = dateFromRangeToken(startToken, year), rawEnd = dateFromRangeToken(endToken, year);
  if (!start || !rawEnd || rawEnd < start) return { error: "Please provide a valid date range in chronological order; I have not broadened the search." };
  const end = rawEnd > asOfDate ? asOfDate : rawEnd;
  if (start > asOfDate) return { error: "That date range is entirely in the future, so there are no recorded transactions to search." };
  return { start, end, label: "between " + start + " and " + end, kind: "explicit_date_range" };
}
function periodFor(query, asOfDate) {
  const explicit = explicitDateRange(query, asOfDate);
  if (explicit) return explicit;
  if (/\byesterday\b/i.test(query)) return {start:dateAt(asOfDate,-1),end:dateAt(asOfDate,-1),label:"yesterday",kind:"previous_local_day"};
  if (/\btoday\b/i.test(query)) return {start:asOfDate,end:asOfDate,label:"today",kind:"current_local_day"};
  if (/\b(?:last|previous) week\b/i.test(query)) {
    const d=new Date(asOfDate+"T00:00:00Z"),weekday=(d.getUTCDay()+6)%7;
    const end=dateAt(asOfDate,-weekday-1);return {start:dateAt(end,-6),end,label:"last week",kind:"previous_local_week"};
  }
  if (/\bthis week\b/i.test(query)) {
    const d=new Date(asOfDate+"T00:00:00Z"),weekday=(d.getUTCDay()+6)%7;
    return {start:dateAt(asOfDate,-weekday),end:asOfDate,label:"this week",kind:"current_local_week"};
  }
  if (/\b(?:last|previous|prior) month\b/i.test(query)) {
    const [y,m]=asOfDate.split("-").map(Number),first=new Date(Date.UTC(y,m-2,1));
    const start=first.toISOString().slice(0,10),end=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).toISOString().slice(0,10);
    return {start,end,label:"last month",kind:"previous_calendar_month"};
  }
  const named=query.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(20\d{2}))?\b/i);
  if (named) {
    const m=["january","february","march","april","may","june","july","august","september","october","november","december"].indexOf(named[1].toLowerCase());
    const y=Number(named[2] ?? asOfDate.slice(0,4)),start=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10);
    let end=new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10);if(end>asOfDate)end=asOfDate;
    return {start,end,label:named[1]+" "+y,kind:"named_calendar_month"};
  }
  if (/\bthis month\b/i.test(query)) return {start:asOfDate.slice(0,7)+"-01",end:asOfDate,label:"this month",kind:"current_calendar_month"};
  return {start:null,end:asOfDate,label:"all recorded history",kind:null};
}
const firstText = (record, keys) => keys.map(key=>record[key]).find(value=>typeof value==="string"&&value.trim()) ?? "";

function validCategoryAllocations(tx, totalPaise) {
  if (!Array.isArray(tx.allocations) || tx.allocations.length < 2) return null;
  const seen = new Set(), allocations = [];
  let sum = 0;
  for (const item of tx.allocations) {
    const category = typeof item?.category === "string" ? item.category.trim() : "";
    const amount = paise(item?.amount), key = norm(category);
    if (!category || !key || seen.has(key) || amount === null || amount <= 0) return null;
    seen.add(key); sum += amount; allocations.push({ category, amount });
  }
  return sum === totalPaise ? allocations : null;
}
function categoryBreakdown(query, collections, period) {
  const rowsByCategory = new Map(), warnings = [];
  let total = 0, transactionCount = 0, invalid = 0;
  for (const tx of rows(collections, "transactions")) {
    if (!isRecord(tx) || tx.balanceAffecting === false || tx.kind !== "Expense") continue;
    if (!validDate(tx.date)) { invalid++; continue; }
    if (tx.date > period.end || (period.start && tx.date < period.start)) continue;
    const amount = paise(tx.amount);
    if (amount === null || amount <= 0) { invalid++; continue; }
    let allocations;
    if (tx.allocations !== undefined) {
      allocations = validCategoryAllocations(tx, amount);
      if (!allocations) { invalid++; continue; }
    } else allocations = [{ category: firstText(tx, ["category"]) || "Uncategorised", amount }];
    transactionCount++;
    total += amount;
    for (const allocation of allocations) rowsByCategory.set(allocation.category, (rowsByCategory.get(allocation.category) ?? 0) + allocation.amount);
  }
  if (invalid) warnings.push(invalid + " expense record(s) had invalid amounts, dates or split allocations and were excluded.");
  const ranked = [...rowsByCategory.entries()].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
  const compare = query.match(/\bcompare\s+(.+?)\s+(?:vs\.?|versus|and)\s+(.+?)(?:\s+(?:category|spending|expenses?|this|last|previous|current|between|from)\b|[?.!,]|$)/i);
  if (compare) {
    const find = term => ranked.find(([name]) => norm(name) === norm(term) || norm(name).includes(norm(term)));
    const left = find(compare[1]), right = find(compare[2]);
    if (!left || !right || left[0] === right[0]) return { reply: "I couldn't resolve two distinct saved expense categories for that comparison. Please use the exact category names.", warnings };
    return { reply: "Category spending comparison for " + period.label + ": " + left[0] + " " + money(left[1]) + " versus " + right[0] + " " + money(right[1]) + ". Difference: " + money(Math.abs(left[1]-right[1])) + (left[1] >= right[1] ? " more in " + left[0] : " more in " + right[0]) + ". Total expenses across all categories: " + money(total) + " across " + transactionCount + " transaction(s).", warnings };
  }
  if (!ranked.length) return { reply: "No recorded expense categories were found for " + period.label + ".", warnings };
  return { reply: "Expense breakdown by category for " + period.label + ": " + ranked.map(([name,value]) => name + " " + money(value)).join("; ") + ". Total: " + money(total) + " across " + transactionCount + " transaction(s). Split expenses are allocated by their saved category amounts.", warnings };
}

export function transactionSearchDetail(query, collections, asOfDate) {
  const q=String(query??"");
  if (/\b(?:budget|investments?|mutual fund|fund categories|lending\s+pool|pool funding|funding source|funded the pool|added to the pool)\b/i.test(q)) return null;
  const hasTransactionTarget=/\btransactions?\b/i.test(q) || /\bcash\s+expenses?\b/i.test(q) || /\b(?:merchant|notes?|tagged|cash wallet|upi|category|categories)\b/i.test(q) || /\bcategory[- ]wise\b/i.test(q) || /\b(?:from|in)\s+(?:my\s+)?[a-z0-9 &.-]+\s+account\b/i.test(q) || /\b(?:payment|payments|purchase|purchases|transaction|transactions)\s+(?:made\s+)?to\s+[a-z0-9 &.-]+/i.test(q) || /\b(?:paid|pay)\s+to\s+[a-z0-9 &.-]+/i.test(q) || /\b(?:how\s+often|how\s+many\s+times)\s+(?:did\s+i\s+)?pay\s+[a-z0-9 &.-]+/i.test(q) || /\bcompare\b.+\b(?:vs\.?|versus)\b/i.test(q);
  const explicitSearch=hasTransactionTarget && /\b(?:find|search|show|list|which|how many|count|largest|highest|total|how much|compare)\b/i.test(q) && !/\b(?:upcoming|due|commitment|recurring)\b/i.test(q);
  if(!explicitSearch)return null;
  const period=periodFor(q,asOfDate);
  if (period.error) return { reply: period.error, intent: "transaction_search_detail", period: null, warnings: [] };
  const categoryBreakdownIntent = /\b(?:by category|category[- ]wise|category breakdown|breakdown by category|spending categories|expense categories)\b/i.test(q) || /\bcompare\b.+\b(?:vs\.?|versus)\b/i.test(q);
  if (categoryBreakdownIntent) { const result = categoryBreakdown(q, collections, period); return { reply: result.reply, intent: "transaction_category_breakdown", period: period.kind, warnings: result.warnings }; }
  const kind=/\b(?:income|salary|credits?)\b/i.test(q)?"Income":/\b(?:expense|expenses|spent|spending|debits?|payments?|purchases?|paid|pay)\b/i.test(q)?"Expense":null;
  const categoryMatch=q.match(/\b(?:category|tagged as|tagged)\s+['"]?([a-z][a-z0-9 &-]{1,35}?)['"]?(?:\s+(?:this|last|previous|current|in|during|from|above|below|for)\b|[?.!,]|$)/i);
  const quoted=q.match(/\b(?:note|notes)\b[^'"]*['"]([^'"]+)['"]/i);
  const noteTerm=quoted?.[1] ?? ( /\bnotes?\b/i.test(q) ? (q.match(/\b(?:containing|mentioning|mentions|word|mention)\s+([a-z][a-z0-9 -]{2,35})/i)?.[1] ?? null) : null);
  const merchantMatch=q.match(/\bmerchant\s+['"]?([a-z0-9 &.-]+?)['"]?(?:\s+(?:in|during|this|last|previous|current|between|and|date|order)\b|[?.!,]|$)/i) ?? q.match(/\b(?:payment|payments|purchase|purchases|transaction|transactions)\s+(?:made\s+)?to\s+['"]?([a-z0-9 &.-]+?)['"]?(?:\s+(?:in|during|this|last|previous|current|between|and|date|order)\b|[?.!,]|$)/i) ?? q.match(/\b(?:paid|pay)\s+to\s+['"]?([a-z0-9 &.-]+?)['"]?(?:\s+(?:in|during|this|last|previous|current|between|and|date|order)\b|[?.!,]|$)/i) ?? q.match(/\b(?:how\s+often|how\s+many\s+times)\s+(?:did\s+i\s+)?pay\s+['"]?([a-z0-9 &.-]+?)['"]?(?:[?.!,]|$)/i);
  const accountMatch=q.match(/\b(?:from|in)\s+(?:my\s+)?([a-z0-9 &.-]+?)\s+account\b/i);
  const wallet=/\bcash wallet\b/i.test(q);
  const cashMode=/\bcash\s+(?:expenses?|payments?|purchases?)\b/i.test(q) || /\bpaid\s+in\s+cash\b/i.test(q);
  const upi=/\bupi\b/i.test(q);
  const thresholdMatch=q.match(/\b(?:above|over|greater than|more than)\s+₹?\s*([\d,]+(?:\.\d{1,2})?)/i);
  const threshold=thresholdMatch?paise(Number(thresholdMatch[1].replace(/,/g,""))):null;
  const accounts=rows(collections,"accounts").filter(isRecord);
  let account=null;
  if(accountMatch){
    const target=norm(accountMatch[1]),matches=accounts.filter(a=>{const name=norm(a.name??a.accountName);return name===target||name.startsWith(target+" ");});
    if(matches.length!==1)return {reply:matches.length?"I found more than one account with that name. Please specify the full account name.":"I couldn't find that account, so I haven't broadened the search.",intent:"transaction_search_detail",period:period.kind,warnings:[]};
    account=matches[0];
  }
  const selected=[],warnings=[];
  let invalid=0;
  for(const tx of rows(collections,"transactions")){
    if(!isRecord(tx)||tx.balanceAffecting===false)continue;
    if(tx.kind!=="Expense"&&tx.kind!=="Income")continue;
    if(!validDate(tx.date)){invalid++;continue;}
    if(tx.date>period.end||(period.start&&tx.date<period.start))continue;
    if(kind&&tx.kind!==kind)continue;
    const amount=paise(tx.amount);if(amount===null||amount<=0){invalid++;continue;}
    const category=firstText(tx,["category"]);
    let matchedAmount = amount, matchedCategory = category;
    if (categoryMatch) {
      if (tx.allocations !== undefined) {
        const allocations = validCategoryAllocations(tx, amount);
        if (!allocations) { invalid++; continue; }
        const matches = allocations.filter(item => norm(item.category).includes(norm(categoryMatch[1])));
        if (!matches.length) continue;
        matchedAmount = matches.reduce((sum,item) => sum + item.amount, 0);
        matchedCategory = matches.map(item => item.category).join(", ");
      } else if (!norm(category).includes(norm(categoryMatch[1]))) continue;
    }
    const note=firstText(tx,["note","notes","description"]);
    if(noteTerm&&!norm(note).includes(norm(noteTerm)))continue;
    const merchant=firstText(tx,["merchant","payee","merchantName"]);
    if(merchantMatch&&!norm(merchant).includes(norm(merchantMatch[1])))continue;
    if(account&&tx.accountId!==account.id)continue;
    if(wallet&&!/cash/i.test(String(tx.paymentMode??tx.sourceMode??""))&&!accounts.some(a=>a.id===tx.accountId&&a.type==="Cash"))continue;
    if(cashMode&&!/cash/i.test(String(tx.paymentMode??tx.paymentMethod??tx.sourceMode??"")))continue;
    if(upi&&!/upi/i.test(String(tx.paymentMode??tx.paymentMethod??"")))continue;
    if(threshold!==null&&matchedAmount<=threshold)continue;
    selected.push({tx,amount:matchedAmount,category:matchedCategory,merchant,note});
  }
  if(invalid)warnings.push(invalid+" transaction record(s) had invalid dates, amounts or split allocations and were excluded.");
  selected.sort((a,b)=>b.tx.date.localeCompare(a.tx.date)||String(b.tx.id??"").localeCompare(String(a.tx.id??"")));
  const total=selected.reduce((sum,item)=>sum+item.amount,0);
  const countIntent=/\b(?:how many|count|number of|how often)\b/i.test(q);
  const amountIntent=/\b(?:how much|total|spend|spent|spending|paid)\b/i.test(q)&&! /\b(?:find|show|list)\b/i.test(q);
  const largest=/\b(?:largest|highest|biggest)\b/i.test(q);
  if(largest&&selected.length){selected.sort((a,b)=>b.amount-a.amount);const x=selected[0];return {reply:"Your largest matching "+x.tx.kind.toLowerCase()+" was "+money(x.amount)+" on "+x.tx.date+(x.category?" in "+x.category:"")+".",intent:"transaction_search_detail",period:period.kind,warnings};}
  if(countIntent)return {reply:selected.length+" matching transaction(s) found for "+period.label+".",intent:"transaction_search_detail",period:period.kind,warnings};
  if(amountIntent)return {reply:"Your matching "+(kind??"")+" transactions for "+period.label+" total "+money(total)+" across "+selected.length+" record(s).",intent:"transaction_search_detail",period:period.kind,warnings};
  if(!selected.length)return {reply:"No matching transactions were found for "+period.label+".",intent:"transaction_search_detail",period:period.kind,warnings};
  const lines=selected.slice(0,10).map((item,index)=>(index+1)+". "+item.tx.date+" — "+item.tx.kind+" "+money(item.amount)+(item.category?" · "+item.category:"")+(item.merchant?" · "+item.merchant:"")+(item.note?" · "+item.note:""));
  return {reply:"Matching transactions for "+period.label+": "+lines.join("; ")+(selected.length>10?"; and "+(selected.length-10)+" more":"")+".",intent:"transaction_search_detail",period:period.kind,warnings};
}
