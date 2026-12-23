import { sampleAccounts, sampleTransactions, type Account, type Transaction } from "./ledger";

let sharedAccounts: Account[] = sampleAccounts;
let sharedTransactions: Transaction[] = sampleTransactions;

export const getSharedAccounts = () => sharedAccounts;
export const getSharedTransactions = () => sharedTransactions;
export function setSharedAccounts(value: Account[]) { sharedAccounts = value; }
export function setSharedTransactions(value: Transaction[]) { sharedTransactions = value; }
export function resetTransactionWorkspaceStore() {
  sharedAccounts = sampleAccounts;
  sharedTransactions = sampleTransactions;
}
