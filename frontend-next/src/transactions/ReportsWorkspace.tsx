import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getWorkspaceSnapshot, subscribeWorkspace } from "./store";
import { buildCategoryMovements, buildLifetimeTotals, buildRecurringMonthlyEstimate, buildReportAlerts, buildReportMonth, buildSixMonthTrend, reportCsvRows, reportToday, shiftReportMonth } from "./reports";
import type { Transaction } from "./ledger";
import "./reports-workspace.css";

const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100);
const compactMoney = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
const monthName = (month: string) => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const safeText = (value: string) => value.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character] ?? character);
const csvCell = (value: string | number) => {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};
const percent = (value: number | null) => value === null ? "—" : `${(value * 100).toFixed(1)}%`;

type PdfLine = { text: string; size?: number; bold?: boolean };

function pdfSafeText(value: string): string {
  return value.replace(/₹/g, "INR ").replace(/[—–]/g, "-").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, "...").replace(/•/g, "-").replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
}
function wrapPdfText(value: string, maxLength = 88): string[] {
  const words = pdfSafeText(value).split(" "), result: string[] = [];
  let line = "";
  for (const word of words) {
    if (!word) continue;
    if (line && (line + " " + word).length > maxLength) { result.push(line); line = word; }
    else line = line ? line + " " + word : word;
  }
  if (line) result.push(line);
  return result.length ? result : [""];
}
function createReportPdf(lines: PdfLine[]): Blob {
  const pages: PdfLine[][] = [];
  let page: PdfLine[] = [], used = 0;
  for (const line of lines) {
    const height = line.size && line.size >= 15 ? 2 : 1;
    if (used + height > 48 && page.length) { pages.push(page); page = []; used = 0; }
    page.push(line); used += height;
  }
  if (page.length) pages.push(page);
  const escapePdf = (value: string) => pdfSafeText(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  const pageIds = pages.map((_, index) => 5 + index * 2);
  objects[2] = "<< /Type /Pages /Kids [" + pageIds.map(id => id + " 0 R").join(" ") + "] /Count " + pages.length + " >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  pages.forEach((pageLines, index) => {
    const pageId = 5 + index * 2, contentId = pageId + 1;
    let y = 790;
    const commands: string[] = [];
    for (const line of pageLines) {
      const size = line.size ?? 9;
      commands.push("BT /" + (line.bold ? "F2" : "F1") + " " + size + " Tf 48 " + y + " Td (" + escapePdf(line.text) + ") Tj ET");
      y -= size >= 15 ? 25 : size >= 11 ? 18 : 14;
    }
    commands.push("BT /F1 8 Tf 48 28 Td (My Money - Private financial report - Page " + (index + 1) + " of " + pages.length + ") Tj ET");
    const stream = commands.join("\n");
    objects[pageId] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + contentId + " 0 R >>";
    objects[contentId] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
  });
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id < objects.length; id++) { offsets[id] = pdf.length; pdf += id + " 0 obj\n" + objects[id] + "\nendobj\n"; }
  const xrefOffset = pdf.length;
  pdf += "xref\n0 " + objects.length + "\n0000000000 65535 f \n";
  for (let id = 1; id < objects.length; id++) pdf += String(offsets[id]).padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + objects.length + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  return new Blob([pdf], { type: "application/pdf" });
}

function SummaryCard({ label, value, note, tone }: { label: string; value: string; note: string; tone: string }) {
  return <article className="report-summary-card"><span className="report-summary-label">{label}<i className={`report-tone-dot ${tone}`} /></span><strong>{value}</strong><small>{note}</small></article>;
}
function EmptyReport({ children }: { children: string }) {
  return <div className="report-empty"><span aria-hidden="true">◌</span><strong>No report data yet</strong><p>{children}</p></div>;
}
function TransactionRows({ rows, onOpenTransaction }: { rows: Transaction[]; onOpenTransaction: (id: string) => void }) {
  if (!rows.length) return <EmptyReport>There are no matching expense transactions in this period.</EmptyReport>;
  return <div className="report-transaction-list">{rows.map((row) => <button type="button" className="report-transaction-row" key={row.id} onClick={() => onOpenTransaction(row.id)}>
    <span className="report-transaction-date">{new Date(`${row.date}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
    <span className="report-transaction-copy"><strong>{row.title || "Untitled transaction"}</strong><small>{row.category || "Uncategorised"}</small></span>
    <strong className="report-transaction-amount">{money(Math.round(row.amount * 100))}</strong><span aria-hidden="true">›</span>
  </button>)}</div>;
}

export default function ReportsWorkspace({ onOpenTransaction, onBack }: { onOpenTransaction: (id: string) => void; onBack: () => void }) {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [month, setMonth] = useState(reportToday().slice(0, 7));
  const [view, setView] = useState<"overview" | "spending">("overview");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [printHtml, setPrintHtml] = useState<string | null>(null);
  const [pdfStatus, setPdfStatus] = useState("");
  const printFrameRef = useRef<HTMLIFrameElement>(null);
  const current = useMemo(() => buildReportMonth(data.transactions, month), [data.transactions, month]);
  const previous = useMemo(() => buildReportMonth(data.transactions, shiftReportMonth(month, -1)), [data.transactions, month]);
  const trends = useMemo(() => buildSixMonthTrend(data.transactions, month), [data.transactions, month]);
  const recurringEstimate = useMemo(() => buildRecurringMonthlyEstimate(data.recurringTemplates), [data.recurringTemplates]);
  const lifetime = useMemo(() => buildLifetimeTotals(data.transactions), [data.transactions]);
  const categoryMovements = useMemo(() => buildCategoryMovements(current, previous), [current, previous]);
  const alerts = useMemo(() => buildReportAlerts(current, previous), [current, previous]);
  const selectedRows = selectedCategory
    ? current.rows.filter((row) => row.kind === "Expense" && ((row.allocations?.length ? row.allocations : [{ category: row.category, amount: row.amount }]).some((part) => part.category === selectedCategory)))
    : current.rows.filter((row) => row.kind === "Expense");

  function exportCsv() {
    const rows = reportCsvRows(current.rows, data.accounts);
    const header = ["Date", "Type", "Description", "Category", "Allocation details", "Account", "Transfer to", "Amount (INR)", "Notes"];
    const body = rows.map((row) => [row.date, row.kind, row.description, row.category, row.allocationDetails, row.account, row.transferTo, row.amount.toFixed(2), row.notes].map(csvCell).join(","));
    const blob = new Blob(["\uFEFF", [header.map(csvCell).join(","), ...body].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `my-money-report-${month}.csv`; link.click();
    URL.revokeObjectURL(url);
  }
  async function exportPdf() {
    const rows = reportCsvRows(current.rows, data.accounts);
    const lines: PdfLine[] = [
      { text: "MY MONEY", size: 10, bold: true },
      { text: monthName(month) + " - Monthly statement", size: 20, bold: true },
      { text: "Reporting period: " + month + "    Generated: " + reportToday() },
      { text: "" }, { text: "MONTHLY SUMMARY", size: 12, bold: true },
      { text: "Income: " + money(current.incomePaise), bold: true },
      { text: "Expenses: " + money(current.expensePaise), bold: true },
      { text: "Investments: " + money(current.investmentPaise), bold: true },
      { text: "Free surplus: " + money(current.freeSurplusPaise), bold: true },
      { text: "" }, { text: "MONTHLY PERFORMANCE", size: 12, bold: true },
      { text: "Savings rate: " + percent(current.savingsRate) + "   Free surplus rate: " + percent(current.freeSurplusRate) + "   Daily expense average: " + money(current.dailyAveragePaise) },
    ];
    if (current.categoryTotals.length) {
      lines.push({ text: "" }, { text: "EXPENSE CATEGORIES", size: 12, bold: true });
      current.categoryTotals.slice(0, 8).forEach(item => {
        const share = current.expensePaise ? item.amountPaise / current.expensePaise * 100 : 0;
        lines.push({ text: item.category + ": " + compactMoney(item.amountPaise) + " (" + share.toFixed(1) + "%)" });
      });
    }
    lines.push({ text: "" }, { text: "TRANSACTION DETAILS - " + rows.length + " transactions", size: 12, bold: true });
    if (!rows.length) lines.push({ text: "No transactions recorded for this month." });
    rows.forEach((row, index) => {
      const detail = row.date + " | " + row.kind + " | " + (row.description || "Untitled transaction") + " | " + (row.category || "Uncategorised") + " | INR " + row.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      wrapPdfText(detail, 88).forEach((text, lineIndex) => lines.push({ text: lineIndex === 0 ? (index + 1) + ". " + text : "   " + text }));
      if (row.allocationDetails) wrapPdfText("Allocations: " + row.allocationDetails, 84).forEach(text => lines.push({ text: "   " + text }));
      if (row.notes) wrapPdfText("Notes: " + row.notes, 84).forEach(text => lines.push({ text: "   " + text }));
    });
    try {
      const blob = createReportPdf(lines);
      const filename = "my-money-report-" + month + ".pdf";
      const file = new File([blob], filename, { type: "application/pdf" });
      if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: monthName(month) + " - My Money report" });
        setPdfStatus("PDF ready to save or share.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = filename; link.style.display = "none";
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setPdfStatus("PDF download started. Save the file to Files if your browser asks where to keep it.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setPdfStatus(error instanceof Error ? "Could not create the PDF: " + error.message : "Could not create the PDF. Please try again.");
    }
  }

  function preparePrintPreview() {
  const priorChange = previous.expensePaise > 0
    ? (current.expensePaise - previous.expensePaise) / previous.expensePaise : null;
  const maxTrend = Math.max(1, ...trends.flatMap((item) => [item.income, item.expense, item.investment]));
  const uncategorisedTotal = current.uncategorisedPaise;
  const spendingRows = current.rows.filter((row) => row.kind === "Expense");
  if (printHtml) return <section className="reports-workspace report-print-preview">
    <div className="report-print-toolbar">
      <button type="button" className="report-export-secondary" onClick={() => setPrintHtml(null)}>← Back to Reports</button>
      <button type="button" className="report-export-primary" onClick={() => { const frame = printFrameRef.current?.contentWindow; frame?.focus(); frame?.print(); }}>Print</button>
    </div>
    <iframe ref={printFrameRef} title="Printable monthly report" srcDoc={printHtml} />
  </section>;

  return <section className="reports-workspace">
    <button type="button" className="workspace-back-link workspace-back-top" onClick={onBack}>← Back to More</button>
    <div className="reports-heading">
      <div><p className="eyebrow">YOUR MONEY, IN CONTEXT</p><h1>Reports</h1><p className="welcome-copy">A clearer view of your cash flow and spending patterns.</p></div>
      <div className="reports-export-actions"><button type="button" className="report-export-secondary" onClick={exportCsv}>↓ CSV</button><button type="button" className="report-export-primary" onClick={() => void exportPdf()}>↓ Download PDF</button><button type="button" className="report-export-secondary" onClick={preparePrintPreview}>Print</button></div>
    </div>
    {pdfStatus && <p className="report-export-status" role="status" aria-live="polite">{pdfStatus}</p>}
    <div className="reports-toolbar">
      <label htmlFor="report-month">Reporting month</label>
      <div className="report-month-control"><button type="button" aria-label="Previous month" onClick={() => setMonth((value) => shiftReportMonth(value, -1))}>‹</button><input id="report-month" type="month" value={month} onChange={(event) => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) { setMonth(event.target.value); setSelectedCategory(null); } }} /><button type="button" aria-label="Next month" onClick={() => setMonth((value) => shiftReportMonth(value, 1))}>›</button></div>
      <span className="report-period-label">{monthName(month)}</span>
    </div>
    <div className="reports-tabs" role="tablist" aria-label="Report views">
      <button type="button" role="tab" aria-selected={view === "overview"} className={view === "overview" ? "selected" : ""} onClick={() => setView("overview")}>Overview</button>
      <button type="button" role="tab" aria-selected={view === "spending"} className={view === "spending" ? "selected" : ""} onClick={() => { setView("spending"); setSelectedCategory(null); }}>Spending analysis</button>
    </div>

    <div className="report-summary-grid">
      <SummaryCard label="Income" value={compactMoney(current.incomePaise)} note="Recorded income" tone="income" />
      <SummaryCard label="Expenses" value={compactMoney(current.expensePaise)} note="Recorded spending" tone="expense" />
      <SummaryCard label="Investments" value={compactMoney(current.investmentPaise)} note="Contributions recorded" tone="investment" />
      <SummaryCard label="Free surplus" value={compactMoney(current.freeSurplusPaise)} note="Income − expenses − investments" tone="surplus" />
    </div>

    {view === "overview" ? <>
      <div className="report-section-grid">
        <section className="report-panel report-review-panel">
          <div className="report-panel-heading"><div><p className="eyebrow">MONTHLY REVIEW</p><h2>Your month, decoded.</h2></div><span className="report-panel-icon">✦</span></div>
          {current.rows.length ? <>
            <p className="report-review-lead">{current.incomePaise > 0 ? current.freeSurplusPaise >= 0 ? "You finished this month with money left after recorded spending and investments." : "Recorded spending and investments were higher than income this month." : "There is no recorded income for this month, so savings rates are not available."}</p>
            <div className="report-review-stats"><div><small>Savings rate</small><strong>{percent(current.savingsRate)}</strong><span>After expenses</span></div><div><small>Free surplus rate</small><strong>{percent(current.freeSurplusRate)}</strong><span>After expenses & investments</span></div><div><small>Daily expense average</small><strong>{money(current.dailyAveragePaise)}</strong><span>{current.elapsedDays ? `Across ${current.elapsedDays} days` : "No elapsed days"}</span></div></div>
          </> : <EmptyReport>Once transactions are recorded for this month, your review will appear here.</EmptyReport>}
          <p className="report-definition">Savings rate = (income − expenses) ÷ income. Free surplus rate also subtracts investment contributions. Transfers between your own accounts are excluded.</p>
        </section>
        <section className="report-panel">
          <div className="report-panel-heading"><div><p className="eyebrow">CASH FLOW</p><h2>Where the month stands</h2></div></div>
          <div className="report-cashflow-list">
            <div><span>Income</span><strong>{money(current.incomePaise)}</strong></div><div><span>Expenses</span><strong>−{money(current.expensePaise)}</strong></div><div><span>Investments</span><strong>−{money(current.investmentPaise)}</strong></div><div className="report-cashflow-total"><span>Free surplus</span><strong>{money(current.freeSurplusPaise)}</strong></div>
          </div>
          <p className="report-definition">Transfers are movements between accounts, not income or spending.</p><div className="report-lifetime-strip"><span>Lifetime recorded</span><strong>Income {compactMoney(lifetime.income)}</strong><strong>Expenses {compactMoney(lifetime.expense)}</strong><strong>Investments {compactMoney(lifetime.investment)}</strong></div>
        </section>
      </div>
      <div className="report-section-grid">
        <section className="report-panel">
          <div className="report-panel-heading"><div><p className="eyebrow">SPENDING MIX</p><h2>Top categories</h2><p>Based on recorded expense allocations.</p></div><button type="button" className="report-text-action" onClick={() => setView("spending")}>View all →</button></div>
          {current.categoryTotals.length ? <div className="report-category-list">{current.categoryTotals.slice(0, 5).map((item) => <button type="button" className="report-category-row" key={item.category} onClick={() => { setSelectedCategory(item.category); setView("spending"); }}><span className="report-category-copy"><strong>{item.category}</strong><small>{item.count} allocation{item.count === 1 ? "" : "s"}</small></span><span className="report-category-track"><i style={{ width: `${current.expensePaise ? item.amountPaise / current.expensePaise * 100 : 0}%` }} /></span><strong>{compactMoney(item.amountPaise)}</strong></button>)}</div> : <EmptyReport>No categorised expenses have been recorded for this month.</EmptyReport>}
          {uncategorisedTotal > 0 && <p className="report-warning-note">{money(uncategorisedTotal)} across {current.uncategorisedCount} uncategorised allocation(s) are not included above.</p>}
        </section>
        <section className="report-panel">
          <div className="report-panel-heading"><div><p className="eyebrow">SPENDING HIGHLIGHTS</p><h2>Largest expenses</h2></div></div>
          {current.largestExpenses.length ? <div className="report-transaction-list">{current.largestExpenses.map((row) => <button type="button" className="report-transaction-row" key={row.id} onClick={() => onOpenTransaction(row.id)}><span className="report-transaction-date">{new Date(`${row.date}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span><span className="report-transaction-copy"><strong>{row.title}</strong><small>{row.category}</small></span><strong className="report-transaction-amount">{money(Math.round(row.amount * 100))}</strong><span aria-hidden="true">›</span></button>)}</div> : <EmptyReport>No expenses to highlight yet.</EmptyReport>}
          {recurringEstimate > 0 && <p className="report-estimate-note">Active recurring expense templates: estimated {money(recurringEstimate)} per month. This is a planning estimate, not actual spending.</p>}
        </section>
      </div>
      <section className="report-panel report-trend-panel">
        <div className="report-panel-heading"><div><p className="eyebrow">LOOKING BACK</p><h2>Six-month trend</h2><p>Recorded income, expenses and investment contributions.</p></div></div>
        <div className="report-trend-legend"><span><i className="trend-income" />Income</span><span><i className="trend-expense" />Expenses</span><span><i className="trend-investment" />Investments</span></div>
        <div className="report-trend-chart">{trends.map((item) => <div className="report-trend-month" key={item.month}><div className="report-trend-bars"><i className="trend-income" style={{ height: `${item.income / maxTrend * 100}%` }} /><i className="trend-expense" style={{ height: `${item.expense / maxTrend * 100}%` }} /><i className="trend-investment" style={{ height: `${item.investment / maxTrend * 100}%` }} /></div><small>{new Date(Number(item.month.slice(0, 4)), Number(item.month.slice(5, 7)) - 1, 1).toLocaleDateString("en-IN", { month: "short" })}</small></div>)}</div>
        <div className="report-savings-history"><strong>Monthly savings performance</strong><div>{trends.map((item) => <span key={item.month}><small>{new Date(Number(item.month.slice(0, 4)), Number(item.month.slice(5, 7)) - 1, 1).toLocaleDateString("en-IN", { month: "short" })}</small><b>{percent(item.savingsRate)}</b><em>{compactMoney(item.freeSurplus)}</em></span>)}</div></div><div className="report-trend-footnote">Savings rates are calculated only for months with recorded income. No past balances or investment returns are inferred.</div>
      </section>
      <section className="report-panel">
        <div className="report-panel-heading"><div><p className="eyebrow">MONTH-OVER-MONTH</p><h2>Spending comparison</h2></div></div>
        {previous.rows.length ? <>
          <div className="report-period-comparison"><div className="report-period-comparison-head"><span>Metric</span><span>{monthName(previous.month)}</span><span>{monthName(month)}</span><span>Change</span></div>
            {([{ label: "Income", old: previous.incomePaise, now: current.incomePaise }, { label: "Expenses", old: previous.expensePaise, now: current.expensePaise }, { label: "Investments", old: previous.investmentPaise, now: current.investmentPaise }, { label: "Free surplus", old: previous.freeSurplusPaise, now: current.freeSurplusPaise }]).map((item) => <div className="report-period-comparison-row" key={item.label}><strong>{item.label}</strong><span>{compactMoney(item.old)}</span><span>{compactMoney(item.now)}</span><b className={item.now - item.old > 0 ? "positive" : item.now - item.old < 0 ? "negative" : ""}>{item.now - item.old > 0 ? "+" : item.now - item.old < 0 ? "−" : ""}{compactMoney(Math.abs(item.now - item.old))}</b></div>)}
          </div>
          {categoryMovements.length > 0 && <div className="report-category-movements"><strong>Biggest category movements</strong>{categoryMovements.map((item) => <span key={item.category}>{item.category}<b className={item.changePaise > 0 ? "negative" : "positive"}>{item.changePaise > 0 ? "+" : item.changePaise < 0 ? "−" : ""}{compactMoney(Math.abs(item.changePaise))}</b></span>)}</div>}
          <p className="report-definition">{priorChange === null ? "No previous-month expense baseline is available." : `Total expenses are ${Math.abs(priorChange * 100).toFixed(1)}% ${priorChange > 0 ? "higher" : priorChange < 0 ? "lower" : "unchanged"} than the previous month.`}</p>
        </> : <p className="report-definition">There are no dated transactions in the previous month, so a comparison is not available.</p>}
        {alerts.length > 0 && <div className="report-alert-list">{alerts.map((alert) => <div className="report-alert-row" key={alert.id}><span>!</span><div><strong>{alert.title}</strong><small>{alert.detail}</small></div>{alert.category && <button type="button" onClick={() => { setSelectedCategory(alert.category ?? null); setView("spending"); }}>Review</button>}</div>)}</div>}
      </section>
    </> : <section className="report-panel report-spending-workspace">
      <div className="report-panel-heading"><div><p className="eyebrow">SPENDING ANALYSIS</p><h2>Follow the details.</h2><p>Explore expense categories and the transactions behind them.</p></div></div>
      <div className="report-spending-metrics"><div><small>Total spending</small><strong>{money(current.expensePaise)}</strong></div><div><small>Daily average</small><strong>{money(current.dailyAveragePaise)}</strong><span>{current.elapsedDays ? `÷ ${current.elapsedDays} days` : "Not started"}</span></div><div><small>Compared with previous month</small><strong>{priorChange === null ? "—" : `${priorChange > 0 ? "+" : ""}${(priorChange * 100).toFixed(1)}%`}</strong><span>{previous.rows.length ? monthName(previous.month) : "No prior data"}</span></div></div>
      {alerts.length > 0 && <div className="report-alert-list">{alerts.map((alert) => <div className="report-alert-row" key={alert.id}><span>!</span><div><strong>{alert.title}</strong><small>{alert.detail}</small></div></div>)}</div>}
      <div className="report-spending-columns">
        <div><h3>Categories</h3>{current.categoryTotals.map((item) => <button type="button" key={item.category} className={`report-category-row ${selectedCategory === item.category ? "active" : ""}`} onClick={() => setSelectedCategory(selectedCategory === item.category ? null : item.category)}><span className="report-category-copy"><strong>{item.category}</strong><small>{item.count} allocation{item.count === 1 ? "" : "s"} · {current.expensePaise ? (item.amountPaise / current.expensePaise * 100).toFixed(1) : "0.0"}%</small></span><span className="report-category-track"><i style={{ width: `${current.expensePaise ? item.amountPaise / current.expensePaise * 100 : 0}%` }} /></span><strong>{compactMoney(item.amountPaise)}</strong></button>)}
          {uncategorisedTotal > 0 && <div className="report-uncategorised"><strong>Uncategorised</strong><span>{money(uncategorisedTotal)} · {current.uncategorisedCount} allocation(s)</span></div>}
        </div>
        <div><h3>{selectedCategory ?? "All expenses"}</h3><p className="report-definition">Select a transaction to open its original Activity record. Reports never edit transaction copies.</p><TransactionRows rows={selectedRows.filter((row) => !selectedCategory || ((row.allocations?.length ? row.allocations : [{ category: row.category, amount: row.amount }]).some((part) => part.category === selectedCategory)))} onOpenTransaction={onOpenTransaction} /></div>
      </div>
      {spendingRows.length === 0 && <EmptyReport>No expense transactions have been recorded for this month.</EmptyReport>}
    </section>}
    <footer className="report-footer"><span>Based on recorded transactions · INR</span><span>Reports are read-only. Transfers and planned payments are not counted as spending.</span></footer>
  </section>;
}
