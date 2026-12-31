import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { accountMovementDetail } from "./assistant-account-movement.js";
import { answerFinancialQuestion } from "./assistant-financial-query.js";

const fixture=()=>({
  workspaceRevision:1,
  collections:{
    accounts:[{id:"hdfc",name:"HDFC Bank",type:"Savings",openingBalance:10000},{id:"axis",name:"Axis Bank",type:"Savings",openingBalance:20000}],
    transactions:[
      {id:"salary",kind:"Income",amount:5000,date:"2026-12-02",accountId:"hdfc"},
      {id:"groceries",kind:"Expense",amount:1200,date:"2026-12-03",accountId:"hdfc"},
      {id:"transfer-out",kind:"Transfer",amount:800,date:"2026-12-04",accountId:"hdfc",toAccountId:"axis"},
      {id:"transfer-in",kind:"Transfer",amount:300,date:"2026-12-05",accountId:"axis",toAccountId:"hdfc"},
      {id:"old-expense",kind:"Expense",amount:900,date:"2026-11-20",accountId:"hdfc"}
    ],
    cashAdjustments:[{id:"adjust",accountId:"hdfc",date:"2026-12-06",amount:200,direction:"increase"}],
    lendingLoans:[],lendingPoolFunds:[]
  }
});
const AS_OF=new Date("2026-12-31T12:00:00.000Z");

describe("account movement deterministic executor",()=>{
  it("separates credits, debits, transfers and adjustments for one exact account",()=>{
    const result=accountMovementDetail("Break down the money moving in and out of my HDFC account this month.",fixture().collections,"2026-12-31");
    assert.equal(result.intent,"account_movement_detail");
    assert.match(result.reply,/credits ₹5,500\.00/);
    assert.match(result.reply,/debits ₹2,000\.00/);
    assert.match(result.reply,/transfers in ₹300\.00, transfers out ₹800\.00/);
    assert.match(result.reply,/adjustments in ₹200\.00/);
  });
  it("excludes another account's activity and earlier months",()=>{
    const result=accountMovementDetail("Show credits and debits in my HDFC Bank account last month.",fixture().collections,"2026-12-31");
    assert.match(result.reply,/credits ₹5,000\.00/);
    assert.match(result.reply,/debits ₹2,000\.00/);
  });
  it("asks for clarification when account identity is ambiguous",()=>{
    const data=fixture().collections; data.accounts.push({id:"hdfc-current",name:"HDFC Current",type:"Current",openingBalance:1000});
    const result=accountMovementDetail("Show the credits and debits in my HDFC account.",data,"2026-12-31");
    assert.match(result.reply,/more than one matching account/i);
  });
  it("marks malformed linked records as incomplete",()=>{
    const data=fixture().collections; data.transactions.push({id:"bad",kind:"Expense",amount:"bad",date:"2026-12-07",accountId:"hdfc"});
    const result=accountMovementDetail("Show movement in HDFC Bank this month.",data,"2026-12-31");
    assert.ok(result.warnings.length);
    assert.match(result.reply,/may be partial/i);
  });
  it("is wired into the real read-only Worker financial query path",async()=>{
    const response=await answerFinancialQuestion({db:{},principal:{id:"synthetic-owner"},message:"Break down the money moving in and out of my HDFC account this month.",now:AS_OF,readWorkspace:async()=>({workspaceRevision:1,collections:fixture().collections,diagnostics:{structuralIssueCount:0,financialIssueCount:0}})});
    assert.equal(response.financialIntent,"account_movement_detail");
    assert.match(response.reply,/transfers in ₹300\.00/);
    assert.equal(response.model,"deterministic-workspace-calculation");
  });
});
