# My Money Assistant — Lending Query Reference

Status: staging reference and regression-test source. This is a coverage catalogue, not a claim that every phrasing is already implemented.

## Purpose

Use this reference when extending the read-only financial assistant's lending intent detection, borrower/entity resolution, metric selection, response formatting and regression tests. Users should be able to ask naturally; they must not need to learn a command syntax.

This document does **not** train or fine-tune Gemma. The assistant's supported financial answers are deterministic Worker-side calculations. Convert representative phrasings into intent-routing and calculation tests, and keep the raw workspace records inside the Worker.

## Required interpretation contract

For every lending question, identify independently:

1. **Entity scope** — one named borrower, one selected loan, all loans for one borrower, or the whole lending portfolio.
2. **Requested metric** — original amount lent, principal repaid, principal outstanding, interest received, interest due/accrued/pending, written-off interest, repayment count/history, or Lending Pool movement/balance.
3. **Time scope** — all recorded history, a named month/year, a relative period, or as-of today.
4. **Answer shape** — one number, a short borrower summary, a loan-level breakdown, a chronological list, comparison, or clarification.

Never widen a named-person query into portfolio scope. Never return unrelated metrics merely because they are available. A request for “Atul Raut total lent and repayment received” is a borrower-specific summary limited to those requested metrics; it is not permission to return the whole lending-accounting breakdown.

## Natural-language query catalogue

### A. Named borrower — total lent, repayments and concise summary

1. How much have I lent to Atul Raut in total?
2. How much has Atul Raut repaid me?
3. What is the total amount I gave Atul Raut?
4. How much money did I lend Atul?
5. How much principal has Atul returned?
6. What amount has Atul paid back so far?
7. Atul Raut total lent and repayment received.
8. Give me the total lent and total repaid for Atul Raut.
9. Show a short account of my lending with Atul Raut.
10. Summarise Atul's loans in two or three figures.
11. How much did I originally lend Atul, and how much has he returned?
12. For Atul Raut, show only amount lent and repayments received.
13. How much is still with Atul after his repayments?
14. How much principal is still outstanding from Atul?
15. What is Atul Raut's current principal balance?
16. Has Atul repaid everything I lent him?
17. How much did I lend Atul during 2026?
18. How much has Atul repaid this year?
19. What have I received back from Atul in total?
20. Give me Atul Raut's borrower summary, not the overall lending summary.

### B. Named borrower — interest received and interest position

21. Interest paid by Atul Raut.
22. How much interest has Atul Raut paid?
23. How much interest have I received from Atul?
24. How much interest did Atul pay me so far?
25. Show interest received from Atul Raut.
26. Has Atul paid any interest?
27. Did I receive interest from Atul this month?
28. How much interest did Atul pay in December 2026?
29. How much interest have I earned from Atul this year?
30. Is any interest still pending from Atul?
31. How much interest is due from Atul?
32. How much interest has accrued on Atul's active loan?
33. What is Atul's unpaid interest balance?
34. How much interest did Atul pay on his first loan?
35. Compare interest received and interest pending for Atul.
36. Give me only the interest received figure for Atul.
37. Did Atul pay more interest this month than last month?
38. List Atul's interest payments by date.
39. How many interest payments has Atul made?
40. Has Atul's interest been written off at any point?

### C. Named borrower — loan selection and loan details

41. How many loans have I given Atul Raut?
42. List all loans recorded for Atul.
43. Show Atul's first loan.
44. Show Atul's latest loan.
45. What was the original amount of Atul's first loan?
46. When did I give Atul his second loan?
47. What purpose was recorded for Atul's loan?
48. What monthly interest rate is recorded on Atul's loan?
49. Is Atul's loan interest-only?
50. Show the details of Atul's second loan.
51. What is outstanding on Atul's first loan?
52. How much principal has Atul repaid on the second loan?
53. Which of Atul's loans is fully repaid?
54. Compare Atul's first and second loans.
55. I mean the first one.
56. The second loan.
57. Show the last loan you listed.
58. No, the one dated 1 December.
59. What about the other loan?
60. Give me the repayment history for the selected loan.

### D. Named borrower — repayment history and timing

61. Show all repayments received from Atul.
62. When did Atul last pay me?
63. What was Atul's most recent repayment amount?
64. How many times has Atul paid me?
65. List Atul's repayments in date order.
66. Show Atul's repayments for the last three months.
67. How much did Atul repay in November 2026?
68. Did Atul make a payment in the current month?
69. What is the total principal repayment from Atul this year?
70. What is the total interest repayment from Atul this year?
71. Show principal and interest separately for each repayment from Atul.
72. Was Atul's last payment allocated to principal or interest?
73. Has Atul missed any expected payment? Only answer if the source records actually track an expected due date.
74. Are there future-dated repayments recorded for Atul?
75. Exclude future-dated entries and tell me what Atul has actually paid.

### E. Portfolio-level lending questions

76. How many active borrowers do I have?
77. List everyone who currently owes me money.
78. What is the total principal outstanding across all borrowers?
79. How much principal have all borrowers repaid?
80. How much interest have I received from all borrowers?
81. How much interest is pending across my lending records?
82. Which borrower owes me the most principal?
83. Show outstanding principal for each borrower.
84. Which borrowers have fully repaid their loans?
85. Which borrowers have not made any repayments?
86. How many lending records are fully settled?
87. How much did I lend in total across all borrowers?
88. Compare total principal lent, repaid and still outstanding.
89. How much interest did I receive this month from everyone?
90. Which borrower paid the most interest this year?
91. List borrowers with pending interest.
92. Show a month-wise summary of interest received across all borrowers.
93. What is the average outstanding principal per active borrower?
94. Which loans have no repayment entries?
95. Give me a concise lending portfolio summary.

### F. Lending Pool and funding movements

96. What is my current Lending Pool balance?
97. How much have I added to the Lending Pool?
98. How much has been disbursed from the Lending Pool?
99. How much has been returned to the Lending Pool?
100. Show Lending Pool additions and withdrawals this month.
101. Which of my accounts funded Atul's loan?
102. Was Atul's loan funded from my bank account or Cash Wallet?
103. How much of my own money is currently lent out?
104. Show the Lending Pool transaction history.
105. Does the Lending Pool balance reconcile with recorded funding and lending activity?
106. How much money is available in the pool to lend?
107. How much has been transferred from my bank to the Lending Pool?
108. Show funding movements by date.
109. How much has been returned to the pool by each borrower?
110. Separate pool funding from repayments received directly into an account.

### G. Comparisons, filters and conversational follow-ups

111. Compare Atul Raut and Akshay Hagawane by principal outstanding.
112. Who paid me more interest, Atul or Akshay?
113. Compare Atul's repayments this month with last month.
114. Show only active loans for Atul.
115. Exclude fully repaid loans from this borrower list.
116. Show only loans created this year.
117. Include all of Atul's loans, not just the latest one.
118. Add his interest received to that summary. (Only when the immediately preceding turn identifies one borrower.)
119. What about principal? (Resolve only when prior turns establish the borrower and loan scope.)
120. And how much is still due? (Resolve only when prior turns establish the borrower and scope.)
121. Break that amount down by loan.
122. Show it in date order.
123. Give me just the total, no breakdown.
124. Explain how you calculated that number.
125. Use the same borrower as my last question.
126. No, I meant the other Atul. (Ask for disambiguation if names genuinely collide.)

### H. Robustness, ambiguity and data quality

127. What if two borrowers have similar names? Ask the user to choose; do not merge them.
128. What if one borrower has multiple loans? List date, original principal and purpose where available; ask which loan only when the requested metric is loan-specific.
129. What if the user asks for a borrower-wide total? Aggregate all that borrower's matching records and do not ask them to choose a single loan.
130. What if one repayment has an invalid date? Do not silently include or exclude it from a supposedly reliable total; disclose the incomplete history.
131. What if a repayment predates the loan date? Flag the inconsistency and withhold an unreliable calculation.
132. What if a repayment amount is malformed or negative? Flag the affected result; never guess.
133. What if there are no matching borrower records? Say no matching lending record was found; do not fall back to portfolio totals.
134. What if there are no interest payments? Say none are recorded; do not imply the borrower paid interest.
135. What if there are future-dated repayments? Exclude them from received-to-date totals.
136. What if the borrower name is mentioned without “borrower”, “loan” or “lending”? Still recognise a supported person-specific metric question.
137. What if the user says “interest paid by this borrower” after naming the borrower in the prior turn? Resolve the context only if the prior conversation unambiguously identifies that borrower.
138. What if “first one” is used without a valid preceding list of loan choices? Ask what the user means; do not guess.
139. What if a follow-up refers to an older borrower after the conversation has changed topic? Do not reuse stale context.
140. What if the user requests another person's data but financial consent is off? Do not read financial records; explain that explicit read-only financial permission is required.

## Answer-shape rules

- **Single metric:** Return the requested metric, borrower name and as-of/date period when relevant. Avoid unrelated totals.
- **Two or more requested metrics:** Return only those metrics, with clear labels. Example: “Atul Raut — total principal lent: ₹X; principal repaid: ₹Y.”
- **Borrower-wide summary:** Aggregate only that borrower's records. Include only the fields requested or explicitly asked for as a concise summary.
- **Loan-specific question:** If several loans match, show distinguishing options (date, principal, purpose where available) and ask the user to select. Support short follow-ups such as “the first one”.
- **Portfolio question:** Use portfolio-wide totals only when the user asks about all borrowers, the whole pool or the overall lending position.
- **No matching record:** State that clearly. Never substitute whole-portfolio information.
- **Incomplete data:** Explain which data-quality issue prevents a reliable answer. Do not present a clean-looking guessed total.
- **Date filters:** Apply the requested period consistently; exclude future-dated repayments from amounts already received.
- **Privacy and consent:** Keep read-only consent, owner scoping and Worker-side raw-record boundaries unchanged. No create/edit/delete action is allowed.

## Minimum regression coverage before calling lending queries reliable

1. Every supported metric has direct wording and at least two natural paraphrases.
2. “Interest paid by Atul Raut” routes to the named-borrower interest metric.
3. “Atul Raut total lent and repayment received” returns only Atul's requested borrower-level metrics—not whole-portfolio totals or unrelated accrued interest/write-offs.
4. Borrower-wide totals aggregate all matching loans; loan-specific queries clarify only when needed.
5. Similar borrower names do not cross-match or combine.
6. Future-dated repayments are excluded from received totals.
7. Invalid repayment dates, malformed amounts and pre-loan repayments trigger a clear reliability warning.
8. “The first one” resolves only the immediately preceding valid multi-loan clarification and recalculates against fresh Worker-side data.
9. Follow-up pronouns resolve only when the borrower and scope are unambiguous.
10. Unsupported or ambiguous questions never fall through to a broad lending answer.
11. Portfolio totals appear only for explicit portfolio-level questions.
12. Tests verify no raw records, names or repayment rows are sent to the model.
13. All financial reads remain consent-gated, authenticated, owner-scoped and read-only.
14. Staging tests pass before any merge; production remains untouched until separately authorised.

## Maintenance

Treat the numbered prompts as a living coverage set, not a closed list of every possible sentence. When a real user query fails, add the exact wording, the intended entity/metric/scope, the expected concise answer shape, and a regression test. Avoid adding duplicate paraphrases that do not exercise a new routing or interpretation boundary.
