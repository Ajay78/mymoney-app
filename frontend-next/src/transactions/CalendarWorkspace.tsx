import { useMemo, useState, useSyncExternalStore } from "react";
import { generateRecurringOccurrences } from "../domain/planning";
import { getWorkspaceSnapshot, subscribeWorkspace } from "./store";
import "./planning-workspace.css";

type EventFilter = "all" | "actual" | "scheduled";
type CalendarEvent = { id: string; date: string; title: string; kind: string; amount: number; status: string; category: string; source: "actual" | "commitment" | "occurrence"; transactionId?: string };
const today = () => { const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()); const part = (type: "year" | "month" | "day") => parts.find((item) => item.type === type)?.value ?? ""; return `${part("year")}-${part("month")}-${part("day")}`; };
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
const shiftDate = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const monthBounds = (month: string) => { const start = `${month}-01`; const next = new Date(`${start}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1); return { start, end: shiftDate(next.toISOString().slice(0, 10), -1) }; };
const monthLabel = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const weekdayOffset = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export default function CalendarWorkspace({ onOpenTransaction, onOpenPlanning }: { onOpenTransaction: (id: string) => void; onOpenPlanning: () => void }) {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [filter, setFilter] = useState<EventFilter>("all");
  const [forecastDays, setForecastDays] = useState<30 | 60 | 90>(30);
  const [selectedDate, setSelectedDate] = useState(today());
  const bounds = monthBounds(month);
  const events = useMemo<CalendarEvent[]>(() => {
    const actual: CalendarEvent[] = data.transactions.map(tx => {
      const futureDated = tx.date > today();
      return { id: tx.id, date: tx.date, title: tx.title, kind: tx.kind, amount: tx.amount, status: futureDated ? "Future-dated" : "Actual", category: tx.category, source: "actual", transactionId: tx.id };
    });
    const commitments: CalendarEvent[] = data.paymentCommitments.map(item => {
      const dueDate = String(item.dueDate ?? ""), paid = Number(item.paidAmount ?? 0), remaining = Math.max(0, Number(item.amount ?? 0) - paid);
      const status = item.status === "paid" || remaining <= 0 ? "Paid" : paid > 0 ? "Partial" : dueDate < today() ? "Overdue" : dueDate === today() ? "Due" : "Scheduled";
      return { id: item.id, date: dueDate, title: String(item.name ?? "Payment commitment"), kind: "Expense", amount: remaining, status, category: String(item.category ?? ""), source: "commitment" };
    });
    // Project recurring templates into the visible month so reminders appear in Calendar
    // even before the user explicitly generates/persists the next 12 months.
    const existingOccurrenceIds = data.recurringOccurrences.map(item => item.id);
    const projectedOccurrences = data.recurringTemplates.flatMap(template => {
      try {
        return generateRecurringOccurrences({
          id: template.id,
          amount: Number(template.amount),
          nextDueDate: String(template.nextDueDate ?? ""),
          startDate: String(template.startDate ?? template.nextDueDate ?? ""),
          frequency: String(template.frequency ?? "monthly") as "weekly" | "monthly" | "quarterly" | "yearly",
          active: template.active !== false,
          endMode: template.endMode as "forever" | "duration" | "date" | undefined,
          durationMonths: Number(template.durationMonths),
          durationQuarters: typeof template.durationQuarters === "number" ? template.durationQuarters : undefined,
          durationWeeks: typeof template.durationWeeks === "number" ? template.durationWeeks : undefined,
          durationYears: typeof template.durationYears === "number" ? template.durationYears : undefined,
          endDate: String(template.endDate ?? ""),
        }, bounds.end, existingOccurrenceIds).map(item => ({
          ...item,
          name: String(template.name ?? "Recurring item"),
          kind: String(template.kind ?? "Expense"),
          category: String(template.category ?? ""),
        }));
      } catch { return []; }
    });
    const occurrenceRecords = new Map([...projectedOccurrences, ...data.recurringOccurrences].map(item => [item.id, item]));
    const occurrences: CalendarEvent[] = Array.from(occurrenceRecords.values()).map(item => {
      const dueDate = String(item.dueDate ?? ""), remaining = Math.max(0, Number(item.amount ?? 0) - Number("paidAmount" in item ? item.paidAmount ?? 0 : 0));
      const status = item.status === "missed" ? "Missed" : item.status === "paid" || remaining <= 0 ? "Paid" : item.status === "partial" ? "Partial" : dueDate < today() ? "Overdue" : dueDate === today() ? "Due" : "Scheduled";
      return { id: item.id, date: dueDate, title: String(item.name ?? "Recurring occurrence"), kind: String(item.kind ?? "Expense"), amount: remaining, status, category: String(item.category ?? ""), source: "occurrence" };
    });
    return [...actual, ...commitments, ...occurrences].filter(item => item.date >= bounds.start && item.date <= bounds.end)
      .filter(item => filter === "all" || (filter === "actual" ? item.source === "actual" : item.source !== "actual"))
      .sort((a,b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  }, [data, bounds.start, bounds.end, filter]);
  const dayEvents = events.filter(item => item.date === selectedDate);
  const calendarStart = shiftDate(bounds.start, -weekdayOffset(bounds.start));
  const dayCount = Math.ceil((weekdayOffset(bounds.start) + Number(bounds.end.slice(-2))) / 7) * 7;
  const calendarDays = Array.from({ length: dayCount }, (_, index) => shiftDate(calendarStart, index));
  const forecast = useMemo(() => {
    const start = today();
    const end = shiftDate(start, forecastDays - 1);
    const existingOccurrenceIds = data.recurringOccurrences.map(item => item.id);
    const projectedOccurrences = data.recurringTemplates.flatMap(template => {
      try {
        return generateRecurringOccurrences({
          id: template.id,
          amount: Number(template.amount),
          nextDueDate: String(template.nextDueDate ?? ""),
          startDate: String(template.startDate ?? template.nextDueDate ?? ""),
          frequency: String(template.frequency ?? "monthly") as "weekly" | "monthly" | "quarterly" | "yearly",
          active: template.active !== false,
          endMode: template.endMode as "forever" | "duration" | "date" | undefined,
          durationMonths: Number(template.durationMonths),
          durationQuarters: typeof template.durationQuarters === "number" ? template.durationQuarters : undefined,
          durationWeeks: typeof template.durationWeeks === "number" ? template.durationWeeks : undefined,
          durationYears: typeof template.durationYears === "number" ? template.durationYears : undefined,
          endDate: String(template.endDate ?? ""),
        }, end, existingOccurrenceIds).map(item => ({
          ...item,
          kind: String(template.kind ?? "Expense"),
          paidAmount: 0,
        }));
      } catch { return []; }
    });
    // Persisted occurrence history always takes precedence over a projected placeholder.
    const occurrenceById = new Map([...projectedOccurrences, ...data.recurringOccurrences].map(item => [item.id, item]));
    const planned = [
      ...data.paymentCommitments.map(item => ({ date: String(item.dueDate ?? ""), kind: "Expense", amount: Math.max(0, Number(item.amount ?? 0) - Number(item.paidAmount ?? 0)), status: String(item.status ?? "pending") })),
      ...Array.from(occurrenceById.values()).map(item => ({ date: String(item.dueDate ?? ""), kind: String(item.kind ?? "Expense"), amount: Math.max(0, Number(item.amount ?? 0) - Number(item.paidAmount ?? 0)), status: String(item.status ?? "upcoming") })),
    ].filter(item => item.date >= start && item.date <= end && item.status !== "paid" && item.status !== "missed" && item.amount > 0);
    return { income: planned.filter(item => item.kind === "Income").reduce((sum,item) => sum + item.amount,0), expenses: planned.filter(item => item.kind === "Expense").reduce((sum,item) => sum + item.amount,0), investments: planned.filter(item => item.kind === "Investment").reduce((sum,item) => sum + item.amount,0), count: planned.length };
  }, [data, forecastDays]);
  function moveMonth(delta: number) { const value = new Date(`${month}-01T00:00:00Z`); value.setUTCMonth(value.getUTCMonth() + delta); const next = value.toISOString().slice(0, 7); setMonth(next); setSelectedDate(`${next}-01`); }
  return <section className="section-workspace planning-workspace">
    <div className="section-heading"><p className="eyebrow">YOUR MONEY CALENDAR</p><h1>Calendar &amp; Forecast</h1><p className="welcome-copy">See your recorded transactions and planned payments on their dates. Scheduled items never change account balances.</p></div>
    <div className="planning-toolbar"><div className="planning-month-control"><span>Calendar month</span><div className="planning-month-picker"><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}>‹</button><strong className="calendar-month-label">{monthLabel(month)}</strong><button type="button" aria-label="Next month" onClick={() => moveMonth(1)}>›</button><button type="button" className="planning-current-month" onClick={() => { const current = today().slice(0,7); setMonth(current); setSelectedDate(today()); }}>This month</button></div></div><select aria-label="Calendar event filter" value={filter} onChange={e => setFilter(e.target.value as EventFilter)}><option value="all">Actual + scheduled</option><option value="actual">Actual only</option><option value="scheduled">Scheduled only</option></select></div>
    <div className="planning-list-panel calendar-panel">
      <div className="planning-panel-heading"><div><h2>{monthLabel(month)}</h2><p>Tap any date to see its transactions and scheduled items.</p></div></div>
      <div className="calendar-grid" role="grid" aria-label={`${monthLabel(month)} calendar`}>
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => <div className="calendar-weekday" role="columnheader" key={day}>{day}</div>)}
        {calendarDays.map(date => { const dayItems = events.filter(item => item.date === date); return <button type="button" role="gridcell" aria-label={`${date}, ${dayItems.length} events`} aria-pressed={selectedDate === date} className={`calendar-day ${date.slice(0,7) !== month ? "outside-month" : ""} ${selectedDate === date ? "selected" : ""}`} key={date} onClick={() => setSelectedDate(date)}>
          <span className="calendar-day-number">{Number(date.slice(-2))}</span>
          {dayItems.length > 0 && <span className="calendar-day-dots">{dayItems.slice(0,3).map(item => <i key={`${item.source}-${item.id}`} className={item.source === "actual" ? "actual-dot" : "scheduled-dot"} />)}{dayItems.length > 3 && <small>+{dayItems.length-3}</small>}</span>}
        </button>; })}
      </div>
      <div className="calendar-day-details"><div className="planning-panel-heading"><div><h2>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long" })}</h2><p>{dayEvents.length} event(s)</p></div></div>
        {!dayEvents.length ? <div className="planning-empty"><strong>Nothing planned for this day</strong><p>Recorded transactions and scheduled payments for this date will appear here.</p></div> : <div className="planning-record-list">{dayEvents.map(item => <article className="planning-record" key={`${item.source}:${item.id}`}><div className="planning-record-top"><div><strong>{item.title}</strong><small>{item.kind}{item.category ? ` · ${item.category}` : ""} · {item.source === "actual" ? "Actual transaction" : item.source === "commitment" ? "One-time commitment" : "Recurring occurrence"}</small></div><div className="planning-record-actions"><span className={`planning-status ${item.status === "Overdue" ? "over-budget" : item.status === "Paid" || item.status === "Actual" ? "completed" : "on-track"}`}>{item.status}</span><strong>{money(item.amount)}</strong><button type="button" onClick={() => item.source === "actual" && item.transactionId ? onOpenTransaction(item.transactionId) : onOpenPlanning()}>{item.source === "actual" ? "Open Activity" : "Open planning"}</button></div></div></article>)}</div>}
      </div>
      <div className="calendar-legend"><span><i className="actual-dot" /> Actual transaction</span><span><i className="scheduled-dot" /> Scheduled payment</span></div>
    </div>
    <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Upcoming forecast</h2><p>Planning signals only, not a guaranteed balance projection.</p></div><select aria-label="Forecast period" value={forecastDays} onChange={e => setForecastDays(Number(e.target.value) as 30 | 60 | 90)}><option value={30}>Next 30 days</option><option value={60}>Next 60 days</option><option value={90}>Next 90 days</option></select></div>
      <div className="planning-summary-grid"><article className="planning-summary"><span>Planned income</span><strong>{money(forecast.income)}</strong><small>Unpaid scheduled income</small></article><article className="planning-summary"><span>Planned expenses</span><strong>{money(forecast.expenses)}</strong><small>Remaining commitments and bills</small></article><article className="planning-summary"><span>Planned investments</span><strong>{money(forecast.investments)}</strong><small>Reminders only</small></article></div><p className="planning-remaining">{forecast.count} planned event(s) in the selected horizon.</p>
    </div>
  </section>;
}
