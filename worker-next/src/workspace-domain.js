const REFERENCE_FIELDS = Object.freeze({
  transactions: [["accountId", "accounts"], ["toAccountId", "accounts"], ["recurringTemplateId", "recurringTemplates"]],
  cashAdjustments: [["accountId", "accounts"]],
  reconciliations: [["accountId", "accounts"]],
  lendingLoans: [["accountId", "accounts"]],
  recurringTemplates: [["accountId", "accounts"], ["liabilityId", "liabilities"]],
  paymentCommitments: [["accountId", "accounts"], ["transactionId", "transactions"]],
});
function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function collectionIndex(collections, name) {
  const rows = collections[name] ?? [];
  if (!Array.isArray(rows)) throw new TypeError(`Workspace collection ${name} must be an array.`);
  const index = new Map();
  for (const row of rows) {
    if (!isRecord(row)) continue;
    const id = name === "dataHealthReviews" ? row.key : row.id;
    if (typeof id === "string" && id.trim() && !index.has(id)) index.set(id, row);
  }
  return index;
}
/** Pure structural reference validation; it never posts money or mutates records. */
export function validateWorkspaceReferences(collections) {
  if (!isRecord(collections)) throw new TypeError("Workspace collections must be an object.");
  const names = ["accounts","transactions","cashAdjustments","reconciliations","lendingLoans","lendingPoolFunds","recurringTemplates","recurringOccurrences","paymentCommitments","liabilities"];
  const indexes = Object.fromEntries(names.map(name => [name, collectionIndex(collections, name)]));
  const issues = [];
  const add = (code, collection, recordId, field, referenceId, message) => issues.push({code,collection,recordId,field,referenceId:referenceId ?? null,message});
  for (const name of names) {
    const seen = new Set();
    for (const [position,row] of (collections[name] ?? []).entries()) {
      if (!isRecord(row)) { add("invalid_record",name,String(position),"$",null,"Collection entries must be objects."); continue; }
      if (typeof row.id !== "string" || !row.id.trim()) add("missing_identity",name,String(position),"id",null,"Record requires a non-empty stable id.");
      else if (seen.has(row.id)) add("duplicate_identity",name,row.id,"id",row.id,"Record identity is duplicated within its collection.");
      else seen.add(row.id);
    }
  }
  const check = (collection,recordId,field,target,value) => {
    if (value === undefined || value === null || value === "") return;
    if (typeof value !== "string" || !value.trim()) { add("invalid_reference",collection,recordId,field,null,`${field} must be a non-empty identifier when present.`); return; }
    if (!indexes[target].has(value)) add("dangling_reference",collection,recordId,field,value,`${field} does not resolve to an existing ${target} record.`);
  };
  for (const [collection,fields] of Object.entries(REFERENCE_FIELDS)) for (const row of collections[collection] ?? []) {
    if (!isRecord(row)) continue;
    const id = typeof row.id === "string" ? row.id : "(missing id)";
    for (const [field,target] of fields) check(collection,id,field,target,row[field]);
    if (collection === "transactions" && row.kind === "Transfer" && typeof row.accountId === "string" && row.accountId && row.accountId === row.toAccountId)
      add("self_transfer",collection,id,"toAccountId",row.toAccountId,"A transfer must use two different accounts.");
  }
  for (const row of collections.lendingPoolFunds ?? []) if (isRecord(row) && row.sourceMode === "Account")
    check("lendingPoolFunds",row.id ?? "(missing id)","accountId","accounts",row.accountId);

  const repaymentOwners = new Map();
  for (const loan of collections.lendingLoans ?? []) {
    if (!isRecord(loan) || !Array.isArray(loan.repayments)) continue;
    const loanId = loan.id ?? "(missing id)";
    for (const [position,repayment] of loan.repayments.entries()) {
      if (!isRecord(repayment) || typeof repayment.id !== "string" || !repayment.id.trim()) {
        add("missing_repayment_identity","lendingLoans",loanId,`repayments[${position}].id`,null,"Each nested repayment requires a stable id."); continue;
      }
      const prior = repaymentOwners.get(repayment.id);
      if (prior) add("duplicate_repayment_identity","lendingLoans",loanId,`repayments[${position}].id`,repayment.id,`Repayment ID is already used by loan ${prior}.`);
      else repaymentOwners.set(repayment.id,loanId);
      check("lendingLoans",loanId,`repayments[${position}].accountId`,"accounts",repayment.accountId);
    }
  }
  const linkedRepayments = new Set();
  for (const tx of collections.transactions ?? []) {
    if (!isRecord(tx)) continue;
    const loanId=tx.lendingLoanId, repaymentId=tx.lendingRepaymentId;
    if (loanId === undefined && repaymentId === undefined) continue;
    if (typeof loanId !== "string" || !loanId || typeof repaymentId !== "string" || !repaymentId) {
      add("incomplete_repayment_link","transactions",tx.id ?? "(missing id)","lendingLoanId/lendingRepaymentId",null,"A repayment-linked transaction must identify both its loan and repayment."); continue;
    }
    const loan=indexes.lendingLoans.get(loanId);
    if (!loan) { add("dangling_reference","transactions",tx.id ?? "(missing id)","lendingLoanId",loanId,"Linked repayment loan does not exist."); continue; }
    if (!Array.isArray(loan.repayments) || !loan.repayments.some(item => isRecord(item) && item.id === repaymentId)) {
      add("dangling_repayment_reference","transactions",tx.id ?? "(missing id)","lendingRepaymentId",repaymentId,"Linked repayment does not belong to the referenced loan."); continue;
    }
    const pair=`${loanId}\u0000${repaymentId}`;
    if (linkedRepayments.has(pair)) add("duplicate_repayment_posting","transactions",tx.id ?? "(missing id)","lendingRepaymentId",repaymentId,"More than one transaction claims the same loan repayment.");
    else linkedRepayments.add(pair);
  }
  for (const liability of collections.liabilities ?? []) {
    if (!isRecord(liability) || liability.recurringTemplateId == null || liability.recurringTemplateId === "") continue;
    const template=indexes.recurringTemplates.get(liability.recurringTemplateId);
    if (template && template.liabilityId !== liability.id) add("non_reciprocal_liability_link","liabilities",liability.id ?? "(missing id)","recurringTemplateId",liability.recurringTemplateId,"The recurring template must point back to this liability.");
  }
  for (const template of collections.recurringTemplates ?? []) {
    if (!isRecord(template) || template.liabilityId == null || template.liabilityId === "") continue;
    const liability=indexes.liabilities.get(template.liabilityId);
    if (liability && liability.recurringTemplateId !== template.id) add("non_reciprocal_liability_link","recurringTemplates",template.id ?? "(missing id)","liabilityId",template.liabilityId,"The liability must point back to this recurring template.");
  }
  for (const occurrence of collections.recurringOccurrences ?? []) {
    if (!isRecord(occurrence)) continue;
    const id=occurrence.id ?? "(missing id)";
    check("recurringOccurrences",id,"templateId","recurringTemplates",occurrence.templateId);
    if (occurrence.transactionId !== undefined) check("recurringOccurrences",id,"transactionId","transactions",occurrence.transactionId);
    if (occurrence.transactionIds !== undefined) {
      if (!Array.isArray(occurrence.transactionIds)) add("invalid_reference","recurringOccurrences",id,"transactionIds",null,"transactionIds must be an array when present.");
      else occurrence.transactionIds.forEach((txId,index)=>check("recurringOccurrences",id,`transactionIds[${index}]`,"transactions",txId));
    }
  }
  return issues;
}
