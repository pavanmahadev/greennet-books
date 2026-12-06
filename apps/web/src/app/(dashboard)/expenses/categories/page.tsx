"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Edit2, FileText, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CategoryDto {
  id: string;
  name: string;
  type: string;
  description: string | null;
  isSystem: boolean;
  status: string;
  expenseCount: number;
  createdAt: string;
  updatedAt: string;
}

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

const TYPE_OPTIONS = [
  "TRAVEL", "MEALS", "OFFICE_SUPPLIES", "UTILITIES", "RENT",
  "MARKETING", "PROFESSIONAL_SERVICES", "SOFTWARE", "EQUIPMENT",
  "MAINTENANCE", "INSURANCE", "TAXES", "OTHER",
] as const;

export default function ExpenseCategoriesPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "ACTIVE" | "INACTIVE">("all");

  // Create/Edit Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDto | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState(TYPE_OPTIONS[0]);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<CategoryDto | null>(null);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/expenses/categories?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load categories.");
      setCategories(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingCategory(null);
    setName("");
    setType(TYPE_OPTIONS[0]);
    setDescription("");
    setStatus("ACTIVE");
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Category name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/expenses/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), type, description: description.trim() || null }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save category.");
        return;
      }
      toast.success(`Category "${json.data.name}" created.`);
      setIsDialogOpen(false);
      resetForm();
      loadCategories();
    } catch {
      toast.error("Unable to save category.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      // Note: No DELETE API yet, would need to implement
      toast.error("Delete not implemented yet.");
    } catch {
      toast.error("Unable to delete category.");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expense Categories"
        description="Manage expense categories for organizing and reporting."
        actions={
          <Button size="sm" onClick={() => { resetForm(); setIsDialogOpen(true); }} className="h-9 gap-1.5 text-[13px] rounded">
            <Plus className="size-4" /> New Category
          </Button>
        }
      />

      <div className="flex items-center justify-between bg-card border border-border rounded p-3">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "ACTIVE" | "INACTIVE")}>
          <SelectTrigger className="w-44 h-9 text-[13px] rounded">
            <SelectValue>{statusFilter === "all" ? "All Statuses" : statusFilter}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">ACTIVE</SelectItem>
            <SelectItem value="INACTIVE">INACTIVE</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{categories.length} {categories.length === 1 ? "category" : "categories"}</span>
      </div>

      {error ? (
        <ErrorState title="Unable to load categories" message={error} onRetry={loadCategories} />
      ) : isLoading ? (
        <LoadingState rows={6} />
      ) : categories.length === 0 ? (
        <div className="border border-border rounded bg-card p-10 text-center space-y-2">
          <FileText className="size-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No expense categories yet</p>
          <p className="text-xs text-muted-foreground">Create categories to organize your expenses.</p>
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="mt-2 h-8 text-xs">
            <Plus className="size-3.5 mr-1" /> New Category
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead className="w-40">Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-24 text-center">Expenses</TableHead>
                <TableHead className="w-24">Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium">{cat.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={TYPE_COLORS[cat.type] || "bg-slate-50 text-slate-700 border-slate-200"}>
                      {cat.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{cat.description ?? "—"}</TableCell>
                  <TableCell className="text-center tabular-nums text-sm">{cat.expenseCount}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cat.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                      {cat.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {!cat.isSystem && (
                        <Button variant="ghost" size="icon-xs" onClick={() => { setEditingCategory(cat); setName(cat.name); setType(cat.type as typeof TYPE_OPTIONS[0]); setDescription(cat.description ?? ""); setStatus(cat.status as "ACTIVE" | "INACTIVE"); setIsDialogOpen(true); }} aria-label="Edit">
                          <Edit2 className="size-3.5" />
                        </Button>
                      )}
                      {!cat.isSystem && cat.expenseCount === 0 && (
                        <Button variant="ghost" size="icon-xs" onClick={() => setDeleteTarget(cat)} aria-label="Delete" className="text-destructive hover:text-destructive">
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                      {cat.isSystem && <span className="text-xs text-muted-foreground px-2">System</span>}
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Edit Category" : "New Expense Category"}</DialogTitle>
            <DialogDescription>Categories help organize expenses for reporting and budgeting.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Name *</Label>
              <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Office Supplies" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-type">Type *</Label>
              <Select value={type} onValueChange={(v) => setType(v as typeof TYPE_OPTIONS[0])}>
                <SelectTrigger id="cat-type" className="h-9">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t} className="text-xs">{t.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" />
            </div>
            {!editingCategory && (
              <div className="space-y-1.5">
                <Label htmlFor="cat-status">Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as "ACTIVE" | "INACTIVE")}>
                  <SelectTrigger id="cat-status" className="h-9"><SelectValue>{status}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }} disabled={isSubmitting}>Cancel</Button>
            <Button loading={isSubmitting} onClick={handleSave}>{editingCategory ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "Category"}?`}
        description="This action cannot be undone. Categories with expenses cannot be deleted."
        confirmText="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}