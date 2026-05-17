'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  Boxes,
  Wallet,
  AlertTriangle,
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useProductStore } from '@/stores/useProductStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useHydrated } from '@/lib/use-hydrated';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { MovementChart } from '@/components/dashboard/MovementChart';
import { StockBadge } from '@/components/inventory/StockBadge';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';

const DAY = 86_400_000;

export default function DashboardPage() {
  const hydrated = useHydrated();
  const products = useProductStore((s) => s.products);
  const transactions = useTransactionStore((s) => s.transactions);
  const computeStock = useTransactionStore((s) => s.computeStock);

  const data = useMemo(() => {
    if (!hydrated) return null;

    const stocks = computeStock(products);
    const totalSku = stocks.length;
    const totalValue = stocks.reduce((sum, s) => sum + s.value, 0);
    const lowStock = stocks.filter((s) => s.status === 'LOW_STOCK' || s.status === 'OUT_OF_STOCK');
    const lowStockCount = lowStock.length;

    // Today's transactions
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayTxns = transactions.filter((t) => t.date >= todayStart.getTime());

    // Last 30 days movement per product
    const cutoff = Date.now() - 30 * DAY;
    const moveByProduct = new Map<string, number>();
    for (const t of transactions) {
      if (t.date < cutoff) continue;
      for (const l of t.lines) {
        moveByProduct.set(
          l.productId,
          (moveByProduct.get(l.productId) ?? 0) + l.quantity
        );
      }
    }
    const topMovers = [...moveByProduct.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([productId, qty]) => {
        const stock = stocks.find((s) => s.productId === productId);
        return { stock, qty };
      })
      .filter((x): x is { stock: NonNullable<typeof x.stock>; qty: number } => !!x.stock);

    const maxMove = topMovers[0]?.qty ?? 1;

    // Recent transactions (5 latest)
    const recent = [...transactions].sort((a, b) => b.date - a.date).slice(0, 5);

    return {
      totalSku,
      totalValue,
      lowStockCount,
      todayTxnsCount: todayTxns.length,
      lowStock: lowStock.slice(0, 5),
      topMovers,
      maxMove,
      recent,
    };
  }, [hydrated, products, transactions, computeStock]);

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total SKU"
          value={hydrated ? formatNumber(data!.totalSku) : '—'}
          icon={Boxes}
          accent="ink"
          delta={hydrated ? { value: 'รายการสินค้าที่ active', tone: 'neutral' } : undefined}
        />
        <KpiCard
          label="Stock Value"
          value={hydrated ? formatCurrency(data!.totalValue) : '—'}
          icon={Wallet}
          accent="teal"
          delta={hydrated ? { value: 'มูลค่าคงคลังรวม', tone: 'neutral' } : undefined}
        />
        <KpiCard
          label="Low Stock Alert"
          value={hydrated ? formatNumber(data!.lowStockCount) : '—'}
          icon={AlertTriangle}
          accent="amber"
          delta={hydrated && data!.lowStockCount > 0
            ? { value: 'ต้องเติม stock ด่วน', tone: 'down' }
            : { value: 'stock อยู่ในระดับปลอดภัย', tone: 'up' }}
        />
        <KpiCard
          label="Today's Activity"
          value={hydrated ? formatNumber(data!.todayTxnsCount) : '—'}
          icon={Activity}
          accent="coral"
          delta={hydrated ? { value: 'รายการรับ-เบิกวันนี้', tone: 'neutral' } : undefined}
        />
      </div>

      {/* Chart + Top movers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Stock Movement (7 วันล่าสุด)</CardTitle>
              <p className="text-xs text-ink-500 mt-0.5">เปรียบเทียบจำนวน units รับเข้า vs เบิกออก</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-teal-700" />
                <span className="text-ink-600">Received</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-coral-500" />
                <span className="text-ink-600">Issued</span>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            {hydrated ? (
              <MovementChart transactions={transactions} />
            ) : (
              <div className="h-[280px] animate-pulse bg-ink-50 rounded-lg" />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp size={16} className="text-teal-700" />
              Top Movers
            </CardTitle>
            <span className="text-[10px] uppercase tracking-wider text-ink-500 font-medium">30 days</span>
          </CardHeader>
          <CardBody className="space-y-3">
            {!hydrated && (
              <div className="space-y-3">
                {[1,2,3,4,5].map((i) => (
                  <div key={i} className="h-12 bg-ink-50 rounded-lg animate-pulse" />
                ))}
              </div>
            )}
            {hydrated && data!.topMovers.length === 0 && (
              <div className="text-xs text-ink-500 py-6 text-center">ยังไม่มีข้อมูลการเคลื่อนไหว</div>
            )}
            {hydrated && data!.topMovers.map(({ stock, qty }, i) => (
              <div key={stock.productId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display text-xs font-semibold text-ink-400 tabular w-4">
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-ink-900 truncate">
                      {stock.product.name}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-ink-700 tabular shrink-0">
                    {formatNumber(qty)} {stock.product.unit}
                  </span>
                </div>
                <div className="ml-6 h-1.5 bg-ink-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-coral-400 to-coral-600 rounded-full transition-all"
                    style={{ width: `${(qty / data!.maxMove) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Low stock + Recent transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-600" />
              Low Stock Watchlist
            </CardTitle>
            <Link
              href="/inventory"
              className="text-xs text-coral-600 hover:text-coral-700 font-medium inline-flex items-center gap-1"
            >
              ดูทั้งหมด
              <ArrowRight size={11} />
            </Link>
          </CardHeader>
          <CardBody className="p-0">
            {!hydrated && (
              <div className="p-5 space-y-3">
                {[1,2,3].map((i) => (
                  <div key={i} className="h-12 bg-ink-50 rounded-lg animate-pulse" />
                ))}
              </div>
            )}
            {hydrated && data!.lowStock.length === 0 && (
              <div className="px-5 py-8 text-center">
                <div className="text-sm text-ink-600">
                  ทุก SKU มี stock เพียงพอ
                </div>
              </div>
            )}
            {hydrated && data!.lowStock.length > 0 && (
              <ul className="divide-y divide-ink-100">
                {data!.lowStock.map((s) => (
                  <li key={s.productId} className="px-5 py-3 flex items-center justify-between hover:bg-ink-50/50 transition">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink-900 truncate">{s.product.name}</div>
                      <div className="text-xs text-ink-500 font-mono mt-0.5">{s.product.sku}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-semibold text-ink-900 tabular">
                          {formatNumber(s.onHand)}
                          <span className="text-xs font-normal text-ink-500 ml-0.5">/ {s.product.reorderPoint}</span>
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-ink-500">on hand</div>
                      </div>
                      <StockBadge status={s.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Link
              href="/transactions"
              className="text-xs text-coral-600 hover:text-coral-700 font-medium inline-flex items-center gap-1"
            >
              ดูทั้งหมด
              <ArrowRight size={11} />
            </Link>
          </CardHeader>
          <CardBody className="p-0">
            {!hydrated && (
              <div className="p-5 space-y-3">
                {[1,2,3].map((i) => (
                  <div key={i} className="h-12 bg-ink-50 rounded-lg animate-pulse" />
                ))}
              </div>
            )}
            {hydrated && data!.recent.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-ink-500">
                ยังไม่มี transaction
              </div>
            )}
            {hydrated && data!.recent.length > 0 && (
              <ul className="divide-y divide-ink-100">
                {data!.recent.map((t) => (
                  <li key={t.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-ink-50/50 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        t.type === 'RECEIVE' ? 'bg-teal-50 text-teal-700' : 'bg-coral-50 text-coral-600'
                      }`}>
                        {t.type === 'RECEIVE' ? (
                          <ArrowDownToLine size={14} />
                        ) : (
                          <ArrowUpFromLine size={14} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-ink-900 truncate">
                          {t.type === 'RECEIVE' ? t.supplier : `${t.requester}`}
                        </div>
                        <div className="text-xs text-ink-500 font-mono mt-0.5">
                          {t.refNo} · {formatDate(t.date)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-ink-900 tabular">
                        {formatCurrency(t.totalValue)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-ink-500">
                        {t.lines.length} SKU
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
