"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Calendar, ChevronLeft, ChevronRight, FileText, RefreshCw, Filter, X, ArrowLeftRight, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { formatCurrency } from "@/lib/formatters";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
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
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface BankAccountOption {
  id: string;
  code: string;
  name: string;
  type: string;
  currentBalance: number;
}

interface BankTransferDto {
  id: string;
  transferNumber: string;
  transferDate: string;
  amount: number;
  feeAmount: number;
  totalAmount: number;
  description: string;
  referenceNumber: string | null;
  status: string;
  initiatedAt: string | null;
  completedAt: string | null;
  failedReason: string | null;
  fromBankAccount: { id: string; code: string; name: string } | null;
  toBankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200",
  CANCELLED: "bg-slate-50 text-slate-600 border-slate-300",
};

export default function BankTransfersPage() {
  const [transfers, setTransfers] = useState<BankTransferDto[]>([]);
  const [accounts, setAccounts] = useState<BankAccountOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromAccountFilter, setFromAccountFilter] = useState("");
  const [toAccountFilter, setToAccountFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  // Create Dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fromBankAccountId, setFromBankAccountId] = useState("");
  const [toBankAccountId, setToBankAccountId] = useState("");
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [feeAmount, setFeeAmount] = useState("0");
  const [description, setDescription] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");

  // Cancel Dialog
  const [cancelTarget, setCancelTarget] = useState<BankTransferDto | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/banking/accounts?status=ACTIVE", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setAccounts(json.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadTransfers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (fromAccountFilter) params.set("fromBankAccountId", fromAccountFilter);
      if (toAccountFilter) params.set("toBankAccountId", toAccountFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/banking/transfers?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load transfers.");
      setTransfers(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transfers.");
    } finally {
      setIsLoading(false);
    }
  }, [fromAccountFilter, toAccountFilter, statusFilter, page, pageSize]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const resetForm = () => {
    setFromBankAccountId(accounts[0]?.id ?? "");
    setToBankAccountId(accounts[1]?.id ?? "");
    setTransferDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setFeeAmount("0");
    setDescription("");
    setReferenceNumber("");
  };

  const handleSave = async () => {
    if (!fromBankAccountId) {
      toast.error("Please select source account.");
      return;
    }
    if (!toBankAccountId) {
      toast.error("Please select destination account.");
      return;
    }
    if (fromBankAccountId === toBankAccountId) {
      toast.error("Source and destination accounts cannot be the same.");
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
      const res = await fetch("/api/banking/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromBankAccountId,
          toBankAccountId,
          transferDate,
          amount: Number(amount),
          feeAmount: Number(feeAmount) || 0,
          description: description.trim(),
          referenceNumber: referenceNumber.trim() || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to create transfer.");
        return;
      }
      toast.success(`Transfer ${json.data.transferNumber} created (Pending).`);
      setIsCreateOpen(false);
      resetForm();
      loadTransfers();
    } catch {
      toast.error("Unable to create transfer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (transfer: BankTransferDto) => {
    if (!confirm(`Complete transfer ${transfer.transferNumber}? This will post to GL and update account balances.`)) return;
    try {
      const res = await fetch(`/api/banking/transfers/${transfer.id}/complete`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to complete transfer.");
        return;
      }
      toast.success(`Transfer ${transfer.transferNumber} completed and posted to GL.`);
      loadTransfers();
    } catch {
      toast.error("Unable to complete transfer.");
    }
  };

  const handleCancelClick = (transfer: BankTransferDto) => {
    setCancelTarget(transfer);
    setCancelReason("");
    setIsCancelDialogOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      const res = await fetch(`/api/banking/transfers/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason.trim() || "Cancelled by user" }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to cancel transfer.");
        return;
      }
      toast.success(`Transfer ${cancelTarget.transferNumber} cancelled.`);
      setCancelTarget(null);
      setCancelReason("");
      setIsCancelDialogOpen(false);
      loadTransfers();
    } catch {
      toast.error("Unable to cancel transfer.");
    }
  };

  const handleExport = () => {
    const rows = [
      ["Bank Transfers", "", "", "", "", "", "", "", "", ""],
      ["Filter", `From: ${fromAccountFilter || "All"}`, `To: ${toAccountFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "From Account", "To Account", "Amount", "Fee", "Total", "Status", "Completed", "Journal"],
      ...transfers.map((t) => [
        t.transferNumber,
        t.transferDate,
        t.fromBankAccount?.name ?? "—",
        t.toBankAccount?.name ?? "—",
        formatCurrency(t.amount),
        formatCurrency(t.feeAmount),
        formatCurrency(t.totalAmount),
        t.status,
        t.completedAt ? new Date(t.completedAt).toLocaleDateString() : "—",
        t.journal?.journalNumber ?? "—",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bank-transfers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shiftDate = (days: number) => {
    const d = new Date(transferDate);
    d.setDate(d.getDate() + days);
    setTransferDate(d.toISOString().slice(0, 10));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bank Transfers"
        description="Transfer funds between bank accounts with automatic GL posting and balance updates."
        actions={
          <div className="flex items-center gap-2">
            {transfers.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Transfer
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={fromAccountFilter} onValueChange={(v) => setFromAccountFilter(v || "")}>
            <SelectTrigger className="w-48 h-9 text-[13px] rounded">
              <SelectValue placeholder="From Account" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All From Accounts</SelectItem>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="flex items-center text-muted-foreground">
            <ArrowLeftRight className="size-4 mx-1" />
          </span>

          <Select value={toAccountFilter} onValueChange={(v) => setToAccountFilter(v || "")}>
            <SelectTrigger className="w-48 h-9 text-[13px] rounded">
              <SelectValue placeholder="To Account" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All To Accounts</SelectItem>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED")}>
            <SelectTrigger className="w-36 h-9 text-[13px] rounded">
              <SelectValue>{statusFilter === "all" ? "All Status" : statusFilter}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Popover>
            <Button variant="outline" size="sm" className="h-9 w-auto min-w-[140px] justify-start gap-1 text-[13px]" onClick={() => {}}>
              <Calendar className="size-4" />
              <span>Date: {transferDate}</span>
            </Button>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="space-y-1.5">
                <Label htmlFor="trf-date" className="text-xs">Transfer Date</Label>
                <Input id="trf-date" type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className="h-8 text-xs" />
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-1)} title="Previous day"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(1)} title="Next day"><ChevronRight className="size-4" /></Button>
        </div>

        {(fromAccountFilter || toAccountFilter || statusFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setFromAccountFilter(""); setToAccountFilter(""); setStatusFilter("all"); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load transfers" message={error} onRetry={loadTransfers} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : transfers.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No transfers found</p>
          <p className="text-xs text-muted-foreground">Create a transfer between bank accounts.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Transfer
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead className="w-24">Date</TableHead>
                <TableHead>From Account</TableHead>
                <TableHead>To Account</TableHead>
                <TableHead className="text-right w-24">Amount</TableHead>
                <TableHead className="text-right w-24">Fee</TableHead>
                <TableHead className="text-right w-24">Total</TableHead>
                <TableHead className="w-28">Status</TableHead>
                <TableHead className="w-36">Completed</TableHead>
                <TableHead className="w-48">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.map((transfer) => (
                <TableRow key={transfer.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{transfer.transferNumber}</TableCell>
                  <TableCell className="text-xs">{transfer.transferDate}</TableCell>
                  <TableCell className="text-xs font-medium">{transfer.fromBankAccount?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs font-medium">{transfer.toBankAccount?.name ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(transfer.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(transfer.feeAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium">{formatCurrency(transfer.totalAmount)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_COLORS[transfer.status] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {transfer.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{transfer.completedAt ? new Date(transfer.completedAt).toLocaleDateString() : "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {transfer.status === "PENDING" && (
                        <>
                          <Button size="xs" variant="secondary" onClick={() => handleComplete(transfer)} className="gap-1 h-7 px-2 text-xs">
                            <CheckCircle2 className="size-3.5" /> Complete
                          </Button>
                          <Button size="xs" variant="outline" onClick={() => handleCancelClick(transfer)} className="gap-1 h-7 px-2 text-xs text-destructive border-destructive/30">
                            Cancel
                          </Button>
                        </>
                      )}
                      {transfer.status === "COMPLETED" && transfer.journal && (
                        <span className="text-xs text-muted-foreground font-mono">{transfer.journal.journalNumber}</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create Transfer Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Bank Transfer</DialogTitle>
            <DialogDescription>Transfer funds between bank accounts. Creates TRANSFER_OUT and TRANSFER_IN transactions with GL posting.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>From Account *</Label>
                <Select value={fromBankAccountId} onValueChange={(v) => setFromBankAccountId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select source account" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name} (Bal: {formatCurrency(a.currentBalance)})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>To Account *</Label>
                <Select value={toBankAccountId} onValueChange={(v) => setToBankAccountId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select destination account" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name} (Bal: {formatCurrency(a.currentBalance)})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Transfer Date *</Label>
                <Input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Fee Amount (₹)</Label>
              <Input type="number" step="0.01" min="0" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Input placeholder="Purpose of transfer" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Reference # (Optional)</Label>
              <Input placeholder="Reference number" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
            </div>
            <div className="bg-muted/30 p-3 rounded text-sm">
              <p className="font-medium">Transfer Summary</p>
              <p>From: <span className="font-medium">{accounts.find(a => a.id === fromBankAccountId)?.name}</span></p>
              <p>To: <span className="font-medium">{accounts.find(a => a.id === toBankAccountId)?.name}</span></p>
              <p>Amount: <span className="font-medium">{formatCurrency(Number(amount) || 0)}</span></p>
              <p>Fee: <span className="font-medium">{formatCurrency(Number(feeAmount) || 0)}</span></p>
              <p>Total Debit: <span className="font-medium">{formatCurrency((Number(amount) || 0) + (Number(feeAmount) || 0))}</span></p>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Transfer (Pending)</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title={`Cancel ${cancelTarget?.transferNumber ?? "Transfer"}?`}
        description="Cancelling a pending transfer cannot be undone."
        confirmText="Cancel Transfer"
        variant="destructive"
        onConfirm={() => setIsCancelDialogOpen(true)}
      />

      {/* Cancel Reason Dialog */}
      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Transfer</DialogTitle>
            <DialogDescription>Enter a reason for cancelling this transfer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Reason for Cancellation *</Label>
              <Textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Enter reason..."
                rows={3}
                className="h-24"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCancelDialogOpen(false); setCancelReason(""); }}>Back</Button>
            <Button variant="destructive" onClick={handleCancelConfirm}>Cancel Transfer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}