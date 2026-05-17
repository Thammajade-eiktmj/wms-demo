import { Badge } from '@/components/ui/Badge';
import type { StockSummary } from '@/lib/types';

export function StockBadge({ status }: { status: StockSummary['status'] }) {
  if (status === 'OUT_OF_STOCK') {
    return <Badge tone="danger">Out of stock</Badge>;
  }
  if (status === 'LOW_STOCK') {
    return <Badge tone="warning">Low stock</Badge>;
  }
  return <Badge tone="success">In stock</Badge>;
}
