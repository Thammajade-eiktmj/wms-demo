// Domain types - single source of truth for the entire app

export type Category =
  | 'Electronics'
  | 'Apparel'
  | 'Grocery'
  | 'Home'
  | 'Beauty'
  | 'Sports';

export type Unit = 'pcs' | 'box' | 'pack' | 'kg' | 'l';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: Category;
  unit: Unit;
  unitPrice: number;
  imageUrl: string;
  reorderPoint: number; // จุดที่ถือว่า low stock
  description?: string;
  createdAt: number;
}

export type TransactionType = 'RECEIVE' | 'ISSUE';

export interface TransactionLine {
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number; // snapshot ของราคาตอนทำรายการ
}

export interface Transaction {
  id: string;
  refNo: string; // เลขที่เอกสาร เช่น RCV-2026-0001
  type: TransactionType;
  date: number; // unix ms
  // For RECEIVE
  supplier?: string;
  // For ISSUE
  requester?: string;
  department?: string;
  // Common
  reason?: string;
  note?: string;
  lines: TransactionLine[];
  totalValue: number;
  createdAt: number;
}

// Computed stock per product
export interface StockSummary {
  productId: string;
  product: Product;
  onHand: number;
  totalReceived: number;
  totalIssued: number;
  value: number; // onHand * unitPrice
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}
