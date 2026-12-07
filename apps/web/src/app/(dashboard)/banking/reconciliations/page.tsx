"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Calendar, ChevronLeft, ChevronRight, FileText, RefreshCw, Search, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { formatCurrency } from "@/lib/formatters";
import { toast } from "sonner";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface BankAccountOption {
  id: string;
  code: string;
  name: string;
  type: string;
  currentBalance: number;
}

interface ReconciliationDto {
  id: string;
  reconciliationNumber: string;
  periodStart: string;
  periodEnd: string;
  statementBalance: number;
  bookBalance: number;
  difference: number;
  status: string;
  reconciledAt: string | null;
  reconciledBy: string | null;
  notes: string | null;
  bankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ReconciliationItemDto {
  id: string;
  type: string;
  amount: number;
  isMatched: boolean;
  matchedAt: string | null;
  matchedBy: string | null;
  bankTransaction: { id: string; transactionNumber: string; type: string; transactionDate: string; amount: number; description: string } | null;
  journal: { id: string; journalNumber: string; entryDate: string; memo: string | null; lines: Array<{ debit: number; credit: number }> } | null;
}

const STATUS_COLORS: Record<string, string> = {
  UNRECONCILED: "bg-amber-50 text-amber-700 border-amber-200",
  RECONCILED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DISPUTED: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function BankReconciliationsPage() {
  const [reconciliations, setReconciliations] = useState<ReconciliationDto[]>([]);
  const [accounts, setAccounts] = useState<BankAccountOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accountFilter, setAccountFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "UNRECONCILED" | "RECONCILED" | "DISPUTED">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  // Create Dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bankAccountId, setBankAccountId] = useState("");
  const [periodStart, setPeriodStart] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [statementBalance, setStatementBalance] = useState("");
  const [notes, setNotes] = useState("");

  // Detail Dialog
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedRecon, setSelectedRecon] = useState<ReconciliationDto | null>(null);
  const [detailItems, setDetailItems] = useState<ReconciliationItemDto[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<"unmatched" | "matched" | "all">("unmatched");

  const loadAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/banking/accounts?status=ACTIVE", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setAccounts(json.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadReconciliations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (accountFilter) params.set("bankAccountId", accountFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/banking/reconciliations?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load reconciliations.");
      setReconciliations(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reconciliations.");
    } finally {
      setIsLoading(false);
    }
  }, [accountFilter, statusFilter, page, pageSize]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadReconciliations();
  }, [loadReconciliations]);

  const resetForm = () => {
    setBankAccountId(accounts[0]?.id ?? "");
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    setPeriodStart(start.toISOString().slice(0, 10));
    setPeriodEnd(now.toISOString().slice(0, 10));
    setStatementBalance("");
    setNotes("");
  };

  const handleSave = async () => {
    if (!bankAccountId) {
      toast.error("Please select a bank account.");
      return;
    }
    if (!statementBalance) {
      toast.error("Statement balance is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/banking/reconciliations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankAccountId,
          periodStart,
          periodEnd,
          statementBalance: Number(statementBalance),
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to create reconciliation.");
        return;
      }
      toast.success(`Reconciliation ${json.data.reconciliationNumber} created.`);
      setIsCreateOpen(false);
      resetForm();
      loadReconciliations();
    } catch {
      toast.error("Unable to create reconciliation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoMatch = async (recon: ReconciliationDto) => {
    try {
      const res = await fetch(`/api/banking/reconciliations/${recon.id}/auto-match`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Auto-match failed.");
        return;
      }
      toast.success(`Auto-matched ${json.data.matchedCount} items. Status: ${json.data.newStatus}`);
      loadReconciliations();
    } catch {
      toast.error("Auto-match failed.");
    }
  };

  const openDetail = async (recon: ReconciliationDto) => {
    setSelectedRecon(recon);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/banking/reconciliations/${recon.id}/items`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setDetailItems(json.data ?? []);
      } else {
        toast.error("Failed to load reconciliation items.");
      }
    } catch {
      toast.error("Failed to load reconciliation items.");
    } finally {
      setDetailLoading(false);
      setIsDetailOpen(true);
    }
  };

  const handleAutoMatchDetail = async () => {
    if (!selectedRecon) return;
    await handleAutoMatch(selectedRecon);
    openDetail(selectedRecon);
  };

  const handleExport = () => {
    const rows = [
      ["Bank Reconciliations", "", "", "", "", "", ""],
      ["Filter", `Account: ${accountFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", ""],
      ["Number", "Account", "Period", "Statement Balance", "Book Balance", "Difference", "Status", "Items"],
      ...reconciliations.map((r) => [
        r.reconciliationNumber,
        r.bankAccount?.name ?? "—",
        `${r.periodStart} to ${r.periodEnd}`,
        formatCurrency(r.statementBalance),
        formatCurrency(r.bookBalance),
        formatCurrency(r.difference),
        r.status,
        r.itemCount,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bank-reconciliations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bank Reconciliation"
        description="Reconcile bank statements with your books. Auto-match transactions to find discrepancies."
        actions={
          <div className="flex items-center gap-2">
            {reconciliations.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Reconciliation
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

          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "UNRECONCILED" | "RECONCILED" | "DISPUTED")}>
            <SelectTrigger className="w-36 h-9 text-[13px] rounded">
              <SelectValue>{statusFilter === "all" ? "All Status" : statusFilter}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="UNRECONCILED">Unreconciled</SelectItem>
              <SelectItem value="RECONCILED">Reconciled</SelectItem>
              <SelectItem value="DISPUTED">Disputed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <span className="text-xs text-muted-foreground">{reconciliations.length} {reconciliations.length === 1 ? "reconciliation" : "reconciliations"}</span>
      </div>

      {error ? (
        <ErrorState title="Unable to load reconciliations" message={error} onRetry={loadReconciliations} />
      ) : isLoading ? (
        <LoadingState rows={6} />
      ) : reconciliations.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No reconciliations yet</p>
          <p className="text-xs text-muted-foreground">Create your first bank reconciliation.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Reconciliation
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="w-48">Period</TableHead>
                <TableHead className="text-right w-32">Statement</TableHead>
                <TableHead className="text-right w-32">Book</TableHead>
                <TableHead className="text-right w-32">Difference</TableHead>
                <TableHead className="w-36">Status</TableHead>
                <TableHead className="w-24 text-center">Items</TableHead>
                <TableHead className="w-48">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reconciliations.map((recon) => (
                <TableRow key={recon.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{recon.reconciliationNumber}</TableCell>
                  <TableCell className="font-medium">{recon.bankAccount?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs">{recon.periodStart} → {recon.periodEnd}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(recon.statementBalance)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(recon.bookBalance)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium text-{recon.difference === 0 ? 'emerald-600' : 'rose-600'}">{formatCurrency(recon.difference)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_COLORS[recon.status] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {recon.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{recon.itemCount}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon-xs" onClick={() => openDetail(recon)} aria-label="View details" title="View Details">
                        <Search className="size-3.5" />
                      </Button>
                      {recon.status === "UNRECONCILED" && (
                        <Button variant="ghost" size="xs" onClick={() => handleAutoMatch(recon)} className="h-7 px-2 text-xs gap-1">
                          <CheckCircle2 className="size-3.5" /> Auto-Match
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

      {/* Create Reconciliation Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Bank Reconciliation</DialogTitle>
            <DialogDescription>Match your bank statement against book records for a specific period.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Bank Account *</Label>
              <Select value={bankAccountId} onValueChange={(v) => setBankAccountId(v || "")}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select bank account" /></SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name} ({a.type})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="recon-start">Period Start *</Label>
                <Input id="recon-start" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="recon-end">Period End *</Label>
                <Input id="recon-end" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recon-stmt">Statement Balance (₹) *</Label>
              <Input id="recon-stmt" type="number" step="0.01" value={statementBalance} onChange={(e) => setStatementBalance(e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recon-notes">Notes (Optional)</Label>
              <Input id="recon-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any notes about this reconciliation" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Reconciliation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reconciliation Details: {selectedRecon?.reconciliationNumber}</DialogTitle>
            <DialogDescription>
              {selectedRecon?.bankAccount?.name} | {selectedRecon?.periodStart} to {selectedRecon?.periodEnd}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Statement Balance</p>
                <p className="font-mono tabular-nums font-semibold">{selectedRecon && formatCurrency(selectedRecon.statementBalance)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Book Balance</p>
                <p className="font-mono tabular-nums font-semibold">{selectedRecon && formatCurrency(selectedRecon.bookBalance)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Difference</p>
                <p className="font-mono tabular-nums font-semibold text-{selectedRecon?.difference === 0 ? 'emerald-600' : 'rose-600'}">{selectedRecon && formatCurrency(selectedRecon.difference)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge variant="outline" className={STATUS_COLORS[selectedRecon?.status || ""]}>{selectedRecon?.status}</Badge>
              </div>
            </div>

            <Tabs value={detailTab} onValueChange={setDetailTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="unmatched">Unmatched Bank</TabsTrigger>
                <TabsTrigger value="matched">Matched</TabsTrigger>
                <TabsTrigger value="all">All Items</TabsTrigger>
              </TabsList>

              <TabsContent value="unmatched">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="px-3 py-2 text-left">Bank Transaction</th>
                        <th className="px-3 py-2 text-left">Date</th>
                        <th className="px-3 py-2 text-left">Type</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-left">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailItems
                        .filter((i) => i.type === "BANK_TXN" && !i.isMatched)
                        .map((item) => (
                          <tr key={item.id} className="border-b border-border/50 hover:bg-muted/30">
                            <td className="px-3 py-2 font-mono text-xs">{item.bankTransaction?.transactionNumber}</td>
                            <td className="px-3 py-2 text-xs">{item.bankTransaction?.transactionDate}</td>
                            <td className="px-3 py-2">
                              <Badge variant="outline" className={TYPE_COLORS[item.bankTransaction?.type || ""] || "bg-slate-50 text-slate-700 border-slate-200"}>
                                {item.bankTransaction?.type?.replace(/_/g, " ")}
                              </Badge>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-sm">{item.bankTransaction && formatCurrency(item.bankTransaction.amount)}</td>
                            <td className="px-3 py-2 text-xs max-w-xs truncate">{item.bankTransaction?.description}</td>
                          </tr>
                        ))}
                      {detailItems.filter((i) => i.type === "BANK_TXN" && !i.isMatched).length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground text-xs">No unmatched bank transactions</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="matched">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="px-3 py-2 text-left">Bank Transaction</th>
                        <th className="px-3 py-2 text-left">Journal Entry</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-left">Matched</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailItems
                        .filter((i) => i.isMatched)
                        .map((item) => (
                          <tr key={item.id} className="border-b border-border/50 hover:bg-muted/30">
                            <td className="px-3 py-2 font-mono text-xs">{item.bankTransaction?.transactionNumber}</td>
                            <td className="px-3 py-2">
                              <div className="font-mono text-xs">{item.journal?.journalNumber}</div>
                              <div className="text-xs text-muted-foreground">{item.journal?.memo}</div>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-sm">{formatCurrency(item.amount)}</td>
                            <td className="px-3 py-2 text-xs text-emerald-600">{item.matchedAt ? new Date(item.matchedAt).toLocaleString() : "—"}</td>
                          </tr>
                        ))}
                      {detailItems.filter((i) => i.isMatched).length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground text-xs">No matched items</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="all">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="px-3 py-2 text-left">Type</th>
                        <th className="px-3 py-2 text-left">Reference</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-center">Matched</th>
                        <th className="px-3 py-2 text-left">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailItems.map((item) => (
                        <tr key={item.id} className="border-b border-border/50 hover:bg-muted/30">
                          <td className="px-3 py-2">
                            <Badge variant="outline" className={item.type === "BANK_TXN" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-purple-50 text-purple-700 border-purple-200"}>
                              {item.type}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {item.type === "BANK_TXN" ? item.bankTransaction?.transactionNumber : item.journal?.journalNumber}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-sm">{formatCurrency(item.amount)}</td>
                          <td className="px-3 py-2 text-center">
                            {item.isMatched ? (
                              <CheckCircle2 className="size-4 text-emerald-500 mx-auto" />
                            ) : (
                              <span className="text-rose-500">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            {item.type === "BANK_TXN" ? item.bankTransaction?.transactionDate : item.journal?.entryDate}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
            </Tabs>

            {selectedRecon?.status === "UNRECONCILED" && (
              <Button onClick={handleAutoMatchDetail} className="w-full gap-1.5">
                <CheckCircle2 className="size-4" /> Auto-Match All
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}