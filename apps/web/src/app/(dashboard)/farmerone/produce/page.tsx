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

interface MarketOption { id: string; code: string; name: string; }
interface ProductOption { id: string; name: string; }
interface GradeOption { id: string; code: string; name: string; }
interface UnitOption { id: string; abbreviation: string; }

interface ProduceDto {
  id: string;
  produceNumber: string;
  arrivalDate: string;
  lotNumber: string;
  vehicleNumber: string | null;
  quantity: number;
  grossWeight: number;
  tareWeight: number;
  netWeight: number;
  moistureContent: number | null;
  status: string;
  farmer: { id: string; name: string } | null;
  market: { id: string; code: string; name: string } | null;
  product: { id: string; name: string; localName: string | null } | null;
  qualityGrade: { id: string; code: string; name: string } | null;
  unit: { id: string; abbreviation: string } | null;
  settlementCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function FarmerProducePage() {
  const [produce, setProduce] = useState<ProduceDto[]>([]);
  const [markets, setMarkets] = useState<MarketOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [farmerFilter, setFarmerFilter] = useState("");
  const [marketFilter, setMarketFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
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
  const [productId, setProductId] = useState("");
  const [qualityGradeId, setQualityGradeId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [grossWeight, setGrossWeight] = useState("");
  const [tareWeight, setTareWeight] = useState("");
  const [netWeight, setNetWeight] = useState("");
  const [moistureContent, setMoistureContent] = useState("");
  const [arrivalDate, setArrivalDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lotNumber, setLotNumber] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [notes, setNotes] = useState("");

  const loadReferenceData = useCallback(async () => {
    try {
      const [mRes, pRes, gRes, uRes] = await Promise.all([
        fetch("/api/farmerone/markets?isActive=true", { cache: "no-store" }),
        fetch("/api/products?status=ACTIVE", { cache: "no-store" }),
        fetch("/api/farmerone/quality-grades?isActive=true", { cache: "no-store" }),
        fetch("/api/units?status=ACTIVE", { cache: "no-store" }),
      ]);
      const [mJson, pJson, gJson, uJson] = await Promise.all([mRes.json(), pRes.json(), gRes.json(), uRes.json()]);
      if (mRes.ok) setMarkets(mJson.data ?? []);
      if (pRes.ok) setProducts(pJson.data ?? []);
      if (gRes.ok) setGrades(gJson.data ?? []);
      if (uRes.ok) setUnits(uJson.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const loadProduce = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (farmerFilter) params.set("farmerId", farmerFilter);
      if (marketFilter) params.set("marketId", marketFilter);
      if (productFilter) params.set("productId", productFilter);
      if (gradeFilter) params.set("qualityGradeId", gradeFilter);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/farmerone/produce?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load produce.");
      setProduce(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load farmer produce.");
    } finally {
      setIsLoading(false);
    }
  }, [farmerFilter, marketFilter, productFilter, gradeFilter, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadProduce();
  }, [loadProduce]);

  const resetForm = () => {
    setFarmerId("");
    setMarketId(markets[0]?.id ?? "");
    setProductId(products[0]?.id ?? "");
    setQualityGradeId("");
    setUnitId(units[0]?.id ?? "");
    setQuantity("");
    setGrossWeight("");
    setTareWeight("");
    setNetWeight("");
    setMoistureContent("");
    setArrivalDate(new Date().toISOString().slice(0, 10));
    setLotNumber("");
    setVehicleNumber("");
    setReceivedBy("");
    setNotes("");
  };

  const handleSave = async () => {
    if (!farmerId || !productId || !qualityGradeId || !unitId) {
      toast.error("All required fields must be filled.");
      return;
    }
    if (!lotNumber.trim()) {
      toast.error("Lot number is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/produce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId,
          marketId: marketId || null,
          productId,
          qualityGradeId,
          unitId,
          quantity: Number(quantity) || 0,
          grossWeight: Number(grossWeight) || 0,
          tareWeight: Number(tareWeight) || 0,
          netWeight: Number(netWeight) || 0,
          moistureContent: moistureContent ? Number(moistureContent) : null,
          arrivalDate,
          lotNumber: lotNumber.trim(),
          vehicleNumber: vehicleNumber.trim() || null,
          receivedBy: receivedBy || null,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to record produce.");
        return;
      }
      toast.success(`Produce ${json.data.produceNumber} recorded.`);
      setIsCreateOpen(false);
      resetForm();
      loadProduce();
    } catch {
      toast.error("Unable to record produce.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Farmer Produce Records", "", "", "", "", "", "", "", "", ""],
      ["Period", fromDate, "to", toDate, "", "", "", "", "", ""],
      ["", "", "", "", "", "", "", "", "", ""],
      ["Number", "Date", "Farmer", "Market", "Product", "Grade", "Lot #", "Qty", "Net Wt", "Settlements"],
      ...produce.map((p) => [
        p.produceNumber,
        p.arrivalDate,
        p.farmer?.name ?? "—",
        p.market?.name ?? "—",
        p.product?.name ?? "—",
        p.qualityGrade?.name ?? "—",
        p.lotNumber,
        p.quantity,
        p.netWeight,
        p.settlementCount,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `farmer-produce-${fromDate}-to-${toDate}.csv`;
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
        title="Farmer Produce Records"
        description="Record produce arrivals from farmers at APMC markets."
        actions={
          <div className="flex items-center gap-2">
            {produce.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> Record Produce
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
                  <Label htmlFor="fpr-from" className="text-xs">From</Label>
                  <Input id="fpr-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fpr-to" className="text-xs">To</Label>
                  <Input id="fpr-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 text-xs" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-30)} title="Previous period"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(30)} title="Next period"><ChevronRight className="size-4" /></Button>
        </div>
        {(farmerFilter || marketFilter || productFilter || gradeFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setFarmerFilter(""); setMarketFilter(""); setProductFilter(""); setGradeFilter(""); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load produce" message={error} onRetry={loadProduce} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : produce.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No produce records found</p>
          <p className="text-xs text-muted-foreground">Record produce arrivals or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> Record Produce
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-36">Number</TableHead>
                  <TableHead className="w-24">Date</TableHead>
                  <TableHead>Farmer</TableHead>
                  <TableHead>Market</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead className="w-24">Lot #</TableHead>
                  <TableHead className="text-right w-24">Qty</TableHead>
                  <TableHead className="text-right w-24">Net Wt</TableHead>
                  <TableHead className="text-center w-24">Settlements</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {produce.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs">{p.produceNumber}</TableCell>
                    <TableCell className="text-xs">{p.arrivalDate}</TableCell>
                    <TableCell className="text-xs">{p.farmer?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs">{p.market?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs">{p.product?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">{p.qualityGrade?.code ?? "—"}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{p.lotNumber}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">{p.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-sm">{p.netWeight}</TableCell>
                    <TableCell className="text-center tabular-nums text-sm">{p.settlementCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Farmer Produce</DialogTitle>
            <DialogDescription>Record produce arrival from a farmer at the market.</DialogDescription>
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
                <Label>Product *</Label>
                <Select value={productId} onValueChange={(v) => setProductId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Quality Grade *</Label>
                <Select value={qualityGradeId} onValueChange={(v) => setQualityGradeId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select grade" /></SelectTrigger>
                  <SelectContent>
                    {grades.map((g) => (
                      <SelectItem key={g.id} value={g.id} className="text-xs">{g.code} — {g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Unit *</Label>
                <Select value={unitId} onValueChange={(v) => setUnitId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>
                    {units.map((u) => (
                      <SelectItem key={u.id} value={u.id} className="text-xs">{u.abbreviation}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Quantity *</Label>
                <Input type="number" step="0.01" min="0.01" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Gross Weight (kg)</Label>
                <Input type="number" step="0.01" min="0" value={grossWeight} onChange={(e) => setGrossWeight(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Tare Weight (kg)</Label>
                <Input type="number" step="0.01" min="0" value={tareWeight} onChange={(e) => setTareWeight(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Net Weight (kg)</Label>
                <Input type="number" step="0.01" min="0" value={netWeight} onChange={(e) => setNetWeight(e.target.value)} placeholder="Auto: Gross - Tare" />
              </div>
              <div className="space-y-1.5">
                <Label>Moisture %</Label>
                <Input type="number" step="0.01" min="0" max="100" value={moistureContent} onChange={(e) => setMoistureContent(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Arrival Date *</Label>
                <Input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Lot Number *</Label>
                <Input value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} placeholder="e.g. LOT-2024-001" />
              </div>
              <div className="space-y-1.5">
                <Label>Vehicle Number</Label>
                <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="KA 01 AB 1234" />
              </div>
              <div className="space-y-1.5">
                <Label>Received By (User ID)</Label>
                <Input value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} placeholder="User ID" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes (Optional)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any additional notes" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Record Produce</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}