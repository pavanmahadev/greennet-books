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
interface ProductOption { id: string; name: string; localName: string | null; }
interface GradeOption { id: string; code: string; name: string; }
interface UnitOption { id: string; abbreviation: string; }

interface RateDto {
  id: string;
  rateNumber: string;
  rateType: string;
  ratePerUnit: number;
  effectiveDate: string;
  expiryDate: string | null;
  source: string | null;
  isActive: boolean;
  market: { id: string; code: string; name: string } | null;
  product: { id: string; name: string; localName: string | null } | null;
  qualityGrade: { id: string; code: string; name: string } | null;
  unit: { id: string; abbreviation: string } | null;
  createdAt: string;
  updatedAt: string;
}

const TYPE_COLORS: Record<string, string> = {
  WHOLESALE: "bg-blue-50 text-blue-700 border-blue-200",
  RETAIL: "bg-green-50 text-green-700 border-green-200",
  MINIMUM_SUPPORT_PRICE: "bg-purple-50 text-purple-700 border-purple-200",
};

const TYPE_OPTIONS = ["WHOLESALE", "RETAIL", "MINIMUM_SUPPORT_PRICE"] as const;

export default function MarketRatesPage() {
  const [rates, setRates] = useState<RateDto[]>([]);
  const [markets, setMarkets] = useState<MarketOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marketFilter, setMarketFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [total, setTotal] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [marketId, setMarketId] = useState("");
  const [productId, setProductId] = useState("");
  const [qualityGradeId, setQualityGradeId] = useState("");
  const [rateType, setRateType] = useState("WHOLESALE");
  const [ratePerUnit, setRatePerUnit] = useState("");
  const [unitId, setUnitId] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState("");
  const [source, setSource] = useState("");
  const [isActive, setIsActive] = useState(true);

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

  const loadRates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (marketFilter) params.set("marketId", marketFilter);
      if (productFilter) params.set("productId", productFilter);
      if (gradeFilter) params.set("qualityGradeId", gradeFilter);
      if (typeFilter) params.set("rateType", typeFilter);
      if (statusFilter !== "all") params.set("isActive", statusFilter);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await fetch(`/api/farmerone/market-rates?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load market rates.");
      setRates(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load market rates.");
    } finally {
      setIsLoading(false);
    }
  }, [marketFilter, productFilter, gradeFilter, typeFilter, statusFilter, page, pageSize]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  const resetForm = () => {
    setMarketId(markets[0]?.id ?? "");
    setProductId(products[0]?.id ?? "");
    setQualityGradeId("");
    setRateType("WHOLESALE");
    setRatePerUnit("");
    setUnitId("");
    setEffectiveDate(new Date().toISOString().slice(0, 10));
    setExpiryDate("");
    setSource("");
    setIsActive(true);
  };

  const handleSave = async () => {
    if (!marketId || !productId || !qualityGradeId || !unitId || !ratePerUnit) {
      toast.error("All required fields must be filled.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/market-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketId,
          productId,
          qualityGradeId,
          rateType,
          ratePerUnit: Number(ratePerUnit),
          unitId,
          effectiveDate,
          expiryDate: expiryDate || null,
          source: source.trim() || null,
          isActive,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to create market rate.");
        return;
      }
      toast.success(`Market rate ${json.data.rateNumber} created.`);
      setIsCreateOpen(false);
      resetForm();
      loadRates();
    } catch {
      toast.error("Unable to create market rate.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Market Rates", "", "", "", "", "", "", ""],
      ["Filter", `Market: ${marketFilter || "All"}`, `Product: ${productFilter || "All"}`, `Grade: ${gradeFilter || "All"}`, `Type: ${typeFilter || "All"}`, `Status: ${statusFilter}`],
      ["", "", "", "", "", "", "", ""],
      ["Number", "Market", "Product", "Grade", "Type", "Rate/Unit", "Unit", "Effective", "Expiry", "Source", "Active"],
      ...rates.map((r) => [
        r.rateNumber,
        r.market?.name ?? "—",
        r.product?.name ?? "—",
        r.qualityGrade?.name ?? "—",
        r.rateType,
        r.ratePerUnit,
        r.unit?.abbreviation ?? "—",
        r.effectiveDate,
        r.expiryDate ?? "—",
        r.source ?? "—",
        r.isActive ? "Yes" : "No",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `market-rates-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shiftDate = (days: number) => {
    const d = new Date(effectiveDate);
    d.setDate(d.getDate() + days);
    setEffectiveDate(d.toISOString().slice(0, 10));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Market Rates"
        description="Manage daily mandi rates for products by quality grade and market."
        actions={
          <div className="flex items-center gap-2">
            {rates.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport} className="h-9 gap-1.5 text-[13px]">
                <Download className="size-4" />
                Export CSV
              </Button>
            )}
            <Button size="sm" onClick={() => { resetForm(); setIsCreateOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
              <Plus className="size-4" /> New Rate
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={marketFilter} onValueChange={(v) => setMarketFilter(v || "")}>
            <SelectTrigger className="w-48 h-9 text-[13px] rounded">
              <SelectValue placeholder="All Markets" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Markets</SelectItem>
              {markets.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-xs">{m.code} — {m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={productFilter} onValueChange={(v) => setProductFilter(v || "")}>
            <SelectTrigger className="w-48 h-9 text-[13px] rounded">
              <SelectValue placeholder="All Products" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Products</SelectItem>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={gradeFilter} onValueChange={(v) => setGradeFilter(v || "")}>
            <SelectTrigger className="w-40 h-9 text-[13px] rounded">
              <SelectValue placeholder="All Grades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Grades</SelectItem>
              {grades.map((g) => (
                <SelectItem key={g.id} value={g.id} className="text-xs">{g.name}</SelectItem>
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
                <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "true" | "false")}>
            <SelectTrigger className="w-36 h-9 text-[13px] rounded">
              <SelectValue>{statusFilter === "all" ? "All Status" : statusFilter === "true" ? "Active" : "Inactive"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>

          <Popover>
            <Button variant="outline" size="sm" className="h-9 w-auto min-w-[160px] justify-start gap-1 text-[13px]" onClick={() => {}}>
              <Calendar className="size-4" />
              <span>{effectiveDate}</span>
            </Button>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="space-y-1.5">
                <Label htmlFor="rate-date" className="text-xs">Effective Date</Label>
                <Input id="rate-date" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="h-8 text-xs" />
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(-1)} title="Previous day"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => shiftDate(1)} title="Next day"><ChevronRight className="size-4" /></Button>
        </div>

        {(marketFilter || productFilter || typeFilter || statusFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setMarketFilter(""); setProductFilter(""); setGradeFilter(""); setTypeFilter(""); setStatusFilter("all"); }} className="h-8 gap-1.5 text-xs">
            <X className="size-3.5" /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState title="Unable to load market rates" message={error} onRetry={loadRates} />
      ) : isLoading ? (
        <LoadingState rows={8} />
      ) : rates.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No market rates found</p>
          <p className="text-xs text-muted-foreground">Create a rate or adjust filters.</p>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Rate
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-36">Number</TableHead>
                <TableHead>Market</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead className="w-36">Type</TableHead>
                <TableHead className="text-right w-32">Rate/Unit</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead className="w-24">Effective</TableHead>
                <TableHead className="w-24">Expiry</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rates.map((rate) => (
                <TableRow key={rate.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{rate.rateNumber}</TableCell>
                  <TableCell className="text-xs">{rate.market?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs">{rate.product?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs">{rate.qualityGrade?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={TYPE_COLORS[rate.rateType] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {rate.rateType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{rate.ratePerUnit}</TableCell>
                  <TableCell className="text-xs">{rate.unit?.abbreviation ?? "—"}</TableCell>
                  <TableCell className="text-xs">{rate.effectiveDate}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{rate.expiryDate ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{rate.source ?? "—"}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={rate.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                      {rate.isActive ? "Yes" : "No"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Market Rate</DialogTitle>
            <DialogDescription>Set the rate for a product at a specific market and quality grade.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Market *</Label>
                <Select value={marketId} onValueChange={(v) => setMarketId(v || "")}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select market" /></SelectTrigger>
                  <SelectContent>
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
                      <SelectItem key={g.id} value={g.id} className="text-xs">{g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Rate Type *</Label>
                <Select value={rateType} onValueChange={(v) => setRateType(v as typeof TYPE_OPTIONS[0])}>
                  <SelectTrigger className="h-9"><SelectValue>{rateType}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Rate per Unit (₹) *</Label>
                <Input type="number" step="0.01" min="0.01" value={ratePerUnit} onChange={(e) => setRatePerUnit(e.target.value)} placeholder="0.00" />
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
                <Label>Effective Date *</Label>
                <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date (Optional)</Label>
                <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Source (Optional)</Label>
                <Input placeholder="APMC / Manual / Government" value={source} onChange={(e) => setSource(e.target.value)} />
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Active</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Rate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}