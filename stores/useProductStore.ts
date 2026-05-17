'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@/lib/types';
import { SEED_PRODUCTS } from '@/lib/mock-data';
import { generateId } from '@/lib/utils';

interface ProductState {
  products: Product[];
  hydrated: boolean;
  setHydrated: () => void;
  addProduct: (data: Omit<Product, 'id' | 'createdAt'>) => Product;
  updateProduct: (id: string, data: Partial<Omit<Product, 'id'>>) => void;
  deleteProduct: (id: string) => void;
  getById: (id: string) => Product | undefined;
  resetSeed: () => void;
}

export const useProductStore = create<ProductState>()(
  persist(
    (set, get) => ({
      products: SEED_PRODUCTS,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      addProduct: (data) => {
        const product: Product = {
          ...data,
          id: `p_${generateId()}`,
          createdAt: Date.now(),
        };
        set((state) => ({ products: [product, ...state.products] }));
        return product;
      },
      updateProduct: (id, data) => {
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, ...data } : p
          ),
        }));
      },
      deleteProduct: (id) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        }));
      },
      getById: (id) => get().products.find((p) => p.id === id),
      resetSeed: () => set({ products: SEED_PRODUCTS }),
    }),
    {
      name: 'wms-products',
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);
