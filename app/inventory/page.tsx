'use client';

import { useMemo, useState } from 'react';
import { Search, LayoutGrid, List, Package } from 'lucide-react';
import { useProductStore } from '@/stores/useProductStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useHydrated } from '@/lib/use-hydrated';
import { ProductCard, ProductCardSkeleton } from '@/components/inventory/ProductCard';
import { StockBadge } from '@/components/inventory/StockBadge';
import { Select } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatNumber, cn } from '@/lib/utils';
import type { Category } from '@/lib/types';

const CATEGORIES: ('All' | Category)[] = [
  'All',
  'Electronics',
  'Apparel',
  'Grocery',
  'Home',
  'Beauty',
  'Sports',
];

type SortKey = 'name' | 'onHand-asc' | 'onHand-desc' | 'value-desc';
type View = 'grid' | 'table';

export default function InventoryPage() {
  const hydrated = useHydrated();
  const products = useProductStore((s) => s.products);
  const computeStock = useTransactionStore((s) => s.computeStock);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | Category>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('All');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [view, setView] = useState<View>('grid');

  const stocks = useMemo(() => {
    if (!hydrated) return [];
    return computeStock(products);
  }, [hydrated, products, computeStock]);

  const filtered = useMemo(() => {
    let list = stocks;
    if (category !== 'All') list = list.filter((s) => s.product.category === category);
    if (statusFilter !== 'All') list = list.filter((s) => s.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.product.name.toLowerCase().includes(q) ||
          s.product.sku.toLowerCase().includes(q)
      );
    }
    const sorted = [...list];
    switch (sortKey) {
      case 'name':
        sorted.sort((a, b) => a.product.name.localeCompare(b.product.name));
        break;
      case 'onHand-asc':
        sorted.sort((a, b) => a.onHand - b.onHand);
        break;
      case 'onHand-desc':
        sorted.sort((a, b) => b.onHand - a.onHand);
        break;
      case 'value-desc':
        sorted.sort((a, b) => b.value - a.value);
        break;
    }
    return sorted;
  }, [stocks, search, category, statusFilter, sortKey]);

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              type="search"
              placeholder="ค้นหาด้วย SKU หรือชื่อสินค้า"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full pl-9 pr-3 bg-white border border-ink-200 rounded-lg text-sm placeholder:text-ink-400 focus:outline-none focus:border-coral-400 focus:ring-2 focus:ring-coral-200 transition"
            />
          </div>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | 'All')}
            className="w-40"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'ทุกหมวด' : c}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="w-44"
          >
            <option value="All">ทุกสถานะ</option>
            <option value="IN_STOCK">In stock</option>
            <option value="LOW_STOCK">Low stock</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
          </Select>
          <Select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="w-52"
          >
            <option value="name">เรียงตาม: ชื่อ A-Z</option>
            <option value="onHand-desc">คงเหลือ: มาก → น้อย</option>
            <option value="onHand-asc">คงเหลือ: น้อย → มาก</option>
            <option value="value-desc">มูลค่า: มาก → น้อย</option>
          </Select>
          <div className="ml-auto flex items-center gap-1 bg-ink-100 rounded-lg p-1">
            <button
              onClick={() => setView('grid')}
              className={cn(
                'h-7 w-7 rounded flex items-center justify-center transition',
                view === 'grid' ? 'bg-white shadow-sm text-ink-900' : 'text-ink-500 hover:text-ink-700'
              )}
              aria-label="Grid view"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              onClick={() => setView('table')}
              className={cn(
                'h-7 w-7 rounded flex items-center justify-center transition',
                view === 'table' ? 'bg-white shadow-sm text-ink-900' : 'text-ink-500 hover:text-ink-700'
              )}
              aria-label="Table view"
            >
              <List size={14} />
            </button>
          </div>
        </div>
      </Card>

      {/* Summary stats strip */}
      {hydrated && (
        <div className="flex items-center gap-4 text-sm text-ink-600">
          <span>
            แสดง <span className="font-semibold text-ink-900 tabular">{formatNumber(filtered.length)}</span> จาก{' '}
            <span className="font-semibold text-ink-900 tabular">{formatNumber(stocks.length)}</span> SKU
          </span>
          <span className="text-ink-300">•</span>
          <span>
            มูลค่ารวม{' '}
            <span className="font-semibold text-ink-900 tabular">
              {formatCurrency(filtered.reduce((sum, s) => sum + s.value, 0))}
            </span>
          </span>
        </div>
      )}

      {/* Grid or Table */}
      {!hydrated ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Package}
            title="ไม่พบสินค้าที่ตรงกับเงื่อนไข"
            description="ลองปรับ filter หรือล้างคำค้น"
          />
        </Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((stock) => (
            <ProductCard key={stock.productId} stock={stock} />
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 border-b border-ink-200">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">SKU</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Product</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">On Hand</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Unit Price</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider text-right">Value</th>
                  <th className="px-4 py-3 font-medium text-ink-600 text-xs uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((s) => (
                  <tr key={s.productId} className="hover:bg-ink-50/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-ink-700">{s.product.sku}</td>
                    <td className="px-4 py-3 font-medium text-ink-900">{s.product.name}</td>
                    <td className="px-4 py-3 text-ink-600">{s.product.category}</td>
                    <td className="px-4 py-3 text-right tabular font-medium text-ink-900">
                      {formatNumber(s.onHand)} <span className="text-ink-500 text-xs">{s.product.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular text-ink-700">
                      {formatCurrency(s.product.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular font-medium text-ink-900">
                      {formatCurrency(s.value)}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
