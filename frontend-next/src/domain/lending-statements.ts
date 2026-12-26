import { getLendingInterestPosition, lendingOutstanding } from "./lending-interest";

type Repayment = Record<string, unknown> & { id: string; principal: number; interest: number; date: string };
type Loan = Record<string, unknown> & { id: string; borrower: string; principal: number; date: string; repayments: Repayment[] };

const n = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const validDate = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const csvCell = (value: unknown) => {
  let text = String(value ?? "");
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};
const borrowerKey = (loan: Loan) => loan.borrower.trim().toLocaleLowerCase();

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
    events.push({ date: loan.date, event: "Principal lent", loanNumber, principalLent: n(loan.principal), principalRecovered: 0, interestDue: 0, interestReceived: 0, mode: modeLabel(loan.paymentMode, loan.accountId), historical: loan.balanceAffecting === false, sequence: events.length });
    loan.repayments.forEach(repayment => events.push({
      date: repayment.date, event: n(repayment.principal) > 0 ? "Principal repayment" : "Interest received", loanNumber,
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
  let running = 0;
  events.forEach(event => { if (validDate(event.date)) { running += n(event.principalLent) - n(event.principalRecovered); event.runningBalance = running; } else event.runningBalance = null; });
  return { summary, events, loans };
}

export function buildBorrowerStatementCsv(statement: ReturnType<typeof buildBorrowerStatement>, borrower: string, asOfDate: string) {
  const s = statement.summary;
  const rows: unknown[][] = [
    ["Borrower", borrower], ["Statement as of", asOfDate],
    ["Statement note", "Interest due is not income until actually received. Advance interest is carried forward against later accruals. Same-day events are ordered with lending before repayments because event times are not stored. Undated events are retained but excluded from chronological running balance."],
    ["Total principal lent", s.principalLent], ["Principal recovered", s.principalRecovered], ["Outstanding principal", s.outstandingPrincipal],
    ["Interest due", s.interestDue], ["Interest received", s.interestReceived], ["Interest pending", s.interestPending], ["Advance interest credit", s.advanceCredit], [],
    ["Date", "Event", "Loan #", "Principal lent", "Principal recovered", "Interest due", "Interest received", "Running principal", "Received via / paid from", "Balance treatment"],
  ];
  statement.events.forEach(event => rows.push([
    validDate(event.date) ? event.date : "Undated", event.event, event.loanNumber, event.principalLent, event.principalRecovered,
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

const pdfText = (value: unknown) => String(value ?? "").replace(/₹/g, "Rs ").replace(/[^\x20-\x7E]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
export function buildBorrowerStatementPdf(statement: ReturnType<typeof buildBorrowerStatement>, borrower: string, asOfDate: string) {
  const s = statement.summary;
  const money = (value: number) => "Rs " + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const lines = [
    "MY MONEY  |  PERSONAL LENDING STATEMENT", "Borrower: " + borrower, "Statement as of: " + asOfDate, "",
    "SUMMARY", "Principal lent: " + money(s.principalLent), "Principal recovered: " + money(s.principalRecovered),
    "Outstanding principal: " + money(s.outstandingPrincipal), "Interest due: " + money(s.interestDue),
    "Interest received: " + money(s.interestReceived), "Interest pending: " + money(s.interestPending),
    "Advance interest credit: " + money(s.advanceCredit), "",
    "CHRONOLOGICAL PRINCIPAL MOVEMENTS",
    "Date          Event                 Loan     Lent          Recovered     Interest due   Interest rec.   Running balance",
  ];
  statement.events.forEach(event => lines.push([
    validDate(event.date) ? String(event.date) : "Undated", String(event.event), "#" + event.loanNumber,
    n(event.principalLent) ? money(n(event.principalLent)) : "-", n(event.principalRecovered) ? money(n(event.principalRecovered)) : "-",
    n(event.interestDue) ? money(n(event.interestDue)) : "-", n(event.interestReceived) ? money(n(event.interestReceived)) : "-",
    event.runningBalance === null ? "Not calculated" : money(n(event.runningBalance)),
  ].join(" | ")));
  lines.push("", "LOAN AND REPAYMENT DETAILS");
  statement.loans.forEach((loan, index) => {
    lines.push("", "Loan " + (index + 1) + " · " + loan.borrower, "Date: " + loan.date + " · Rate: " + n(loan.monthlyInterestRate) + "% per month",
      "Principal: " + money(n(loan.principal)) + " · Outstanding: " + money(lendingOutstanding(loan)));
    if (!loan.repayments.length) lines.push("No repayments recorded.");
    loan.repayments.slice().sort((a,b) => String(a.date).localeCompare(String(b.date))).forEach(repayment => {
      lines.push(String(repayment.date || "Undated") + " · Principal " + money(n(repayment.principal)) + " · Interest due " + money(n(repayment.interestDue)) +
        " · Interest received " + money(n(repayment.interest)) + " · " + (repayment.paymentMode === "Lending Pool" ? "Lending Pool" : repayment.paymentMode === "Cash" ? "Cash Wallet" : "Account") +
        (repayment.balanceAffecting === false ? " · Historical; balance unchanged" : ""));
    });
  });
  lines.push("", "Notes: Interest actually received is shown separately from interest due. Interest due is not income until received. Same-day events are ordered with lending before repayments because event times are not stored. Undated events are retained but excluded from running balance.", "PRIVATE FINANCIAL RECORDS");
  const pageLines: string[][] = [];
  for (let i = 0; i < lines.length; i += 43) pageLines.push(lines.slice(i, i + 43));
  const pages = pageLines.length ? pageLines : [["MY MONEY"]];
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = "<< /Type /Pages /Kids [" + pages.map((_,i) => (5+i*2)+" 0 R").join(" ") + "] /Count " + pages.length + " >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>";
  pages.forEach((page, index) => {
    const stream = page.map((line, row) => "BT /F1 8 Tf 0.12 0.17 0.24 rg 1 0 0 1 36 " + (790-row*17) + " Tm (" + pdfText(line.slice(0, 112)) + ") Tj ET").join("\n") +
      "\nBT /F1 7 Tf 0.45 0.49 0.55 rg 1 0 0 1 36 24 Tm (PRIVATE FINANCIAL RECORDS · PAGE " + (index+1) + " OF " + pages.length + ") Tj ET";
    const pageObject = 5 + index*2, contentObject = pageObject+1;
    objects[pageObject] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + contentObject + " 0 R >>";
    objects[contentObject] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
  });
  let data = "%PDF-1.4\n%MyMoney\n"; const offsets = [0];
  for (let i=1; i<objects.length; i++) { offsets[i]=data.length; data += i+" 0 obj\n"+objects[i]+"\nendobj\n"; }
  const xref = data.length; data += "xref\n0 "+objects.length+"\n0000000000 65535 f \n";
  for (let i=1; i<objects.length; i++) data += String(offsets[i]).padStart(10,"0")+" 00000 n \n";
  data += "trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
  return new Blob([data], { type: "application/pdf" });
}
