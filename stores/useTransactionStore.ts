'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Transaction,
  TransactionLine,
  TransactionType,
  StockSummary,
  Product,
} from '@/lib/types';
import { SEED_TRANSACTIONS } from '@/lib/mock-data';
import { generateId, generateRefNo } from '@/lib/utils';

interface CreateTransactionInput {
  type: TransactionType;
  date: number;
  supplier?: string;
  requester?: string;
  department?: string;
  reason?: string;
  note?: string;
  lines: TransactionLine[];
}

interface TransactionState {
  transactions: Transaction[];
  hydrated: boolean;
  setHydrated: () => void;
  addTransaction: (input: CreateTransactionInput) => Transaction;
  deleteTransaction: (id: string) => void;
  resetSeed: () => void;
  /** Compute current on-hand stock for each product */
  computeStock: (products: Product[]) => StockSummary[];
  /** Get on-hand quantity for a single product */
  getOnHand: (productId: string) => number;
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set, get) => ({
      transactions: SEED_TRANSACTIONS,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      addTransaction: (input) => {
        const txns = get().transactions;
        const seq =
          txns.filter((t) => t.type === input.type).length + 1;
        const totalValue = input.lines.reduce(
          (sum, l) => sum + l.quantity * l.unitPrice,
          0
        );
        const transaction: Transaction = {
          id: `t_${generateId()}`,
          refNo: generateRefNo(input.type, seq),
          type: input.type,
          date: input.date,
          supplier: input.supplier,
          requester: input.requester,
          department: input.department,
          reason: input.reason,
          note: input.note,
          lines: input.lines,
          totalValue,
          createdAt: Date.now(),
        };
        set((state) => ({
          transactions: [transaction, ...state.transactions],
        }));
        return transaction;
      },
      deleteTransaction: (id) => {
        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        }));
      },
      resetSeed: () => set({ transactions: SEED_TRANSACTIONS }),
      getOnHand: (productId) => {
        const txns = get().transactions;
        let onHand = 0;
        for (const t of txns) {
          for (const line of t.lines) {
            if (line.productId !== productId) continue;
            onHand += t.type === 'RECEIVE' ? line.quantity : -line.quantity;
          }
        }
        return onHand;
      },
      computeStock: (products) => {
        const txns = get().transactions;
        const byProduct = new Map<
          string,
          { received: number; issued: number }
        >();

        for (const t of txns) {
          for (const line of t.lines) {
            const cur =
              byProduct.get(line.productId) ?? { received: 0, issued: 0 };
            if (t.type === 'RECEIVE') cur.received += line.quantity;
            else cur.issued += line.quantity;
            byProduct.set(line.productId, cur);
          }
        }

        return products.map((p) => {
          const data = byProduct.get(p.id) ?? { received: 0, issued: 0 };
          const onHand = data.received - data.issued;
          let status: StockSummary['status'] = 'IN_STOCK';
          if (onHand <= 0) status = 'OUT_OF_STOCK';
          else if (onHand <= p.reorderPoint) status = 'LOW_STOCK';
          return {
            productId: p.id,
            product: p,
            onHand,
            totalReceived: data.received,
            totalIssued: data.issued,
            value: onHand * p.unitPrice,
            status,
          };
        });
      },
    }),
    {
      name: 'wms-transactions',
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);
