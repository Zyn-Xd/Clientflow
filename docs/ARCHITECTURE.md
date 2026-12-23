# Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages, Server Actions| N[Next.js on Vercel]
  C[Customer with invoice link] --> N
  N -->|signed-in user's token| R[(Supabase Postgres<br/>Row Level Security)]
  N -->|service role, narrow uses| R
  N --> A[Supabase Auth]
  N --> S[Supabase Storage]
  N --> E[Resend]
  N -->|create checkout, verify| F[Flutterwave]
  F -->|webhook| N
  V[Vercel Cron] -->|daily| N
```

The browser never talks to Supabase directly and holds no Supabase key. Pages are Server Components; changes go through Server Actions that validate with Zod, check the role, then call the database as the signed-in user.

## Tenant isolation

A *workspace* is one business. Every business table has a `workspace_id`.

1. **Row Level Security** is on for every table. Policies call `private.role_can(workspace_id, permission)`, which looks up the caller's membership.
2. **Composite foreign keys** `(workspace_id, id)` stop a record pointing at another workspace's record, even through a privileged function.
3. **No direct writes** to invoices, payments, members or invitations. They change only through database functions that check permission, lock rows and calculate totals.
4. **Storage** paths begin with the workspace id, and policies check it. Receipts are private and opened with 60-second signed links.
5. The active workspace is a cookie, but it is only a preference: it is matched against real memberships on each request.

`src/lib/permissions.ts` mirrors the SQL role matrix for the interface. The SQL version is the one that protects data; a test keeps them equal.

The service-role key bypasses these rules, so it is limited to `src/lib/supabase/admin.ts`, used for: provider payments, the daily job, notification emails, rate limiting, the contact form and the site owner's `/admin` page. That page is read-only, opens only for the ids in `ADMIN_USER_IDS`, and shows what kind of activity happened without customer names or amounts.

## Database

```mermaid
erDiagram
  profiles ||--o{ workspace_members : "belongs through"
  workspaces ||--o{ workspace_members : has
  workspaces ||--|| workspace_settings : has
  workspaces ||--o{ invitations : sends
  workspaces ||--o{ customers : has
  workspaces ||--o{ expense_categories : has
  workspaces ||--o{ expenses : has
  workspaces ||--o{ notifications : has
  workspaces ||--o{ activity_logs : has
  customers ||--o{ invoices : receives
  customers |o--o{ payments : makes
  invoices ||--|{ invoice_items : contains
  invoices ||--o{ payments : "settled by"
  invoices ||--o{ payment_attempts : "checkout"
  expense_categories ||--o{ expenses : groups
```

`webhook_events` and `contact_messages` stand alone and are readable only by the server.

## Money

- Amounts are whole numbers in the smallest unit (kobo), stored as `bigint`. No floating point.
- `save_invoice()` calculates totals: discount first, then tax. The browser shows a preview; the database result is what counts.
- **Revenue** is payments received, by payment date. **Net income** is revenue minus expenses. **Outstanding** is what is owed today.
- `overdue` is worked out from the due date in the workspace's timezone, so it can never be stale.
- Payments are voided with a reason, not deleted.

## Online payments and idempotency

```mermaid
sequenceDiagram
  participant P as Payer
  participant N as ClientFlow
  participant F as Flutterwave
  P->>N: Pay (invoice link)
  N->>N: Store attempt: reference, amount, currency
  N->>F: Create checkout
  P->>F: Pays
  F->>N: Webhook (verif-hash)
  P->>N: Returns to site
  N->>F: Verify transaction by id
  N->>N: confirm_provider_payment()
```

- The webhook and the return page are only hints. Both ask Flutterwave to verify the transaction.
- A payment is recorded only when status, reference, amount and currency match the stored attempt.
- `confirm_provider_payment()` locks the invoice, and a unique index on the provider's transaction id means the same transaction counts once, whatever order or number of times it arrives.
- `webhook_events` stops repeated work. If verification fails the endpoint answers 500, so Flutterwave tries again.
- With live keys, a workspace must have its own Flutterwave subaccount, so money settles to the business that issued the invoice.

## Known design trade-offs

- `cacheComponents` is off: signed-in pages are per-user and always rendered fresh.
- The Content Security Policy allows inline scripts, because a nonce would make every public page dynamic.
- Notification emails are sent at most once: after a crash one may be missed, never duplicated.
