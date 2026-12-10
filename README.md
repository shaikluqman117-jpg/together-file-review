# Voice Vyapar

there are remaning there file now i will aploade it in the next prompt solv every thing combined

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2a439f08-7e09-49fc-82c8-789484e30edf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Accounts and business records — Phase 1

The existing single-page Voice Vyapar experience now uses Lovable Cloud for authenticated business records. All four voice languages, typed review, stock controls, customer ledgers, WhatsApp links, UPI links, demo data and invoice Print/PDF remain available. New financial writes require sign-in and a successful initial import.

### Phone OTP setup still required

The phone signup/sign-in screen is implemented with standard SMS OTP verification. Real delivery is currently disabled by hosted auth configuration. The owner must open **More → Users → Auth settings → Phone settings**, enable Phone and connect an SMS provider. Do not add an SMS secret to frontend code. No email-password or social sign-in has been substituted for the requested phone method.

### Existing browser records

The first successful account login imports entries, current stock, shop settings and customer WhatsApp numbers together, once. Original localStorage keys are never erased. If validation or the network fails, the import is not marked complete and financial writes remain disabled; retry after resolving the error. Invalid old negative stock is rejected rather than silently changed. Old entries lack structured item/quantity fields, so their historical stock movements are reconstructed from the original entry note where possible; entries with no recoverable item/quantity cannot have an inferred stock reversal. Original imported invoice details remain in audit history if conflicting old numbers need unique replacements.

### Financial safety

Business ownership is enforced in both table access policies and database operations. Each mutation locks its business, is idempotent by request ID, and writes stock, entry, invoice and audit history together. Sales require available stock and matching units. Deletion soft-deletes the entry and reverses its recorded stock movement. Deleting a restock that has already been consumed is rejected if reversal would make stock negative. Daily invoice counters do not decrease after deletion. Demo entries remain explicitly marked and do not enter the financial database.

### Verification

Run `bunx vitest run --maxWorkers=2` for local tests. `src/test/database.integration.test.ts` also contains seven live regression tests; without `VOICE_TEST_URL`, `VOICE_TEST_TOKEN` and `VOICE_TEST_KEY` it intentionally skips, not passes. Supply temporary authenticated test-account values only when running these tests. They create test-account records and must not run against a real shop account.

Verified using temporary test accounts: import and retry/rollback, stock 10 → 8, delete restoration, concurrent duplicate requests, unique invoices after deletion, customer partial payments, shop profile reload, WhatsApp and Print invocation, failed-network save/retry, business isolation and mobile width. Phone screen success/error branches were tested with simulated provider responses; actual SMS signup/login cannot be claimed until the owner connects the provider. Real speech recognition and an actual WhatsApp send must be checked on the user's device.
