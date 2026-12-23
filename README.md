# ClientFlow

Manage customers, invoices, payments, expenses and reports in one workspace.

**Problem.** Small businesses keep customers in chats, invoices in documents, payments in bank alerts and expenses in a notebook. Nobody can quickly say who owes money or whether the month was profitable.

**For.** Small businesses, freelancers and agencies, starting with Nigeria.

![Dashboard with demo data](public/product/dashboard.png)

| Invoice | Reports | On a phone |
|---|---|---|
| ![Invoice](public/product/invoice.png) | ![Reports](public/product/reports.png) | ![Phone dashboard](public/product/dashboard-mobile.png) |

All screenshots show the built-in demo workspace. Names and figures are invented.

## What works

| Area | Status |
|---|---|
| Public site, contact form | Built. Privacy and Terms are **drafts for legal review** |
| Sign-up, email confirmation, password reset, onboarding | Built |
| Dashboard, customers, invoices, PDF, print, share link | Built |
| Payments by hand, part payments, voids; expenses with receipts | Built |
| Six reports with CSV, PDF and print | Built |
| Team invitations, four roles, ownership transfer | Built |
| In-app notifications, activity history, demo workspace | Built |
| Email through Resend | Built, **not yet tested against Resend** |
| Online payment through Flutterwave | Built and tested against a mock, **not yet tested against Flutterwave** |
| Paid plans and billing | **Planned.** Prices shown are proposals |
| Recurring invoices, inventory, tax filing, several currencies per workspace | Not planned yet |

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Zod, React Hook Form, Recharts, Framer Motion, React PDF, Resend, Flutterwave v3, Vitest. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for diagrams, tenant isolation and webhook idempotency.

## Run it locally

Needs Node 22 and Docker.

```bash
npm install
npx supabase start          # applies supabase/migrations
cp .env.example .env.local  # paste the URL and keys it prints
npm run dev
```

Open http://localhost:3000. Confirmation emails appear in the local inbox at http://127.0.0.1:54324. For sample data, sign up and choose **Explore with sample data**; there is no separate seed step.

Every variable is explained in [.env.example](.env.example).

## Test

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
```

Integration tests check tenant isolation, permissions and payment rules against a real database. They create users, so they refuse to run against anything but localhost:

```bash
TEST_SUPABASE_URL=http://127.0.0.1:54321 TEST_SUPABASE_ANON_KEY=... TEST_SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
```

## Put it online

**1. Supabase.** Create a project, then:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

In the dashboard under **Authentication**:
- URL configuration: set the Site URL to your domain and add `https://yourdomain.com/**` to the redirect URLs.
- Email templates: paste the three files in `supabase/templates`. With the default templates, links work only in the browser that asked for them; these make them work on any device. Supabase's free plan needs your own SMTP connected first.
- SMTP: connect your own (Resend offers SMTP). The built-in sender is only for testing.
- Password security: minimum length 8, and turn on leaked-password protection if your plan has it.

**2. Vercel.** Import the repository, add the variables from `.env.example`, and deploy. Settings are read at build time, so redeploy after changing one; a deployment without the Supabase values is stopped. After each push, the "Live site" workflow opens the public pages from outside (change its `SITE` address when you add a domain). `vercel.json` schedules the daily job. Set `NEXT_PUBLIC_APP_URL` to the live address. Set `ADMIN_USER_IDS` to your own user id (Supabase, Authentication, Users) to open the read-only site admin page at `/admin`.

**3. Resend (optional).** Verify your domain, then set `RESEND_API_KEY` and `EMAIL_FROM`.

**4. Flutterwave (optional).**
1. Set the test secret key and a secret hash of your own.
2. In Flutterwave, add the webhook `https://yourdomain.com/api/webhooks/flutterwave` with the same hash.
3. Pay a test invoice with a test card, and check that the invoice becomes paid.
4. Go live only after Flutterwave has approved the business: add the live key, set `FLUTTERWAVE_LIVE_ENABLED=true`, and have each workspace owner add their subaccount ID (`RS_...`) in Settings, Integrations. Without it the pay button stays hidden.

This uses the **v3** API. Confirm your Flutterwave account has v3 keys.

## Launch checklist

- [ ] Lawyer has completed and approved Privacy and Terms; then remove the draft notice and `robots: { index: false }`
- [ ] Data retention, account deletion and backup policies decided
- [ ] Supabase templates, SMTP and URLs set; sign-up and reset tested on the live domain
- [ ] A real email sent and received
- [ ] Flutterwave test payment, duplicate webhook and failed payment checked in test mode
- [ ] One small live payment settled to the right subaccount
- [ ] Supabase security and performance advisors reviewed
- [ ] Error monitoring and database backups on
- [ ] Prices tested with real customers
- [ ] Independent security review

## Known limitations

- No real Supabase project, Resend account or Flutterwave account has been connected yet.
- Accounts and workspaces cannot be deleted from the interface; that needs the retention policy first.
- Refunds are made in Flutterwave and then voided by hand in ClientFlow.
- Provider fees are not recorded as expenses.
- Report PDFs list at most 1,500 rows; CSV has no such cap (50,000 rows per report).
- npm needs `legacy-peer-deps` (set in `.npmrc`) because of a peer range conflict among development tools.
