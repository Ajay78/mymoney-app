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
  function exportPdf() {
    const rows = reportCsvRows(current.rows, data.accounts);
    const transactionRows = rows.map((row) => `<tr>
      <td class="date">${safeText(row.date)}</td>
      <td class="kind">${safeText(row.kind)}</td>
      <td class="description">${safeText(row.description || "Untitled transaction")}</td>
      <td class="category">${safeText(row.category || "Uncategorised")}${row.allocationDetails ? `<small>${safeText(row.allocationDetails)}</small>` : ""}</td>
      <td class="amount">₹${row.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
    </tr>`).join("");
    const categoryRows = current.categoryTotals.slice(0, 8).map((item) => {
      const share = current.expensePaise ? item.amountPaise / current.expensePaise * 100 : 0;
      return `<div class="category-row">
        <div class="category-meta"><strong>${safeText(item.category)}</strong><span>${share.toFixed(1)}%</span><b>${safeText(compactMoney(item.amountPaise))}</b></div>
        <div class="track"><i style="width:${share.toFixed(2)}%"></i></div>
      </div>`;
    }).join("");
    const generated = safeText(reportToday());
    const monthLabel = safeText(monthName(month));
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Money — ${monthLabel} Statement</title>
<style>
  :root{color-scheme:light;--ink:#202b25;--muted:#68736c;--line:#d9ded9;--green:#315c45;--soft:#f7f8f5;--red:#98534d}
  *{box-sizing:border-box}
  body{margin:0;background:#e9ece8;color:var(--ink);font:11px/1.55 Georgia,"Times New Roman",serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{max-width:820px;margin:24px auto;padding:48px 58px;background:#fff;box-shadow:0 5px 24px #18271d12}
  .masthead{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:12px;border-bottom:2px solid var(--ink)}
  .brand{display:flex;align-items:center;gap:9px}.brand-mark{display:none}
  .brand-name{font:700 13px/1.2 Arial,sans-serif;letter-spacing:1.3px;text-transform:uppercase}.brand-tag{display:block;margin-top:3px;color:var(--muted);font:9px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase}
  .doc-type{text-align:right;color:var(--muted);font:9px Arial,sans-serif}.doc-type strong{display:block;color:var(--ink);font-size:9px;letter-spacing:1.1px;text-transform:uppercase}
  .intro{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;padding:27px 0 19px}
  .eyebrow{margin:0 0 5px;color:var(--green);font:700 8px Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase}
  h1{margin:0;font:normal 30px/1.1 Georgia,"Times New Roman",serif;letter-spacing:-.5px}.subtitle{margin:7px 0 0;color:var(--muted);font:10px Arial,sans-serif}
  .period-pill{padding:0;border:0;border-radius:0;background:none;color:var(--muted);font:9px Arial,sans-serif;letter-spacing:.5px;white-space:nowrap}
  .summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;margin:0 0 22px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
  .metric{min-width:0;padding:12px 11px 13px 0;border:0;border-right:1px solid var(--line);border-radius:0;background:#fff}
  .metric:not(:first-child){padding-left:11px}.metric:last-child{border-right:0}
  .metric-label{display:block;color:var(--muted);font:8px Arial,sans-serif;letter-spacing:.5px;text-transform:uppercase}
  .dot{display:none}
  .metric strong{display:block;overflow-wrap:anywhere;margin-top:6px;font:600 15px/1.2 Arial,sans-serif;letter-spacing:-.3px}
  .metric small{display:block;margin-top:4px;color:var(--muted);font:8px Arial,sans-serif}
  .section{margin-top:20px}.section-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--line)}
  h2{margin:0;font:700 10px Arial,sans-serif;letter-spacing:.8px;text-transform:uppercase}.section-note{color:var(--muted);font:8px Arial,sans-serif}
  .insight{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0}
  .insight-card{padding:5px 12px 5px 0;border:0;border-right:1px solid var(--line);border-radius:0;background:#fff}
  .insight-card:not(:first-child){padding-left:12px}.insight-card:last-child{border-right:0}
  .insight-card span{display:block;color:var(--muted);font:8px Arial,sans-serif}.insight-card strong{display:block;margin-top:3px;font:600 13px Arial,sans-serif}
  .category-list{display:grid;gap:9px;padding:2px 0;border:0;border-radius:0}
  .category-meta{display:grid;grid-template-columns:minmax(0,1fr) 40px 92px;gap:8px;align-items:center;font:9px Arial,sans-serif}
  .category-meta strong{font-weight:600}.category-meta span{color:var(--muted);text-align:right}.category-meta b{text-align:right;font-size:9px}
  .track{height:3px;margin-top:4px;overflow:hidden;border-radius:0;background:#edf0ec}.track i{display:block;height:100%;border-radius:0;background:var(--green)}
  .table-wrap{border:0;border-radius:0;overflow:visible}
  table{width:100%;border-collapse:collapse;table-layout:fixed;font:8.5px/1.4 Arial,sans-serif}
  col.date-col{width:16%}col.kind-col{width:13%}col.description-col{width:29%}col.category-col{width:20%}col.amount-col{width:22%}
  thead{display:table-header-group}th{padding:7px 5px;background:#f1f3ef;color:#3f4c43;text-align:left;font-size:7.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
  td{padding:8px 8px;border-bottom:1px solid #e5e8e3;vertical-align:top;overflow-wrap:anywhere;word-break:normal}
  tbody tr:nth-child(even){background:#fafbf9}.date{color:var(--muted);font-size:7.8px;white-space:nowrap;overflow-wrap:normal}.kind{color:var(--green);font-size:7.5px;font-weight:700;text-transform:uppercase;white-space:nowrap;overflow-wrap:normal;word-break:keep-all}
  .description{font-weight:600}.category{color:var(--muted)}.amount{text-align:right;white-space:normal;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
  .empty{padding:18px;text-align:center;color:var(--muted)}
  .footer{display:flex;justify-content:space-between;gap:15px;margin-top:24px;padding-top:9px;border-top:1px solid var(--ink);color:var(--muted);font:7.5px/1.4 Arial,sans-serif}
  .footer strong{color:var(--green);font-weight:700}
  @page{size:A4 portrait;margin:14mm 13mm 16mm}
  @media print{
    html,body{width:auto!important;background:#fff!important}
    body{font-size:10pt}
    .page{width:100%;max-width:none;margin:0;padding:0;box-shadow:none}
    .section{break-inside:auto}
    .section-head{break-after:avoid}
    .summary,.insight,.category-list{break-inside:avoid}
    .table-wrap{overflow:visible;break-inside:auto}
    table{width:100%;table-layout:fixed}
    thead{display:table-header-group}
    tr{break-inside:avoid;page-break-inside:avoid}
    th,td{padding:6px 6px}
    .footer{break-inside:avoid}
  }
  @media screen and (max-width:650px){
    .page{margin:0;padding:25px 18px}
    .summary{grid-template-columns:repeat(2,minmax(0,1fr))}
    .metric:nth-child(2){border-right:0}
    .metric:nth-child(3){padding-left:0;border-top:1px solid var(--line)}
    .metric:nth-child(4){border-top:1px solid var(--line)}
    .intro{align-items:flex-start;flex-direction:column}
    .insight{grid-template-columns:1fr}
    .insight-card,.insight-card:not(:first-child){padding:7px 0;border-right:0;border-bottom:1px solid var(--line)}
    .insight-card:last-child{border-bottom:0}
  }
</style>
</head>
<body>
<main class="page">
  <header class="masthead">
    <div class="brand"><span class="brand-mark">M</span><div><span class="brand-name">My Money</span><span class="brand-tag">Personal finance</span></div></div>
    <div class="doc-type"><strong>Monthly statement</strong>Private financial summary</div>
  </header>
  <section class="intro">
    <div><p class="eyebrow">Your monthly overview</p><h1>${monthLabel}</h1><p class="subtitle">A clear summary of your recorded money movement.</p></div>
    <span class="period-pill">REPORTING PERIOD · ${safeText(month)}</span>
  </section>
  <section class="summary" aria-label="Monthly totals">
    <div class="metric"><span class="metric-label"><i class="dot"></i>Income</span><strong>${safeText(money(current.incomePaise))}</strong><small>Recorded income</small></div>
    <div class="metric"><span class="metric-label"><i class="dot expense"></i>Expenses</span><strong>${safeText(money(current.expensePaise))}</strong><small>Recorded spending</small></div>
    <div class="metric"><span class="metric-label"><i class="dot investment"></i>Investments</span><strong>${safeText(money(current.investmentPaise))}</strong><small>Contributions recorded</small></div>
    <div class="metric"><span class="metric-label"><i class="dot surplus"></i>Free surplus</span><strong>${safeText(money(current.freeSurplusPaise))}</strong><small>After expenses and investments</small></div>
  </section>
  <section class="section">
    <div class="section-head"><h2>Monthly performance</h2><span class="section-note">Based on recorded transactions</span></div>
    <div class="insight">
      <div class="insight-card"><span>Savings rate</span><strong>${safeText(percent(current.savingsRate))}</strong></div>
      <div class="insight-card"><span>Free surplus rate</span><strong>${safeText(percent(current.freeSurplusRate))}</strong></div>
      <div class="insight-card"><span>Daily expense average</span><strong>${safeText(money(current.dailyAveragePaise))}</strong></div>
    </div>
  </section>
  ${categoryRows ? `<section class="section"><div class="section-head"><h2>Where your money went</h2><span class="section-note">Top expense categories</span></div><div class="category-list">${categoryRows}</div></section>` : ""}
  <section class="section">
    <div class="section-head"><h2>Transaction details</h2><span class="section-note">${rows.length} dated transactions · INR</span></div>
    <div class="table-wrap"><table><colgroup><col class="date-col"><col class="kind-col"><col class="description-col"><col class="category-col"><col class="amount-col"></colgroup><thead><tr><th class="date">Date</th><th>Type</th><th class="description">Description</th><th class="category">Category</th><th class="amount">Amount</th></tr></thead>
    <tbody>${transactionRows || '<tr><td class="empty" colspan="5">No transactions recorded for this month.</td></tr>'}</tbody></table></div>
  </section>
  <footer class="footer"><span><strong>My Money</strong> · Reports are read-only. Transfers between your own accounts are excluded.</span><span>Generated ${generated} · Amounts in INR</span></footer>
</main>
</body></html>`;
    setPrintHtml(html);
  }

  const priorChange = previous.expensePaise > 0
    ? (current.expensePaise - previous.expensePaise) / previous.expensePaise : null;
  const maxTrend = Math.max(1, ...trends.flatMap((item) => [item.income, item.expense, item.investment]));
  const uncategorisedTotal = current.uncategorisedPaise;
  const spendingRows = current.rows.filter((row) => row.kind === "Expense");
  if (printHtml) return <section className="reports-workspace report-print-preview">
    <div className="report-print-toolbar">
      <button type="button" className="report-export-secondary" onClick={() => setPrintHtml(null)}>← Back to Reports</button>
      <button type="button" className="report-export-primary" onClick={() => { const frame = printFrameRef.current?.contentWindow; frame?.focus(); frame?.print(); }}>Print / Save PDF</button>
    </div>
    <iframe ref={printFrameRef} title="Printable monthly report" srcDoc={printHtml} />
  </section>;

  return <section className="reports-workspace">
    <button type="button" className="workspace-back-link workspace-back-top" onClick={onBack}>← Back to More</button>
    <div className="reports-heading">
      <div><p className="eyebrow">YOUR MONEY, IN CONTEXT</p><h1>Reports</h1><p className="welcome-copy">A clearer view of your cash flow and spending patterns.</p></div>
      <div className="reports-export-actions"><button type="button" className="report-export-secondary" onClick={exportCsv}>↓ CSV</button><button type="button" className="report-export-primary" onClick={exportPdf}>↗ PDF / Print</button></div>
    </div>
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
