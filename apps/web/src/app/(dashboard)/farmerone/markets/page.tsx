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

interface MarketDto {
  id: string;
  code: string;
  name: string;
  address: string | null;
  stateName: string | null;
  stateCode: string | null;
  licenseNumber: string | null;
  contactPerson: string | null;
  contactPhone: string | null;
  commissionRate: number;
  isActive: boolean;
  marketRateCount: number;
  produceCount: number;
  settlementCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function MarketsPage() {
  const [markets, setMarkets] = useState<MarketDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");

  // Create/Edit Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingMarket, setEditingMarket] = useState<MarketDto | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [stateName, setStateName] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [commissionRate, setCommissionRate] = useState("0");
  const [isActive, setIsActive] = useState(true);

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<MarketDto | null>(null);

  const loadMarkets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("isActive", statusFilter);
      const res = await fetch(`/api/farmerone/markets?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load markets.");
      setMarkets(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load markets.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadMarkets();
  }, [loadMarkets]);

  const resetForm = () => {
    setEditingMarket(null);
    setName("");
    setCode("");
    setAddress("");
    setStateName("");
    setStateCode("");
    setLicenseNumber("");
    setContactPerson("");
    setContactPhone("");
    setCommissionRate("0");
    setIsActive(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Market name is required.");
      return;
    }
    if (!code.trim()) {
      toast.error("Market code is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/markets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          address: address.trim() || null,
          stateName: stateName.trim() || null,
          stateCode: stateCode.trim() || null,
          licenseNumber: licenseNumber.trim() || null,
          contactPerson: contactPerson.trim() || null,
          contactPhone: contactPhone.trim() || null,
          commissionRate: Number(commissionRate) || 0,
          isActive,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save market.");
        return;
      }
      toast.success(`Market "${json.data.name}" created.`);
      setIsDialogOpen(false);
      resetForm();
      loadMarkets();
    } catch {
      toast.error("Unable to save market.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      toast.error("Delete not implemented yet.");
    } catch {
      toast.error("Unable to delete market.");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="APMC Markets"
        description="Manage agricultural markets and yards for farmer procurement."
        actions={
          <Button size="sm" onClick={() => { resetForm(); setIsDialogOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
            <Plus className="size-4" /> New Market
          </Button>
        }
      />

      <div className="flex items-center justify-between bg-card border border-border rounded p-3">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "true" | "false")}>
          <SelectTrigger className="w-44 h-9 text-[13px] rounded">
            <SelectValue>{statusFilter === "all" ? "All Status" : statusFilter === "true" ? "Active" : "Inactive"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="true">Active</SelectItem>
            <SelectItem value="false">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{markets.length} {markets.length === 1 ? "market" : "markets"}</span>
      </div>

      {error ? (
        <ErrorState title="Unable to load markets" message={error} onRetry={loadMarkets} />
      ) : isLoading ? (
        <LoadingState rows={6} />
      ) : markets.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <Building2 className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No markets configured</p>
          <p className="text-xs text-muted-foreground">Create your first APMC market.</p>
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Market
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-24">Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="w-36">Commission</TableHead>
                <TableHead className="w-36">Rates</TableHead>
                <TableHead className="w-36">Produce</TableHead>
                <TableHead className="w-36">Settlements</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {markets.map((market) => (
                <TableRow key={market.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{market.code}</TableCell>
                  <TableCell className="font-medium">{market.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {market.address ?? "—"}{market.stateName ? `, ${market.stateName}` : ""}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{market.commissionRate.toFixed(2)}%</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{market.marketRateCount}</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{market.produceCount}</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{market.settlementCount}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={market.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                      {market.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon-xs" onClick={() => { setEditingMarket(market); setName(market.name); setCode(market.code); setAddress(market.address ?? ""); setStateName(market.stateName ?? ""); setStateCode(market.stateCode ?? ""); setLicenseNumber(market.licenseNumber ?? ""); setContactPerson(market.contactPerson ?? ""); setContactPhone(market.contactPhone ?? ""); setCommissionRate(String(market.commissionRate)); setIsActive(market.isActive); setIsDialogOpen(true); }} aria-label="Edit">
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => setDeleteTarget(market)} aria-label="Delete" className="text-destructive hover:text-destructive">
                        <Trash2 className="size-3.5" />
                      </Button>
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
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMarket ? "Edit Market" : "New APMC Market"}</DialogTitle>
            <DialogDescription>Configure an agricultural market for farmer procurement and settlements.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mkt-name">Market Name *</Label>
                <Input id="mkt-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. APMC Yard Bangalore" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-code">Code *</Label>
                <Input id="mkt-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="MKT001" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-address">Address</Label>
                <Input id="mkt-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Market address" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-state">State</Label>
                <Input id="mkt-state" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Karnataka" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-license">License Number</Label>
                <Input id="mkt-license" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="APMC/BLR/2024/001" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-contact">Contact Person</Label>
                <Input id="mkt-contact" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Contact name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-phone">Contact Phone</Label>
                <Input id="mkt-phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mkt-commission">Commission Rate (%)</Label>
                <Input id="mkt-commission" type="number" step="0.01" min="0" max="100" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)} placeholder="5.00" />
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Active</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Market</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "Market"}?`}
        description="This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}