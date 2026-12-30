import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import "./assistant.css";
type Message={id:number;role:"user"|"assistant";content:string};
type AssistantSection="dashboard"|"activity"|"accounts"|"more"|"investments"|"lending"|"recurring"|"reports"|"budgets"|"goals"|"calendar"|"wealth"|"datahealth"|"settings";
const SECTION_LABELS:Record<AssistantSection,string>={dashboard:"Home",activity:"Activity",accounts:"Accounts",more:"More",investments:"Investments",lending:"Personal Lending",recurring:"Payments & Recurring",reports:"Reports",budgets:"Budgets",goals:"Savings Goals",calendar:"Calendar",wealth:"Wealth",datahealth:"Data Health",settings:"Settings"};
const suggestions=["How do I export a backup?","Where can I find my monthly spending?","How do I switch to dark mode?"];
export default function AssistantPanel({section}:{section:AssistantSection}){
 const[open,setOpen]=useState(false),[draft,setDraft]=useState(""),[messages,setMessages]=useState<Message[]>([]),[busy,setBusy]=useState(false),[shareSection,setShareSection]=useState(false),[shareFinancialData,setShareFinancialData]=useState(false),[error,setError]=useState("");
 const endRef=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{if(open){window.setTimeout(()=>inputRef.current?.focus(),0);endRef.current?.scrollIntoView?.({block:"end"});}},[open,messages,busy]);
 async function sendMessage(value:string){
  const message=value.trim();if(!message||busy)return;setDraft("");setError("");setMessages(current=>[...current,{id:Date.now(),role:"user",content:message}]);setBusy(true);
  try{
   const response=await fetch("/api/assistant/chat",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({message,history:shareFinancialData?messages.slice(-2).map(({role,content})=>({role,content})):[],...(shareSection?{screenContext:section}:{}),...(shareFinancialData?{financialConsent:true}:{})})});
   const payload=await response.json().catch(()=>({})) as {reply?:string;message?:string};
   if(!response.ok||typeof payload.reply!=="string")throw new Error(response.status===401?"Please sign in with your passkey and try again.":payload.message||"The assistant is temporarily unavailable. Please try again.");
   setMessages(current=>[...current,{id:Date.now()+1,role:"assistant",content:payload.reply!}]);
  }catch(caught){setError(caught instanceof Error?caught.message:"Could not reach the assistant. Check your connection and try again.");}
  finally{setBusy(false);}
 }
 function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();void sendMessage(draft);}
 function closePanel(){setOpen(false);setShareSection(false);setShareFinancialData(false);}
 return <div className="assistant-root">
  {open&&<section className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
   <header className="assistant-header"><div className="assistant-avatar" aria-hidden="true">✦</div><div className="assistant-heading"><strong id="assistant-title">My Money assistant</strong><span>App help & read-only insights</span></div><button type="button" className="assistant-close" onClick={closePanel} aria-label="Close assistant">×</button></header>
   <div className="assistant-privacy" role="note">App help works without financial access. When enabled, the assistant may read financial information across your My Money workspace to answer supported questions. Calculations happen inside the secure Worker; raw financial records are never sent to the AI model. This permission is read-only.</div>
   <div className="assistant-context-control"><label><input type="checkbox" checked={shareSection} onChange={event=>setShareSection(event.target.checked)} aria-describedby="assistant-context-description"/><span>Share current section</span></label><span id="assistant-context-description" className="assistant-context-description">{shareSection?"On · Sharing "+SECTION_LABELS[section]+" with each message.":"Off · No screen context is shared."} Only the section name is shared.</span></div>
   <div className="assistant-context-control assistant-financial-consent"><label><input type="checkbox" checked={shareFinancialData} onChange={event=>setShareFinancialData(event.target.checked)} aria-describedby="assistant-financial-description"/><span>Allow read-only financial access</span></label><span id="assistant-financial-description" className="assistant-context-description">{shareFinancialData?"On · Read-only financial questions are enabled across your workspace.":"Off · No financial records are read for assistant requests."} This permission is sent only with each message and resets when you close the assistant. The last two turns may be used to resolve a financial follow-up; they are not saved or sent to the AI model.</span></div>
   <div className="assistant-messages" aria-live="polite" aria-relevant="additions text">
    {messages.length===0?<div className="assistant-welcome"><span className="assistant-sparkle" aria-hidden="true">✦</span><h2>How can I help?</h2><p>Ask about My Money features, or enable read-only access above for financial questions.</p><div className="assistant-suggestions">{suggestions.map(item=><button type="button" key={item} disabled={busy} onClick={()=>void sendMessage(item)}>{item}<span aria-hidden="true">↗</span></button>)}</div></div>:messages.map(item=><div className={"assistant-message assistant-message--"+item.role} key={item.id}><span className="assistant-message-label">{item.role==="user"?"You":"Assistant"}</span><p>{item.content}</p></div>)}
    {busy&&<div className="assistant-typing" role="status"><span></span><span></span><span></span> Thinking…</div>}{error&&<div className="assistant-error" role="alert">{error}<button type="button" onClick={()=>void sendMessage(messages.filter(item=>item.role==="user").at(-1)?.content??"")}>Retry</button></div>}<div ref={endRef}/>
   </div>
   <form className="assistant-composer" onSubmit={submit}><textarea ref={inputRef} value={draft} onChange={event=>setDraft(event.target.value)} rows={2} maxLength={800} placeholder="Ask about using My Money…" aria-label="Message the assistant" disabled={busy} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();event.currentTarget.form?.requestSubmit();}}}/><button type="submit" aria-label="Send message" disabled={busy||!draft.trim()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 8-16 8 3-8-3-8Zm3 8h13"/></svg></button></form>
   <div className="assistant-footer">Check important figures against the source screens in My Money.</div>
  </section>}
  <button type="button" className="assistant-launcher" aria-expanded={open} aria-label={open?"Close My Money assistant":"Open My Money assistant"} onClick={()=>open?closePanel():setOpen(true)}>{open?<span aria-hidden="true">×</span>:<><span aria-hidden="true">✦</span><span className="assistant-launcher-label">Ask</span></>}</button>
 </div>;
}
