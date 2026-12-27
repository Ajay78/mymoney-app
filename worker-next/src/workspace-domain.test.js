import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateWorkspaceReferences } from "./workspace-domain.js";
const base=()=>({accounts:[{id:"account-1"},{id:"account-2"}],transactions:[],cashAdjustments:[],reconciliations:[],lendingLoans:[],lendingPoolFunds:[],recurringTemplates:[],recurringOccurrences:[],paymentCommitments:[],liabilities:[]});
describe("workspace cross-collection validation",()=>{
 it("accepts a complete reciprocal synthetic graph",()=>{
  const d=base(); d.transactions.push({id:"transfer",kind:"Transfer",accountId:"account-1",toAccountId:"account-2"},{id:"interest",lendingLoanId:"loan-1",lendingRepaymentId:"repay-1"});
  d.cashAdjustments.push({id:"cash",accountId:"account-1"}); d.reconciliations.push({id:"rec",accountId:"account-2"});
  d.lendingLoans.push({id:"loan-1",accountId:"account-1",repayments:[{id:"repay-1",accountId:"account-2"}]});
  d.lendingPoolFunds.push({id:"fund",sourceMode:"Account",accountId:"account-1"});
  d.recurringTemplates.push({id:"template",accountId:"account-1",liabilityId:"liability"});
  d.liabilities.push({id:"liability",recurringTemplateId:"template"});
  d.recurringOccurrences.push({id:"occ",templateId:"template",transactionIds:["interest"]});
  d.paymentCommitments.push({id:"commit",accountId:"account-2",transactionId:"interest"});
  assert.deepEqual(validateWorkspaceReferences(d),[]);
 });
 it("rejects dangling references",()=>{const d=base();d.cashAdjustments.push({id:"c",accountId:"missing"});d.paymentCommitments.push({id:"p",transactionId:"missing"});assert.equal(validateWorkspaceReferences(d).length,2);});
 it("rejects self transfers and duplicate record identities",()=>{const d=base();d.transactions.push({id:"x",kind:"Transfer",accountId:"account-1",toAccountId:"account-1"},{id:"x",kind:"Expense"});const issues=validateWorkspaceReferences(d);assert.ok(issues.some(x=>x.code==="self_transfer"));assert.ok(issues.some(x=>x.code==="duplicate_identity"));});
 it("blocks incomplete and duplicate loan repayment postings",()=>{const d=base();d.lendingLoans.push({id:"loan",repayments:[{id:"repay"}]});d.transactions.push({id:"a",lendingLoanId:"loan",lendingRepaymentId:"repay"},{id:"b",lendingLoanId:"loan",lendingRepaymentId:"repay"},{id:"c",lendingRepaymentId:"repay"});const issues=validateWorkspaceReferences(d);assert.ok(issues.some(x=>x.code==="duplicate_repayment_posting"));assert.ok(issues.some(x=>x.code==="incomplete_repayment_link"));});
 it("detects repayment IDs reused across loans and dangling ownership",()=>{const d=base();d.lendingLoans.push({id:"one",repayments:[{id:"same"}]},{id:"two",repayments:[{id:"same"}]});d.transactions.push({id:"tx",lendingLoanId:"two",lendingRepaymentId:"same"});assert.ok(validateWorkspaceReferences(d).some(x=>x.code==="duplicate_repayment_identity"));});
 it("requires reciprocal liability/template references",()=>{const d=base();d.liabilities.push({id:"l",recurringTemplateId:"t"});d.recurringTemplates.push({id:"t",liabilityId:"other"});const issues=validateWorkspaceReferences(d);assert.ok(issues.some(x=>x.code==="dangling_reference"));assert.ok(issues.some(x=>x.code==="non_reciprocal_liability_link"));});
 it("checks recurring occurrence links without creating transactions",()=>{const d=base();d.recurringOccurrences.push({id:"o",templateId:"missing",transactionIds:["missing"]});assert.equal(validateWorkspaceReferences(d).length,2);});
 it("rejects malformed collection containers",()=>{assert.throws(()=>validateWorkspaceReferences({...base(),accounts:{}}),/must be an array/);assert.throws(()=>validateWorkspaceReferences(null),/must be an object/);});
});
