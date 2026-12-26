import { getLendingInterestPosition, lendingOutstanding } from "./lending-interest";
import { borrowerIdentity } from "./lending-borrowers";

type Repayment = Record<string, unknown> & { id: string; principal: number; interest: number; date: string };
type Loan = Record<string, unknown> & { id: string; borrower: string; principal: number; date: string; repayments: Repayment[] };

const n = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const validDate = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const csvCell = (value: unknown) => {
  // Preserve real numeric values (especially negative Pool outflows) as spreadsheet numbers.
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  let text = String(value ?? "");
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

export type LendingPoolCsvRow = {
  date: string;
  movement: string;
  amount: number | null;
  endOfDayBalance: number | null;
  principal: number | null;
  interest: number | null;
  sourceDetails: string;
  countedBalance: number | null;
  calculatedBalance: number | null;
  variance: number | null;
};

export function buildLendingPoolCsv(rows: LendingPoolCsvRow[]) {
  const header = ["Date", "Movement", "Amount (₹)", "End-of-day Pool balance (₹)", "Principal movement (₹)", "Interest received (₹)", "Source / details", "Counted balance (₹)", "Calculated balance (₹)", "Reconciliation variance (₹)"];
  return "\uFEFF" + [header, ...rows.map(row => [
    validDate(row.date) ? row.date : row.date || "Undated", row.movement, row.amount, row.endOfDayBalance,
    row.principal, row.interest, row.sourceDetails, row.countedBalance, row.calculatedBalance, row.variance,
  ])].map(row => row.map(csvCell).join(",")).join("\r\n");
}

export function buildBorrowerStatement(loans: Loan[], accounts: { id: string; name: string }[], asOfDate: string) {
  const positions = loans.map(loan => getLendingInterestPosition(loan, asOfDate));
  const summary = {
    principalLent: loans.reduce((sum, loan) => sum + n(loan.principal), 0),
    principalRecovered: loans.reduce((sum, loan) => sum + n(loan.principal) - lendingOutstanding(loan), 0),
    outstandingPrincipal: loans.reduce((sum, loan) => sum + lendingOutstanding(loan), 0),
    interestDue: positions.reduce((sum, position) => sum + position.totalDue, 0),
    interestReceived: positions.reduce((sum, position) => sum + position.received, 0),
    interestPending: positions.reduce((sum, position) => sum + position.pending, 0),
    advanceCredit: positions.reduce((sum, position) => sum + position.prepaid, 0),
  };
  const events: Array<Record<string, unknown>> = [];
  loans.forEach((loan, loanIndex) => {
    const loanNumber = loanIndex + 1;
    const modeLabel = (mode: unknown, accountId: unknown) => mode === "Lending Pool" ? "Lending Pool" : mode === "Cash" ? "Cash Wallet" : accounts.find(account => account.id === accountId)?.name ?? "Account unavailable";
    events.push({ date: loan.date, event: "Principal lent", borrower: loan.borrower, borrowerKey: borrowerIdentity(loan), loanNumber, principalLent: n(loan.principal), principalRecovered: 0, interestDue: 0, interestReceived: 0, mode: modeLabel(loan.paymentMode, loan.accountId), historical: loan.balanceAffecting === false, sequence: events.length });
    loan.repayments.forEach(repayment => events.push({
      date: repayment.date, event: n(repayment.principal) > 0 ? "Principal repayment" : "Interest received", borrower: loan.borrower, borrowerKey: borrowerIdentity(loan), loanNumber,
      principalLent: 0, principalRecovered: n(repayment.principal), interestDue: n(repayment.interestDue),
      interestReceived: n(repayment.interest), months: repayment.interestMonths ?? "",
      mode: modeLabel(repayment.paymentMode, repayment.accountId), historical: repayment.balanceAffecting === false, sequence: events.length,
    }));
  });
  events.sort((a, b) => {
    const ad = validDate(a.date) ? String(a.date) : "", bd = validDate(b.date) ? String(b.date) : "";
    if (!ad && !bd) return n(a.sequence) - n(b.sequence);
    if (!ad) return 1; if (!bd) return -1;
    return ad.localeCompare(bd) || (a.event === "Principal lent" ? -1 : 1) - (b.event === "Principal lent" ? -1 : 1) || n(a.sequence) - n(b.sequence);
  });
  const runningByBorrower = new Map<string, number>();
  events.forEach(event => {
    if (!validDate(event.date)) { event.runningBalance = null; return; }
    const key = String(event.borrowerKey ?? "");
    const running = (runningByBorrower.get(key) ?? 0) + n(event.principalLent) - n(event.principalRecovered);
    runningByBorrower.set(key, running);
    event.runningBalance = running;
  });
  return { summary, events, loans };
}

export function buildBorrowerStatementCsv(statement: ReturnType<typeof buildBorrowerStatement>, borrower: string, asOfDate: string) {
  const s = statement.summary;
  const rows: unknown[][] = [
    ["Borrower", borrower], ["Statement as of", asOfDate],
    ["Statement note", "Interest due is not income until actually received. Advance interest is carried forward against later accruals. Same-day events are ordered with lending before repayments because event times are not stored. Undated events are retained but excluded from chronological running balance."],
    ["Total principal lent", s.principalLent], ["Principal recovered", s.principalRecovered], ["Outstanding principal", s.outstandingPrincipal],
    ["Interest due", s.interestDue], ["Interest received", s.interestReceived], ["Interest pending", s.interestPending], ["Advance interest credit", s.advanceCredit], [],
    ["Date", "Borrower", "Event", "Loan #", "Principal lent", "Principal recovered", "Interest due", "Interest received", "Running principal", "Received via / paid from", "Balance treatment"],
  ];
  statement.events.forEach(event => rows.push([
    validDate(event.date) ? event.date : "Undated", event.borrower, event.event, event.loanNumber, event.principalLent, event.principalRecovered,
    event.interestDue, event.interestReceived, event.runningBalance === null ? "Not calculated" : event.runningBalance,
    event.mode, event.historical ? "Historical · balance unchanged" : "Standard",
  ]));
  statement.loans.forEach((loan, index) => {
    rows.push([], ["Loan details", index + 1, loan.borrower, loan.date, "Principal", loan.principal, "Outstanding", lendingOutstanding(loan), "Monthly rate (%)", loan.monthlyInterestRate ?? ""]);
    rows.push(["Repayment date", "Principal received", "Interest due snapshot", "Interest actually received", "Interest months", "Received via"]);
    loan.repayments.slice().sort((a,b) => String(a.date).localeCompare(String(b.date))).forEach(repayment => rows.push([
      validDate(repayment.date) ? repayment.date : "Undated", n(repayment.principal), n(repayment.interestDue), n(repayment.interest),
      repayment.interestMonths ?? "", repayment.paymentMode === "Lending Pool" ? "Lending Pool" : repayment.paymentMode === "Cash" ? "Cash Wallet" : "Account",
    ]));
  });
  return "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
}

const pdfText = (value: unknown) => String(value ?? "").replace(/₹/g, "INR ").replace(/[^\x20-\x7E]/g, " ").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
type PdfPage = { commands: string[]; y: number };
export function buildBorrowerStatementPdf(statement: ReturnType<typeof buildBorrowerStatement>, borrower: string, asOfDate: string) {
  const s = statement.summary;
  const money = (value: number) => "INR " + Math.abs(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pages: PdfPage[] = [];
  const navy = [0.10, 0.16, 0.27], muted = [0.39, 0.44, 0.52], ink = [0.12, 0.16, 0.23];
  const teal = [0.05, 0.43, 0.42], pale = [0.94, 0.96, 0.97], line = [0.87, 0.89, 0.92], white = [1,1,1];
  const rgb = (c: number[]) => c.map(v => v.toFixed(3)).join(" ");
  const page = () => { const p={commands:[] as string[],y:0}; pages.push(p); return p; };
  const rect = (p:PdfPage,x:number,y:number,w:number,h:number,fill:number[],stroke?:number[]) => {
    p.commands.push(rgb(fill)+" rg "+(stroke?rgb(stroke)+" RG ":"")+x+" "+y+" "+w+" "+h+" re "+(stroke?"B":"f"));
  };
  const rule = (p:PdfPage,x:number,y:number,w:number,color=line) => p.commands.push(rgb(color)+" RG 0.6 w "+x+" "+y+" m "+(x+w)+" "+y+" l S");
  const text = (p:PdfPage,x:number,y:number,value:unknown,size=9,color=ink,bold=false) =>
    p.commands.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+rgb(color)+" rg 1 0 0 1 "+x+" "+y+" Tm ("+pdfText(value)+") Tj ET");
  const fit = (value:unknown,maxChars:number) => {
    const raw=String(value??"");
    if(raw.length<=maxChars)return raw;
    return maxChars>1?raw.slice(0,maxChars-1)+"…":raw.slice(0,maxChars);
  };
  const wrap = (value:unknown,maxChars:number) => {
    const words=String(value??"").split(/\s+/); const out:string[]=[]; let current="";
    words.forEach(word=>{if(!word)return;if(current&&current.length+word.length+1>maxChars){out.push(current);current=word;}else current+=(current?" ":"")+word;});
    if(current)out.push(current);return out.length?out:[""];
  };
  const header = (p:PdfPage,section:string,first=false) => {
    rect(p,0,0,595,842,white); rect(p,0,770,595,72,navy); rect(p,36,790,30,30,teal);
    text(p,42,800,"MM",10,white,true); text(p,78,809,"MY MONEY",11,white,true);
    text(p,78,793,"PERSONAL LENDING STATEMENT",7,[0.80,0.85,0.91],true);
    text(p,420,801,section.toUpperCase(),7,[0.80,0.85,0.91],true);
    if(first){text(p,36,738,"BORROWER STATEMENT",19,navy,true);text(p,36,717,borrower,12,ink,true);
      text(p,36,699,"Prepared on "+asOfDate,8,muted);text(p,424,717,"PRIVATE RECORD",7,teal,true);rule(p,36,685,523);p.y=665;
    }else{text(p,36,744,borrower+"  /  "+section,10,navy,true);text(p,36,727,"Statement as of "+asOfDate,7,muted);rule(p,36,713,523);p.y=693;}
  };
  const footer = (p:PdfPage,index:number,total:number) => {
    rule(p,36,43,523);text(p,36,27,"CONFIDENTIAL  -  FOR PERSONAL RECORDS",6,muted,true);
    text(p,500,27,"PAGE "+(index+1)+" OF "+total,6,muted,true);
  };
  const sectionTitle=(p:PdfPage,label:string,sub?:string)=>{
    text(p,36,p.y,label.toUpperCase(),8,teal,true);p.y-=14;
    if(sub){text(p,36,p.y,sub,7,muted);p.y-=13;}
  };
  const card=(p:PdfPage,x:number,y:number,w:number,label:string,value:number,accent:number[])=>{
    rect(p,x,y,w,46,pale,line);rect(p,x,y,3,46,accent);
    text(p,x+11,y+32,label.toUpperCase(),6,muted,true);text(p,x+11,y+13,money(value),10,navy,true);
  };
  const tableHeader=(p:PdfPage,cols:{x:number;label:string}[],y:number)=>{
    rect(p,36,y-7,523,22,navy);cols.forEach(c=>text(p,c.x,y,c.label,6.2,white,true));
  };
  const ensure=(p:PdfPage,needed:number,section:string)=>{
    if(p.y-needed<62){const next=page();header(next,section);return next;}return p;
  };

  let p=page();header(p,"Overview",true);
  sectionTitle(p,"Financial snapshot","All amounts in Indian rupees (INR)");
  const cw=253,gap=17,y=p.y-46;
  card(p,36,y,cw,"Principal lent",s.principalLent,teal);
  card(p,36+cw+gap,y,cw,"Principal recovered",s.principalRecovered,muted);
  card(p,36,y-54,cw,"Outstanding principal",s.outstandingPrincipal,navy);
  card(p,36+cw+gap,y-54,cw,"Interest received",s.interestReceived,teal);
  card(p,36,y-108,cw,"Interest due",s.interestDue,navy);
  card(p,36+cw+gap,y-108,cw,"Interest pending",s.interestPending,[0.70,0.39,0.12]);
  card(p,36,y-162,cw,"Advance interest credit",s.advanceCredit,teal);
  text(p,36,y-184,"Interest due is not income until actually received.",7,muted);
  p.y=y-208;
  sectionTitle(p,"Principal movement ledger","Chronological events; interest is shown separately and never added to principal.");
  p.y-=10; // Keep the subtitle clear of the ledger table header below it.
  const cols=[{x:40,label:"DATE"},{x:112,label:"ACTIVITY"},{x:206,label:"LOAN"},{x:248,label:"LENT"},{x:310,label:"RETURNED"},{x:382,label:"INT. RECEIVED"},{x:475,label:"BALANCE"}];
  tableHeader(p,cols,p.y);p.y-=24;
  statement.events.forEach(event=>{
    p=ensure(p,25,"Principal movement ledger");
    const values=[validDate(event.date)?String(event.date):"Undated",String(event.event).replace("Principal repayment","Principal return").replace("Interest received","Interest only")+" · "+String(event.borrower??""),"#"+event.loanNumber,
      n(event.principalLent)?money(n(event.principalLent)):"-",n(event.principalRecovered)?money(n(event.principalRecovered)):"-",
      n(event.interestReceived)?money(n(event.interestReceived)):"-",event.runningBalance===null?"-":money(n(event.runningBalance))];
    const ledgerWidths=[11,28,4,10,10,12,13];
    values.forEach((v,i)=>text(p,cols[i].x,p.y,fit(v,ledgerWidths[i]),i===1?5.8:5.6,i===6?navy:ink,i===6));
    if(event.historical)text(p,112,p.y-9,"Historical entry - balance unchanged",5.5,muted);
    rule(p,36,p.y-6,523);p.y-=24;
  });
  p=ensure(p,85,"Loan details");sectionTitle(p,"Loan-by-loan details","Each loan includes its repayment history and recorded interest snapshots.");
  statement.loans.forEach((loan,index)=>{
    p=ensure(p,loan.repayments.length?112:75,"Loan details");
    rect(p,36,p.y-48,523,42,pale,line);
    text(p,47,p.y-22,fit("LOAN "+(index+1)+"  /  "+loan.borrower,58),8,navy,true);
    text(p,47,p.y-38,fit("Started "+loan.date+"   |   Rate "+n(loan.monthlyInterestRate)+"% per month   |   Principal "+money(n(loan.principal)),76),6.2,muted);
    text(p,400,p.y-22,"OUTSTANDING",5.8,muted,true);text(p,400,p.y-39,money(lendingOutstanding(loan)),8,navy,true);
    p.y-=62;
    if(!loan.repayments.length){text(p,48,p.y,"No repayments recorded.",7,muted);p.y-=20;return;}
    const repaymentCols=[{x:43,label:"DATE"},{x:130,label:"PRINCIPAL"},{x:225,label:"INTEREST DUE"},{x:330,label:"INTEREST RECEIVED"},{x:455,label:"MONTHS"}];
    p=ensure(p,30,"Loan details");tableHeader(p,repaymentCols,p.y);p.y-=23;
    loan.repayments.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).forEach(repayment=>{
      if(p.y-22<62){p=page();header(p,"Loan details");tableHeader(p,repaymentCols,p.y);p.y-=23;}
      const vals=[validDate(repayment.date)?repayment.date:"Undated",money(n(repayment.principal)),money(n(repayment.interestDue)),money(n(repayment.interest)),String(repayment.interestMonths??"-")];
      const repaymentWidths=[12,12,13,16,7];
      vals.forEach((v,i)=>text(p,repaymentCols[i].x,p.y,fit(v,repaymentWidths[i]),5.8,ink,i===3));
      if(repayment.balanceAffecting===false)text(p,130,p.y-9,"Historical - account balance unchanged",5.3,muted);
      rule(p,36,p.y-5,523);p.y-=22;
    });
    p.y-=9;
  });
  p=ensure(p,95,"Statement notes");sectionTitle(p,"Statement notes");
  const notes=[
    "Interest due and interest actually received are separate figures. Only interest actually received is treated as income.",
    "Advance interest is carried forward against later accruals; pending interest and advance credit are shown separately.",
    "Same-day events are ordered with lending before repayments because event times are not stored.",
    "Undated historical events are retained in the statement but excluded from chronological running principal balance.",
    "Historical entries marked as balance unchanged are included for record continuity and do not alter the current account balance."
  ];
  notes.forEach(note=>{p=ensure(p,30,"Statement notes");wrap(note,105).forEach(line=>{text(p,42,p.y,"- "+line,7,muted);p.y-=10;});p.y-=5;});

  const objects:string[]=[];
  objects[1]="<< /Type /Catalog /Pages 2 0 R >>";
  objects[2]="<< /Type /Pages /Kids ["+pages.map((_,i)=>(5+i*2)+" 0 R").join(" ")+"] /Count "+pages.length+" >>";
  objects[3]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  pages.forEach((pg,index)=>{
    footer(pg,index,pages.length);const stream=pg.commands.join("\n");
    const pageObject=5+index*2,contentObject=pageObject+1;
    objects[pageObject]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+contentObject+" 0 R >>";
    objects[contentObject]="<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream";
  });
  let data="%PDF-1.4\n%MyMoney\n";const offsets=[0];
  for(let i=1;i<objects.length;i++){offsets[i]=data.length;data+=i+" 0 obj\n"+objects[i]+"\nendobj\n";}
  const xref=data.length;data+="xref\n0 "+objects.length+"\n0000000000 65535 f \n";
  for(let i=1;i<objects.length;i++)data+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
  data+="trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
  return new Blob([data],{type:"application/pdf"});
}
