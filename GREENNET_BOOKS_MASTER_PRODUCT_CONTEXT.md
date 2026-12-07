# GREENNET BOOKS — MASTER PRODUCT VISION, BUSINESS LOGIC & AI DEVELOPMENT CONTEXT

> **Document Type:** Master AI Training & Development Reference  
> **Company:** GreenNetSpark  
> **Product:** GreenNet Books  
> **Version:** 1.1  
> **Last Updated:** 2026-12-06  
> **Status:** Active — Read this before every development session

---

## HOW TO USE THIS DOCUMENT

This document is the single source of truth for the GreenNet Books platform. Every AI assistant, every developer, and every development session must begin by reading this document completely.

**Before writing any code, every AI must:**
1. Read this entire document
2. Inspect the existing repository files at `apps/web/src/`
3. Understand what is already built versus what is planned
4. Never assume a feature exists unless you have seen its actual implementation
5. Never rebuild what already exists
6. Never break existing functionality to implement something new

---

## PART 1 — WHAT IS GREENNET BOOKS?

GreenNet Books is a **multi-industry business management and accounting SaaS platform** built for Indian businesses, designed for international expansion.

It is **not** a simple accounting application with generic screens.

It is a platform that must adapt to how **different types of businesses actually operate** — their real workflows, their real documents, their real money movements — while sharing one common accounting engine, one inventory foundation, one payment infrastructure, and one reporting system.

### The Core Insight

Every business manages money. But how they earn it, spend it, track it, and report it is completely different:

- A **vegetable commission agent** works with farmers, kilograms, market rates, commissions, and farmer settlements
- A **textile trader** works with fabric rolls, meters, designs, dyeing, job work, and processing charges
- A **manufacturer** works with raw materials, bills of materials, production, wastage, and finished goods
- A **contractor** works with projects, running account bills, retention, labour, and site expenses
- A **retail shop** works with barcodes, point of sale, daily collections, and fast stock movement

Traditional accounting software forces all these businesses into the same sales invoice and purchase bill screens. GreenNet Books must do better.

### The Three-Layer Architecture

```
┌─────────────────────────────────────────────────────────┐
│          LAYER 3: BUSINESS CONFIGURATION ENGINE          │
│   Business type · Custom fields · Workflows · Rules     │
├─────────────────────────────────────────────────────────┤
│          LAYER 2: INDUSTRY BUSINESS MODULES              │
│   FarmerOne · Textile · Wholesale · Manufacturing ···   │
├─────────────────────────────────────────────────────────┤
│          LAYER 1: CORE BUSINESS PLATFORM                 │
│   Contacts · Inventory · Sales · Purchases · Banking    │
│   Payments · Advances · Expenses · Accounting · GST     │
└─────────────────────────────────────────────────────────┘
```

**Layer 1** is shared by every business. It must be built first and built correctly.  
**Layer 2** implements the operational workflow of each specific industry on top of Layer 1.  
**Layer 3** makes the platform configurable without code changes.

### Product Philosophy

Follow these principles throughout development:
- Build reusable capabilities instead of duplicating code.
- Understand the actual business process before designing a screen.
- Do not assume all businesses follow the same sales and purchase process.
- Keep business operations and accounting responsibilities separate but integrated.
- Every financial transaction must have a correct accounting treatment.
- Maintain complete audit history.
- Support multiple business models within one organization.
- Make features configurable where possible.
- Avoid unnecessary complexity and premature microservices.
- Never sacrifice accounting accuracy for UI convenience.

---

## PART 2 — WHAT IS ALREADY BUILT (CURRENT REALITY)

> **CRITICAL:** This section reflects what actually exists in the repository as of this document version. Always verify by inspecting the actual files before making assumptions.

### Technology Stack (Confirmed Installed)

| Technology | Version | Status |
|---|---|---|
| Next.js | 16.4.6 | ✅ Installed |
| React | 19.3.0 | ✅ Installed |
| TypeScript | ^5 | ✅ Installed |
| Tailwind CSS | 4.3.3 | ✅ Installed |
| shadcn/ui | ^4.23.0 | ✅ Installed |
| Zod | ^4.6.7 | ✅ Installed |
| React Hook Form | ^7.92.0 | ✅ Installed |
| TanStack Table | ^8.21.3 | ✅ Installed |
| Motion (Framer) | ^14.14.0 | ✅ Installed |
| Sonner (toasts) | ^2.0.8 | ✅ Installed |
| @tabler/icons-react | ^3.52.0 | ✅ Installed |
| Lucide React | ^1.79.0 | ✅ Installed |
| Base UI | ^1.9.0 | ✅ Installed |
| PostgreSQL | 18 (Neon) | ✅ Connected (`proud-glitter-50215153`, branch `gns-books`, 3 migrations applied) |
| Prisma ORM | ^6.19.3 | ✅ Installed (`apps/web/prisma/schema.prisma`, migrations `init_core_schema`, `add_inventory_tables`, `add_transactions_tables`, `add_payments_tables` applied) |
| Neon Auth | `@neon/auth` ^0.8.2 | ✅ Enabled & integrated (`/api/auth/[...path]`, `src/proxy.ts`, `/auth/*`, `src/shared/auth/session.ts`) |
| Redis / BullMQ | — | ❌ Not installed |

**Backend status:** **Phase 1 Backend Foundation is complete** and **Phase 2 Core Modules are complete** (through Payments & Advances + Financial Reports + Credit/Debit Notes + Expenses + Banking): Neon PostgreSQL 18 (`gns-books` branch), Neon Auth (Managed Better Auth), Organization onboarding + 34-account default Chart of Accounts, multi-tenant Contacts (`Party` + `PartyRole` for Customers & Vendors), Double-Entry Accounting Engine (`/accounting/coa`, `/accounting/journals`), Products & Units (`/api/products`, `/api/units`), Inventory Engine (`/inventory/items`, `/inventory/warehouses`, `/inventory/movements`, weighted-average cost & transfers), Indian GST calculator (`src/modules/gst/calculator.ts`), Sales Invoices + Purchase Bills (`/sales/invoices`, `/purchases/bills`, `/api/transactions`), Payments, Receipts & Customer/Vendor Advances (`/sales/payments`, `/sales/advances`, `/purchases/payments`, `/purchases/advances`, `/api/payments`), **Financial Reports** (`/accounting/ledger`, `/accounting/trial-balance`, `/accounting/pnl`, `/accounting/balance-sheet`, `/taxation/gst-summary`, `/api/reports/*`), **Credit Notes & Debit Notes** (`/sales/credit-notes`, `/purchases/debit-notes`, extended `/api/transactions*`), **Expenses** (`/expenses`, `/expenses/categories`, `/api/expenses*` — 13 categories, approval workflow Draft→Submitted→Approved→Posted, GL posting with ITC, CSV export), and **Banking & Cash Management** (`/banking/accounts`, `/banking/transactions`, `/banking/reconciliations`, `/banking/transfers`, `/api/banking/*` — bank/cash accounts, transactions, reconciliation with auto-match, inter-account transfers with GL posting, CSV export) — all implemented and live.  
**Phase 3 — FarmerOne (Vegetable Commission Agent Module) is implemented:** Neon PostgreSQL 18 (`gns-books` branch), **FarmerOne Module** (`/farmerone/*`, `/api/farmerone/*` — APMC Markets, Quality Grades, Market Rates, Farmer Produce, Farmer Settlements, Farmer Advances with GL posting, CSV export) — implemented and live.  
**Next up:** **FarmerOne Enhancements** (Produce quality tracking, settlement payment allocation, advance adjustment against settlements), **Additional Industry Modules** (Textile, Wholesale, Manufacturing).

### Repository Structure (Actual)

```
greennet-books/
├── AGENTS.md                               ✅ Root instructions for Codex & AI agents
├── .github/
│   └── copilot-instructions.md             ✅ VS Code GitHub Copilot instructions
├── GREENNET_BOOKS_MASTER_PRODUCT_CONTEXT.md ✅ Master product & architecture doc
├── PRODUCT.md                              ✅ High-level product context
├── DESIGN.md                               ✅ Design system documentation
├── package.json                            ✅ Root npm workspaces config
└── apps/
    └── web/
        ├── prisma/
        │   ├── schema.prisma               ✅ Core + Inventory + Transactions + Payments schema
        │   └── migrations/                 ✅ 4 applied migrations (init, inventory, transactions, payments)
        └── src/
            ├── app/
            │   ├── (dashboard)/
            │   │   ├── layout.tsx          ✅ Dashboard layout with AppShell
            │   │   ├── dashboard/page.tsx  ✅ Dashboard (live Neon KPIs + partial metrics)
            │   │   ├── customers/          ✅ Customer list & create pages
            │   │   ├── purchases/
            │   │   │   ├── vendors/        ✅ Vendors / Suppliers page
            │   │   │   ├── bills/          ✅ Purchase Bills page
            │   │   │   ├── debit-notes/    ✅ Debit Notes (purchase returns) page
            │   │   │   ├── payments/       ✅ Vendor Payments page
            │   │   │   └── advances/       ✅ Vendor Advances page
            │   │   ├── sales/
            │   │   │   ├── invoices/       ✅ Sales Invoices page
            │   │   │   ├── credit-notes/   ✅ Credit Notes (sales returns) page
            │   │   │   ├── payments/       ✅ Customer Payments page
            │   │   │   └── advances/       ✅ Customer Advances page
            │   │   ├── inventory/          ✅ Items, Warehouses & Stock Movements pages
            │   │   ├── accounting/         ✅ Chart of Accounts, Journals, General Ledger, Trial Balance, P&L, Balance Sheet pages
            │   │   ├── banking/            ✅ Bank Accounts, Transactions, Reconciliations, Transfers pages
            │   │   ├── farmerone/          ✅ APMC Markets, Quality Grades, Market Rates, Farmer Produce, Settlements, Advances
            │   │   └── guide/              ✅ User guide pages
            │   ├── api/
            │   │   ├── auth/[...path]/     ✅ Neon Auth catch-all handler
            │   │   ├── me/                 ✅ Current user & active org
            │   │   ├── organizations/      ✅ Create & switch organizations
            │   │   ├── contacts/           ✅ Multi-tenant Party CRUD + duplicate check
            │   │   ├── accounting/         ✅ CoA & Double-Entry Journals (post/reverse)
            │   │   ├── products/           ✅ Products CRUD
            │   │   ├── units/              ✅ Units of Measurement
            │   │   ├── inventory/          ✅ Warehouses, balances, movements & transfers
            │   │   ├── payments/           ✅ Payments & Advances CRUD, apply & void
            │   │   ├── reports/            ✅ General Ledger, Trial Balance, P&L, Balance Sheet, GST Summary
            │   │   ├── transactions/       ✅ Invoices & Bills CRUD, post & void
            │   │   ├── banking/            ✅ Accounts, Transactions, Reconciliations, Transfers CRUD
            │   │   └── farmerone/          ✅ Markets, Quality Grades, Market Rates, Produce, Settlements, Advances CRUD
            │   ├── auth/                   ✅ Sign in, Sign up, Forgot & Reset password
            │   ├── onboarding/page.tsx     ✅ First-run organization setup
            │   ├── layout.tsx              ✅ Root layout
            │   ├── page.tsx                ✅ Root redirect
            │   └── globals.css             ✅ Global styles
            ├── components/
            │   ├── layout/                 ✅ AppShell, AppSidebar, Topbar, Breadcrumbs, PageHeader
            │   ├── shared/                 ✅ DataTable, StatusBadge, SummaryCard, ConfirmDialog, states
            │   └── ui/                     ✅ Full shadcn/ui component library
            ├── config/
            │   └── navigation.ts           ✅ Navigation config (live modules + planned items)
            ├── features/
            │   ├── customers/              ✅ Customer form schema, filters, table columns
            │   ├── payments/               ✅ Shared PaymentsWorkspace component
            │   └── transactions/           ✅ Shared TransactionsWorkspace component
            ├── hooks/                      ✅ use-mobile.ts
            ├── lib/                        ✅ Auth helpers, formatters (INR, GSTIN), motion, utils
            ├── modules/
            │   ├── accounting/             ✅ CoA seed, decimal money helpers, GL posting engine
            │   ├── banking/                ✅ Bank accounts, transactions, reconciliation, transfers with GL
            │   ├── contacts/               ✅ Party + PartyRole schema, repo, service
            │   ├── expenses/               ✅ Expense entry, categories, approval workflow, GL posting with ITC
            │   ├── farmerone/              ✅ APMC Markets, Quality Grades, Market Rates, Produce, Settlements, Advances
            │   ├── gst/                    ✅ Intra-state CGST/SGST & inter-state IGST calculator
            │   ├── inventory/              ✅ Stock balances, weighted-avg costing, transfers
            │   ├── organization/           ✅ Org onboarding, membership & switching
            │   ├── payments/               ✅ Payments, Advances, Allocations & GL settlement
            │   ├── products/               ✅ Products & units schema, repo, service
            │   ├── reports/                ✅ GL, Trial Balance, P&L, Balance Sheet, GST Summary services
            │   └── transactions/           ✅ Sales Invoice & Purchase Bill lifecycle + GL/stock link
            ├── proxy.ts                    ✅ Auth & session middleware proxy
            ├── shared/                     ✅ Auth session guard & Prisma client singleton
            └── types/                      ✅ Shared TypeScript types
```

### Module Implementation Status

| Module | Status | Notes |
|---|---|---|
| App Shell / Layout | ✅ Fully implemented | Sidebar, topbar, breadcrumbs, page header |
| Design System | ✅ Fully implemented | shadcn/ui, Tailwind 4, design tokens |
| Navigation Config | ✅ Declared | All modules listed; most `isComingSoon: true` |
| Customer Management | ✅ Implemented | Real `/api/contacts` + Neon PostgreSQL (`Party` + `PartyRole`) |
| Customer Form | ✅ Implemented | GSTIN validation, async duplicate check, saves to Neon PostgreSQL |
| Formatters | ✅ Implemented | INR format, GSTIN regex, phone format |
| Dashboard | ⚠️ Partial | Customer counts, receivables, CoA count, GST status from Neon DB |
| Vendors / Suppliers | ✅ Implemented | `/purchases/vendors` using shared `/api/contacts?role=SUPPLIER` (`Party` + `PartyRole`) |
| Sales (Invoices etc.) | ✅ Invoices, Credit Notes & Payments Ready | `/sales/invoices`, `/sales/credit-notes`, `/sales/payments`, `/sales/advances` + `/api/transactions` & `/api/payments` (GST, stock, AR, Customer Advances, returns reversal) |
| Purchases | ✅ Bills, Debit Notes & Payments Ready | `/purchases/bills`, `/purchases/debit-notes`, `/purchases/payments`, `/purchases/advances` + `/api/transactions` & `/api/payments` (ITC, weighted-avg stock, AP, Vendor Advances, returns reversal) |
| Banking & Cash Mgmt | ✅ Implemented | `/banking/accounts` (bank/cash accounts), `/banking/transactions` (deposits/withdrawals/transfers), `/banking/reconciliations` (statement matching with auto-match), `/banking/transfers` (inter-account transfers with GL posting); CSV export |
| Accounting Engine | ✅ Core Ready | Single shared CoA + Double-Entry Journal engine (`/accounting/coa`, `/accounting/journals`) with idempotency, period lock & reversals; financial statements (GL/TB/P&L/BS) implemented |
| Inventory | ✅ Core Implemented | `/inventory/items`, `/inventory/warehouses`, `/inventory/movements`, weighted-average cost, adjustments, wastage, transfers (`Warehouse`, `InventoryBalance`, `StockMovement`) |
| Expenses | ✅ Implemented | `/expenses` (entry with 13 categories, approval workflow), `/expenses/categories` (category management), `/api/expenses*` (create, submit, approve, reject, post, void with GL posting & ITC); CSV export |
| GST / Taxation | ⚠️ Calculation Engine Ready | Intra-state CGST+SGST & inter-state IGST calculation integrated on Invoices & Bills; GST Summary reports live; GSTR returns in Phase 2 |
| Fixed Assets | ❌ Not implemented | Navigation declared only |
| Financial Reports | ✅ Implemented | `/accounting/ledger` (running balance), `/accounting/trial-balance`, `/accounting/pnl`, `/accounting/balance-sheet`, `/taxation/gst-summary` with CSV export; `/api/reports/*` backend |
| Authentication | ✅ Implemented | Neon Auth (`@neon/auth`), `/auth/*`, `src/proxy.ts` |
| Multi-tenancy | ✅ Implemented | `Organization`, `Branch`, `OrganizationMember`, `gb_active_org`, `orgId` isolation |
| Database / Prisma | ✅ Implemented | Neon Postgres 18 + Prisma `6.19.3` (4 migrations applied) |
| API Routes | ⚠️ Phase 2 Active | `/api/auth/[...path]`, `/api/me`, `/api/organizations/*`, `/api/contacts/*`, `/api/accounting/*`, `/api/products/*`, `/api/units`, `/api/inventory/*`, `/api/transactions/*`, `/api/payments/*`, `/api/reports/*`, `/api/expenses*`, `/api/banking/*`, `/api/farmerone/*` |
| FarmerOne module | ✅ Implemented | `/farmerone/markets`, `/farmerone/quality-grades`, `/farmerone/market-rates`, `/farmerone/produce`, `/farmerone/settlements`, `/farmerone/advances` + `/api/farmerone/*` (CRUD, GL posting, CSV export) |
| Textile module | ❌ Not implemented | — |
| Any other industry | ❌ Not implemented | — |

---

## PART 3 — WHAT MUST BE BUILT (THE VISION)

### 3.1 Architectural Principle: One Platform, Many Industries

```mermaid
flowchart TD
    subgraph CORE["Core Platform (Shared by All Industries)"]
        C1[Contacts - Customers, Suppliers, Farmers, Buyers]
        C2[Products & Items]
        C3[Units of Measurement]
        C4[Inventory Engine]
        C5[Sales Foundation]
        C6[Purchase Foundation]
        C7[Payments & Receipts]
        C8[Advances - Customer & Vendor]
        C9[Expenses]
        C10[Banking]
        C11[Accounting Engine - Double Entry GL]
        C12[GST Engine]
        C13[Reports Engine]
    end

    subgraph INDUSTRIES["Industry Modules (Use Core, Don't Duplicate It)"]
        I1[FarmerOne - Vegetable Commission Agent]
        I2[Textile Business]
        I3[Wholesale Distribution]
        I4[Manufacturing]
        I5[Retail / POS]
        I6[Construction & Contracting]
        I7[Service Business]
    end

    INDUSTRIES --> CORE
    CORE --> DB[(PostgreSQL - Single Database)]
```

**The golden rule:** Every industry module posts to the same general ledger. Never create a separate accounting engine for any industry.

### 3.2 Development Sequence

```mermaid
flowchart LR
    P1[Phase 1\nBackend Foundation] --> P2[Phase 2\nCore Modules] --> P3[Phase 3\nFarmerOne Industry] --> P4[Phase 4\nMore Industries]
```

---

## PART 4 — BACKEND FOUNDATION (MUST BE BUILT FIRST)

Before any module can be real, the backend must exist. No feature is "implemented" if it uses mock data.

### 4.1 Database with Prisma

Install and configure:
- `prisma` and `@prisma/client`
- PostgreSQL database (local dev + production)
- Schema with multi-tenant isolation

**Core database tables required:**

```
Organization          → one per business
Branch                → one org has many branches
User                  → belongs to org
Role / Permission     → RBAC
Party                 → unified contacts (customer, supplier, farmer, buyer, etc.)
PartyRole             → a party can be customer AND supplier
Product / Item        → goods and services
Unit                  → measurement units with conversions
Inventory             → stock by location and item
Transaction           → parent record for sales, purchases, expenses
TransactionLine       → line items
Payment               → receipts and payments
Advance               → customer and vendor advances
Settlement            → advance-to-invoice allocations
Account               → chart of accounts
Journal               → journal entry header
JournalLine           → double-entry debit/credit lines
TaxRate               → GST rates
AuditLog              → all changes with user and timestamp
```

### 4.2 Authentication

Install and configure NextAuth.js or a custom JWT-based auth system:
- Registration and login
- Organization creation on first login
- Session management
- Role-based permissions checked server-side on every API call

### 4.3 API Routes

Build Next.js Route Handlers (`app/api/...`) for every module. Pattern:

```
POST   /api/contacts         → create
GET    /api/contacts         → list with pagination/filter
GET    /api/contacts/:id     → single record
PUT    /api/contacts/:id     → update
DELETE /api/contacts/:id     → soft delete

POST   /api/transactions/invoices
GET    /api/transactions/invoices
...
```

**Every API must:**
- Validate the request with Zod
- Check the user's session
- Enforce tenant isolation (never return another org's data)
- Call a service layer (not write business logic inside the route handler)
- Return consistent JSON structure: `{ data, meta, error }`

### 4.4 Service Layer Pattern

```
API Route (thin - only validation + auth check)
   ↓
Service (all business logic lives here)
   ↓
Repository (all database queries live here)
   ↓
Prisma → PostgreSQL
```

---

## PART 5 — CONTACTS (THE FOUNDATION OF ALL BUSINESS)

### 5.1 Why One Unified Party Model

A "customer" in a vegetable business is a **buyer**. A "supplier" is a **farmer**. In a textile business, a job worker is both a supplier and a customer. In wholesale, a dealer is both a customer and may supply returns.

Do not create separate `customers` table, `farmers` table, `buyers` table, `vendors` table. Create **one `Party` table** with a **`PartyRole` table**.

```
Party
  id, orgId, name, type (business/individual), mobile, email,
  gstin, gstRegistrationType, placeOfSupply, billingAddress,
  shippingAddress, openingBalance, paymentTerms, creditLimit,
  status, notes, createdAt, updatedAt

PartyRole
  partyId, role (customer | supplier | farmer | buyer | contractor | jobWorker | ...)
```

A single party record can have roles: `customer` AND `farmer` AND `buyer`.

### 5.2 What Must Be on a Contact Record

For **customers/buyers:**
- Name, type, contact person, email, mobile
- GST registration type, GSTIN, place of supply
- Billing and shipping address
- Payment terms, credit limit
- Opening balance
- Advance balance (tracked by accounting, not stored directly)
- Receivable balance (tracked by accounting)
- Notes, status (active/inactive)

For **suppliers/farmers:**
- Same fields as above
- Bank account details (for settlement payments)
- Village/market/APMC details (for vegetable trading)
- Commission structure (for commission agent workflow)

### 5.3 Customer Advance — Accounting Explanation

When a customer pays in advance before an invoice exists:

```
DEBIT:  Cash / Bank             (asset increases)
CREDIT: Customer Advance A/c    (liability — we owe the customer this service/goods)
```

When an invoice is raised and the advance is applied:

```
DEBIT:  Customer Advance A/c    (liability decreases)
CREDIT: Accounts Receivable     (invoice outstanding decreases)
```

**Never treat a customer advance as income.** It is a liability until the goods/service is delivered and invoiced.

---

## PART 6 — FARMERONE: FIRST INDUSTRY MODULE

FarmerOne is the most important module to build first. It validates that the core platform can support a real, specific industry workflow. Once it works correctly, every other industry becomes easier to build.

### 6.1 Business Understanding

A **vegetable commission agent** (mediator / arthia) operates in a wholesale vegetable market (mandi / APMC). They sit between farmers and buyers.

**Two operating models exist:**

**Model A: Commission Agent (Most Common)**
- The farmer's produce arrives. The agent does not buy it — the farmer still owns it.
- The agent finds buyers and sells on behalf of the farmer.
- The agent earns a commission (percentage of sale) and may charge other fees.
- After selling, the agent pays the farmer: Sale Value − Commission − Other Charges.
- The agent's income is only the commission and fees, not the full sale value.

**Model B: Buy-and-Resell**
- The agent purchases the produce from the farmer (takes ownership).
- The agent then sells it to buyers at a higher price.
- The agent's income is the margin between purchase price and sale price.
- Inventory and cost of goods sold must be tracked.

> **Configuration, not code:** The system must allow s
witching between models at the organization or transaction level.

### 6.2 FarmerOne Operational Workflow

```mermaid
flowchart TD
    A[Farmer arrives at market with produce] --> B[Agent receives produce\nRecords: farmer, vegetable, quantity, quality]
    B --> C[Weighing & Grading\nRecord actual weight per batch/lot]
    C --> D[Inventory Updated\nStock available for allocation]
    D --> E[Buyer arrives or sends order]
    E --> F[Sales Entry\nSelect buyer, vegetable, quantity, rate]
    F --> G[Calculate charges\nCommission% + Transport + Loading + Labour]
    G --> H[Buyer pays / advances applied]
    H --> I[Buyer Collection Record]
    I --> J[Farmer Settlement Calculation\nSale Value - Commission - Charges]
    J --> K[Farmer Payment / Advance Adjustment]
    K --> L[Accounting Posting\nAll entries to GL]
    L --> M[Reports\nDaily closing, outstanding, profitability]
```

### 6.3 FarmerOne Data Entities

**Farmer** (a Party with role = `farmer`)
- Mobile, village, market, bank details
- Opening balance, advance balance, settlement history

**Buyer** (a Party with role = `buyer`)
- Mobile, business name, market, credit limit
- Opening balance, advance balance, collection history

**Vegetable / Commodity** (a Product/Item)
- Name, local name, category, HSN code
- Default unit (kg, quintal, tonne, box, crate)
- Purchase rate range, selling rate range
- Grade/quality fields

**Produce Receipt (Purchase)**
- Farmer, date, bill number
- Lines: vegetable, quantity, unit, rate, value
- Commission percentage
- Charges: transport, loading, labour, handling, market fee
- Advance applied, hand cash, balance payable

*Illustrative Farmer Settlement Example:*
- Farmer supplies Tomato: `500 kg` @ `₹30/kg` → Gross value: `₹15,000`
- Commission (10%): `₹1,500` | Transport: `₹300` | Loading: `₹200` | Labour: `₹100`
- Net farmer settlement: `₹15,000 - ₹1,500 - ₹300 - ₹200 - ₹100 = ₹12,900`
- *(Example only — who bears each charge and how it is calculated must be configurable.)*

**Sales Entry**
- Buyer, date, bill number
- Lines: vegetable, quantity, unit, rate, value
- Charges on buyer: commission%, transport, loading, labour
- Advance applied, payment received, balance outstanding
- Prevent sales beyond available stock unless an authorized user permits a configured exception

**Inventory**
- By vegetable, by lot/batch, by farmer source
- Status: received, available, reserved, sold, damaged, wastage

**Charge Rules**
- Types: percentage commission, fixed commission, per-unit/per-quantity commission, transport, loading, unloading, labour, handling, market fee, packaging, and other configurable charges
- Every charge must configure:
  1. Who pays? Who receives?
  2. Calculation basis (fixed, percentage, per-unit)?
  3. Tax treatment?
  4. Included in customer amount vs. deducted from supplier settlement?
  5. External expense paid to a third party vs. mediator's income vs. internal cost allocation?

**Advance**
- Farmer advance: paid to farmer before produce arrives
- Buyer advance: received from buyer before sale
- Partial allocation, refund, balance tracking

**Settlement**
- Farmer settlement: produce value − all charges = amount payable to farmer
- Buyer collection: sale value + charges = amount receivable from buyer

### 6.4 FarmerOne Accounting Entries

**Commission Agent Model Accounting:**

When produce is received from farmer (no ownership transfer):
```
No inventory entry — goods not owned by agent
Memorandum entry for quantity tracking only
```

When produce is sold to buyer:
```
DEBIT:  Accounts Receivable - Buyer           (buyer owes us)
CREDIT: Commission Income A/c                 (agent earns commission)
CREDIT: Transport Income / Loading Income     (agent earns service charges)
CREDIT: Farmer Payable A/c                   (we owe farmer the net amount)
```

When buyer pays:
```
DEBIT:  Cash / Bank
CREDIT: Accounts Receivable - Buyer
```

When farmer is paid settlement:
```
DEBIT:  Farmer Payable A/c
CREDIT: Cash / Bank
```

**Buy-and-Resell Model Accounting:**

Purchase from farmer:
```
DEBIT:  Inventory (Vegetable Stock)
CREDIT: Accounts Payable - Farmer
```

Sale to buyer:
```
DEBIT:  Accounts Receivable - Buyer
CREDIT: Sales Revenue
```
```
DEBIT:  Cost of Goods Sold
CREDIT: Inventory (Vegetable Stock)
```

**Advance entries (same for both models):**

Farmer advance paid:
```
DEBIT:  Farmer Advance Paid A/c     (asset — money owed back or to be recovered from settlement)
CREDIT: Cash / Bank
```

Buyer advance received:
```
DEBIT:  Cash / Bank
CREDIT: Buyer Advance Received A/c  (liability — goods/service owed)
```

> **Never confuse cash flow with income.** Cash received from buyers includes both advance and payment for delivered produce. Only commission and charges are the agent's income.

### 6.5 FarmerOne Reports

| Report | Description |
|---|---|
| Daily Purchase Summary | Farmer-wise, vegetable-wise, quantity and value |
| Daily Sales Summary | Buyer-wise, vegetable-wise, quantity and value |
| Commission Earnings | Date range, by vegetable, total earned |
| Service Charge Report | Transport, loading, labour breakdown |
| Farmer Ledger | All transactions for a farmer: receipts, charges, settlements, advances |
| Buyer Ledger | All transactions for a buyer: purchases, payments, advances |
| Farmer Outstanding | Who is owed settlement amounts |
| Buyer Outstanding | Who owes collection amounts |
| Stock Position | Current available stock by vegetable |
| Wastage Report | Damaged, rejected, weight-loss quantities |
| Daily Market Closing | End-of-day cash, collections, payables summary |
| Profitability | Commission income vs. operating expenses |

---

## PART 7 — OTHER INDUSTRIES (FUTURE PHASES)

### 7.1 Textile Business

**Understand the diversity:** Textile is not one workflow. There are:
- Fabric wholesalers (buy rolls, sell rolls — standard trade)
- Garment manufacturers (buy fabric, cut, stitch, sell garments)
- Dyeing/processing units (receive fabric, process, return processed fabric)
- Textile commission agents (similar to FarmerOne but for fabric)
- Retail textile shops (meter-wise retail sales)

**Textile-specific entities:**
- Fabric catalogue: type, design, colour, pattern, GSM, width, composition
- Roll-based inventory (each roll has a unique roll number and length)
- Job work orders (send fabric out for dyeing/printing/stitching, receive back)
- Job worker settlements (pay for processing, track outstanding)
- Cutting orders (fabric cut into pieces or panels)
- Wastage, cutting loss, shrinkage

**Do not build textile until FarmerOne is fully working.**

### 7.2 Wholesale Distribution

- Distributor, dealer, and retailer management
- Multiple price lists (MRP, distributor price, dealer price, scheme price)
- Sales orders → delivery challans → invoices
- Purchase orders → goods receipts → bills
- Batch tracking and expiry management
- Sales representatives and their territory
- Credit limits and credit period controls
- Collection management and outstanding aging

### 7.3 Manufacturing

- Bill of Materials (BOM) — recipe for each finished product
- Work orders and production planning
- Material issue and consumption
- Finished goods receipt
- By-products, scrap and wastage recording
- Production cost calculation (materials + labour + overheads)
- Quality checks at each stage

### 7.4 Retail / POS

- Barcode-based product scanning
- Fast billing at point of sale
- Cash drawer management
- Multiple payment methods in one transaction
- Shift opening and closing
- Daily sales reconciliation
- Customer loyalty points

### 7.5 Construction and Contracting

- Project management with project-level P&L
- Work orders and subcontractor bills
- Material requisitions and site deliveries
- Running account bills (RA Bills) with measurement sheets
- Retention amount tracking
- Project expense tracking and budget vs. actual

### 7.6 Service Business

- Service catalogue with labour and parts
- Job cards / service orders
- Technician assignment and tracking
- Service completion and customer approval
- Warranty tracking
- Recurring service schedules
- Service invoicing with parts + labour breakdown

---

## PART 8 — ACCOUNTING ENGINE (THE HEART OF THE PLATFORM)

### 8.1 The One Engine Rule

There is **exactly one accounting engine** in GreenNet Books. Every industry module uses it. No exceptions.

The accounting engine provides:
- Chart of Accounts (CoA)
- Journal Entry creation and posting
- General Ledger
- Trial Balance
- Profit and Loss Statement
- Balance Sheet
- Cash Flow Statement
- Accounts Receivable aging
- Accounts Payable aging
- Period closing and locking

### 8.2 Chart of Accounts Structure

```
1000-1999   Assets
  1100      Current Assets
    1110    Cash and Cash Equivalents
    1120    Bank Accounts
    1130    Accounts Receivable
    1140    Customer Advances Paid (asset — contra to customer liability)
    1150    Vendor Advances Paid
    1160    Inventory
    1170    Prepaid Expenses
  1200      Non-Current Assets
    1210    Fixed Assets
    1220    Accumulated Depreciation

2000-2999   Liabilities
  2100      Current Liabilities
    2110    Accounts Payable
    2120    Customer Advances Received (liability — advance before invoice)
    2130    Vendor Advances Received
    2140    GST Payable (CGST, SGST, IGST)
    2150    TDS Payable

3000-3999   Equity
  3100      Owner's Capital
  3200      Retained Earnings

4000-4999   Income
  4100      Sales Revenue
  4110      Commission Income
  4120      Service Charge Income
  4130      Other Income

5000-5999   Expenses
  5100      Cost of Goods Sold
  5110      Purchase Expenses
  5120      Transport Expenses
  5130      Labour Expenses
  5140      Loading / Unloading
  5150      Market Fees
  5160      Salaries
  5170      Rent
  5180      Utilities
  5190      Other Expenses
```

### 8.3 Accounting Rules

Every financial transaction must follow these rules:

1. **Double entry always balances.** Sum of debits = Sum of credits in every journal.
2. **Journals are immutable after posting.** No editing a posted journal. Use reversals.
3. **Every journal has a source.** Must reference the originating transaction (invoice, bill, payment, etc.)
4. **Financial precision.** Use `NUMERIC(20,4)` in PostgreSQL. Never use JavaScript floating point for money calculations.
5. **Tenant isolation.** A journal can never reference accounts from another organization.
6. **Audit trail.** Every journal records who posted it, when, and the original transaction state.
7. **Period awareness.** A closed period rejects new postings unless a super admin overrides.
8. **Idempotency.** Posting the same transaction twice must not create duplicate journals.

### 8.4 GST Engine

India has three types of GST:
- **CGST** — Central GST (collected when buyer and seller are in the same state)
- **SGST** — State GST (collected when buyer and seller are in the same state)
- **IGST** — Integrated GST (collected when buyer and seller are in different states)

The engine must:
- Determine intra-state vs. inter-state based on seller's state and buyer's place of supply
- Apply correct HSN/SAC code and GST rate
- Calculate CGST + SGST (for intra-state) OR IGST (for inter-state)
- Track Input Tax Credit (ITC) on purchases
- Calculate GST payable = Output tax − Input Tax Credit
- Support GSTR-1 and GSTR-3B report formats

---

## PART 9 — INVENTORY ENGINE

### 9.1 Why It Must Be Industry-Agnostic

A kilogram of tomatoes and a metre of fabric are both inventory. The measurement unit changes, but the inventory logic is the same:
- Track quantity in, quantity out, quantity on hand
- Track cost of inventory (weighted average, FIFO, or specific identification)
- Track by location (warehouse, shop, site)
- Record stock movements with source transaction reference
- Handle stock adjustments, write-offs, transfers

### 9.2 Units of Measurement

Build a proper unit system. Do not hardcode kilograms.

```
Unit
  id, name, abbreviation, category (weight|volume|length|quantity|time|area)
  
UnitConversion
  fromUnitId, toUnitId, factor, orgId (org can define custom conversions)
```

Examples:
- Weight: gram, kilogram, quintal (100 kg), tonne (1000 kg)
- Length: millimetre, centimetre, metre, yard, inch
- Quantity: piece, dozen, gross, box, carton, crate, roll, bundle
- Volume: millilitre, litre, kilolitre

Transactions must record the unit used. Reports must support conversion for aggregation.

### 9.3 Inventory Costing Methods

| Method | Description | Use Case |
|---|---|---|
| Weighted Average | Total cost / total quantity | Most commodities, vegetables |
| FIFO | First batch purchased is first batch sold | Perishables with batch tracking |
| Specific Identification | Each lot tracked separately | High-value items, textile rolls |

---

## PART 10 — PAYMENTS, RECEIPTS AND ADVANCES

### 10.1 Payment Types

| Type | Direction | Account Impact |
|---|---|---|
| Customer Payment | Money received from customer | Debit Cash/Bank, Credit Receivable |
| Customer Advance Receipt | Money received before invoice | Debit Cash/Bank, Credit Advance Liability |
| Vendor Payment | Money paid to supplier | Debit Payable, Credit Cash/Bank |
| Vendor Advance Payment | Money paid before bill | Debit Advance Asset, Credit Cash/Bank |
| Expense Payment | Operating expense paid | Debit Expense A/c, Credit Cash/Bank |
| Bank Transfer | Between bank accounts | Debit Bank A, Credit Bank B |

### 10.2 Payment Methods

Each payment record must capture the method:
- Cash
- Bank Transfer (NEFT, RTGS, IMPS)
- UPI
- Cheque (record number, date, bank)
- Demand Draft
- Payment Link

### 10.3 Advance Allocation

An advance is allocated to an invoice when both exist:
1. Customer advances: pre-collected money applied to reduce invoice outstanding
2. Vendor advances: pre-paid money applied to reduce bill outstanding

The allocation creates an accounting entry that moves the amount from the advance account to the receivable/payable account.

### 10.4 Partial Payments

A customer can pay part of an invoice. The system must:
- Track how much has been paid
- Track how much remains outstanding
- Support multiple partial payments against one invoice
- Support one payment across multiple invoices (payment allocation)

### 10.5 Expenses Distinction

Expenses must distinguish four completely different accounting cases:
1. **Expense paid to an external party** (e.g., lorry driver paid cash for transport)
2. **Charge recovered from a customer** (added to buyer bill)
3. **Deduction from a supplier's settlement** (deducted from farmer payout)
4. **Internal allocation of a business cost**

---

## PART 10A — BUSINESS WORKFLOW & CONFIGURATION ENGINES

### 10A.1 Reusable Workflow Engine

Every business follows different operational steps (FarmerOne: receive → weigh → commission → allocate → sell → collect → settle; Textile: purchase → roll QC → job work → receive processed → sell; Manufacturing: raw material → BOM → work order → QC → finished goods → sell).

Build reusable workflow capabilities for:
- Workflow definitions, stages, and transaction statuses
- Conditional transitions and role-based actions
- Approval requirements, delegation, rejection, resubmission, cancellation
- Controlled lifecycle: `Draft → Submitted → Approved → Confirmed → Posted → Settled` (separate operational confirmation from financial posting where needed)
- Notifications and full audit history

### 10A.2 Industry Configuration Engine & Onboarding

During organization onboarding, capture:
- Primary business type & active industries (an org can operate more than one)
- Operating business models (e.g., Commission Agent vs. Buy-and-Resell)
- Branches, locations, inventory units, workflows, and tax registrations

Activating an industry configures its module, entities, navigation, dashboards, transaction forms, default reports, permissions, and workflows **without creating a separate database or separate accounting engine**.

Customization must support custom fields, document layouts, numbering, statuses, reports, dashboards, approval rules, and **controlled rule expressions** via validated configuration schemas — **never allow arbitrary customer-provided code to execute inside the main application**.

---

## PART 10B — DASHBOARDS, REPORTING & TECHNICAL ARCHITECTURE

### 10B.1 Dashboards & Reporting Rules

- **Unified Accounting Dashboard:** Revenue, expenses, P&L, receivables, payables, cash/bank balances, sales, purchases, inventory value, tax liabilities, outstanding advances, recent transactions.
- **Industry Dashboards:** Role- and industry-specific operational KPIs (e.g., FarmerOne daily market closing, Textile roll/job-work status, Manufacturing WIP/wastage, Wholesale orders/collections).
- **Strict Separation Rule:** Financial reports must always derive from authoritative accounting records (General Ledger); operational reports may derive from industry transaction data. Never mix operational quantities and financial balances without a defined reconciliation.

### 10B.2 Mandatory Technical Architecture & Module Structure

Target production stack:
- **Web & API:** Next.js (App Router), React, TypeScript, Node.js, Next.js Route Handlers (REST APIs)
- **Mobile:** React Native (Android & iOS) calling the exact same backend APIs (with offline-aware sync & conflict handling, no duplicated business logic)
- **Data & Async:** PostgreSQL, Prisma ORM, Redis, BullMQ, separate Node.js background worker process
- **Infra & Observability:** Docker, S3-compatible object storage, OpenTelemetry
- **Constraint:** Do not introduce Java Spring Boot or replace the stack without explicit architectural review.

Target modular monolith layout (inside `apps/web/src/` or shared workspace packages as backend grows):

```
src/
  app/          (dashboard), (auth), api/
  modules/
    organization/ contacts/ products/ inventory/
    sales/ purchases/ banking/ payments/ advances/
    expenses/ accounting/ gst/ reports/ approvals/ subscriptions/
    industries/
      vegetable-trading/ textile/ wholesale/ manufacturing/ retail/ construction/ services/
  shared/
    database/ auth/ permissions/ validation/ events/ notifications/ storage/ audit/ entitlements/
  workers/
    jobs/ processors/
```

### 10B.3 Database & API Safeguards

- Use UUIDs where appropriate and `NUMERIC/DECIMAL` for all monetary values and quantities.
- Store `orgId`, `branchId` (where applicable), source transaction reference, `createdBy`, `approvedBy`, `postedBy`, `createdAt`, `updatedAt`.
- Separate industry-specific tables logically while sharing core foundations — **never create one universal table with hundreds of unrelated industry columns**, and **never store core financial transactions in unrestricted JSON fields**.
- REST APIs must support authentication, server-side permissions, tenant scope, Zod validation, pagination, filtering, sorting, idempotency, and audit logging.
- Isolate external integrations (GST/e-invoice/e-way bill, banking feeds, payment gateways, email, SMS, WhatsApp, storage) behind service interfaces.

---

## PART 11 — USER ROLES AND PERMISSIONS

### 11.1 Role Hierarchy

```
Platform Super Admin (GreenNetSpark internal)
  ↓
Organization Owner (business owner)
  ↓
Organization Admin
  ↓
Finance Manager
  ↓
Accountant | Sales Manager | Purchase Manager | Inventory Manager | Operations Manager
  ↓
Employee
```

### 11.2 Permission Scopes

| Scope | Meaning |
|---|---|
| Organization | Can access all branches |
| Branch | Can only access their branch |
| Read | Can view records |
| Create | Can create new records |
| Edit | Can modify draft records |
| Delete | Can soft-delete records |
| Post | Can post/confirm transactions |
| Approve | Can approve pending records |
| Reverse | Can reverse posted entries |
| Close Period | Can lock an accounting period |

### 11.3 Maker-Checker Controls

For high-value or sensitive transactions, require a second person's approval:
- The person who creates cannot approve their own transaction
- Approval threshold configurable by org (e.g., any payment > ₹50,000 needs approval)
- Audit trail shows who made, who approved, timestamps

---

## PART 12 — MULTI-TENANCY AND DATA ISOLATION

### 12.1 Architecture

GreenNet Books is a SaaS platform. Multiple organizations share the same database, but their data must be completely isolated.

Every table that contains business data must have an `orgId` column. No query may ever return data without filtering by `orgId`. This must be enforced in the repository layer, not the API layer.

```typescript
// ALWAYS filter by orgId in every query
const invoices = await prisma.transaction.findMany({
  where: {
    orgId: session.user.orgId,  // MANDATORY
    type: 'INVOICE',
  }
})
```

### 12.2 Branch Isolation

An organization can have multiple branches (e.g., multiple shop locations, multiple market yards). Some users may be restricted to their branch only.

---

## PART 13 — SUBSCRIPTION AND SAAS

### 13.1 Plans

| Plan | Features |
|---|---|
| Starter | 1 branch, 2 users, core accounting only |
| Growth | 3 branches, 10 users, core + 1 industry module |
| Professional | 10 branches, 50 users, all industry modules |
| Enterprise | Unlimited, custom SLA |

### 13.2 Entitlement Checks

Every feature that is plan-limited must check entitlements from a central service, not scattered if-statements. Example:

```typescript
await entitlementService.check(orgId, 'industry:farmer-one')
await entitlementService.check(orgId, 'branches:max', { current: branchCount })
```

---

## PART 14 — DESIGN SYSTEM AND UI STANDARDS

### 14.1 Brand Colors

| Token | Value | Use |
|---|---|---|
| Primary | Deep Green `#065f46` | Buttons, active states, links |
| Foreground | Dark Slate `#1e293b` | Headings, body text |
| Background | Light Neutral `#f8fafc` | Page background |
| Surface | White `#ffffff` | Cards, panels |
| Border | Slate Grey `#e2e8f0` | Dividers, input borders |
| Sidebar | Deep Slate `oklch(0.18 0.04 240)` | Sidebar background |
| Success | Emerald `oklch(0.60 0.18 145)` | Positive status, completed |
| Warning | Amber `oklch(0.72 0.17 65)` | Pending, alerts |
| Destructive | Red `oklch(0.57 0.22 27)` | Errors, deleted |
| Info | Blue `oklch(0.58 0.20 250)` | Informational |

### 14.2 Typography Rules

- Font: Inter (system fallback)
- Financial numbers: `font-variant-numeric: tabular-nums` + right-aligned in tables
- Currency: Indian format `₹1,25,000.00` via `Intl.NumberFormat('en-IN')`
- GSTIN and codes: monospace uppercase

### 14.3 Component Library

Primitive components: `src/components/ui/` (shadcn/ui customized)  
Shared business components: `src/components/shared/`
- `DataTable` — reusable table with TanStack Table
- `StatusBadge` — status with icon, not just color
- `SummaryCard` — KPI card with title, value, trend
- `SearchInput` — controlled search
- `ConfirmDialog` — destructive action confirmation
- `EmptyState` — no data state
- `ErrorState` — error state with retry
- `LoadingState` — skeleton loading

**Every critical action must have a text label, not just an icon.**

### 14.4 UX Principles

- **Data density over decoration.** Accounting users need to see many records at once.
- **Fast entry.** Keyboard shortcuts, tab navigation, quick search.
- **Explicit validation.** Tell the user exactly what is wrong and why.
- **Confirmation for irreversible actions.** Delete, void, post, reverse all require a dialog.
- **Meaningful empty states.** Tell users what to do next when a list is empty.
- **Industry-specific screens for industry users.** A vegetable agent needs a fast daily entry screen, not a generic invoice form.

---

## PART 15 — AI DEVELOPMENT INSTRUCTIONS

### 15.1 Before Every Development Task

1. Read this document
2. Inspect the existing files related to the task
3. Identify what already exists (do not recreate it)
4. Identify dependencies (what must exist before you can build this)
5. Identify the accounting impact (what journal entries does this generate?)
6. Write a brief implementation plan for complex tasks
7. Wait for approval before beginning major architectural work

### 15.2 Code Quality Standards

**TypeScript:**
- Every function must have typed parameters and return types
- No `any` type unless absolutely unavoidable and documented
- Use Zod for all external input validation

**Service Layer:**
- API routes must be thin — only parse request, call service, return response
- Business logic lives in service files, not route handlers and not React components
- Database queries live in repository files

**Financial Code:**
- Use integers or string-based decimal arithmetic for money (never `float`)
- Use `NUMERIC(20,4)` in PostgreSQL for monetary columns
- Wrap related financial operations in a database transaction
- Test calculations with known inputs and expected outputs

**React Components:**
- No business logic inside React components
- Use React Hook Form + Zod for all forms
- Use TanStack Table for all data tables
- Keep components focused on rendering, not data fetching

**Testing:**
- Every financial calculation must have unit tests
- Every API route must have integration tests
- Every industry module must have end-to-end business scenario tests

### 15.3 What Never To Do

- Never create a second accounting engine for a new industry
- Never create a separate customers table for a new industry (use Party + PartyRole)
- Never store money as JavaScript `number` / PostgreSQL `FLOAT`
- Never check permissions only on the frontend
- Never return another tenant's data from any API
- Never break existing APIs without a migration plan
- Never hardcode a business rule that should be configurable
- Never silently ignore a failed accounting posting
- Never claim a feature is complete if it uses mock data

### 15.4 When Asked to Build a New Feature

Always provide this structure:

1. **Objective** — What is being built and why
2. **Existing Code Check** — What already exists that relates to this
3. **Dependencies** — What must exist before this can be built
4. **Database Changes** — New tables, columns, indexes, migrations
5. **API Changes** — New routes, modified routes
6. **Service Layer** — New services and their logic
7. **Frontend Changes** — Pages, components, forms
8. **Accounting Impact** — What journal entries does this generate?
9. **GST Impact** — Any tax implications?
10. **Security** — Permission checks required
11. **Test Cases** — Key scenarios to verify
12. **Implementation** — Actual code
13. **Limitations** — What is not covered in this implementation

---

## PART 16 — PRIORITIZED DEVELOPMENT ROADMAP

### Phase 1: Backend Foundation (Do This First)

| Task | Priority | Description |
|---|---|---|
| Install Prisma + PostgreSQL | P0 | No real app without a database |
| Design and create core schema | P0 | Organization, User, Party, Account, Journal, etc. |
| Install and configure NextAuth | P0 | No app without authentication |
| Create organization setup flow | P0 | First-run setup for new businesses |
| Build auth middleware | P0 | Protect every API route |
| Multi-tenant isolation in repositories | P0 | Never return another org's data |

### Phase 2: Core Platform Modules

| Task | Priority | Description |
|---|---|---|
| Contacts / Party module with real API | P0 | Replace mock customer API with real Prisma + PostgreSQL |
| Chart of Accounts | P0 | Foundation of accounting |
| Journal Entry engine | P0 | Core accounting posting |
| Vendor / Supplier module | P1 | Same pattern as customers |
| Products and Items | P1 | Foundation for inventory and transactions |
| Units of Measurement | P1 | Required for inventory |
| Inventory basics | P1 | Stock in/out/balance |
| Sales Invoice | P1 | Core transaction |
| Purchase Bill | P1 | Core transaction |
| Payment and Receipt | P1 | Money in and out |
| Advances (Customer and Vendor) | P1 | Required for FarmerOne |
| Expenses | P2 | Operating costs |
| Banking | P2 | Bank accounts and reconciliation |
| GST Engine | P2 | Tax calculation and returns |
| Reports (Financial statements) | P2 | P&L, Balance Sheet, Trial Balance |

### Phase 3: FarmerOne Industry Module

| Task | Priority | Description |
|---|---|---|
| Farmer management | P0 | Party with farmer role and market details |
| Buyer management | P0 | Party with buyer role |
| Vegetable/commodity management | P0 | Product catalogue for agri commodities |
| Produce receipt entry | P0 | Daily purchase/receipt from farmers |
| Sales entry | P0 | Daily sales to buyers |
| Commission and charge calculation | P0 | The core business logic |
| Inventory (weight-based) | P0 | Kilogram-level stock tracking |
| Advance management | P0 | Farmer and buyer advances |
| Farmer settlement | P0 | End-of-day/week settlement |
| Buyer collection | P0 | Outstanding collection |
| Accounting integration | P0 | All entries post to shared GL |
| FarmerOne dashboard | P1 | Daily overview: stock, collections, settlements |
| FarmerOne reports | P1 | All reports listed in Part 6.5 |

### Phase 4: Next Industry + Configuration Engine

- Textile module (after FarmerOne is production-ready)
- Business configuration engine (custom fields, workflows)
- Wholesale distribution module
- SaaS subscription management
- Mobile app (React Native)

---

## PART 17 — ACCEPTANCE CRITERIA

GreenNet Books is NOT complete until:

- [ ] A real business can register and log in
- [ ] They can manage customers and suppliers with actual database persistence
- [ ] They can create a real invoice and see it reflected in the general ledger
- [ ] They can record a customer payment and see the receivable decrease
- [ ] They can record a customer advance and see it correctly as a liability
- [ ] They can apply an advance to an invoice correctly
- [ ] GST calculates correctly for intra-state and inter-state transactions
- [ ] A vegetable commission agent can record a full day's operations
- [ ] Farmer and buyer advances work correctly with proper accounting
- [ ] A farmer settlement calculates and posts to the general ledger correctly
- [ ] All FarmerOne reports produce accurate data
- [ ] No data from one organization is visible to another
- [ ] Closed accounting periods cannot be posted to
- [ ] Every financial operation has an audit trail
- [ ] The application works on mobile screens

---

## PART 18 — QUICK REFERENCE

### File Locations

| What | Where |
|---|---|
| Navigation config | `apps/web/src/config/navigation.ts` |
| Customer types | `apps/web/src/types/customer.ts` |
| Customer schema | `apps/web/src/features/customers/schema.ts` |
| Customer mock API | `apps/web/src/features/customers/api.ts` |
| Formatters (INR, GSTIN) | `apps/web/src/lib/formatters.ts` |
| Motion config | `apps/web/src/lib/motion.ts` |
| App shell | `apps/web/src/components/layout/AppShell.tsx` |
| Shared components | `apps/web/src/components/shared/` |
| UI primitives | `apps/web/src/components/ui/` |
| Dashboard page | `apps/web/src/app/(dashboard)/dashboard/page.tsx` |
| Design system | `DESIGN.md` and `apps/web/DESIGN.md` |

### Adding a New Module

1. Add navigation entry in `navigation.ts` (remove `isComingSoon: true` when ready)
2. Create `src/features/<module>/` directory with:
   - `schema.ts` — Zod validation
   - `types.ts` — TypeScript interfaces
   - `api.ts` — API calls (or service layer)
   - `components/` — Module-specific React components
3. Create `src/app/(dashboard)/<module>/page.tsx`
4. Create API routes at `src/app/api/<module>/route.ts`
5. Create Prisma schema model and migration
6. Create service layer at `src/modules/<module>/service.ts`
7. Create repository at `src/modules/<module>/repository.ts`

---

*This document must be kept up to date as development progresses. Update the "What Is Already Built" section whenever a module moves from planned to implemented.*
