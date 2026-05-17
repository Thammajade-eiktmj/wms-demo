'use client';

import { useEffect, useState } from 'react';

/**
 * Returns true once the component has mounted on the client.
 * Use to gate Zustand-persisted state to avoid SSR/CSR mismatch.
 */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
