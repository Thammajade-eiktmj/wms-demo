'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ArrowUpFromLine, AlertTriangle } from 'lucide-react';
import { useProductStore } from '@/stores/useProductStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useToast } from '@/components/ui/Toast';
import { useHydrated } from '@/lib/use-hydrated';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Field } from '@/components/ui/Field';
import { Dialog } from '@/components/ui/Dialog';
import { formatCurrency, formatNumber, generateId } from '@/lib/utils';
import type { TransactionLine } from '@/lib/types';

interface LineDraft {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
}

const emptyLine = (): LineDraft => ({
  id: generateId(),
  productId: '',
  quantity: 1,
  unitPrice: 0,
});

const DEPARTMENTS = ['Marketing', 'Retail', 'Office', 'R&D', 'Operations', 'Other'];

export default function IssuePage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const products = useProductStore((s) => s.products);
  const computeStock = useTransactionStore((s) => s.computeStock);
  const addTransaction = useTransactionStore((s) => s.addTransaction);
  const toast = useToast((s) => s.push);

  const [requester, setRequester] = useState('');
  const [department, setDepartment] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<LineDraft[]>([emptyLine()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const stockMap = useMemo(() => {
    if (!hydrated) return new Map<string, number>();
    return new Map(computeStock(products).map((s) => [s.productId, s.onHand]));
  }, [hydrated, products, computeStock]);

  const addLine = () => setLines((ls) => [...ls, emptyLine()]);
  const removeLine = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const updateLine = (id: string, patch: Partial<LineDraft>) => {
    setLines((ls) =>
      ls.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        if (patch.productId && patch.productId !== l.productId) {
          const p = products.find((p) => p.id === patch.productId);
          if (p) next.unitPrice = p.unitPrice;
        }
        return next;
      })
    );
  };

  const validLines = lines.filter((l) => l.productId && l.quantity > 0);
  const total = validLines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!requester.trim()) errs.requester = 'กรุณาระบุผู้เบิก';
    if (!department) errs.department = 'กรุณาเลือกแผนก';
    if (!date) errs.date = 'กรุณาระบุวันที่';
    if (validLines.length === 0) errs.lines = 'กรุณาเพิ่มรายการสินค้าอย่างน้อย 1 รายการ';

    lines.forEach((l) => {
      if (!l.productId) return;
      const onHand = stockMap.get(l.productId) ?? 0;
      if (l.quantity <= 0) {
        errs[`qty_${l.id}`] = 'จำนวนต้องมากกว่า 0';
      } else if (l.quantity > onHand) {
        errs[`qty_${l.id}`] = `เบิกได้สูงสุด ${formatNumber(onHand)}`;
      }
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePreSubmit = () => {
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const handleSubmit = () => {
    const txnLines: TransactionLine[] = validLines.map((l) => {
      const p = products.find((p) => p.id === l.productId)!;
      return {
        productId: p.id,
        productSku: p.sku,
        productName: p.name,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
      };
    });

    const txn = addTransaction({
      type: 'ISSUE',
      date: new Date(date).getTime(),
      requester,
      department,
      reason: reason || undefined,
      lines: txnLines,
    });

    setConfirmOpen(false);
    toast({
      tone: 'success',
      title: `เบิกสินค้าสำเร็จ (${txn.refNo})`,
      description: `เบิก ${txnLines.length} รายการ มูลค่ารวม ${formatCurrency(txn.totalValue)}`,
    });
    router.push('/transactions');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpFromLine size={18} className="text-coral-600" />
            ข้อมูลใบเบิกสินค้า
          </CardTitle>
        </CardHeader>
        <CardBody className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Field label="ผู้ขอเบิก" required error={errors.requester}>
            <Input
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              placeholder="ชื่อ-นามสกุล"
            />
          </Field>
          <Field label="แผนก" required error={errors.department}>
            <Select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">เลือกแผนก...</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <Field label="วันที่เบิก" required error={errors.date}>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="เหตุผลการเบิก" hint="optional">
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น Event, สต็อกร้านสาขา"
            />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>รายการสินค้า ({lines.length})</CardTitle>
          <Button size="sm" variant="outline" onClick={addLine}>
            <Plus size={14} />
            เพิ่มรายการ
          </Button>
        </CardHeader>
        <CardBody className="space-y-3">
          {errors.lines && (
            <div className="text-xs text-rose-600 px-1">{errors.lines}</div>
          )}
          <div className="hidden md:grid grid-cols-12 gap-2 px-3 pb-2 text-[10px] font-medium uppercase tracking-wider text-ink-500 border-b border-ink-100">
            <div className="col-span-5">Product</div>
            <div className="col-span-2 text-right">Available</div>
            <div className="col-span-2 text-right">Issue Qty</div>
            <div className="col-span-2 text-right">Subtotal</div>
            <div className="col-span-1" />
          </div>
          {lines.map((line) => {
            const product = products.find((p) => p.id === line.productId);
            const onHand = line.productId ? stockMap.get(line.productId) ?? 0 : 0;
            const subtotal = line.quantity * line.unitPrice;
            const overLimit = line.quantity > onHand;
            return (
              <div
                key={line.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start p-3 rounded-xl bg-ink-50/60 hover:bg-ink-50 transition"
              >
                <div className="md:col-span-5">
                  <Select
                    value={line.productId}
                    onChange={(e) => updateLine(line.id, { productId: e.target.value })}
                  >
                    <option value="">เลือกสินค้า...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name}
                      </option>
                    ))}
                  </Select>
                  {product && (
                    <div className="mt-1 text-[11px] text-ink-500">
                      ราคา: {formatCurrency(product.unitPrice)}/{product.unit}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2 flex items-center justify-end h-10 px-3 text-sm tabular">
                  {line.productId ? (
                    <span className={onHand <= 0 ? 'text-rose-600 font-medium' : 'text-ink-700'}>
                      {formatNumber(onHand)} {product?.unit}
                    </span>
                  ) : (
                    <span className="text-ink-400">—</span>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Input
                    type="number"
                    min={1}
                    max={onHand}
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(line.id, { quantity: Number(e.target.value) })
                    }
                    className={`text-right tabular ${overLimit ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200' : ''}`}
                  />
                  {errors[`qty_${line.id}`] && (
                    <div className="text-[10px] text-rose-600 mt-1">
                      {errors[`qty_${line.id}`]}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2 flex items-center justify-end h-10 px-3 text-sm font-medium text-ink-900 tabular">
                  {formatCurrency(subtotal)}
                </div>
                <div className="md:col-span-1 flex items-center justify-end">
                  <button
                    onClick={() => removeLine(line.id)}
                    disabled={lines.length === 1}
                    className="h-9 w-9 flex items-center justify-center rounded-lg text-ink-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-ink-500 uppercase tracking-wider">รายการ</div>
              <div className="font-display text-2xl font-semibold tabular">
                {formatNumber(validLines.length)}
                <span className="text-sm font-sans font-normal text-ink-500 ml-1">SKU</span>
              </div>
            </div>
            <div className="h-10 w-px bg-ink-200" />
            <div>
              <div className="text-xs text-ink-500 uppercase tracking-wider">จำนวนเบิก</div>
              <div className="font-display text-2xl font-semibold tabular">
                {formatNumber(validLines.reduce((s, l) => s + l.quantity, 0))}
              </div>
            </div>
            <div className="h-10 w-px bg-ink-200" />
            <div>
              <div className="text-xs text-ink-500 uppercase tracking-wider">มูลค่ารวม</div>
              <div className="font-display text-2xl font-semibold text-coral-600 tabular">
                {formatCurrency(total)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => router.back()}>
              ยกเลิก
            </Button>
            <Button onClick={handlePreSubmit} size="lg">
              <ArrowUpFromLine size={16} />
              ยืนยันการเบิก
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Confirm dialog - irreversible action */}
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="ยืนยันการเบิกสินค้า"
        description="การเบิกจะหัก stock ออกจากคลังทันที กรุณาตรวจสอบรายการก่อนยืนยัน"
        size="md"
      >
        <div className="px-6 py-5 space-y-3">
          <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertTriangle size={16} className="text-amber-700 mt-0.5 shrink-0" />
            <div className="text-xs text-amber-800">
              เมื่อยืนยันแล้ว ระบบจะหัก stock ตามจำนวนที่ระบุ
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-600">ผู้เบิก</span>
              <span className="font-medium text-ink-900">{requester}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-600">แผนก</span>
              <span className="font-medium text-ink-900">{department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-600">จำนวนรายการ</span>
              <span className="font-medium text-ink-900 tabular">
                {formatNumber(validLines.length)} SKU
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-ink-100">
              <span className="text-ink-600">มูลค่ารวม</span>
              <span className="font-semibold text-coral-600 tabular">{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
            ยกเลิก
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            ยืนยันเบิกสินค้า
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
