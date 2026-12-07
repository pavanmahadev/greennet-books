# AGENTS.md — GreenNet Books AI Handoff & Engineering Rules

Welcome. This file ensures any coding agent (**OpenAI Codex**, **VS Code Copilot**, **Claude Code**, **Antigravity**, **Cursor**, etc.) can immediately pick up development from the exact current state of the repository.

---

## 1. Mandatory Startup Checklist (Before Answering "What Next?" or Writing Code)

1. Read `GREENNET_BOOKS_MASTER_PRODUCT_CONTEXT.md` (especially **Part 2 — What Is Already Built**, **Part 15 — Engineering Rules**, and **Part 16 — Prioritized Development Roadmap**).
2. Inspect the live codebase — **the code on disk is the ultimate source of truth**:
   - Database schema & migrations: `apps/web/prisma/schema.prisma` and `apps/web/prisma/migrations/`
   - Backend modules: `apps/web/src/modules/`
   - API routes: `apps/web/src/app/api/`
   - Dashboard pages & navigation: `apps/web/src/app/(dashboard)/` and `apps/web/src/config/navigation.ts`
3. Check `git status` and recent commits (`git log -n 5 --oneline`) to confirm what landed most recently.
4. For UI changes, also read `DESIGN.md`.

---

## 2. Current Project State & Next Steps

### Tech Stack
- **Monorepo:** npm workspaces (`apps/web`)
- **Framework:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `^5`
- **Database & ORM:** Neon PostgreSQL 18 + Prisma `^6.19.3` (`apps/web/prisma/schema.prisma`)
- **Auth:** Neon Auth (`@neon/auth` `^0.8.2`), `apps/web/src/shared/auth/session.ts`, `apps/web/src/proxy.ts`
- **UI:** Tailwind CSS `4.3.3`, shadcn/ui, TanStack Table, React Hook Form + Zod, Lucide & Tabler icons, Sonner

### Already Implemented (Verified on Disk)
- **Phase 1 — Foundation:** Auth (`/auth/*`, `/api/auth/[...path]`), Organization onboarding & switcher (`/onboarding`, `/api/organizations*`), multi-tenant `orgId` isolation, 34-account default Chart of Accounts, Double-Entry Journal engine (`/accounting/coa`, `/accounting/journals`, `/api/accounting/*`), and Contacts (`Party` + `PartyRole` for Customers `/customers` and Vendors `/purchases/vendors`).
- **Phase 2 — Core Modules (Completed so far):**
  - Products & Units (`apps/web/src/modules/products/`, `/api/products`, `/api/units`)
  - Inventory Engine (`apps/web/src/modules/inventory/`, `Warehouse`, `InventoryBalance`, `StockMovement`, weighted-average cost, adjustments, wastage, transfers, `/inventory/items`, `/inventory/warehouses`, `/inventory/movements`)
  - Indian GST Calculation Engine (`apps/web/src/modules/gst/calculator.ts` — intra-state CGST/SGST & inter-state IGST)
  - Sales Invoices & Purchase Bills (`apps/web/src/modules/transactions/`, `/sales/invoices`, `/purchases/bills`, `/api/transactions*` with atomic stock + GL posting & void reversals)
  - Payments, Receipts & Advances (`apps/web/src/modules/payments/`, `/api/payments*`, `/sales/payments`, `/sales/advances`, `/purchases/payments`, `/purchases/advances` — invoice/bill allocations, partial payments, advance application, GL settlement & void reversals)
  - **Financial Reports** (`apps/web/src/modules/reports/`, `/api/reports/*`, `/accounting/ledger`, `/accounting/trial-balance`, `/accounting/pnl`, `/accounting/balance-sheet`, `/taxation/gst-summary` — General Ledger with running balance, Trial Balance, P&L, Balance Sheet, GST intra-state/inter-state summaries with CSV export)
  - **Credit Notes & Debit Notes** (`/sales/credit-notes`, `/purchases/debit-notes`, extended `/api/transactions*` — sales returns (restore stock, reverse AR/Revenue/GST/COGS) & purchase returns (reduce stock, reverse AP/Expense/ITC) with CSV export)
  - **Expenses** (`apps/web/src/modules/expenses/`, `/api/expenses*`, `/expenses`, `/expenses/categories` — expense entry with 13 categories, approval workflow (Draft → Submitted → Approved → Posted), GL posting with ITC, CSV export)
  - **Banking & Cash Management** (`apps/web/src/modules/banking/`, `/api/banking/*`, `/banking/accounts`, `/banking/transactions`, `/banking/reconciliations`, `/banking/transfers` — bank/cash accounts, transactions, reconciliation with auto-match, inter-account transfers with GL posting)
- **Phase 3 — FarmerOne (Vegetable Commission Agent Module):**
  - **APMC Markets** (`/farmerone/markets`) — market management with commission rates
  - **Quality Grades** (`/farmerone/quality-grades`) — produce grading with price adjustments
  - **Market Rates** (`/farmerone/market-rates`) — daily mandi rates by market, product, grade
  - **Farmer Produce** (`/farmerone/produce`) — produce arrival recording with lot tracking
  - **Farmer Settlements** (`/farmerone/settlements`) — commission-based settlements with GL posting
  - **Farmer Advances** (`/farmerone/advances`) — advances to farmers for inputs

### Immediate Next Steps (Continue From Here)
1. **FarmerOne Enhancements:** Produce quality tracking, settlement payment allocation, advance adjustment against settlements
2. **Additional Industry Modules:** Textile, Wholesale, Manufacturing
3. **Advanced Features:** Mobile app, offline sync, analytics dashboards

---

## 3. Non-Negotiable Architecture & Financial Rules

1. **Single Shared General Ledger:** Every financial or industry module MUST post through `apps/web/src/modules/accounting/service.ts`. Never build a separate accounting engine.
2. **Unified Contacts Model:** Customers, Suppliers/Vendors, Farmers, and Buyers all live in `Party` + `PartyRole` (`apps/web/src/modules/contacts/`). Never create separate contact tables per module.
3. **Decimal Money Precision:** Never use JS floating-point math for financial totals or tax calculations. Use decimal/string helpers (`apps/web/src/modules/accounting/money.ts`) and PostgreSQL `NUMERIC(20,4)`.
4. **Atomic Financial Operations:** Wrap multi-table updates (e.g., invoice + stock movement + GL journal) inside `prisma.$transaction`.
5. **Multi-Tenant Security:** Every query and mutation MUST enforce authenticated session checks (`src/shared/auth/session.ts`) and scope strictly by `orgId`.
6. **Layered Separation:** Keep API route handlers (`apps/web/src/app/api/`) thin (parse + auth + call service); keep business logic in `apps/web/src/modules/<domain>/service.ts` and Zod schemas in `schema.ts`.
7. **Secrets Safety:** Never read, print, or commit `apps/web/.env` or any credentials.

---

## 4. Common Commands (Run from Repository Root `greennet-books/`)

- Dev server: `npm run dev`
- Production build (TypeScript + Next.js check): `npm run build`
- Lint: `npm run lint`
- Prisma commands (run inside `apps/web`): `npm run db:generate`, `npm run db:migrate`, `npm run db:push`
