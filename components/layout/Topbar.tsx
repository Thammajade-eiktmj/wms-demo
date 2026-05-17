'use client';

import { usePathname } from 'next/navigation';
import { Search, Bell } from 'lucide-react';

const titles: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'ภาพรวมการเคลื่อนไหวคลัง' },
  '/inventory': { title: 'Inventory', subtitle: 'สินค้าคงคลัง ณ ปัจจุบัน' },
  '/receive': { title: 'Receive Goods', subtitle: 'บันทึกรับสินค้าเข้าคลัง' },
  '/issue': { title: 'Issue Goods', subtitle: 'บันทึกเบิกสินค้าออกจากคลัง' },
  '/transactions': { title: 'Transactions', subtitle: 'ประวัติการรับ-เบิกทั้งหมด' },
  '/products': { title: 'Products', subtitle: 'จัดการ master data ของสินค้า' },
};

export function Topbar() {
  const pathname = usePathname();
  const meta =
    titles[pathname] ??
    Object.entries(titles).find(([k]) => pathname.startsWith(k))?.[1] ??
    { title: '', subtitle: '' };

  return (
    <header className="sticky top-0 z-30 bg-ink-50/80 backdrop-blur-md border-b border-ink-200/60">
      <div className="flex items-center justify-between px-8 py-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900 tracking-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-ink-600 mt-0.5">{meta.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative hidden md:block">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              type="search"
              placeholder="ค้นหา SKU, ชื่อสินค้า, เลขที่เอกสาร..."
              className="h-9 w-72 pl-9 pr-3 bg-white border border-ink-200 rounded-lg text-sm placeholder:text-ink-400 focus:outline-none focus:border-coral-400 focus:ring-2 focus:ring-coral-200 transition"
            />
          </div>
          <button className="relative h-9 w-9 rounded-lg border border-ink-200 bg-white flex items-center justify-center hover:bg-ink-50 transition">
            <Bell size={15} className="text-ink-600" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-coral-500 rounded-full" />
          </button>
        </div>
      </div>
    </header>
  );
}
