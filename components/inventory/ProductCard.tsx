import Image from 'next/image';
import { Box } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StockBadge } from './StockBadge';
import { formatCurrency, formatNumber } from '@/lib/utils';
import type { StockSummary } from '@/lib/types';

export function ProductCard({ stock }: { stock: StockSummary }) {
  const { product, onHand, status } = stock;
  return (
    <Card className="overflow-hidden group hover:shadow-pop hover:-translate-y-0.5 transition-all duration-200">
      <div className="aspect-[4/3] bg-ink-100 relative overflow-hidden">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 768px) 50vw, 25vw"
        />
        <div className="absolute top-2 left-2">
          <StockBadge status={status} />
        </div>
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-mono text-ink-700 tabular">
          {product.sku}
        </div>
      </div>
      <div className="p-4">
        <div className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
          {product.category}
        </div>
        <h4 className="mt-1 font-medium text-ink-900 text-sm leading-snug line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h4>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-500">
              On hand
            </div>
            <div className="font-display text-xl font-semibold text-ink-900 leading-none mt-0.5 tabular">
              {formatNumber(onHand)}
              <span className="text-xs font-sans font-normal text-ink-500 ml-1">
                {product.unit}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-ink-500">
              Unit price
            </div>
            <div className="text-sm font-medium text-ink-700 tabular">
              {formatCurrency(product.unitPrice)}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-[4/3] bg-ink-100 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-16 bg-ink-100 rounded animate-pulse" />
        <div className="h-4 w-3/4 bg-ink-100 rounded animate-pulse" />
        <div className="h-8 w-1/2 bg-ink-100 rounded animate-pulse" />
      </div>
    </Card>
  );
}

export function ProductCardEmpty() {
  return (
    <div className="aspect-[4/3] flex items-center justify-center bg-ink-100 rounded-2xl">
      <Box size={24} className="text-ink-400" />
    </div>
  );
}
