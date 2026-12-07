"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Edit2, Trash2, FileText, RefreshCw, Building2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { formatCurrency } from "@/lib/formatters";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface BankAccountDto {
  id: string;
  code: string;
  name: string;
  type: string;
  bankName: string | null;
  branchName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  micrCode: string | null;
  currency: string;
  openingBalance: number;
  currentBalance: number;
  isDefault: boolean;
  status: string;
  transactionCount: number;
  transferCount: number;
  createdAt: string;
  updatedAt: string;
}

const TYPE_COLORS: Record<string, string> = {
  CHECKING: "bg-blue-50 text-blue-700 border-blue-200",
  SAVINGS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CURRENT: "bg-purple-50 text-purple-700 border-purple-200",
  OVERDRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  FIXED_DEPOSIT: "bg-indigo-50 text-indigo-700 border-indigo-200",
  RECURRING_DEPOSIT: "bg-cyan-50 text-cyan-700 border-cyan-200",
  CASH: "bg-orange-50 text-orange-700 border-orange-200",
};

const TYPE_OPTIONS = [
  "CHECKING", "SAVINGS", "CURRENT", "OVERDRAFT",
  "FIXED_DEPOSIT", "RECURRING_DEPOSIT", "CASH",
] as const;

export default function BankAccountsPage() {
  const [accounts, setAccounts] = useState<BankAccountDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "ACTIVE" | "INACTIVE">("all");

  // Create/Edit Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccountDto | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState(TYPE_OPTIONS[0]);
  const [bankName, setBankName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [micrCode, setMicrCode] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [isDefault, setIsDefault] = useState(false);

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<BankAccountDto | null>(null);

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/banking/accounts?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load bank accounts.");
      setAccounts(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bank accounts.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const resetForm = () => {
    setEditingAccount(null);
    setName("");
    setType(TYPE_OPTIONS[0]);
    setBankName("");
    setBranchName("");
    setAccountNumber("");
    setIfscCode("");
    setMicrCode("");
    setCurrency("INR");
    setOpeningBalance("0");
    setIsDefault(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Account name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/banking/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          bankName: bankName.trim() || null,
          branchName: branchName.trim() || null,
          accountNumber: accountNumber.trim() || null,
          ifscCode: ifscCode.trim() || null,
          micrCode: micrCode.trim() || null,
          currency,
          openingBalance: Number(openingBalance) || 0,
          isDefault,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save bank account.");
        return;
      }
      toast.success(`Bank account "${json.data.name}" created.`);
      setIsDialogOpen(false);
      resetForm();
      loadAccounts();
    } catch {
      toast.error("Unable to save bank account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetDefault = async (account: BankAccountDto) => {
    try {
      const res = await fetch("/api/banking/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: account.id, isDefault: true }),
      });
      if (!res.ok) throw new Error("Failed to set default account.");
      toast.success(`"${account.name}" set as default.`);
      loadAccounts();
    } catch {
      toast.error("Unable to set default account.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      toast.error("Delete not implemented yet.");
    } catch {
      toast.error("Unable to delete account.");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Bank Accounts", "", "", "", "", "", "", ""],
      ["Code", "Name", "Type", "Bank", "Account #", "IFSC", "Opening Balance", "Current Balance", "Default", "Status"],
      ...accounts.map((a) => [
        a.code,
        a.name,
        a.type,
        a.bankName ?? "—",
        a.accountNumber ?? "—",
        a.ifscCode ?? "—",
        formatCurrency(a.openingBalance),
        formatCurrency(a.currentBalance),
        a.isDefault ? "Yes" : "No",
        a.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bank-accounts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bank Accounts"
        description="Manage bank and cash accounts linked to your Chart of Accounts."
        actions={
          <div className="flex items-center gap-2">
            {accounts.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsDialogOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Account
            </Button>
          </div>
        }
      />

      <div className="flex items-center justify-between bg-card border border-border rounded p-3">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "ACTIVE" | "INACTIVE")}>
          <SelectTrigger className="w-44 h-9 text-[13px] rounded">
            <SelectValue>{statusFilter === "all" ? "All Statuses" : statusFilter}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">ACTIVE</SelectItem>
            <SelectItem value="INACTIVE">INACTIVE</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{accounts.length} {accounts.length === 1 ? "account" : "accounts"}</span>
      </div>

      {error ? (
        <ErrorState title="Unable to load bank accounts" message={error} onRetry={loadAccounts} />
      ) : isLoading ? (
        <LoadingState rows={6} />
      ) : accounts.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <Building2 className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No bank accounts yet</p>
          <p className="text-xs text-muted-foreground">Create your first bank or cash account.</p>
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Account
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-24">Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="w-36">Type</TableHead>
                <TableHead>Bank / Branch</TableHead>
                <TableHead>Account Details</TableHead>
                <TableHead className="text-right w-32">Opening</TableHead>
                <TableHead className="text-right w-32">Current</TableHead>
                <TableHead className="w-20 text-center">Default</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{account.code}</TableCell>
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={TYPE_COLORS[account.type] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {account.type.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {account.bankName ?? "—"}{account.branchName ? ` / ${account.branchName}` : ""}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {account.accountNumber ?? "—"}{account.ifscCode ? ` / ${account.ifscCode}` : ""}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(account.openingBalance)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium">{formatCurrency(account.currentBalance)}</TableCell>
                  <TableCell className="text-center">
                    {account.isDefault && (
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-primary/10 text-primary">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={account.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                      {account.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {!account.isDefault && (
                        <Button variant="ghost" size="icon-xs" onClick={() => handleSetDefault(account)} aria-label="Set as default" title="Set as default">
                          <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-xs" onClick={() => { setEditingAccount(account); setName(account.name); setType(account.type as typeof TYPE_OPTIONS[0]); setBankName(account.bankName ?? ""); setBranchName(account.branchName ?? ""); setAccountNumber(account.accountNumber ?? ""); setIfscCode(account.ifscCode ?? ""); setMicrCode(account.micrCode ?? ""); setCurrency(account.currency); setOpeningBalance(String(account.openingBalance)); setIsDefault(account.isDefault); setIsDialogOpen(true); }} aria-label="Edit">
                        <Edit2 className="size-3.5" />
                      </Button>
                      {account.transactionCount === 0 && account.transferCount === 0 && (
                        <Button variant="ghost" size="icon-xs" onClick={() => setDeleteTarget(account)} aria-label="Delete" className="text-destructive hover:text-destructive">
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAccount ? "Edit Bank Account" : "New Bank Account"}</DialogTitle>
            <DialogDescription>Link a bank or cash account to your Chart of Accounts for seamless reconciliation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ba-name">Account Name *</Label>
                <Input id="ba-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. HDFC Current Account" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-type">Type *</Label>
                <Select value={type} onValueChange={(v) => setType(v as typeof TYPE_OPTIONS[0])}>
                  <SelectTrigger id="ba-type" className="h-9"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t} className="text-xs">{t.replace(/_/g, " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-bank">Bank Name</Label>
                <Input id="ba-bank" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. HDFC Bank" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-branch">Branch Name</Label>
                <Input id="ba-branch" value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="e.g. Koramangala" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-accno">Account Number</Label>
                <Input id="ba-accno" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Account number" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-ifsc">IFSC Code</Label>
                <Input id="ba-ifsc" value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} placeholder="HDFC0001234" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-micr">MICR Code</Label>
                <Input id="ba-micr" value={micrCode} onChange={(e) => setMicrCode(e.target.value)} placeholder="MICR code" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-currency">Currency</Label>
                <Input id="ba-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ba-opening">Opening Balance (₹)</Label>
                <Input id="ba-opening" type="number" step="0.01" min="0" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} placeholder="0.00" />
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Set as default account</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>{editingAccount ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "Account"}?`}
        description="This action cannot be undone. Accounts with transactions cannot be deleted."
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}