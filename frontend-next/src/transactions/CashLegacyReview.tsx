import { useMemo, useState, useSyncExternalStore } from "react";
import { deriveWorkspaceAccountBalances } from "../domain/workspace-account-balances";
import { isDateOnly } from "../domain/dates";
import { getWorkspaceSnapshot, reviewHistoricalCashEntry, subscribeWorkspace } from "./store";
import "./cash-legacy-review.css";

type ReviewItem = { key:string; type:"transaction"|"repayment"; id:string; loanId?:string; title:string; kind:string; date:string; amount:number; detail:string; balanceAffecting?:boolean };
const money=(value:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(value);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
const dateLabel=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(`${value}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"Undated";

export default function CashLegacyReview(){
 const workspace=useSyncExternalStore(subscribeWorkspace,getWorkspaceSnapshot,getWorkspaceSnapshot);
 const [activeKey,setActiveKey]=useState("");const [walletId,setWalletId]=useState("");const [treatment,setTreatment]=useState<"exclude"|"include">("exclude");const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const wallets=workspace.accounts.filter(a=>a.type==="Cash");
 const items=useMemo<ReviewItem[]>(()=>{
  const reviewed=new Set(workspace.cashLegacyReviews.map(x=>x.key));const found:ReviewItem[]=[];
  workspace.transactions.forEach(t=>{if(t.paymentMode==="Cash"&&!t.accountId&&["Income","Expense"].includes(t.kind)){const key=`transaction:${t.id}`;if(!reviewed.has(key))found.push({key,type:"transaction",id:t.id,title:t.title||t.kind,kind:t.kind,date:t.date,amount:t.amount,detail:"Activity transaction"});}});
  workspace.lendingLoans.forEach(loan=>{const repayments=Array.isArray(loan.repayments)?loan.repayments as Record<string,unknown>[]:[];repayments.forEach(r=>{if(r.paymentMode!=="Cash"||r.accountId)return;const key=`repayment:${loan.id}:${String(r.id)}`;if(!reviewed.has(key))found.push({key,type:"repayment",id:String(r.id),loanId:loan.id,title:String(loan.borrower||"Borrower"),kind:"Repayment",date:String(r.date||""),amount:Number(r.principal||0)+Number(r.interest||0),detail:"Personal Lending repayment",balanceAffecting:r.balanceAffecting!==false});});});
  return found.sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key));
 },[workspace]);
 const active=items.find(x=>x.key===activeKey);
 const linkedInterest=active?.type==="repayment"?workspace.transactions.find(t=>t.lendingRepaymentId===active.id):undefined;
 const delta=active?(active.type==="transaction"?(active.kind==="Income"?1:-1)*active.amount:active.balanceAffecting===false?0:Number((workspace.lendingLoans.find(l=>l.id===active.loanId)?.repayments as Record<string,unknown>[]|undefined)?.find(r=>r.id===active.id)?.principal||0)+Number(linkedInterest?.amount||0)):0;
 const projection=useMemo(()=>deriveWorkspaceAccountBalances({accounts:workspace.accounts,transactions:workspace.transactions,cashAdjustments:workspace.cashAdjustments,lendingLoans:workspace.lendingLoans,lendingPoolFunds:workspace.lendingPoolFunds,lendingPoolAdjustments:workspace.lendingPoolAdjustments,lendingPoolOpeningBalance:workspace.lendingPoolOpeningBalance,asOfDate:today()}),[workspace]);
 const currentBalance=walletId?projection.balances.get(walletId)??0:0;
 const wallet=workspace.accounts.find(a=>a.id===walletId);
 const dateEffective=!!active&&isDateOnly(active.date)&&active.date<=today();
 const beforeOpening=!!active&&!!wallet?.openingDate&&active.date<wallet.openingDate;
 const effectiveDelta=dateEffective&&(!beforeOpening||treatment==="include")?delta:0;
 const projected=treatment==="include"?currentBalance+effectiveDelta:currentBalance;
 function openReview(item:ReviewItem){setActiveKey(item.key);setWalletId(wallets[0]?.id??"");setTreatment("exclude");setError("");setNotice("");}
 function submit(decision:"left_unlinked"|"link"){if(!active)return;try{if(decision==="left_unlinked")reviewHistoricalCashEntry({key:active.key,decision});else reviewHistoricalCashEntry({key:active.key,decision,walletId,balanceTreatment:treatment});setNotice(decision==="left_unlinked"?"Entry marked as intentionally unlinked.":"Historical Cash entry linked and recorded in Audit History.");setActiveKey("");setError("");}catch(reason){setError(reason instanceof Error?reason.message:"Could not save this review decision.");}}
 return <section className="cash-review-workspace" aria-labelledby="cash-review-title">
  <div className="section-heading"><p className="eyebrow">DATA HEALTH · CASH COMPATIBILITY</p><h1 id="cash-review-title">Historical Cash entries</h1><p className="welcome-copy">Review older Cash activity that has no Cash Wallet link. Each decision is saved with an audit record; no entry is silently assigned to a wallet.</p></div>
  {notice&&<p className="cash-review-notice" role="status">{notice}</p>}{error&&<p className="cash-review-error" role="alert">{error}</p>}
  <div className="cash-review-summary"><strong>{items.length}</strong><span>Unreviewed entries</span><small>{workspace.cashLegacyReviews.length} decisions retained</small></div>
  {!items.length?<div className="cash-review-empty"><strong>No unreviewed historical Cash entries</strong><span>Newly identified unlinked Cash transactions and repayments will appear here.</span></div>:<div className="cash-review-list">{items.map(item=><article className="cash-review-item" key={item.key}>
   <div className="cash-review-item-main"><div><strong>{item.title}</strong><span>{item.kind} · {item.detail}</span></div><strong className="cash-review-amount">{money(item.amount)}</strong></div>
   <p>{dateLabel(item.date)}{item.type==="repayment"?" · Principal and linked interest are kept distinct in the ledger.":""}</p>
   {activeKey===item.key?<div className="cash-review-editor">
    <label>Link to Cash Wallet<select value={walletId} onChange={e=>setWalletId(e.target.value)}><option value="">Select wallet</option>{wallets.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
    <fieldset><legend>How should it affect the balance?</legend><label><input type="radio" name={`cash-treatment-${item.key}`} checked={treatment==="exclude"} onChange={()=>setTreatment("exclude")}/><span><strong>Link only</strong><small>Keep the current balance unchanged.</small></span></label><label><input type="radio" name={`cash-treatment-${item.key}`} checked={treatment==="include"} onChange={()=>setTreatment("include")}/><span><strong>Link and include</strong><small>Include the historical effect when the record is balance-affecting.</small></span></label></fieldset>
    {item.type==="repayment"&&item.balanceAffecting===false&&treatment==="include"&&<p className="cash-review-warning">This repayment is explicitly marked as non-balance-affecting. That separate legacy flag is preserved, so including its Cash treatment will not add it to the wallet balance.</p>}
    {!dateEffective&&treatment==="include"&&<p className="cash-review-warning">This entry is future-dated or undated. It will not change the current balance today.</p>}{beforeOpening&&treatment==="exclude"&&<p className="cash-review-warning">This entry predates the wallet opening date. Link only preserves the opening-date balance; choose Link and include to include the earlier movement.</p>}
    <div className="cash-review-preview"><span>Current wallet balance</span><strong>{money(currentBalance)}</strong><span>After this decision</span><strong>{money(projected)}</strong></div>
    {!wallets.length&&<p className="cash-review-warning">Create a Cash Wallet first. You can still mark this entry as intentionally unlinked.</p>}
    <div className="cash-review-actions"><button type="button" className="ds-button ds-button--secondary" onClick={()=>submit("left_unlinked")}>Leave unlinked</button><button type="button" className="ds-button ds-button--secondary" onClick={()=>setActiveKey("")}>Cancel</button><button type="button" className="ds-button ds-button--primary" disabled={!walletId} onClick={()=>submit("link")}>Link to wallet</button></div>
   </div>:<div className="cash-review-actions"><button type="button" className="ds-button ds-button--secondary" onClick={()=>openReview(item)}>Review entry</button></div>}
  </article>)}</div>}
 </section>;
}
