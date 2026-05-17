'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ArrowDownToLine } from 'lucide-react';
import { useProductStore } from '@/stores/useProductStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useToast } from '@/components/ui/Toast';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select, Field } from '@/components/ui/Field';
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

export default function ReceivePage() {
  const router = useRouter();
  const products = useProductStore((s) => s.products);
  const addTransaction = useTransactionStore((s) => s.addTransaction);
  const toast = useToast((s) => s.push);

  const [supplier, setSupplier] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<LineDraft[]>([emptyLine()]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const addLine = () => setLines((ls) => [...ls, emptyLine()]);
  const removeLine = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const updateLine = (id: string, patch: Partial<LineDraft>) => {
    setLines((ls) =>
      ls.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        // Auto-fill unit price from product
        if (patch.productId && patch.productId !== l.productId) {
          const p = products.find((p) => p.id === patch.productId);
          if (p) next.unitPrice = p.unitPrice;
        }
        return next;
      })
    );
  };

  const total = lines.reduce(
    (sum, l) => sum + (l.quantity || 0) * (l.unitPrice || 0),
    0
  );
  const validLines = lines.filter((l) => l.productId && l.quantity > 0);

  const handleSubmit = () => {
    const errs: Record<string, string> = {};
    if (!supplier.trim()) errs.supplier = 'กรุณาระบุ supplier';
    if (!date) errs.date = 'กรุณาระบุวันที่';
    if (validLines.length === 0) errs.lines = 'กรุณาเพิ่มรายการสินค้าอย่างน้อย 1 รายการ';
    lines.forEach((l, i) => {
      if (l.productId && l.quantity <= 0) {
        errs[`qty_${l.id}`] = 'จำนวนต้องมากกว่า 0';
      }
      if (l.productId && l.unitPrice < 0) {
        errs[`price_${l.id}`] = 'ราคาต้องไม่ติดลบ';
      }
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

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
      type: 'RECEIVE',
      date: new Date(date).getTime(),
      supplier,
      note: note || undefined,
      lines: txnLines,
    });

    toast({
      tone: 'success',
      title: `รับสินค้าสำเร็จ (${txn.refNo})`,
      description: `เพิ่ม ${txnLines.length} รายการ มูลค่ารวม ${formatCurrency(txn.totalValue)}`,
    });
    router.push('/transactions');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowDownToLine size={18} className="text-teal-600" />
            ข้อมูลใบรับสินค้า
          </CardTitle>
        </CardHeader>
        <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Supplier" required error={errors.supplier}>
            <Input
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="เช่น TechSource Co., Ltd."
            />
          </Field>
          <Field label="วันที่รับ" required error={errors.date}>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="หมายเหตุ" hint="optional">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น เลข PO, batch ฯลฯ"
            />
          </Field>
        </CardBody>
      </Card>

      {/* Line items */}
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
            <div className="col-span-2 text-right">Quantity</div>
            <div className="col-span-2 text-right">Unit Price</div>
            <div className="col-span-2 text-right">Subtotal</div>
            <div className="col-span-1" />
          </div>
          {lines.map((line) => {
            const product = products.find((p) => p.id === line.productId);
            const subtotal = (line.quantity || 0) * (line.unitPrice || 0);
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
                      หน่วย: {product.unit} · {product.category}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(line.id, { quantity: Number(e.target.value) })
                    }
                    className="text-right tabular"
                  />
                  {errors[`qty_${line.id}`] && (
                    <div className="text-[10px] text-rose-600 mt-1">
                      {errors[`qty_${line.id}`]}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) =>
                      updateLine(line.id, { unitPrice: Number(e.target.value) })
                    }
                    className="text-right tabular"
                  />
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

      {/* Summary + submit */}
      <Card>
        <CardBody className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-ink-500 uppercase tracking-wider">รายการที่จะรับ</div>
              <div className="font-display text-2xl font-semibold tabular">
                {formatNumber(validLines.length)}
                <span className="text-sm font-sans font-normal text-ink-500 ml-1">SKU</span>
              </div>
            </div>
            <div className="h-10 w-px bg-ink-200" />
            <div>
              <div className="text-xs text-ink-500 uppercase tracking-wider">จำนวนรวม</div>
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
            <Button onClick={handleSubmit} size="lg">
              <ArrowDownToLine size={16} />
              บันทึกรับสินค้า
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
