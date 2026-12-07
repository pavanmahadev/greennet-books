"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, Edit2, Trash2, FileText, RefreshCw, GripVertical } from "lucide-react";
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

interface GradeDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceAdjustment: number;
  sortOrder: number;
  isActive: boolean;
  marketRateCount: number;
  produceCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function QualityGradesPage() {
  const [grades, setGrades] = useState<GradeDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeDto | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [priceAdjustment, setPriceAdjustment] = useState("0");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<GradeDto | null>(null);

  const loadGrades = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("isActive", statusFilter);
      const res = await fetch(`/api/farmerone/quality-grades?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load quality grades.");
      setGrades(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load quality grades.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadGrades();
  }, [loadGrades]);

  const resetForm = () => {
    setEditingGrade(null);
    setName("");
    setCode("");
    setDescription("");
    setPriceAdjustment("0");
    setSortOrder("0");
    setIsActive(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Grade name is required.");
      return;
    }
    if (!code.trim()) {
      toast.error("Grade code is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/farmerone/quality-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim() || null,
          priceAdjustment: Number(priceAdjustment) || 0,
          sortOrder: Number(sortOrder) || 0,
          isActive,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save quality grade.");
        return;
      }
      toast.success(`Quality grade "${json.data.name}" created.`);
      setIsDialogOpen(false);
      resetForm();
      loadGrades();
    } catch {
      toast.error("Unable to save quality grade.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    toast.error("Delete not implemented yet.");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quality Grades"
        description="Define quality grades for produce with price adjustments."
        actions={
          <Button size="sm" onClick={() => { resetForm(); setIsDialogOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
            <Plus className="size-4" /> New Grade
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
        <span className="text-xs text-muted-foreground">{grades.length} {grades.length === 1 ? "grade" : "grades"}</span>
      </div>

      {error ? (
        <ErrorState title="Unable to load grades" message={error} onRetry={loadGrades} />
      ) : isLoading ? (
        <LoadingState rows={6} />
      ) : grades.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No quality grades defined</p>
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Grade
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-24">Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-36">Price Adj.</TableHead>
                <TableHead className="w-24">Order</TableHead>
                <TableHead className="w-36">Rates</TableHead>
                <TableHead className="w-36">Produce</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grades.map((grade) => (
                <TableRow key={grade.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{grade.code}</TableCell>
                  <TableCell className="font-medium">{grade.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{grade.description ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{grade.priceAdjustment >= 0 ? "+" : ""}{grade.priceAdjustment.toFixed(2)}%</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{grade.sortOrder}</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{grade.marketRateCount}</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{grade.produceCount}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={grade.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                      {grade.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon-xs" onClick={() => { setEditingGrade(grade); setName(grade.name); setCode(grade.code); setDescription(grade.description ?? ""); setPriceAdjustment(String(grade.priceAdjustment)); setSortOrder(String(grade.sortOrder)); setIsActive(grade.isActive); setIsDialogOpen(true); }} aria-label="Edit">
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => setDeleteTarget(grade)} aria-label="Delete" className="text-destructive hover:text-destructive">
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Quality Grade</DialogTitle>
            <DialogDescription>Define quality grades for produce classification and pricing.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="grd-name">Grade Name *</Label>
              <Input id="grd-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grade A - Premium" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grd-code">Code *</Label>
              <Input id="grd-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grd-desc">Description</Label>
              <Input id="grd-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Grade description" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="grd-adj">Price Adjustment (%)</Label>
                <Input id="grd-adj" type="number" step="0.01" min="-100" max="100" value={priceAdjustment} onChange={(e) => setPriceAdjustment(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="grd-sort">Sort Order</Label>
                <Input id="grd-sort" type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} placeholder="0" />
              </div>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="size-4 rounded border-border" />
              <span className="text-sm">Active</span>
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>Create Grade</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "Grade"}?`}
        description="This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => { /* TODO: implement delete */ }}
      />
    </div>
  );
}