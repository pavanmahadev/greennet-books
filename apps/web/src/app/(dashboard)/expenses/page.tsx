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

interface PartyOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
  type: string;
}

interface AccountOption {
  id: string;
  code: string;
  name: string;
  type: string;
}

interface ExpenseDto {
  id: string;
  expenseNumber: string;
  expenseDate: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  description: string;
  referenceNumber: string | null;
  paymentMethod: string;
  status: string;
  category: { id: string; name: string; type: string } | null;
  party: { id: string; name: string } | null;
  settlementAccount: { id: string; code: string; name: string; type: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  approvals: Array<{ id: string; level: number; approverId: string; status: string; comments: string | null; createdAt: string }>;
}

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  APPROVED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  POSTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  VOID: "bg-slate-100 text-slate-600 border-slate-300",
};

const TYPE_COLORS: Record<string, string> = {
  TRAVEL: "bg-blue-50 text-blue-700 border-blue-200",
  MEALS: "bg-orange-50 text-orange-700 border-orange-200",
  OFFICE_SUPPLIES: "bg-green-50 text-green-700 border-green-200",
  UTILITIES: "bg-yellow-50 text-yellow-700 border-yellow-200",
  RENT: "bg-purple-50 text-purple-700 border-purple-200",
  MARKETING: "bg-pink-50 text-pink-700 border-pink-200",
  PROFESSIONAL_SERVICES: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SOFTWARE: "bg-cyan-50 text-cyan-700 border-cyan-200",
  EQUIPMENT: "bg-gray-50 text-gray-700 border-gray-200",
  MAINTENANCE: "bg-red-50 text-red-700 border-red-200",
  INSURANCE: "bg-teal-50 text-teal-700 border-teal-200",
  TAXES: "bg-lime-50 text-lime-700 border-lime-200",
  OTHER: "bg-slate-50 text-slate-700 border-slate-200",
};

const METHOD_STYLE: Record<string, string> = {
  CASH: "bg-green-50 text-green-700 border-green-200",
  BANK_TRANSFER: "bg-blue-50 text-blue-700 border-blue-200",
  UPI: "bg-purple-50 text-purple-700 border-purple-200",
  CHEQUE: "bg-amber-50 text-amber-700 border-amber-200",
  DEMAND_DRAFT: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PAYMENT_LINK: "bg-pink-50 text-pink-700 border-pink-200",
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [parties, setParties] = useState<PartyOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Create Dialog State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [partyId, setPartyId] = useState("");
  const [settlementAccountId, setSettlementAccountId] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [taxAmount, setTaxAmount] = useState("0");
  const [description, setDescription] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [postImmediately, setPostImmediately] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter) params.set("categoryId", categoryFilter);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);

      const [eRes, cRes, pRes, aRes] = await Promise.all([
        fetch(`/api/expenses?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/expenses/categories?status=ACTIVE", { cache: "no-store" }),
        fetch("/api/contacts?status=active", { cache: "no-store" }),
        fetch("/api/accounting/accounts?status=ACTIVE&type=ASSET", { cache: "no-store" }),
      ]);

      const [eJson, cJson, pJson, aJson] = await Promise.all([
        eRes.json(),
        cRes.json(),
        pRes.json(),
        aRes.json(),
      ]);

      if (!eRes.ok) throw new Error(eJson?.error?.message || "Failed to load expenses.");
      if (!cRes.ok) throw new Error(cJson?.error?.message || "Failed to load categories.");
      if (!pRes.ok) throw new Error(pJson?.error?.message || "Failed to load contacts.");
      if (!aRes.ok) throw new Error(aJson?.error?.message || "Failed to load accounts.");

      setExpenses(eJson.data ?? []);
      setCategories(cJson.data ?? []);
      setParties(pJson.data ?? []);
      setAccounts(aJson.data ?? []);

      if (categories.length > 0 && !categoryId) setCategoryId(categories[0].id);
      if (parties.length > 0 && !partyId) setPartyId(parties[0].id);
      if (accounts.length > 0 && !settlementAccountId) setSettlementAccountId(accounts[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expenses.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, categoryFilter, fromDate, toDate, categoryId, partyId, settlementAccountId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadCategoriesOnly = useCallback(async () => {
    try {
      const res = await fetch("/api/expenses/categories?status=ACTIVE", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setCategories(json.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const resetForm = () => {
    setCategoryId(categories[0]?.id ?? "");
    setPartyId("");
    setSettlementAccountId(accounts[0]?.id ?? "");
    setExpenseDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setTaxAmount("0");
    setDescription("");
    setReferenceNumber("");
    setPaymentMethod("CASH");
    setPostImmediately(false);
  };

  const handleSave = async () => {
    if (!categoryId) {
      toast.error("Please select an expense category.");
      return;
    }
    if (!settlementAccountId) {
      toast.error("Please select a settlement account.");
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
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          partyId: partyId || null,
          settlementAccountId,
          expenseDate,
          amount: Number(amount),
          taxAmount: Number(taxAmount) || 0,
          description: description.trim(),
          referenceNumber: referenceNumber.trim() || null,
          paymentMethod,
          postImmediately,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save expense.");
        return;
      }

      toast.success(
        postImmediately
          ? `Expense ${json.data.expenseNumber} submitted for approval.`
          : `Expense ${json.data.expenseNumber} saved as Draft.`
      );
      setIsCreateOpen(false);
      resetForm();
      loadData();
    } catch {
      toast.error("Unable to save expense right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAction = async (expense: ExpenseDto, action: "submit" | "approve" | "reject" | "post" | "void") => {
    try {
      let endpoint = `/api/expenses/${expense.id}/${action}`;
      let body: Record<string, unknown> = {};
      if (action === "reject") {
        const reason = prompt("Enter rejection reason:");
        if (!reason) return;
        body = { rejectionReason: reason };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || `Failed to ${action} expense.`);
        return;
      }
      toast.success(`Expense ${expense.expenseNumber} ${action}d.`);
      loadData();
    } catch {
      toast.error(`Unable to ${action} expense.`);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Expenses", "", "", "", "", "", "", "", "", ""],
      ["Period", fromDate, "to", toDate, "", "", "", "", "", ""],
      ["Status Filter", statusFilter, "", "", "", "", "", "", "", ""],
      ["", "", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "Category", "Party", "Description", "Amount", "Tax", "Total", "Method", "Status"],
      ...expenses.map((e) => [
        e.expenseNumber,
        e.expenseDate,
        e.category?.name ?? "—",
        e.party?.name ?? "—",
        e.description,
        formatCurrency(e.amount),
        formatCurrency(e.taxAmount),
        formatCurrency(e.totalAmount),
        e.paymentMethod,
        e.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses-${fromDate}-to-${toDate}.csv`;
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
        title="Expenses"
        description="Record and track operating expenses with approval workflow."
        actions={
          <div className="flex items-center gap-2">
            {expenses.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" />
              <span>New Expense</span>
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v || "all")}>
            <SelectTrigger className="w-40 h-9 text-[13px] rounded">
              <SelectValue>{statusFilter === "all" ? "All Statuses" : statusFilter}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="DRAFT">DRAFT</SelectItem>
              <SelectItem value="SUBMITTED">SUBMITTED</SelectItem>
              <SelectItem value="APPROVED">APPROVED</SelectItem>
              <SelectItem value="REJECTED">REJECTED</SelectItem>
              <SelectItem value="POSTED">POSTED</SelectItem>
              <SelectItem value="VOID">VOID</SelectItem>
            </SelectContent>
          </Select>

          {categories.length > 0 && (
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || "")}>
              <SelectTrigger className="w-48 h-9 text-[13px] rounded">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    {c.name} ({c.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Popover>
            <Button variant="outline" size="sm" className="h-9 w-auto min-w-[160px] justify-start gap-1 text-[13px]" onClick={() => {}}>
              <Calendar className="size-4" />
              <span>{fromDate} → {toDate}</span>
            </Button>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-from" className="text-xs">From</Label>
                  <Input id="exp-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="exp-to" className="text-xs">To</Label>
                  <Input id="exp-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-30)} title="Previous period"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(30)} title="Next period"><ChevronRight className="size-4" /></Button>
        </div>

        {(statusFilter !== "all" || categoryFilter || fromDate || toDate) && (
          <Button variant="ghost" size="sm" onClick={() => { setStatusFilter("all"); setCategoryFilter(""); setFromDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)); setToDate(new Date().toISOString().slice(0, 10)); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load expenses" message={error} onRetry={loadData} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : expenses.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No expenses found</p>
          <p className="text-xs text-muted-foreground">Create your first expense or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Expense
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead className="w-24">Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Party</TableHead>
                <TableHead className="max-w-xs">Description</TableHead>
                <TableHead className="text-right w-24">Amount</TableHead>
                <TableHead className="text-right w-24">Tax</TableHead>
                <TableHead className="text-right w-24">Total</TableHead>
                <TableHead className="w-28">Method</TableHead>
                <TableHead className="w-28">Status</TableHead>
                <TableHead className="w-48">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs font-semibold">{expense.expenseNumber}</TableCell>
                  <TableCell className="text-xs">{expense.expenseDate}</TableCell>
                  <TableCell>
                    {expense.category && (
                      <Badge variant="outline" className={TYPE_COLORS[expense.category.type]}>
                        {expense.category.name}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{expense.party?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs max-w-xs truncate">{expense.description}</TableCell>
                  <TableCell className="text-right tabular-nums text-[13px]">{formatCurrency(expense.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-[13px]">{formatCurrency(expense.taxAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-[13px] font-medium">{formatCurrency(expense.totalAmount)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={METHOD_STYLE[expense.paymentMethod] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {expense.paymentMethod}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_STYLE[expense.status] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {expense.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {expense.status === "DRAFT" && (
                        <Button size="xs" onClick={() => handleAction(expense, "submit")} className="gap-1 h-7 px-2 text-xs">
                          Submit
                        </Button>
                      )}
                      {expense.status === "SUBMITTED" && (
                        <>
                          <Button size="xs" variant="secondary" onClick={() => handleAction(expense, "approve")} className="gap-1 h-7 px-2 text-xs">
                            Approve
                          </Button>
                          <Button size="xs" variant="outline" onClick={() => handleAction(expense, "reject")} className="gap-1 h-7 px-2 text-xs text-destructive border-destructive/30">
                            Reject
                          </Button>
                        </>
                      )}
                      {expense.status === "APPROVED" && (
                        <Button size="xs" onClick={() => handleAction(expense, "post")} className="gap-1 h-7 px-2 text-xs">
                          Post to GL
                        </Button>
                      )}
                      {expense.status === "POSTED" && (
                        <Button size="xs" variant="outline" onClick={() => handleAction(expense, "void")} className="gap-1 h-7 px-2 text-xs text-destructive border-destructive/30">
                          Void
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

      {/* Create Expense Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Expense</DialogTitle>
            <DialogDescription>Record an operating expense. Submitted expenses require approval before posting to General Ledger.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">{c.name} ({c.type})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Party (Optional)</Label>
                <Select value={partyId} onValueChange={(v) => setPartyId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select vendor/customer" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">— None —</SelectItem>
                    {parties.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Settlement Account *</Label>
                <Select value={settlementAccountId} onValueChange={(v) => setSettlementAccountId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select cash/bank account" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">{a.code} — {a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Expense Date *</Label>
                <Input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Tax Amount (₹)</Label>
                <Input type="number" step="0.01" min="0" value={taxAmount} onChange={(e) => setTaxAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description *</Label>
                <Input placeholder="Purpose of expense" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Reference # (Optional)</Label>
                <Input placeholder="Bill/Invoice reference" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v || "CASH")}>
                  <SelectTrigger className="h-9"><SelectValue>{paymentMethod}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                    <SelectItem value="DEMAND_DRAFT">Demand Draft</SelectItem>
                    <SelectItem value="PAYMENT_LINK">Payment Link</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={postImmediately} onChange={(e) => setPostImmediately(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Submit for approval immediately</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>{postImmediately ? "Submit for Approval" : "Save as Draft"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}