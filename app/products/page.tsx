'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Plus, Pencil, Trash2, Package, RotateCcw } from 'lucide-react';
import { useProductStore } from '@/stores/useProductStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useToast } from '@/components/ui/Toast';
import { useHydrated } from '@/lib/use-hydrated';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Select, Field, Textarea } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/lib/utils';
import type { Category, Product, Unit } from '@/lib/types';

const CATEGORIES: Category[] = ['Electronics', 'Apparel', 'Grocery', 'Home', 'Beauty', 'Sports'];
const UNITS: Unit[] = ['pcs', 'box', 'pack', 'kg', 'l'];

interface FormState {
  sku: string;
  name: string;
  category: Category;
  unit: Unit;
  unitPrice: number;
  imageUrl: string;
  reorderPoint: number;
  description: string;
}

const emptyForm = (): FormState => ({
  sku: '',
  name: '',
  category: 'Electronics',
  unit: 'pcs',
  unitPrice: 0,
  imageUrl: 'https://picsum.photos/seed/' + Math.random().toString(36).slice(2, 8) + '/400/300',
  reorderPoint: 10,
  description: '',
});

export default function ProductsPage() {
  const hydrated = useHydrated();
  const products = useProductStore((s) => s.products);
  const addProduct = useProductStore((s) => s.addProduct);
  const updateProduct = useProductStore((s) => s.updateProduct);
  const deleteProduct = useProductStore((s) => s.deleteProduct);
  const resetProducts = useProductStore((s) => s.resetSeed);
  const resetTxns = useTransactionStore((s) => s.resetSeed);
  const toast = useToast((s) => s.push);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      unitPrice: p.unitPrice,
      imageUrl: p.imageUrl,
      reorderPoint: p.reorderPoint,
      description: p.description ?? '',
    });
    setErrors({});
    setOpen(true);
  };

  const handleSave = () => {
    const errs: Record<string, string> = {};
    if (!form.sku.trim()) errs.sku = 'กรุณาระบุ SKU';
    if (!form.name.trim()) errs.name = 'กรุณาระบุชื่อสินค้า';
    if (form.unitPrice < 0) errs.unitPrice = 'ราคาต้องไม่ติดลบ';
    if (form.reorderPoint < 0) errs.reorderPoint = 'จำนวนต้องไม่ติดลบ';
    const dup = products.find((p) => p.sku === form.sku.trim() && p.id !== editing?.id);
    if (dup) errs.sku = 'SKU นี้มีอยู่แล้ว';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (editing) {
      updateProduct(editing.id, form);
      toast({ tone: 'success', title: 'อัปเดตสินค้าสำเร็จ', description: form.name });
    } else {
      addProduct(form);
      toast({ tone: 'success', title: 'เพิ่มสินค้าใหม่สำเร็จ', description: form.name });
    }
    setOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteProduct(deleteTarget.id);
    toast({ tone: 'success', title: 'ลบสินค้าสำเร็จ', description: deleteTarget.name });
    setDeleteTarget(null);
  };

  const handleReset = () => {
    resetProducts();
    resetTxns();
    toast({ tone: 'info', title: 'รีเซ็ตข้อมูลกลับเป็น seed' });
    setResetOpen(false);
  };

  const sorted = useMemo(
    () => [...products].sort((a, b) => b.createdAt - a.createdAt),
    [products]
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="text-sm text-ink-600">
          ทั้งหมด {hydrated ? products.length : '...'} SKU
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="md" onClick={() => setResetOpen(true)}>
            <RotateCcw size={14} />
            Reset seed
          </Button>
          <Button onClick={openCreate}>
            <Plus size={14} />
            เพิ่มสินค้าใหม่
          </Button>
        </div>
      </div>

      {hydrated && products.length === 0 ? (
        <Card>
          <EmptyState
            icon={Package}
            title="ยังไม่มีสินค้าในระบบ"
            description="เริ่มต้นโดยการเพิ่มสินค้าใหม่"
            action={
              <Button onClick={openCreate}>
                <Plus size={14} />
                เพิ่มสินค้าใหม่
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 border-b border-ink-200">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Product</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">SKU</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Unit</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Unit Price</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Reorder Pt.</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {sorted.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-ink-100 shrink-0">
                          <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="40px" />
                        </div>
                        <div>
                          <div className="font-medium text-ink-900">{p.name}</div>
                          {p.description && (
                            <div className="text-xs text-ink-500 mt-0.5 line-clamp-1">
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-700">{p.sku}</td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{p.category}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{p.unit}</td>
                    <td className="px-4 py-3 text-right tabular text-ink-900">
                      {formatCurrency(p.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-ink-700">{p.reorderPoint}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="h-8 w-8 flex items-center justify-center rounded-lg text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition"
                          aria-label="Edit"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="h-8 w-8 flex items-center justify-center rounded-lg text-ink-500 hover:text-rose-600 hover:bg-rose-50 transition"
                          aria-label="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create/Edit dialog */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}
        size="lg"
      >
        <div className="px-6 py-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="SKU" required error={errors.sku}>
            <Input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="เช่น ELC-HDP-001"
            />
          </Field>
          <Field label="ชื่อสินค้า" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="ชื่อสินค้าเต็ม"
            />
          </Field>
          <Field label="หมวดหมู่" required>
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="หน่วยนับ" required>
            <Select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as Unit })}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </Select>
          </Field>
          <Field label="ราคาต่อหน่วย (THB)" required error={errors.unitPrice}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
              className="tabular"
            />
          </Field>
          <Field
            label="Reorder Point"
            hint="จำนวนต่ำสุดก่อนเตือน low stock"
            error={errors.reorderPoint}
          >
            <Input
              type="number"
              min={0}
              value={form.reorderPoint}
              onChange={(e) => setForm({ ...form, reorderPoint: Number(e.target.value) })}
              className="tabular"
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="URL รูปสินค้า">
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://..."
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="คำอธิบายสินค้า" hint="optional">
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="รายละเอียดเพิ่มเติม"
              />
            </Field>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSave}>
            {editing ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
          </Button>
        </div>
      </Dialog>

      {/* Delete confirm */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="ยืนยันการลบสินค้า"
        description="การลบจะไม่ลบประวัติ transaction ที่เคยใช้สินค้านี้"
        size="sm"
      >
        <div className="px-6 py-4">
          <div className="text-sm text-ink-700">
            ลบ <strong className="text-ink-900">{deleteTarget?.name}</strong>{' '}
            (SKU: {deleteTarget?.sku}) ?
          </div>
        </div>
        <div className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
            ยกเลิก
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            ลบสินค้า
          </Button>
        </div>
      </Dialog>

      {/* Reset seed */}
      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="รีเซ็ตข้อมูลทั้งหมด"
        description="คืนค่าสินค้าและ transaction กลับเป็นข้อมูลตัวอย่างเริ่มต้น"
        size="sm"
      >
        <div className="px-6 py-4 text-sm text-ink-700">
          ข้อมูลที่ป้อนเองทั้งหมดจะถูกลบและแทนที่ด้วย seed data
        </div>
        <div className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => setResetOpen(false)}>
            ยกเลิก
          </Button>
          <Button variant="danger" onClick={handleReset}>
            <RotateCcw size={14} />
            รีเซ็ต
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
