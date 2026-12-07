"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Calendar, ChevronLeft, ChevronRight, FileText, RefreshCw, Filter, X } from "lucide-react";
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
  Popover,
  PopoverContent,
} from "@/components/ui/popover";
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

interface BankAccountOption {
  id: string;
  code: string;
  name: string;
  type: string;
}

interface BankTransactionDto {
  id: string;
  transactionNumber: string;
  type: string;
  transactionDate: string;
  valueDate: string | null;
  amount: number;
  balanceAfter: number;
  description: string;
  referenceNumber: string | null;
  chequeNumber: string | null;
  reconciliationStatus: string;
  reconciledAt: string | null;
  status: string;
  bankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  party: { id: string; name: string } | null;
}

const TYPE_COLORS: Record<string, string> = {
  DEPOSIT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WITHDRAWAL: "bg-rose-50 text-rose-700 border-rose-200",
  TRANSFER_IN: "bg-blue-50 text-blue-700 border-blue-200",
  TRANSFER_OUT: "bg-amber-50 text-amber-700 border-amber-200",
  INTEREST: "bg-indigo-50 text-indigo-700 border-indigo-200",
  FEE: "bg-rose-50 text-rose-700 border-rose-200",
  TAX: "bg-purple-50 text-purple-700 border-purple-200",
  ADJUSTMENT: "bg-slate-50 text-slate-700 border-slate-200",
};

const RECON_STATUS_COLORS: Record<string, string> = {
  UNRECONCILED: "bg-amber-50 text-amber-700 border-amber-200",
  RECONCILED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DISPUTED: "bg-rose-50 text-rose-700 border-rose-200",
};

const TYPE_OPTIONS = [
  "DEPOSIT", "WITHDRAWAL", "TRANSFER_IN", "TRANSFER_OUT",
  "INTEREST", "FEE", "TAX", "ADJUSTMENT",
] as const;

export default function BankTransactionsPage() {
  const [transactions, setTransactions] = useState<BankTransactionDto[]>([]);
  const [accounts, setAccounts] = useState<BankAccountOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accountFilter, setAccountFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [reconFilter, setReconFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "POSTED" | "VOID">("all");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [total, setTotal] = useState(0);

  // Create Dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bankAccountId, setBankAccountId] = useState("");
  const [txnType, setTxnType] = useState(TYPE_OPTIONS[0]);
  const [transactionDate, setTransactionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [valueDate, setValueDate] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [partyId, setPartyId] = useState("");

  const loadAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/banking/accounts?status=ACTIVE", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setAccounts(json.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (accountFilter) params.set("bankAccountId", accountFilter);
      if (typeFilter) params.set("type", typeFilter);
      if (reconFilter) params.set("reconciliationStatus", reconFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/banking/transactions?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load transactions.");
      setTransactions(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transactions.");
    } finally {
      setIsLoading(false);
    }
  }, [accountFilter, typeFilter, reconFilter, statusFilter, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const resetForm = () => {
    setBankAccountId(accounts[0]?.id ?? "");
    setTxnType(TYPE_OPTIONS[0]);
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setValueDate("");
    setAmount("");
    setDescription("");
    setReferenceNumber("");
    setChequeNumber("");
    setPartyId("");
  };

  const handleSave = async () => {
    if (!bankAccountId) {
      toast.error("Please select a bank account.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      toast.error("Amount must be greater than 0.");
      return;
    }
    if (!description.trim()) {
      toast.error("Description is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/banking/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankAccountId,
          type: txnType,
          transactionDate,
          valueDate: valueDate || null,
          amount: Number(amount),
          description: description.trim(),
          referenceNumber: referenceNumber.trim() || null,
          chequeNumber: chequeNumber.trim() || null,
          partyId: partyId || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save transaction.");
        return;
      }
      toast.success(`Transaction ${json.data.transactionNumber} recorded.`);
      setIsCreateOpen(false);
      resetForm();
      loadTransactions();
    } catch {
      toast.error("Unable to save transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Bank Transactions", "", "", "", "", "", "", "", "", ""],
      ["Period", fromDate, "to", toDate, "", "", "", "", "", ""],
      ["Filters", `Account: ${accountFilter || "All"}`, `Type: ${typeFilter || "All"}`, `Recon: ${reconFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "Value Date", "Type", "Account", "Party", "Description", "Ref #", "Amount", "Balance", "Recon Status"],
      ...transactions.map((t) => [
        t.transactionNumber,
        t.transactionDate,
        t.valueDate ?? "—",
        t.type,
        t.bankAccount?.name ?? "—",
        t.party?.name ?? "—",
        t.description,
        t.referenceNumber ?? "—",
        formatCurrency(t.amount),
        formatCurrency(t.balanceAfter),
        t.reconciliationStatus,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bank-transactions-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shiftDate = (days: number) => {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    from.setDate(from.getDate() + days);
    to.setDate(to.getDate() + days);
    setFromDate(from.toISOString().slice(0, 10));
    setToDate(to.toISOString().slice(0, 10));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bank Transactions"
        description="Record and track bank account transactions with reconciliation status."
        actions={
          <div className="flex items-center gap-2">
            {transactions.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Transaction
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={accountFilter} onValueChange={(v) => setAccountFilter(v || "")}>
            <SelectTrigger className="w-48 h-9 text-[13px] rounded">
              <SelectValue placeholder="All Accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Accounts</SelectItem>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v || "")}>
            <SelectTrigger className="w-40 h-9 text-[13px] rounded">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Types</SelectItem>
              {TYPE_OPTIONS.map((t) => (
                <SelectItem key={t} value={t} className="text-xs">{t.replace(/_/g, " ")}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={reconFilter} onValueChange={(v) => setReconFilter(v || "")}>
            <SelectTrigger className="w-36 h-9 text-[13px] rounded">
              <SelectValue placeholder="Recon" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="UNRECONCILED">Unreconciled</SelectItem>
              <SelectItem value="RECONCILED">Reconciled</SelectItem>
              <SelectItem value="DISPUTED">Disputed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "POSTED" | "VOID")}>
            <SelectTrigger className="w-36 h-9 text-[13px] rounded">
              <SelectValue>{statusFilter === "all" ? "All Status" : statusFilter}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="POSTED">Posted</SelectItem>
              <SelectItem value="VOID">Void</SelectItem>
            </SelectContent>
          </Select>

          <Popover>
            <Button variant="outline" size="sm" className="h-9 w-auto min-w-[160px] justify-start gap-1 text-[13px]" onClick={() => {}}>
              <Calendar className="size-4" />
              <span>{fromDate} → {toDate}</span>
            </Button>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="btx-from" className="text-xs">From</Label>
                  <Input id="btx-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="btx-to" className="text-xs">To</Label>
                  <Input id="btx-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-30)} title="Previous period"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(30)} title="Next period"><ChevronRight className="size-4" /></Button>
        </div>

        {(accountFilter || typeFilter || reconFilter || statusFilter !== "all" || fromDate || toDate) && (
          <Button variant="ghost" size="sm" onClick={() => { setAccountFilter(""); setTypeFilter(""); setReconFilter(""); setStatusFilter("all"); setFromDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)); setToDate(new Date().toISOString().slice(0, 10)); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load transactions" message={error} onRetry={loadTransactions} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : transactions.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No transactions found</p>
          <p className="text-xs text-muted-foreground">Create a transaction or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Transaction
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead className="w-24">Date</TableHead>
                <TableHead className="w-24">Value Date</TableHead>
                <TableHead className="w-36">Type</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Party</TableHead>
                <TableHead className="max-w-xs">Description</TableHead>
                <TableHead className="text-right w-24">Amount</TableHead>
                <TableHead className="text-right w-24">Balance</TableHead>
                <TableHead className="w-36">Reconciliation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => (
                <TableRow key={txn.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{txn.transactionNumber}</TableCell>
                  <TableCell className="text-xs">{txn.transactionDate}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{txn.valueDate ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={TYPE_COLORS[txn.type] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {txn.type.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-medium">{txn.bankAccount?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{txn.party?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs max-w-xs truncate">{txn.description}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(txn.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(txn.balanceAfter)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={RECON_STATUS_COLORS[txn.reconciliationStatus] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {txn.reconciliationStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination */}
      {total > pageSize && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Page {page} of {Math.ceil(total / pageSize)}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft className="size-4" /></Button>
            <Button variant="outline" size="icon-sm" onClick={() => setPage(p => Math.min(Math.ceil(total / pageSize), p + 1))} disabled={page === Math.ceil(total / pageSize)}><ChevronRight className="size-4" /></Button>
          </div>
        </div>
      )}

      {/* Create Transaction Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Bank Transaction</DialogTitle>
            <DialogDescription>Record a deposit, withdrawal, transfer, or other bank transaction.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Bank Account *</Label>
                <Select value={bankAccountId} onValueChange={(v) => setBankAccountId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select bank account" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Transaction Type *</Label>
                <Select value={txnType} onValueChange={(v) => setTxnType(v as typeof TYPE_OPTIONS[0])}>
                  <SelectTrigger className="h-9"><SelectValue>{txnType.replace(/_/g, " ")}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t} className="text-xs">{t.replace(/_/g, " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Transaction Date *</Label>
                <Input type="date" value={transactionDate} onChange={(e) => setTransactionDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Value Date (Optional)</Label>
                <Input type="date" value={valueDate} onChange={(e) => setValueDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description *</Label>
                <Input placeholder="Purpose of transaction" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Reference # (Optional)</Label>
                <Input placeholder="Reference number" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Cheque # (Optional)</Label>
                <Input placeholder="Cheque number" value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Party (Optional)</Label>
                <Input placeholder="Party name" value={partyId} onChange={(e) => setPartyId(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Record Transaction</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}