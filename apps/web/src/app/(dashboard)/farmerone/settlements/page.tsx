"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Calendar, ChevronLeft, ChevronRight, FileText, RefreshCw, Filter, X, CheckCircle2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface MarketOption { id: string; code: string; name: string; }
interface FarmerOption { id: string; name: string; }

interface SettlementDto {
  id: string;
  settlementNumber: string;
  settlementDate: string;
  settlementType: string;
  grossAmount: number;
  commissionAmount: number;
  commissionRate: number;
  deductions: number;
  netAmount: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
  paymentMethod: string;
  farmer: { id: string; name: string } | null;
  market: { id: string; code: string; name: string } | null;
  produce: { id: string; produceNumber: string; lotNumber: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  payments: Array<{ id: string; paymentNumber: string; amount: number; status: string }>;
  createdAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  POSTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTIAL: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  VOID: "bg-slate-100 text-slate-600 border-slate-300",
};

const TYPE_OPTIONS = ["ADVANCE", "FINAL", "PARTIAL"] as const;

export default function FarmerSettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementDto[]>([]);
  const [markets, setMarkets] = useState<MarketOption[]>([]);
  const [farmers, setFarmers] = useState<FarmerOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [farmerFilter, setFarmerFilter] = useState("");
  const [marketFilter, setMarketFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "DRAFT" | "SUBMITTED" | "POSTED" | "PARTIAL" | "PAID" | "VOID">("all");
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
  const [marketId, setMarketId] = useState("");
  const [produceId, setProduceId] = useState("");
  const [settlementType, setSettlementType] = useState("FINAL");
  const [settlementDate, setSettlementDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [grossAmount, setGrossAmount] = useState("");
  const [commissionRate, setCommissionRate] = useState("0");
  const [deductions, setDeductions] = useState("0");
  const [deductionDetails, setDeductionDetails] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [bankAccountId, setBankAccountId] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [postImmediately, setPostImmediately] = useState(false);

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementDto | null>(null);
  const [detailPayments, setDetailPayments] = useState<SettlementDto["payments"]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadReferenceData = useCallback(async () => {
    try {
      const [mRes, fRes] = await Promise.all([
        fetch("/api/farmerone/markets?isActive=true", { cache: "no-store" }),
        fetch("/api/contacts?role=FARMER&status=active", { cache: "no-store" }),
      ]);
      const [mJson, fJson] = await Promise.all([mRes.json(), fRes.json()]);
      if (mRes.ok) setMarkets(mJson.data ?? []);
      if (fRes.ok) setFarmers(fJson.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadSettlements = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (farmerFilter) params.set("farmerId", farmerFilter);
      if (marketFilter) params.set("marketId", marketFilter);
      if (typeFilter) params.set("settlementType", typeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/farmerone/settlements?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load settlements.");
      setSettlements(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settlements.");
    } finally {
      setIsLoading(false);
    }
  }, [farmerFilter, marketFilter, typeFilter, statusFilter, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  const resetForm = () => {
    setFarmerId("");
    setMarketId("");
    setProduceId("");
    setSettlementType("FINAL");
    setSettlementDate(new Date().toISOString().slice(0, 10));
    setGrossAmount("");
    setCommissionRate("0");
    setDeductions("0");
    setDeductionDetails("");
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
    if (!grossAmount || Number(grossAmount) <= 0) {
      toast.error("Gross amount must be greater than 0.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId,
          marketId: marketId || null,
          produceId: produceId || null,
          settlementType,
          settlementDate,
          grossAmount: Number(grossAmount),
          commissionRate: Number(commissionRate) || 0,
          deductions: Number(deductions) || 0,
          deductionDetails: deductionDetails.trim() ? JSON.parse(deductionDetails) : null,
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
        toast.error(json?.error?.message || "Failed to create settlement.");
        return;
      }
      toast.success(`Settlement ${json.data.settlementNumber} created.`);
      setIsCreateOpen(false);
      resetForm();
      loadSettlements();
    } catch {
      toast.error("Unable to create settlement.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePost = async (settlement: SettlementDto) => {
    try {
      const res = await fetch(`/api/farmerone/settlements/${settlement.id}/post`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to post settlement.");
        return;
      }
      toast.success(`Settlement ${settlement.settlementNumber} posted to GL.`);
      loadSettlements();
    } catch {
      toast.error("Unable to post settlement.");
    }
  };

  const openDetail = async (settlement: SettlementDto) => {
    setSelectedSettlement(settlement);
    setDetailLoading(true);
    try {
      // In a real app, fetch detail payments here
      setDetailPayments(settlement.payments);
    } catch {
      toast.error("Failed to load settlement details.");
    } finally {
      setDetailLoading(false);
      setIsDetailOpen(true);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Farmer Settlements", "", "", "", "", "", "", "", "", ""],
      ["Period", fromDate, "to", toDate, "", "", "", "", "", ""],
      ["Filter", `Farmer: ${farmerFilter || "All"}`, `Market: ${marketFilter || "All"}`, `Type: ${typeFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "Farmer", "Market", "Type", "Gross", "Commission", "Net", "Paid", "Balance", "Status", "Journal"],
      ...settlements.map((s) => [
        s.settlementNumber,
        s.settlementDate,
        s.farmer?.name ?? "—",
        s.market?.name ?? "—",
        s.settlementType,
        formatCurrency(s.grossAmount),
        formatCurrency(s.commissionAmount),
        formatCurrency(s.netAmount),
        formatCurrency(s.amountPaid),
        formatCurrency(s.balanceDue),
        s.status,
        s.journal?.journalNumber ?? "—",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `farmer-settlements-${fromDate}-to-${toDate}.csv`;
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
        title="Farmer Settlements"
        description="Manage farmer produce settlements with commission calculations and GL posting."
        actions={
          <div className="flex items-center gap-2">
            {settlements.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Settlement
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
                  <Label htmlFor="fst-from" className="text-xs">From</Label>
                  <Input id="fst-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fst-to" className="text-xs">To</Label>
                  <Input id="fst-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-30)} title="Previous period"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(30)} title="Next period"><ChevronRight className="size-4" /></Button>
        </div>
        {(farmerFilter || marketFilter || typeFilter || statusFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setFarmerFilter(""); setMarketFilter(""); setTypeFilter(""); setStatusFilter("all"); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load settlements" message={error} onRetry={loadSettlements} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : settlements.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No settlements found</p>
          <p className="text-xs text-muted-foreground">Create a settlement or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Settlement
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <Tabs defaultValue="list" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="list">List View</TabsTrigger>
              <TabsTrigger value="summary">Summary</TabsTrigger>
            </TabsList>

            <TabsContent value="list">
              <div className="border border-border rounded bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-36">Number</TableHead>
                      <TableHead className="w-24">Date</TableHead>
                      <TableHead>Farmer</TableHead>
                      <TableHead>Market</TableHead>
                      <TableHead className="w-28">Type</TableHead>
                      <TableHead className="text-right w-28">Gross</TableHead>
                      <TableHead className="text-right w-28">Commission</TableHead>
                      <TableHead className="text-right w-28">Net</TableHead>
                      <TableHead className="text-right w-28">Paid</TableHead>
                      <TableHead className="text-right w-28">Balance</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-48">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {settlements.map((settlement) => (
                      <TableRow key={settlement.id} className="hover:bg-muted/30">
                        <TableCell className="font-mono text-xs">{settlement.settlementNumber}</TableCell>
                        <TableCell className="text-xs">{settlement.settlementDate}</TableCell>
                        <TableCell className="text-xs">{settlement.farmer?.name ?? "—"}</TableCell>
                        <TableCell className="text-xs">{settlement.market?.name ?? "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">{settlement.settlementType}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{formatCurrency(settlement.grossAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{formatCurrency(settlement.commissionAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm font-medium">{formatCurrency(settlement.netAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{formatCurrency(settlement.amountPaid)}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{formatCurrency(settlement.balanceDue)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={STATUS_COLORS[settlement.status] || "bg-slate-50 text-slate-700 border-slate-200"}>
                            {settlement.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {settlement.status === "DRAFT" && (
                              <Button size="xs" variant="secondary" onClick={() => handlePost(settlement)} className="gap-1 h-7 px-2 text-xs">
                                <CheckCircle2 className="size-3.5" /> Post
                              </Button>
                            )}
                            {settlement.status === "POSTED" && settlement.balanceDue > 0 && (
                              <Button size="xs" variant="outline" onClick={() => { /* TODO: add payment */ }} className="gap-1 h-7 px-2 text-xs">
                                Pay
                              </Button>
                            )}
                            {settlement.status === "POSTED" && (
                              <Button size="xs" variant="ghost" onClick={() => { /* view details */ }} className="gap-1 h-7 px-2 text-xs">
                                View
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Farmer Settlement</DialogTitle>
            <DialogDescription>Calculate and record farmer settlement with commission and deductions.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Farmer *</Label>
                <Input placeholder="Search farmer..." value={farmerId} onChange={(e) => setFarmerId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Market (Optional)</Label>
                <Select value={marketId} onValueChange={(v) => setMarketId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select market" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">— None —</SelectItem>
                    {markets.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-xs">{m.code} — {m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Produce (Optional)</Label>
                <Input placeholder="Produce reference" value={produceId} onChange={(e) => setProduceId(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Settlement Type *</Label>
                <Select value={settlementType} onValueChange={(v) => setSettlementType(v as typeof TYPE_OPTIONS[0])}>
                  <SelectTrigger className="h-9"><SelectValue>{settlementType}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Settlement Date *</Label>
                <Input type="date" value={settlementDate} onChange={(e) => setSettlementDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Gross Amount (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={grossAmount} onChange={(e) => setGrossAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Commission Rate (%)</Label>
                <Input type="number" step="0.01" min="0" max="100" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)} placeholder="5.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Deductions (₹)</Label>
                <Input type="number" step="0.01" min="0" value={deductions} onChange={(e) => setDeductions(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Deduction Details (JSON)</Label>
                <Input placeholder='{"transport": 100, "loading": 50}' value={deductionDetails} onChange={(e) => setDeductionDetails(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            </div>
            <div className="space-y-1.5">
              <Label>Notes (Optional)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" />
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={postImmediately} onChange={(e) => setPostImmediately(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Post to General Ledger immediately</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>{postImmediately ? "Create & Post" : "Save as Draft"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}