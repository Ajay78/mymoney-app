const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const rows = (collections, key) => Array.isArray(collections?.[key]) ? collections[key] : [];
const validDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00Z"));
const paise = value => {
  const n = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  const scaled = n * 100, rounded = Math.round(scaled);
  return Number.isFinite(n) && Number.isSafeInteger(rounded) && Math.abs(scaled-rounded)<1e-6 ? rounded : null;
};
const add = (a,b) => { const n=a+b; if(!Number.isSafeInteger(n)) throw new Error("Financial total exceeds safe range."); return n; };
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100);
const norm = s => String(s ?? "").toLocaleLowerCase().replace(/[^a-z0-9]+/g," ").trim();

function movementWindow(query, asOfDate) {
  const [year,month,day]=asOfDate.split("-").map(Number);
  const monthStart = (y,m) => new Date(Date.UTC(y,m-1,1)).toISOString().slice(0,10);
  const monthEnd = (y,m) => new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
  let start=null,end=asOfDate,label="all recorded history";
  if (/\b(?:this|current) month\b/i.test(query)) { start=monthStart(year,month); label="this month"; }
  else if (/\b(?:last|previous|prior) month\b/i.test(query)) {
    const d=new Date(Date.UTC(year,month-2,1)); start=d.toISOString().slice(0,10); end=monthEnd(d.getUTCFullYear(),d.getUTCMonth()+1); label="last month";
  } else {
    const days=query.match(/\b(?:last|past)\s+(7|14|30|60|90)\s+days?\b/i);
    if(days){ const d=new Date(Date.UTC(year,month-1,day-(Number(days[1])-1))); start=d.toISOString().slice(0,10); label="the last "+days[1]+" days"; }
    else if (/\bthis week\b/i.test(query)) {
      const d=new Date(Date.UTC(year,month-1,day)); const weekday=(d.getUTCDay()+6)%7;
      d.setUTCDate(d.getUTCDate()-weekday); start=d.toISOString().slice(0,10); label="this week";
    } else {
      const named=query.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(20\d{2}))?\b/i);
      if(named){ const m=["january","february","march","april","may","june","july","august","september","october","november","december"].indexOf(named[1].toLowerCase())+1; const y=Number(named[2] ?? year); start=monthStart(y,m); end=monthEnd(y,m); if(end>asOfDate) end=asOfDate; label=named[1]+" "+y; }
    }
  }
  return {start,end,label};
}

export function accountMovementDetail(query, collections, asOfDate) {
  if (!/\b(?:movement|moved|moving|credits?|debits?|withdrawals?|deposits?|transfers?|added to|deducted from|balance change|balance changed|money in|money out|income and expenses|inflow|outflow)\b/i.test(query)) return null;
  const accounts=rows(collections,"accounts").filter(a=>isRecord(a)&&typeof a.id==="string");
  const q=norm(query);
  const ignored=new Set(["show","break","down","money","moving","move","moved","from","into","out","in","my","the","this","that","account","accounts","bank","balance","change","changed","month","last","previous","current","week","days","day","credits","credit","debits","debit","withdrawals","withdrawal","deposits","deposit","transfers","transfer","separate","spending","spent","income","expenses","expense","explain","how","much","did","was","were","what","are","is","for","over","since","start","of","all","recorded","history","added","deducted","using","cash","wallet","please","and","your","into","between","from"]);
  const tokens=q.split(" ").filter(t=>t.length>=3&&!ignored.has(t));
  const ranked=accounts.map(account=>{
    const name=norm(account.name ?? account.accountName);
    const nameTokens=name.split(" ").filter(Boolean);
    const exact=name && (" "+q+" ").includes(" "+name+" ");
    const overlap=nameTokens.filter(t=>tokens.includes(t)).length;
    return {account,exact,overlap,coverage:nameTokens.length?overlap/nameTokens.length:0};
  }).filter(x=>x.exact||x.overlap>0).sort((a,b)=>Number(b.exact)-Number(a.exact)||b.coverage-a.coverage||b.overlap-a.overlap);
  const top=ranked[0];
  if(!top || (ranked.length>1 && top.exact===ranked[1].exact && top.coverage===ranked[1].coverage && top.overlap===ranked[1].overlap))
    return {reply:top?"I found more than one matching account. Please specify the full account name so I don't mix balances or movements.":"I couldn't identify the account for this movement question. Please specify its account name.",intent:"account_movement_detail",warnings:[]};
  const account=top.account, window=movementWindow(query,asOfDate);
  let credits=0,debits=0,transferIn=0,transferOut=0,adjustmentsIn=0,adjustmentsOut=0,entries=0,incomplete=false;
  const include=(date)=>validDate(date)&&date<=window.end&&(!window.start||date>=window.start);
  const amount=(v)=>{const n=paise(v);return n!==null&&n>0?n:null;};
  for(const tx of rows(collections,"transactions")){
    if(!isRecord(tx)||tx.balanceAffecting===false)continue;
    if(!validDate(tx.date)){if(tx.accountId===account.id||tx.toAccountId===account.id)incomplete=true;continue;}
    if(!include(tx.date))continue;
    const n=amount(tx.amount); if(n===null){if(tx.accountId===account.id||tx.toAccountId===account.id)incomplete=true;continue;}
    if(tx.kind==="Transfer"){
      if(tx.accountId===account.id){debits=add(debits,n);transferOut=add(transferOut,n);entries++;}
      if(tx.toAccountId===account.id){credits=add(credits,n);transferIn=add(transferIn,n);entries++;}
    } else if(tx.accountId===account.id){
      if(tx.kind==="Income"){credits=add(credits,n);entries++;}
      else if(tx.kind==="Expense"){debits=add(debits,n);entries++;}
      else incomplete=true;
    }
  }
  for(const adj of rows(collections,"cashAdjustments")){
    if(!isRecord(adj)||adj.accountId!==account.id)continue;
    if(!validDate(adj.date)){incomplete=true;continue;} if(!include(adj.date))continue;
    const n=amount(adj.amount);if(n===null){incomplete=true;continue;}
    if(adj.direction==="increase"){credits=add(credits,n);adjustmentsIn=add(adjustmentsIn,n);entries++;}
    else if(adj.direction==="decrease"){debits=add(debits,n);adjustmentsOut=add(adjustmentsOut,n);entries++;}
    else incomplete=true;
  }
  // Lending disbursements and repayments are part of account movement, not ordinary expenses.
  for(const loan of rows(collections,"lendingLoans")){
    if(!isRecord(loan)||loan.balanceAffecting===false)continue;
    if(loan.paymentMode==="Account"&&loan.accountId===account.id&&include(loan.date)){
      const n=amount(loan.principal);if(n===null)incomplete=true;else{debits=add(debits,n);entries++;}
    }
    for(const repayment of Array.isArray(loan.repayments)?loan.repayments:[]){
      if(!isRecord(repayment)||repayment.balanceAffecting===false)continue;
      const mode=repayment.paymentMode??loan.paymentMode;
      if(mode!=="Account"||!include(repayment.date))continue;
      if(repayment.cashBalanceTreatment==="exclude")continue;
      if(repayment.cashBalanceTreatment!==undefined&&repayment.cashBalanceTreatment!=="include"){incomplete=true;continue;}
      if(!repayment.accountId){incomplete=true;continue;}
      if(repayment.accountId!==account.id)continue;
      const principal=paise(repayment.principal??0);
      if(principal===null||principal<0){incomplete=true;continue;}
      if(principal>0){credits=add(credits,principal);entries++;}
    }
  }
  for(const fund of rows(collections,"lendingPoolFunds")){
    if(!isRecord(fund)||fund.balanceAffecting===false||fund.sourceMode!=="Account"||fund.accountId!==account.id||!include(fund.date))continue;
    const n=amount(fund.amount);if(n===null){incomplete=true;continue;}debits=add(debits,n);entries++;
  }
  const warnings=incomplete?["Some linked account movement records were incomplete and may be excluded."]: [];
  const net=credits-debits;
  const reply="For "+String(account.name??account.accountName??"this account")+", "+window.label+": credits "+money(credits)+" and debits "+money(debits)+", net movement "+(net>=0?"up ":"down ")+money(Math.abs(net))+". Transfers in "+money(transferIn)+", transfers out "+money(transferOut)+". Account adjustments in "+money(adjustmentsIn)+", out "+money(adjustmentsOut)+". "+entries+" recorded movement entry/entries."+(incomplete?" Some records were incomplete, so this breakdown may be partial.":"");
  return {reply,intent:"account_movement_detail",warnings};
}
