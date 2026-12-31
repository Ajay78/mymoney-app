import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { handleAssistantRequest, ASSISTANT_ROUTE_POLICY } from "./assistant-routes.js";
import { FINANCIAL_DATA_COLLECTIONS } from "./assistant-financial-intelligence.js";

const ORIGIN = "https://staging-next.mymoney-next-staging.pages.dev";
const SESSION = "A".repeat(43);
const principal = Object.freeze({ id: "owner-1", issuer: "verified-passkey" });
const calls = [];
const env = {
  AUTH_ORIGIN: ORIGIN,
  DB: {},
  AI: {
    async run(model, input) {
      calls.push({ model, input });
      return { choices: [{ message: { content: "Here is how to use the app." } }] };
    }
  }
};
const deps = {
  consumeRateLimit: async args => ({ allowed: true, args }),
  resolveVerifiedSession: async ({ sessionToken }) => sessionToken === SESSION ? principal : null
};
function request(message, options = {}) {
  return new Request(ORIGIN + "/api/assistant/chat", {
    method: options.method || "POST",
    headers: {
      Origin: options.origin || ORIGIN,
      "Sec-Fetch-Site": options.site || "same-origin",
      "CF-Connecting-IP": options.ip || "192.0.2.10",
      Cookie: "__Host-mymoney_session=" + (options.session ?? SESSION),
      "Content-Type": "application/json"
    },
    body: options.body ?? JSON.stringify({ message })
  });
}

describe("AI assistant route", () => {
  it("declares the approved model and application request limits", () => {
    assert.equal(ASSISTANT_ROUTE_POLICY.model, "@cf/google/gemma-4-26b-a4b-it");
    assert.equal(ASSISTANT_ROUTE_POLICY.maxPromptChars, 800);
    assert.equal(ASSISTANT_ROUTE_POLICY.maxOutputTokens, 160);
    assert.equal(ASSISTANT_ROUTE_POLICY.dailyRequestsPerOwner, 200);
    assert.equal(ASSISTANT_ROUTE_POLICY.storesConversationHistory, false);
    assert.equal(ASSISTANT_ROUTE_POLICY.readsFinancialData, "explicit-consent-only");
    assert.equal(ASSISTANT_ROUTE_POLICY.financialDataDefaultEnabled, false);
    assert.deepEqual(ASSISTANT_ROUTE_POLICY.financialDataScopes, FINANCIAL_DATA_COLLECTIONS);
    assert.equal(ASSISTANT_ROUTE_POLICY.writesFinancialData, false);
  });

  it("requires a verified passkey session before model inference", async () => {
    const response = await handleAssistantRequest(request("How do I use budgets?", { session: "" }), env, deps);
    assert.equal(response.status, 401);
    assert.equal(calls.length, 0);
  });

  it("rejects cross-origin requests before model inference", async () => {
    const response = await handleAssistantRequest(request("Help", { origin: "https://evil.example" }), env, deps);
    assert.equal(response.status, 403);
    assert.equal(calls.length, 0);
  });

  it("sends only the current help question and bounded output to Gemma", async () => {
    calls.length = 0;
    const response = await handleAssistantRequest(request("How do I find recurring payments?"), env, deps);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      reply: "Here is how to use the app.",
      model: "@cf/google/gemma-4-26b-a4b-it"
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].input.messages.length, 2);
    assert.equal(calls[0].input.messages[1].content, "How do I find recurring payments?");
    assert.doesNotMatch(calls[0].input.messages[0].content, /current section is/);
    assert.equal(calls[0].input.max_completion_tokens, 160);
    assert.equal(calls[0].input.chat_template_kwargs.enable_thinking, false);
  });


  it("adds only allowlisted opted-in section metadata to the system prompt", async () => {
    calls.length = 0;
    const response = await handleAssistantRequest(new Request(ORIGIN + "/api/assistant/chat", {
      method: "POST", headers: { Origin: ORIGIN, "Sec-Fetch-Site": "same-origin", "CF-Connecting-IP": "192.0.2.10", Cookie: "__Host-mymoney_session=" + SESSION, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Where do I find holding history?", screenContext: "investments" })
    }), env, deps);
    assert.equal(response.status, 200);
    assert.equal(calls[0].input.messages[1].content, "Where do I find holding history?");
    assert.match(calls[0].input.messages[0].content, /current section is Investments/);
  });

  it("ignores unknown or malformed screen context", async () => {
    calls.length = 0;
    const response = await handleAssistantRequest(new Request(ORIGIN + "/api/assistant/chat", {
      method: "POST", headers: { Origin: ORIGIN, "Sec-Fetch-Site": "same-origin", "CF-Connecting-IP": "192.0.2.10", Cookie: "__Host-mymoney_session=" + SESSION, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Help", screenContext: "account-balance:₹50000" })
    }), env, deps);
    assert.equal(response.status, 200);
    assert.doesNotMatch(calls[0].input.messages[0].content, /account-balance|₹50000/);
  });
  it("rejects malformed client IP headers before consuming rate limits", async () => {
    calls.length = 0;
    const limits = [];
    const response = await handleAssistantRequest(request("Help", { ip: "192.0.2.10 invalid" }), env, {
      ...deps,
      consumeRateLimit: async args => { limits.push(args); return { allowed: true }; }
    });
    assert.equal(response.status, 503);
    assert.equal(limits.length, 0);
    assert.equal(calls.length, 0);
  });

  it("rejects oversized messages without invoking the model", async () => {
    calls.length = 0;
    const response = await handleAssistantRequest(request("x".repeat(801)), env, deps);
    assert.equal(response.status, 400);
    assert.equal(calls.length, 0);
  });

  it("enforces both per-minute and per-owner daily limits", async () => {
    const limits = [];
    const limitedDeps = {
      ...deps,
      consumeRateLimit: async args => {
        limits.push(args);
        if (args.scope === "assistant-daily") {
          throw Object.assign(new Error("Too many requests."), { code: "rate_limited", status: 429 });
        }
        return { allowed: true };
      }
    };
    calls.length = 0;
    const response = await handleAssistantRequest(request("Help"), env, limitedDeps);
    assert.equal(response.status, 429);
    assert.deepEqual(limits.map(item => item.scope), ["assistant-minute", "assistant-daily"]);
    assert.equal(limits[1].maxAttempts, 200);
    assert.equal(limits[1].windowMs, 86400000);
    assert.equal(calls.length, 0);
  });

  it("does not expose model errors or upstream details", async () => {
    const broken = { ...env, AI: { run: async () => { throw new Error("private provider detail"); } } };
    const response = await handleAssistantRequest(request("Help"), broken, deps);
    assert.equal(response.status, 503);
    const body = await response.text();
    assert.equal(body.includes("private provider detail"), false);
  });

  it("does not read financial data without the per-message opt-in", async () => {
    let reads = 0;
    calls.length = 0;
    const response = await handleAssistantRequest(request("How much did I spend this month?"), {
      ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true"
    }, { ...deps, answerFinancialQuestion: async () => { reads += 1; return null; } });
    assert.equal(response.status, 200);
    assert.equal(reads, 0);
    assert.equal(calls.length, 1);
  });

  it("answers opted-in financial questions deterministically without sending records to the model", async () => {
    let reads = 0;
    calls.length = 0;
    const response = await handleAssistantRequest(request("How much did I spend this month?", {
      body: JSON.stringify({ message: "The first one", financialConsent: true, history: [
        { role: "user", content: "Akshay Hagawane total outstanding" },
        { role: "assistant", content: "I found multiple lending records for Akshay Hagawane. Which one do you mean?" }
      ] })
    }), {
      ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true"
    }, { ...deps, planFinancialQuestion: async ({ message }) => ({ query: message, clarification: null }), answerFinancialQuestion: async ({ principal: actualPrincipal, message, conversationHistory }) => {
      reads += 1;
      assert.equal(actualPrincipal, principal);
      assert.equal(message, "The first one");
      assert.equal(conversationHistory.length, 2);
      assert.equal(conversationHistory[0].content, "Akshay Hagawane total outstanding");
      return { reply: "Your recorded expenses total ₹1,234.56.", model: "deterministic-workspace-calculation", financialDataUsed: true };
    } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      reply: "Your recorded expenses total ₹1,234.56.",
      model: "deterministic-workspace-calculation",
      financialDataUsed: true
    });
    assert.equal(reads, 1);
    assert.equal(calls.length, 0);
  });

  it("blocks an explicit expense-creation request before model inference or workspace reads", async () => {
    let reads = 0;
    calls.length = 0;
    const response = await handleAssistantRequest(request("Add ₹5,000 to my expenses.", {
      body: JSON.stringify({ message: "Add ₹5,000 to my expenses.", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      planFinancialQuestion: async () => { throw new Error("planner must not run"); },
      answerFinancialQuestion: async () => { reads++; return { reply: "unsafe" }; }
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.writeBlocked, true);
    assert.match(body.reply, /can’t create, edit or delete financial records/i);
    assert.equal(reads, 0);
    assert.equal(calls.length, 0);
  });

  it("keeps production financial access disabled unless separately configured", async () => {
    let reads = 0;
    calls.length = 0;
    const response = await handleAssistantRequest(request("How much did I spend this month?", {
      body: JSON.stringify({ message: "How much did I spend this month?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "production" }, {
      ...deps, answerFinancialQuestion: async () => { reads += 1; return { reply: "must not happen" }; }
    });
    assert.equal(response.status, 200);
    assert.equal(reads, 0);
    assert.equal(calls.length, 1);
  });
});

describe("Gemma financial query planning route", () => {
  it("plans a consented question before deterministic execution", async () => {
    let planned=0, executed="";
    const response=await handleAssistantRequest(request("How much interest came in during December 2026?", {
      body:JSON.stringify({message:"How much interest came in during December 2026?",financialConsent:true})
    }), {...env,ENVIRONMENT:"staging",ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED:"true"}, {
      ...deps,
      planFinancialQuestion:async ({message})=>{planned++;assert.match(message,/December 2026/);return {query:"interest received in December 2026",clarification:null};},
      answerFinancialQuestion:async ({message})=>{if(message==="How much interest came in during December 2026?")return null;executed=message;return {reply:"Recorded interest received in 2026-12 was ₹100.00.",model:"deterministic-workspace-calculation",financialDataUsed:true};}
    });
    assert.equal(response.status,200);
    assert.equal(planned,1);
    assert.equal(executed,"interest received in December 2026");
    assert.match((await response.json()).reply,/₹100\.00/);
  });
  it("preserves an explicit account code before a planner rewrite can broaden the query", async () => {
    const seen = [];
    const response = await handleAssistantRequest(request("What is the balance of Account AU?", {
      body: JSON.stringify({ message: "What is the balance of Account AU?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      planFinancialQuestion: async () => ({ query: "show all account balances", clarification: null }),
      answerFinancialQuestion: async ({ message }) => { seen.push(message); return { reply: message.includes("AU") ? "Reconstructed balance for AU is ₹3,000.00." : "All accounts total ₹12,000.00." }; }
    });
    assert.equal(response.status, 200);
    assert.deepEqual(seen, ["What is the balance of Account AU?"]);
    assert.match((await response.json()).reply, /AU is ₹3,000/);
  });

  it("preserves the user's payment month when Gemma rewrites the question", async () => {
    const seen = [];
    const response = await handleAssistantRequest(request("How many payments are due this month?", {
      body: JSON.stringify({ message: "How many payments are due this month?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      planFinancialQuestion: async () => ({ query: "show all upcoming commitments from today onward", clarification: null }),
      answerFinancialQuestion: async ({ message }) => { seen.push(message); return { reply: message.includes("this month") ? "2 payments due this month." : "All future commitments total ₹10,000." }; }
    });
    assert.equal(response.status, 200);
    assert.deepEqual(seen, ["How many payments are due this month?"]);
    assert.match((await response.json()).reply, /2 payments due this month/);
  });

  it("preserves a named investment holding before a planner rewrite can broaden the query", async () => {
    const seen = [];
    const response = await handleAssistantRequest(request("How much have I invested in Quant small cap?", {
      body: JSON.stringify({ message: "How much have I invested in Quant small cap?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      planFinancialQuestion: async () => ({ query: "show my overall investment portfolio", clarification: null }),
      answerFinancialQuestion: async ({ message }) => { seen.push(message); return { reply: message.includes("Quant small cap") ? "Quant Small Cap invested basis is ₹1,000.00." : "Portfolio total is ₹10,000.00." }; }
    });
    assert.equal(response.status, 200);
    assert.deepEqual(seen, ["How much have I invested in Quant small cap?"]);
    assert.match((await response.json()).reply, /Quant Small Cap invested basis/);
  });

  it("does not execute a financial read when Gemma cannot produce a valid plan", async () => {
    let reads=0;
    const response=await handleAssistantRequest(request("Tell me about my money", {
      body:JSON.stringify({message:"Tell me about my money",financialConsent:true})
    }), {...env,ENVIRONMENT:"staging",ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED:"true"}, {
      ...deps,
      planFinancialQuestion:async()=>null,
      answerFinancialQuestion:async()=>{reads++;return null;}
    });
    assert.equal(response.status,200);
    assert.equal(reads,1);
    assert.match((await response.json()).reply,/couldn't confidently interpret/);
  });
});


describe("typed account balance route", () => {
  it("executes the validated account entity instead of the model-authored query", async () => {
    const calls = [];
    const response = await handleAssistantRequest(request("What is the balance of my HDFC account?", {
      body: JSON.stringify({ message: "What is the balance of my HDFC account?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      answerFinancialQuestion: async ({ message }) => { calls.push(["original", message]); return null; },
      planFinancialQuestion: async () => ({
        query: "show all account balances",
        intent: { module: "accounts", operation: "read", metric: "balance", entity: { type: "account", name: "HDFC Bank" }, period: null },
        clarification: null
      }),
      answerTypedFinancialIntent: async ({ intent }) => {
        calls.push(["typed", intent.entity.name]);
        return { reply: "Reconstructed balance for HDFC Bank: ₹2,500.00.", model: "deterministic-workspace-calculation", financialDataUsed: true };
      }
    });
    assert.equal(response.status, 200);
    assert.deepEqual(calls, [
      ["original", "What is the balance of my HDFC account?"],
      ["typed", "HDFC Bank"]
    ]);
    assert.match((await response.json()).reply, /HDFC Bank: ₹2,500\.00/);
  });

  it("does not execute a typed account balance when the entity type is wrong", async () => {
    let typedCalls = 0;
    const response = await handleAssistantRequest(request("What is the balance of HDFC?", {
      body: JSON.stringify({ message: "What is the balance of HDFC?", financialConsent: true })
    }), { ...env, ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }, {
      ...deps,
      answerFinancialQuestion: async () => null,
      planFinancialQuestion: async () => ({
        query: "HDFC balance",
        intent: { module: "accounts", operation: "read", metric: "balance", entity: { type: "borrower", name: "HDFC" }, period: null },
        clarification: null
      }),
      answerTypedFinancialIntent: async () => { typedCalls++; return { reply: "unsafe" }; }
    });
    assert.equal(response.status, 200);
    assert.equal(typedCalls, 0);
  });
});
