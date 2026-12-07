import type { ComponentType } from "react";
import {
  IconSmartHome,
  IconShoppingCart,
  IconShoppingBag,
  IconBuildingBank,
  IconBook2,
  IconPackages,
  IconReceipt,
  IconReceiptTax,
  IconBuildingSkyscraper,
  IconChartBar,
  IconSparkles,
  IconSettings,
  IconHelp,
} from "@tabler/icons-react";

export type NavIcon = ComponentType<{ className?: string; stroke?: number }>;

export interface NavSubItem {
  title: string;
  href: string;
  badge?: string;
  isComingSoon?: boolean;
}

export interface NavGroup {
  title: string;
  shortTitle?: string;
  icon: NavIcon;
  href?: string;
  items?: NavSubItem[];
  defaultOpen?: boolean;
}

export const navigationConfig: NavGroup[] = [
  {
    title: "Home",
    shortTitle: "Home",
    icon: IconSmartHome,
    href: "/dashboard",
  },
  {
    title: "Sales",
    shortTitle: "Sales",
    icon: IconShoppingCart,
    defaultOpen: true,
    items: [
      { title: "Customers", href: "/customers" },
      { title: "Estimates", href: "/sales/estimates", isComingSoon: true },
      { title: "Sales Orders", href: "/sales/orders", isComingSoon: true },
      { title: "Invoices", href: "/sales/invoices" },
      { title: "Credit Notes", href: "/sales/credit-notes" },
      { title: "Customer Payments", href: "/sales/payments" },
      { title: "Customer Advances", href: "/sales/advances" },
    ],
  },
  {
    title: "Purchases",
    shortTitle: "Purchases",
    icon: IconShoppingBag,
    items: [
      { title: "Vendors", href: "/purchases/vendors" },
      { title: "Purchase Orders", href: "/purchases/orders", isComingSoon: true },
      { title: "Vendor Bills", href: "/purchases/bills" },
      { title: "Debit Notes", href: "/purchases/debit-notes" },
      { title: "Vendor Payments", href: "/purchases/payments" },
      { title: "Vendor Advances", href: "/purchases/advances" },
    ],
  },
  {
    title: "Banking",
    shortTitle: "Banking",
    icon: IconBuildingBank,
    items: [
      { title: "Bank Accounts", href: "/banking/accounts" },
      { title: "Cash Accounts", href: "/banking/cash", isComingSoon: true },
      { title: "Bank Transactions", href: "/banking/transactions" },
      { title: "Bank Reconciliation", href: "/banking/reconciliations" },
      { title: "Transfers", href: "/banking/transfers" },
    ],
  },
  {
    title: "Accountant",
    shortTitle: "Account...",
    icon: IconBook2,
    items: [
      { title: "Chart of Accounts", href: "/accounting/coa" },
      { title: "Journal Entries", href: "/accounting/journals" },
      { title: "General Ledger", href: "/accounting/ledger" },
      { title: "Trial Balance", href: "/accounting/trial-balance" },
      { title: "Profit and Loss", href: "/accounting/pnl" },
      { title: "Balance Sheet", href: "/accounting/balance-sheet" },
      { title: "Cash Flow Statement", href: "/accounting/cash-flow", isComingSoon: true },
      { title: "Accounting Periods", href: "/accounting/periods", isComingSoon: true },
    ],
  },
  {
    title: "Inventory",
    shortTitle: "Items",
    icon: IconPackages,
    items: [
      { title: "Items", href: "/inventory/items" },
      { title: "Item Categories", href: "/inventory/categories", isComingSoon: true },
      { title: "Warehouses", href: "/inventory/warehouses" },
      { title: "Stock Movements", href: "/inventory/movements" },
      { title: "Stock Adjustments", href: "/inventory/adjustments", isComingSoon: true },
      { title: "Stock Transfers", href: "/inventory/transfers", isComingSoon: true },
    ],
  },
  {
    title: "Expenses",
    shortTitle: "Expenses",
    icon: IconReceipt,
    items: [
      { title: "Expenses", href: "/expenses" },
      { title: "Expense Categories", href: "/expenses/categories" },
      { title: "Expense Approvals", href: "/expenses/approvals", isComingSoon: true },
    ],
  },
  {
    title: "Filing & GST",
    shortTitle: "GST",
    icon: IconReceiptTax,
    items: [
      { title: "GST Settings", href: "/taxation/gst-settings", isComingSoon: true },
      { title: "GST Transactions", href: "/taxation/gst-transactions", isComingSoon: true },
      { title: "Input Tax Credit", href: "/taxation/itc", isComingSoon: true },
      { title: "GST Reconciliation", href: "/taxation/gst-reconciliation", isComingSoon: true },
      { title: "GST Returns", href: "/taxation/gst-returns", isComingSoon: true },
      { title: "GST Summary", href: "/taxation/gst-summary" },
      { title: "TDS and TCS", href: "/taxation/tds-tcs", isComingSoon: true },
    ],
  },
  {
    title: "FarmerOne",
    shortTitle: "Farmer1",
    icon: IconPackages,
    items: [
      { title: "APMC Markets", href: "/farmerone/markets" },
      { title: "Quality Grades", href: "/farmerone/quality-grades" },
      { title: "Market Rates", href: "/farmerone/market-rates" },
      { title: "Farmer Produce", href: "/farmerone/produce" },
      { title: "Farmer Settlements", href: "/farmerone/settlements" },
      { title: "Farmer Advances", href: "/farmerone/advances" },
    ],
  },
  {
    title: "Fixed Assets",
    shortTitle: "Assets",
    icon: IconBuildingSkyscraper,
    items: [
      { title: "Asset Register", href: "/assets/register", isComingSoon: true },
      { title: "Depreciation", href: "/assets/depreciation", isComingSoon: true },
      { title: "Asset Disposal", href: "/assets/disposal", isComingSoon: true },
    ],
  },
  {
    title: "Reports",
    shortTitle: "Reports",
    icon: IconChartBar,
    items: [
      { title: "Financial Reports", href: "/reports/financial", isComingSoon: true },
      { title: "Sales Reports", href: "/reports/sales", isComingSoon: true },
      { title: "Purchase Reports", href: "/reports/purchases", isComingSoon: true },
      { title: "Banking Reports", href: "/reports/banking", isComingSoon: true },
      { title: "Advance Reports", href: "/reports/advances", isComingSoon: true },
      { title: "Tax Reports", href: "/reports/tax", isComingSoon: true },
      { title: "Inventory Reports", href: "/reports/inventory", isComingSoon: true },
    ],
  },
  {
    title: "Automation",
    shortTitle: "Auto",
    icon: IconSparkles,
    items: [
      { title: "AI Assistant", href: "/automation/ai", isComingSoon: true },
      { title: "Notifications", href: "/automation/notifications", isComingSoon: true },
      { title: "Approval Centre", href: "/automation/approvals", isComingSoon: true },
    ],
  },
  {
    title: "User Guide",
    shortTitle: "Guide",
    icon: IconHelp,
    href: "/guide",
  },
  {
    title: "Settings",
    shortTitle: "Settings",
    icon: IconSettings,
    items: [
      { title: "Organization", href: "/settings/organization", isComingSoon: true },
      { title: "Branches", href: "/settings/branches", isComingSoon: true },
      { title: "Users and Roles", href: "/settings/users", isComingSoon: true },
      { title: "Preferences", href: "/settings/preferences", isComingSoon: true },
      { title: "Integrations", href: "/settings/integrations", isComingSoon: true },
      { title: "Subscription", href: "/settings/subscription", isComingSoon: true },
    ],
  },
];
