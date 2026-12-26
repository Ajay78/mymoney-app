/**
 * FM-01E D1-only legacy calculation oracle.
 * Test-only source reference; never import this module into application runtime.
 * D2 can compare the new domain projections against these behaviours.
 */
import { describe, expect, it } from "vitest";
import { deriveWorkspaceAccountBalances } from "../domain/workspace-account-balances";

type Account = { id: string; type: string; opening: number; openingDate?: string };
type Tx = { id: string; kind: string; amount: unknown; date: string; accountId?: string | null; toAccountId?: string | null; cashBalanceTreatment?: string };
type Repayment = { id: string; principal: unknown; interest?: unknown; interestDue?: unknown; date: string; accountId?: string | null; paymentMode?: string; balanceAffecting?: boolean; cashBalanceTreatment?: string };
type Loan = { id: string; principal: unknown; date: string; accountId?: string | null; paymentMode?: string; balanceAffecting?: boolean; monthlyInterestRate?: unknown; repayments: Repayment[] };
type CashAdjustment = { accountId: string; amount: unknown; date: string; direction: string };
type PoolFund = { amount: unknown; date: string; sourceMode: string; accountId?: string | null; balanceAffecting?: boolean };
type PoolAdjustment = { amount: unknown; date: string; direction: string };
type Dataset = { transactions: Tx[]; loans: Loan[]; cashAdjustments: CashAdjustment[]; poolFunds: PoolFund[]; poolAdjustments: PoolAdjustment[]; poolOpening?: { amount: unknown; date: string } };
const n0 = (value: unknown) => Number(value) || 0;
function validDate(value: unknown): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!match) return false;
  const y = Number(match[1]), m = Number(match[2]), d = Number(match[3]), parsed = new Date(y, m - 1, d);
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d;
}
const empty = (): Dataset => ({ transactions: [], loans: [], cashAdjustments: [], poolFunds: [], poolAdjustments: [] });

function accountAsOf(account: Account, data: Dataset, asOf: string, excludeTxId = "") {
  const openingDate = account.type === "Cash" && validDate(account.openingDate) ? account.openingDate! : "";
  const active = !openingDate || asOf >= openingDate;
  const p = { opening: active ? n0(account.opening) : 0, income: 0, outflows: 0, transferIn: 0, transferOut: 0, lent: 0, repaid: 0, poolFunding: 0, adjustments: 0, undated: 0 };
  if (!active) return { ...p, calculated: 0 };
  for (const t of data.transactions) {
    if (t.id === excludeTxId) continue;
    // The legacy accountBalanceBreakdown counts linked undated references before applying Cash exclusion.
    if (!validDate(t.date)) { if (t.accountId === account.id || t.toAccountId === account.id) p.undated++; continue; }
    if (t.cashBalanceTreatment === "exclude") continue;
    if (t.date > asOf || (openingDate && t.date < openingDate && t.cashBalanceTreatment !== "include")) continue;
    const amount = n0(t.amount);
    if (t.kind === "Transfer") { if (t.accountId === account.id) p.transferOut += amount; if (t.toAccountId === account.id) p.transferIn += amount; }
    else if (t.accountId === account.id) { if (t.kind === "Income") p.income += amount; else p.outflows += amount; }
  }
  for (const loan of data.loans) {
    if (loan.balanceAffecting !== false && loan.paymentMode !== "Lending Pool" && loan.accountId === account.id) {
      if (!validDate(loan.date)) p.undated++; else if (loan.date <= asOf && (!openingDate || loan.date >= openingDate)) p.lent += n0(loan.principal);
    }
    for (const r of loan.repayments || []) {
      if (r.balanceAffecting === false || r.paymentMode === "Lending Pool" || r.accountId !== account.id || r.cashBalanceTreatment === "exclude") continue;
      if (!validDate(r.date)) p.undated++; else if (r.date <= asOf && (!openingDate || r.date >= openingDate || r.cashBalanceTreatment === "include")) p.repaid += n0(r.principal);
    }
  }
  for (const f of data.poolFunds) {
    if (f.sourceMode !== "Account" || f.balanceAffecting === false || f.accountId !== account.id) continue;
    if (!validDate(f.date)) p.undated++; else if (f.date <= asOf && (!openingDate || f.date >= openingDate)) p.poolFunding += n0(f.amount);
  }
  for (const a of data.cashAdjustments) {
    if (a.accountId !== account.id) continue;
    if (!validDate(a.date)) { p.undated++; continue; }
    if (a.date <= asOf && (!openingDate || a.date >= openingDate)) p.adjustments += (a.direction === "increase" ? 1 : -1) * n0(a.amount);
  }
  const calculated = p.opening + p.income - p.outflows + p.transferIn - p.transferOut - p.lent + p.repaid - p.poolFunding + p.adjustments;
  return { ...p, calculated };
}
function poolMovementAsOf(data: Dataset, asOf: string, from = "", excludeLegacyOpening = false) {
  const inRange = (date: string) => !!date && date <= asOf && (!from || date >= from);
  const funds = data.poolFunds.filter(x => x.balanceAffecting !== false && (!excludeLegacyOpening || x.sourceMode !== "Opening balance") && inRange(x.date)).reduce((s,x) => s+n0(x.amount),0);
  const lent = data.loans.filter(x => x.paymentMode === "Lending Pool" && x.balanceAffecting !== false && inRange(x.date)).reduce((s,x)=>s+n0(x.principal),0);
  const received = data.loans.flatMap(x=>x.repayments||[]).filter(x=>x.paymentMode==="Lending Pool" && x.balanceAffecting!==false && inRange(x.date)).reduce((s,x)=>s+n0(x.principal)+n0(x.interest),0);
  const adjustments = data.poolAdjustments.filter(x=>inRange(x.date)).reduce((s,x)=>s+(x.direction==="decrease"?-1:1)*n0(x.amount),0);
  return funds + received - lent + adjustments;
}
function poolAsOf(data: Dataset, asOf: string) {
  return data.poolOpening && asOf >= data.poolOpening.date
    ? n0(data.poolOpening.amount) + poolMovementAsOf(data, asOf, data.poolOpening.date, true)
    : poolMovementAsOf(data, asOf);
}
function interest(principal: number, rate: number, months: number) {
  return Math.round((principal * rate * months / 100 + Number.EPSILON) * 100) / 100;
}
function interestPosition(loan: Loan, asOf: string, months: number) {
  const included = loan.repayments.filter(r => !validDate(r.date) || r.date <= asOf);
  const storedDue = included.reduce((s,r)=>s+n0(r.interestDue),0), received = included.reduce((s,r)=>s+n0(r.interest),0);
  const returned = included.reduce((s,r)=>s+n0(r.principal),0), outstanding = Math.max(0,n0(loan.principal)-returned);
  const accrued = interest(outstanding,n0(loan.monthlyInterestRate),months);
  const totalDue = Math.round((storedDue+accrued+Number.EPSILON)*100)/100;
  const net = Math.round((totalDue-received+Number.EPSILON)*100)/100;
  return { outstanding, returned, storedDue, accrued, totalDue, received, pending:Math.max(0,net), prepaid:Math.max(0,-net) };
}

describe("FM-01E D1 legacy financial reference fixtures", () => {
  it("projects opening, income, outflows, both transfer legs, lending, Pool funding and Cash adjustments", () => {
    const d=empty();
    d.transactions=[
      {id:"i",kind:"Income",amount:500,date:"2026-12-01",accountId:"a"},
      {id:"e",kind:"Expense",amount:100,date:"2026-12-02",accountId:"a"},
      {id:"inv",kind:"Investment",amount:200,date:"2026-12-03",accountId:"a"},
      {id:"to",kind:"Transfer",amount:300,date:"2026-12-04",accountId:"a",toAccountId:"b"},
      {id:"from",kind:"Transfer",amount:100,date:"2026-12-05",accountId:"b",toAccountId:"a"},
      {id:"excluded",kind:"Income",amount:999,date:"2026-12-05",accountId:"a",cashBalanceTreatment:"exclude"},
      {id:"future",kind:"Income",amount:900,date:"2027-01-01",accountId:"a"},
    ];
    d.loans=[{id:"l",principal:1000,date:"2026-12-06",accountId:"a",paymentMode:"Account",balanceAffecting:true,repayments:[{id:"r",principal:400,interest:0,date:"2026-12-07",accountId:"a",paymentMode:"Account",balanceAffecting:true}]}];
    d.poolFunds=[{amount:200,date:"2026-12-08",sourceMode:"Account",accountId:"a",balanceAffecting:true}];
    d.cashAdjustments=[{accountId:"a",amount:50,date:"2026-12-09",direction:"increase"},{accountId:"a",amount:20,date:"2026-12-10",direction:"decrease"}];
    const account={id:"a",type:"Savings",opening:10000};
    expect(accountAsOf(account,d,"2026-12-31")).toEqual({opening:10000,income:500,outflows:300,transferIn:100,transferOut:300,lent:1000,repaid:400,poolFunding:200,adjustments:30,undated:0,calculated:9230});
    expect(accountAsOf(account,d,"2026-12-05").calculated).toBe(10000);
  });

  it("keeps a Cash Wallet inactive before opening and includes only explicit pre-opening history", () => {
    const d=empty();
    d.transactions=[{id:"inc",kind:"Income",amount:100,date:"2026-12-05",accountId:"cash",cashBalanceTreatment:"include"},{id:"exc",kind:"Expense",amount:50,date:"2026-12-06",accountId:"cash",cashBalanceTreatment:"exclude"}];
    const cash={id:"cash",type:"Cash",opening:1000,openingDate:"2026-12-10"};
    expect(accountAsOf(cash,d,"2026-12-09").calculated).toBe(0);
    expect(accountAsOf(cash,d,"2026-12-10").calculated).toBe(1100);
  });

  it("counts invalid-date account references as undated without assigning their value", () => {
    const d=empty();
    d.transactions=[
      {id:"bad",kind:"Expense",amount:75,date:"",accountId:"a"},
      {id:"excluded-bad",kind:"Expense",amount:200,date:"",accountId:"a",cashBalanceTreatment:"exclude"},
    ];
    d.cashAdjustments=[{accountId:"a",amount:10,date:"not-a-date",direction:"increase"}];
    const result=accountAsOf({id:"a",type:"Savings",opening:1000},d,"2026-12-31");
    expect(result.undated).toBe(3);
    expect(result.calculated).toBe(1000);
  });

  it("uses the independent Pool opening baseline once and excludes legacy opening-fund duplicates", () => {
    const d=empty();
    d.poolOpening={amount:500,date:"2026-12-10"};
    d.poolFunds=[
      {amount:100,date:"2026-12-05",sourceMode:"Account",accountId:"a",balanceAffecting:true},
      {amount:100,date:"2026-12-11",sourceMode:"Opening balance",balanceAffecting:true},
      {amount:1000,date:"2026-12-12",sourceMode:"Account",accountId:"a",balanceAffecting:true},
      {amount:200,date:"2026-12-13",sourceMode:"Cash",balanceAffecting:true},
    ];
    d.loans=[{id:"pool",principal:400,date:"2026-12-14",paymentMode:"Lending Pool",balanceAffecting:true,repayments:[{id:"pr",principal:100,interest:10,date:"2026-12-15",paymentMode:"Lending Pool",balanceAffecting:true}]}];
    d.poolAdjustments=[{amount:50,date:"2026-12-16",direction:"increase"},{amount:20,date:"2026-12-17",direction:"decrease"}];
    expect(poolAsOf(d,"2026-12-31")).toBe(1440);
    const legacyOnly=empty();
    legacyOnly.poolFunds=[{amount:300,date:"2026-12-05",sourceMode:"Opening balance",balanceAffecting:true}];
    expect(poolAsOf(legacyOnly,"2026-12-31")).toBe(300);
  });

  it("preserves Lending interest rounding, half-month input and stored-due/advance-credit arithmetic", () => {
    expect(interest(10000,3,7)).toBe(2100);
    expect(interest(10000,3,2.5)).toBe(750);
    expect(interest(100.5,1,1)).toBe(1.01);
    const loan:Loan={id:"interest",principal:10000,date:"2026-05-01",monthlyInterestRate:3,balanceAffecting:false,repayments:[
      {id:"r1",principal:5000,interestDue:600,interest:300,date:"2026-09-01"},
      {id:"r2",principal:0,interestDue:0,interest:400,date:"2026-10-01"},
    ]};
    expect(interestPosition(loan,"2026-12-31",7)).toEqual({outstanding:5000,returned:5000,storedDue:600,accrued:1050,totalDue:1650,received:700,pending:950,prepaid:0});
  });

  it("uses the full same-day event bucket and excludes the old candidate version when evaluating an edit", () => {
    const d=empty();
    d.transactions=[
      {id:"same-income",kind:"Income",amount:500,date:"2026-12-25",accountId:"a"},
      {id:"same-expense",kind:"Expense",amount:400,date:"2026-12-25",accountId:"a"},
      {id:"candidate-old",kind:"Expense",amount:1200,date:"2026-12-25",accountId:"a"},
    ];
    const account={id:"a",type:"Savings",opening:1000};
    expect(accountAsOf(account,d,"2026-12-25","candidate-old").calculated).toBe(1100);
    expect(accountAsOf(account,d,"2026-12-25").calculated).toBe(-100);
  });

  it("uses recorded future income and outflows for a future effective-date projection without changing today's balance", () => {
    const d=empty();
    d.transactions=[
      {id:"future-income",kind:"Income",amount:500,date:"2027-01-01",accountId:"a"},
      {id:"future-expense",kind:"Expense",amount:300,date:"2027-01-02",accountId:"a"},
      {id:"candidate",kind:"Expense",amount:200,date:"2027-01-02",accountId:"a"},
    ];
    const account={id:"a",type:"Savings",opening:100};
    expect(accountAsOf(account,d,"2026-12-24").calculated).toBe(100);
    expect(accountAsOf(account,d,"2027-01-02","candidate").calculated).toBe(300);
    expect(accountAsOf(account,d,"2027-01-02").calculated).toBe(100);
  });

  it("records the legacy Lending quirk that undated repayments are included in the as-of interest position", () => {
    const loan:Loan={id:"undated-interest",principal:1000,date:"2026-01-01",monthlyInterestRate:1,repayments:[
      {id:"undated-repayment",principal:100,interestDue:0,interest:0,date:""},
    ]};
    const result=interestPosition(loan,"2026-01-31",1);
    expect(result.returned).toBe(100);
    expect(result.outstanding).toBe(900);
    // This is a legacy-source quirk, not an endorsement of undated records.
  });

  it("preserves recurring partial-payment two-decimal accumulation", () => {
    const scheduled=0.30;
    const paidAfterFirst=Number((Number(0)+0.1).toFixed(2));
    const paidAfterSecond=Number((paidAfterFirst+0.2).toFixed(2));
    const remaining=Number(Math.max(0,scheduled-paidAfterSecond).toFixed(2));
    expect(paidAfterFirst).toBe(0.1);
    expect(paidAfterSecond).toBe(0.3);
    expect(remaining).toBe(0);
    expect(remaining<=0.005).toBe(true);
  });
});


function expectWorkspaceAccountToMatchLegacy(
  account: Account,
  accounts: readonly Account[],
  data: Dataset,
  asOf: string,
) {
  const actual = deriveWorkspaceAccountBalances({
    accounts: accounts.map(item => ({
      id: item.id, name: item.id, bank: item.type === "Cash" ? "Cash" : "Bank",
      type: item.type, openingBalance: item.opening, openingDate: item.openingDate,
    })),
    transactions: data.transactions.map(item => ({ ...item, title: item.id, category: "Oracle fixture" })),
    cashAdjustments: data.cashAdjustments.map((item, index) => ({ ...item, id: "cash-adjustment-" + index, reason: "Oracle fixture" })),
    lendingLoans: data.loans,
    lendingPoolFunds: data.poolFunds.map((item, index) => ({ ...item, id: "pool-fund-" + index })),
    lendingPoolAdjustments: data.poolAdjustments.map((item, index) => ({ ...item, id: "pool-adjustment-" + index })),
    lendingPoolOpeningBalance: data.poolOpening ? { ...data.poolOpening } : null,
    asOfDate: asOf,
  });
  const expected = accountAsOf(account, data, asOf);
  expect(actual.breakdowns.get(account.id)).toEqual({
    opening: expected.opening,
    income: expected.income,
    outflows: expected.outflows,
    transferIn: expected.transferIn,
    transferOut: expected.transferOut,
    lentPrincipal: expected.lent,
    repaidPrincipal: expected.repaid,
    poolFunding: expected.poolFunding,
    cashAdjustments: expected.adjustments,
    undated: expected.undated,
    calculated: expected.calculated,
  });
}

describe("FM-01E differential workspace balance checks against the D1 oracle", () => {
  it("matches every legacy breakdown component for mixed transactions, both transfer legs, Lending and Pool", () => {
    const d = empty();
    d.transactions = [
      { id: "salary", kind: "Income", amount: 500, date: "2026-12-01", accountId: "a" },
      { id: "expense", kind: "Expense", amount: 100, date: "2026-12-02", accountId: "a" },
      { id: "investment", kind: "Investment", amount: 200, date: "2026-12-03", accountId: "a" },
      { id: "legacy-kind", kind: "LegacySpecial", amount: 25, date: "2026-12-03", accountId: "a" },
      { id: "transfer-out", kind: "Transfer", amount: 300, date: "2026-12-04", accountId: "a", toAccountId: "b" },
      { id: "transfer-in", kind: "Transfer", amount: 100, date: "2026-12-05", accountId: "b", toAccountId: "a" },
      { id: "excluded", kind: "Income", amount: 999, date: "2026-12-05", accountId: "a", cashBalanceTreatment: "exclude" },
      { id: "future", kind: "Income", amount: 900, date: "2027-01-01", accountId: "a" },
    ];
    d.loans = [
      { id: "account-loan", principal: 1000, date: "2026-12-06", accountId: "a", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "account-repayment", principal: 400, interest: 0, date: "2026-12-07", accountId: "a", paymentMode: "Account", balanceAffecting: true }] },
      { id: "pool-loan", principal: 700, date: "2026-12-08", paymentMode: "Lending Pool", balanceAffecting: true, repayments: [] },
      { id: "non-affecting-loan", principal: 900, date: "2026-12-08", accountId: "a", paymentMode: "Account", balanceAffecting: false, repayments: [] },
    ];
    d.poolFunds = [{ amount: 200, date: "2026-12-09", sourceMode: "Account", accountId: "a", balanceAffecting: true }];
    d.cashAdjustments = [];
    const accounts: Account[] = [
      { id: "a", type: "Savings", opening: 10000 },
      { id: "b", type: "Savings", opening: 5000 },
    ];
    expectWorkspaceAccountToMatchLegacy(accounts[0], accounts, d, "2026-12-31");
    expectWorkspaceAccountToMatchLegacy(accounts[1], accounts, d, "2026-12-31");
    expectWorkspaceAccountToMatchLegacy(accounts[0], accounts, d, "2026-12-03");
  });

  it("matches Cash Wallet opening-date, explicit historical inclusion, exclusions and dated adjustments", () => {
    const d = empty();
    d.transactions = [
      { id: "pre-open-included", kind: "Income", amount: 100, date: "2026-12-05", accountId: "cash", cashBalanceTreatment: "include" },
      { id: "pre-open-excluded", kind: "Expense", amount: 50, date: "2026-12-06", accountId: "cash", cashBalanceTreatment: "exclude" },
      { id: "post-open-expense", kind: "Expense", amount: 25, date: "2026-12-11", accountId: "cash" },
    ];
    d.cashAdjustments = [
      { accountId: "cash", amount: 75, date: "2026-12-09", direction: "increase" },
      { accountId: "cash", amount: 40, date: "2026-12-12", direction: "increase" },
      { accountId: "cash", amount: 10, date: "2026-12-13", direction: "decrease" },
    ];
    const cash: Account = { id: "cash", type: "Cash", opening: 1000, openingDate: "2026-12-10" };
    expectWorkspaceAccountToMatchLegacy(cash, [cash], d, "2026-12-09");
    expectWorkspaceAccountToMatchLegacy(cash, [cash], d, "2026-12-31");
  });

  it("matches Lending repayment history, including explicit pre-opening Cash receipt and non-balance-affecting records", () => {
    const d = empty();
    d.loans = [
      { id: "cash-loan", principal: 200, date: "2026-12-01", accountId: "cash", paymentMode: "Cash", balanceAffecting: true,
        repayments: [
          { id: "pre-open-repayment", principal: 50, interest: 0, date: "2026-12-05", accountId: "cash", paymentMode: "Cash", balanceAffecting: true, cashBalanceTreatment: "include" },
          { id: "excluded-repayment", principal: 75, interest: 0, date: "2026-12-14", accountId: "cash", paymentMode: "Cash", balanceAffecting: true, cashBalanceTreatment: "exclude" },
          { id: "pool-repayment", principal: 90, interest: 0, date: "2026-12-15", paymentMode: "Lending Pool", balanceAffecting: true },
        ] },
      { id: "ignored-loan", principal: 500, date: "2026-12-12", accountId: "cash", paymentMode: "Cash", balanceAffecting: false, repayments: [] },
    ];
    const cash: Account = { id: "cash", type: "Cash", opening: 1000, openingDate: "2026-12-10" };
    expectWorkspaceAccountToMatchLegacy(cash, [cash], d, "2026-12-31");
  });

  it("matches legacy undated-reference counting before Cash exclusion and excludes future values", () => {
    const d = empty();
    d.transactions = [
      { id: "undated-excluded", kind: "Expense", amount: 20, date: "", accountId: "a", cashBalanceTreatment: "exclude" },
      { id: "future-income", kind: "Income", amount: 500, date: "2027-01-01", accountId: "a" },
    ];
    d.cashAdjustments = [{ accountId: "a", amount: 5, date: "not-a-date", direction: "increase" }];
    d.loans = [{ id: "undated-loan", principal: 100, date: "", accountId: "a", paymentMode: "Account", balanceAffecting: true,
      repayments: [{ id: "undated-repayment", principal: 10, interest: 0, date: "", accountId: "a", paymentMode: "Account", balanceAffecting: true }] }];
    d.poolFunds = [{ amount: 10, date: "", sourceMode: "Account", accountId: "a", balanceAffecting: true }];
    const account: Account = { id: "a", type: "Savings", opening: 1000 };
    expectWorkspaceAccountToMatchLegacy(account, [account], d, "2026-12-31");
  });
});


describe("FM-01E dated balance differential matrix against the D1 oracle", () => {
  it("matches every account breakdown at each effective-date boundary across Bank, Cash, Lending and Pool events", () => {
    const d = empty();
    d.transactions = [
      { id: "matrix-income", kind: "Income", amount: 1000, date: "2026-12-04", accountId: "bank" },
      { id: "matrix-expense", kind: "Expense", amount: 120.25, date: "2026-12-05", accountId: "bank" },
      { id: "matrix-investment", kind: "Investment", amount: 50.5, date: "2026-12-08", accountId: "bank" },
      { id: "matrix-preopen-transfer", kind: "Transfer", amount: 200, date: "2026-12-09", accountId: "bank", toAccountId: "cash" },
      { id: "matrix-opening-day-transfer", kind: "Transfer", amount: 300, date: "2026-12-10", accountId: "bank", toAccountId: "cash" },
      { id: "matrix-cash-include", kind: "Income", amount: 40, date: "2026-12-09", accountId: "cash", cashBalanceTreatment: "include" },
      { id: "matrix-cash-exclude", kind: "Expense", amount: 10, date: "2026-12-09", accountId: "cash", cashBalanceTreatment: "exclude" },
      { id: "matrix-cash-expense", kind: "Expense", amount: 25, date: "2026-12-11", accountId: "cash" },
      { id: "matrix-cash-to-bank", kind: "Transfer", amount: 75, date: "2026-12-12", accountId: "cash", toAccountId: "bank" },
      { id: "matrix-future-income", kind: "Income", amount: 500, date: "2027-01-02", accountId: "bank" },
      { id: "matrix-undated-transaction", kind: "Expense", amount: 15, date: "not-a-date", accountId: "bank" },
    ];
    d.loans = [
      {
        id: "matrix-account-loan", principal: 500, date: "2026-12-06", accountId: "bank",
        paymentMode: "Account", balanceAffecting: true,
        repayments: [
          { id: "matrix-account-repayment", principal: 100, interest: 5, date: "2026-12-07", accountId: "bank", paymentMode: "Account", balanceAffecting: true },
        ],
      },
      {
        id: "matrix-cash-loan", principal: 100, date: "2026-12-09", accountId: "cash",
        paymentMode: "Cash", balanceAffecting: true,
        repayments: [
          { id: "matrix-preopen-cash-repayment", principal: 20, interest: 0, date: "2026-12-09", accountId: "cash", paymentMode: "Cash", balanceAffecting: true, cashBalanceTreatment: "include" },
          { id: "matrix-excluded-cash-repayment", principal: 10, interest: 0, date: "2026-12-11", accountId: "cash", paymentMode: "Cash", balanceAffecting: true, cashBalanceTreatment: "exclude" },
          { id: "matrix-future-cash-repayment", principal: 30, interest: 0, date: "2027-01-03", accountId: "cash", paymentMode: "Cash", balanceAffecting: true },
          { id: "matrix-undated-cash-repayment", principal: 5, interest: 0, date: "", accountId: "cash", paymentMode: "Cash", balanceAffecting: true },
        ],
      },
      {
        id: "matrix-non-affecting-loan", principal: 900, date: "2026-12-08", accountId: "bank",
        paymentMode: "Account", balanceAffecting: false, repayments: [],
      },
      {
        id: "matrix-pool-loan", principal: 700, date: "2026-12-13", accountId: "bank",
        paymentMode: "Lending Pool", balanceAffecting: true, repayments: [],
      },
      {
        id: "matrix-undated-loan", principal: 50, date: "", accountId: "bank",
        paymentMode: "Account", balanceAffecting: true, repayments: [],
      },
    ];
    d.poolFunds = [
      { amount: 40, date: "2026-12-13", sourceMode: "Account", accountId: "bank", balanceAffecting: true },
      { amount: 25, date: "2026-12-14", sourceMode: "Cash", accountId: "cash", balanceAffecting: true },
      { amount: 60, date: "2027-01-01", sourceMode: "Account", accountId: "bank", balanceAffecting: true },
      { amount: 10, date: "", sourceMode: "Account", accountId: "bank", balanceAffecting: true },
    ];
    d.cashAdjustments = [
      { accountId: "cash", amount: 30, date: "2026-12-09", direction: "increase" },
      { accountId: "cash", amount: 10, date: "2026-12-11", direction: "increase" },
      { accountId: "cash", amount: 5, date: "2026-12-12", direction: "decrease" },
      { accountId: "cash", amount: 2, date: "", direction: "increase" },
    ];
    d.poolAdjustments = [
      { amount: 15, date: "2026-12-14", direction: "increase" },
      { amount: 5, date: "2026-12-15", direction: "decrease" },
    ];
    d.poolOpening = { amount: 250, date: "2026-12-10" };

    const accounts: Account[] = [
      { id: "bank", type: "Savings", opening: 2000 },
      { id: "cash", type: "Cash", opening: 200, openingDate: "2026-12-10" },
    ];
    const asOfDates = [
      "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07",
      "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11",
      "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-31",
      "2027-01-01", "2027-01-02", "2027-01-03",
    ];

    for (const asOf of asOfDates) {
      for (const account of accounts) {
        expectWorkspaceAccountToMatchLegacy(account, accounts, d, asOf);
      }
    }
  });
});
