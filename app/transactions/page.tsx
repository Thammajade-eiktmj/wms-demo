'use client';

import { useMemo, useState, Fragment } from 'react';
import Link from 'next/link';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  ChevronRight,
  ScrollText,
  Plus,
  Download,
} from 'lucide-react';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useHydrated } from '@/lib/use-hydrated';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency, formatDate, formatNumber, cn } from '@/lib/utils';
import type { TransactionType } from '@/lib/types';

export default function TransactionsPage() {
  const hydrated = useHydrated();
  const transactions = useTransactionStore((s) => s.transactions);

  const [typeFilter, setTypeFilter] = useState<'All' | TransactionType>('All');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = useMemo(() => {
    let list = transactions;
    if (typeFilter !== 'All') list = list.filter((t) => t.type === typeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.refNo.toLowerCase().includes(q) ||
          (t.supplier && t.supplier.toLowerCase().includes(q)) ||
          (t.requester && t.requester.toLowerCase().includes(q)) ||
          t.lines.some(
            (l) =>
              l.productName.toLowerCase().includes(q) ||
              l.productSku.toLowerCase().includes(q)
          )
      );
    }
    return list.sort((a, b) => b.date - a.date);
  }, [transactions, typeFilter, search]);

  const exportCsv = () => {
    const rows: string[][] = [
      ['Ref No', 'Type', 'Date', 'Party', 'SKU', 'Product', 'Quantity', 'Unit Price', 'Subtotal'],
    ];
    for (const t of filtered) {
      for (const l of t.lines) {
        rows.push([
          t.refNo,
          t.type,
          new Date(t.date).toISOString().slice(0, 10),
          t.type === 'RECEIVE' ? t.supplier ?? '' : t.requester ?? '',
          l.productSku,
          l.productName,
          String(l.quantity),
          String(l.unitPrice),
          String(l.quantity * l.unitPrice),
        ]);
      }
    }
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="ค้นหาเลขที่เอกสาร, supplier, ผู้เบิก, สินค้า..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[240px] h-10 px-3 bg-white border border-ink-200 rounded-lg text-sm placeholder:text-ink-400 focus:outline-none focus:border-coral-400 focus:ring-2 focus:ring-coral-200 transition"
          />
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="w-44"
          >
            <option value="All">ทุกประเภท</option>
            <option value="RECEIVE">รับเข้า (Receive)</option>
            <option value="ISSUE">เบิกออก (Issue)</option>
          </Select>
          <Button variant="outline" size="md" onClick={exportCsv}>
            <Download size={14} />
            Export CSV
          </Button>
          <div className="ml-auto flex gap-2">
            <Link href="/receive">
              <Button variant="outline" size="md">
                <Plus size={14} />
                รับเข้า
              </Button>
            </Link>
            <Link href="/issue">
              <Button size="md">
                <Plus size={14} />
                เบิกออก
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {hydrated && filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={ScrollText}
            title="ไม่มีรายการ"
            description="ยังไม่มี transaction ที่ตรงกับเงื่อนไข ลองล้าง filter หรือสร้างรายการใหม่"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>
              ทั้งหมด {hydrated ? formatNumber(filtered.length) : '...'} รายการ
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 border-b border-ink-200">
                <tr className="text-left">
                  <th className="w-8 px-2 py-3" />
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Ref No</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Party</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Items</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((t) => {
                  const isExpanded = expanded.has(t.id);
                  const totalQty = t.lines.reduce((s, l) => s + l.quantity, 0);
                  return (
                    <Fragment key={t.id}>
                      <tr
                        className="hover:bg-ink-50/50 cursor-pointer transition-colors"
                        onClick={() => toggle(t.id)}
                      >
                        <td className="w-8 px-2 py-3 text-center text-ink-400">
                          {isExpanded ? (
                            <ChevronDown size={14} />
                          ) : (
                            <ChevronRight size={14} />
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {t.type === 'RECEIVE' ? (
                            <Badge tone="success">
                              <ArrowDownToLine size={11} />
                              Receive
                            </Badge>
                          ) : (
                            <Badge tone="coral">
                              <ArrowUpFromLine size={11} />
                              Issue
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-ink-700">{t.refNo}</td>
                        <td className="px-4 py-3 text-ink-700">{formatDate(t.date)}</td>
                        <td className="px-4 py-3 text-ink-900">
                          {t.type === 'RECEIVE' ? (
                            <span>{t.supplier}</span>
                          ) : (
                            <span>
                              {t.requester}
                              <span className="text-ink-500 text-xs ml-1">· {t.department}</span>
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular text-ink-700">
                          {t.lines.length} SKU · {formatNumber(totalQty)} units
                        </td>
                        <td className="px-4 py-3 text-right tabular font-medium text-ink-900">
                          {formatCurrency(t.totalValue)}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-ink-50/40">
                          <td colSpan={7} className="px-4 py-4">
                            <div className="ml-6 space-y-3">
                              {(t.reason || t.note) && (
                                <div className="text-xs text-ink-600">
                                  {t.reason && <><strong className="text-ink-700">เหตุผล:</strong> {t.reason}</>}
                                  {t.reason && t.note && <span className="mx-2 text-ink-300">·</span>}
                                  {t.note && <><strong className="text-ink-700">หมายเหตุ:</strong> {t.note}</>}
                                </div>
                              )}
                              <div className="overflow-hidden rounded-lg border border-ink-200 bg-white">
                                <table className="w-full text-xs">
                                  <thead className="bg-ink-50">
                                    <tr className="text-left">
                                      <th className="px-3 py-2 font-medium text-ink-600 uppercase tracking-wider">SKU</th>
                                      <th className="px-3 py-2 font-medium text-ink-600 uppercase tracking-wider">Product</th>
                                      <th className="px-3 py-2 font-medium text-ink-600 uppercase tracking-wider text-right">Qty</th>
                                      <th className="px-3 py-2 font-medium text-ink-600 uppercase tracking-wider text-right">Unit Price</th>
                                      <th className="px-3 py-2 font-medium text-ink-600 uppercase tracking-wider text-right">Subtotal</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-ink-100">
                                    {t.lines.map((l, i) => (
                                      <tr key={i}>
                                        <td className="px-3 py-2 font-mono text-ink-700">{l.productSku}</td>
                                        <td className="px-3 py-2 text-ink-900">{l.productName}</td>
                                        <td className="px-3 py-2 text-right tabular">{formatNumber(l.quantity)}</td>
                                        <td className="px-3 py-2 text-right tabular text-ink-700">{formatCurrency(l.unitPrice)}</td>
                                        <td className="px-3 py-2 text-right tabular font-medium">{formatCurrency(l.quantity * l.unitPrice)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
