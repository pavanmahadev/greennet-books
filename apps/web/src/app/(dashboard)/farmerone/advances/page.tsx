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

interface FarmerOption { id: string; name: string; }

interface AdvanceDto {
  id: string;
  advanceNumber: string;
  advanceDate: string;
  amount: number;
  purpose: string;
  amountAdjusted: number;
  balanceOutstanding: number;
  status: string;
  paymentMethod: string;
  farmer: { id: string; name: string } | null;
  settlement: { id: string; settlementNumber: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  createdAt: string;
  updatedAt: string;
}

const PURPOSE_OPTIONS = ["SEEDS", "FERTILIZER", "EQUIPMENT", "PERSONAL", "OTHER"] as const;
const PURPOSE_COLORS: Record<string, string> = {
  SEEDS: "bg-green-50 text-green-700 border-green-200",
  FERTILIZER: "bg-amber-50 text-amber-700 border-amber-200",
  EQUIPMENT: "bg-blue-50 text-blue-700 border-blue-200",
  PERSONAL: "bg-rose-50 text-rose-700 border-rose-200",
  OTHER: "bg-slate-50 text-slate-700 border-slate-200",
};

const STATUS_COLORS: Record<string, string> = {
  POSTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  VOID: "bg-slate-100 text-slate-600 border-slate-300",
};

export default function FarmerAdvancesPage() {
  const [advances, setAdvances] = useState<AdvanceDto[]>([]);
  const [farmers, setFarmers] = useState<FarmerOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [farmerFilter, setFarmerFilter] = useState("");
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

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [farmerId, setFarmerId] = useState("");
  const [settlementId, setSettlementId] = useState("");
  const [advanceDate, setAdvanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("SEEDS");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [bankAccountId, setBankAccountId] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [postImmediately, setPostImmediately] = useState(false);

  const loadReferenceData = useCallback(async () => {
    try {
      const res = await fetch("/api/contacts?role=FARMER&status=active", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setFarmers(json.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadAdvances = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (farmerFilter) params.set("farmerId", farmerFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/farmerone/advances?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load advances.");
      setAdvances(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load advances.");
    } finally {
      setIsLoading(false);
    }
  }, [farmerFilter, statusFilter, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadAdvances();
  }, [loadAdvances]);

  const resetForm = () => {
    setFarmerId("");
    setSettlementId("");
    setAdvanceDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setPurpose("SEEDS");
    setPaymentMethod("CASH");
    setBankAccountId("");
    setReferenceNumber("");
    setChequeNumber("");
    setNotes("");
    setPostImmediately(false);
  };

  const handleSave = async () => {
    if (!farmerId) {
      toast.error("Please select a farmer.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      toast.error("Amount must be greater than 0.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/advances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId,
          settlementId: settlementId || null,
          advanceDate,
          amount: Number(amount),
          purpose,
          paymentMethod,
          bankAccountId: bankAccountId || null,
          referenceNumber: referenceNumber.trim() || null,
          chequeNumber: chequeNumber.trim() || null,
          notes: notes.trim() || null,
          postImmediately,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to create advance.");
        return;
      }
      toast.success(`Advance ${json.data.advanceNumber} created.`);
      setIsCreateOpen(false);
      resetForm();
      loadAdvances();
    } catch {
      toast.error("Unable to create advance.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Farmer Advances", "", "", "", "", "", "", "", ""],
      ["Period", fromDate, "to", toDate, "", "", "", "", ""],
      ["Filter", `Farmer: ${farmerFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "Farmer", "Purpose", "Amount", "Adjusted", "Outstanding", "Status", "Payment Method"],
      ...advances.map((a) => [
        a.advanceNumber,
        a.advanceDate,
        a.farmer?.name ?? "—",
        a.purpose,
        formatCurrency(a.amount),
        formatCurrency(a.amountAdjusted),
        formatCurrency(a.balanceOutstanding),
        a.status,
        a.paymentMethod,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `farmer-advances-${fromDate}-to-${toDate}.csv`;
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
        title="Farmer Advances"
        description="Record and track advances given to farmers for seeds, fertilizer, equipment, etc."
        actions={
          <div className="flex items-center gap-2">
            {advances.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Advance
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Popover>
            <Button variant="outline" size="sm" className="h-9 w-auto min-w-[160px] justify-start gap-1 text-[13px]" onClick={() => {}}>
              <Calendar className="size-4" />
              <span>{fromDate} → {toDate}</span>
            </Button>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fad-from" className="text-xs">From</Label>
                  <Input id="fad-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fad-to" className="text-xs">To</Label>
                  <Input id="fad-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-30)} title="Previous period"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(30)} title="Next period"><ChevronRight className="size-4" /></Button>
        </div>
        {(farmerFilter || statusFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setFarmerFilter(""); setStatusFilter("all"); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load advances" message={error} onRetry={loadAdvances} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : advances.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No advances recorded</p>
          <p className="text-xs text-muted-foreground">Create a farmer advance or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Advance
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead className="w-24">Date</TableHead>
                <TableHead>Farmer</TableHead>
                <TableHead className="w-36">Purpose</TableHead>
                <TableHead className="text-right w-28">Amount</TableHead>
                <TableHead className="text-right w-28">Adjusted</TableHead>
                <TableHead className="text-right w-28">Outstanding</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Method</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {advances.map((advance) => (
                <TableRow key={advance.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{advance.advanceNumber}</TableCell>
                  <TableCell className="text-xs">{advance.advanceDate}</TableCell>
                  <TableCell className="text-xs">{advance.farmer?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={PURPOSE_COLORS[advance.purpose] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {advance.purpose}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(advance.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(advance.amountAdjusted)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(advance.balanceOutstanding)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_COLORS[advance.status] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {advance.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{advance.paymentMethod}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Farmer Advance</DialogTitle>
            <DialogDescription>Record an advance payment to a farmer for inputs or personal needs.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Farmer *</Label>
                <Input placeholder="Search farmer..." value={farmerId} onChange={(e) => setFarmerId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Linked Settlement (Optional)</Label>
                <Input placeholder="Settlement ID" value={settlementId} onChange={(e) => setSettlementId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Advance Date *</Label>
                <Input type="date" value={advanceDate} onChange={(e) => setAdvanceDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Purpose *</Label>
                <Select value={purpose} onValueChange={(v) => setPurpose(v as typeof PURPOSE_OPTIONS[0])}>
                  <SelectTrigger className="h-9"><SelectValue>{purpose}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {PURPOSE_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              <div className="space-y-1.5">
                <Label>Bank Account (Optional)</Label>
                <Input placeholder="Bank account ID" value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Reference # (Optional)</Label>
                <Input value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="Reference number" />
              </div>
              <div className="space-y-1.5">
                <Label>Cheque # (Optional)</Label>
                <Input value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} placeholder="Cheque number" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Notes (Optional)</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" />
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={postImmediately} onChange={(e) => setPostImmediately(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Post to General Ledger immediately</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Advance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}