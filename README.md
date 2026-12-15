# My Money — Web App Version 1

A responsive personal finance tracker designed for iPhone Safari and desktop browsers.

## Included
- Dashboard with monthly income, expenses, investment contributions and surplus.
- Net worth = bank/cash account balances + asset values − liabilities.
- Purpose-based accounts (emergency, insurance, home-loan prepayment, daily spending, investments, general savings, other).
- Manual income, expense, investment and transfer entry.
- Transfers debit one account and credit another; they are not income or expenses.
- Assets: mutual funds, stocks, EPF/PPF, gold, property and other.
- Liabilities: home loan, personal/vehicle loans, credit-card dues and other.
- JSON backup export and restore.
- Responsive layout, installable PWA manifest and offline service worker.

## Run locally
Open `index.html` in a modern browser. Some PWA installation/offline features require HTTPS hosting.

## Put it on your iPhone (no Mac required)
1. Create a private GitHub repository and upload `index.html`, `manifest.webmanifest`, and `sw.js`.
2. In repository Settings → Pages, publish the main branch (root folder).
3. Open the published HTTPS URL in Safari on your iPhone.
4. Tap Share → Add to Home Screen → Add.
5. Launch My Money from the Home Screen.

Alternative: host the folder on any static HTTPS hosting provider. Do not publish financial data or backups in the repository; only publish the app source files.

## Data and privacy
- Version 1 stores records in browser localStorage on the device/browser where you enter them.
- There is no account login, bank connection, server database, iCloud sync or automatic cross-device sync.
- Clearing Safari website data can erase records. Use Settings → Export regularly and keep the JSON backup somewhere private.
- Import replaces the current records after confirmation.
- This is a personal tracking tool, not accounting or investment advice.

## Important calculation conventions
- Opening balances represent account balances at your chosen start date. Avoid also entering transactions before that date that are already reflected in those balances.
- Investment contributions reduce cash and are recorded as investment transactions; record the current portfolio value separately under Assets. This avoids counting contributions as a net-worth increase.
- Update asset current values and liability outstanding balances manually.
- Credit card dues belong under liabilities, not as positive accounts.
