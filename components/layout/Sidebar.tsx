'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  ScrollText,
  Boxes,
  Warehouse,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/inventory', label: 'Inventory', icon: Boxes, badge: 'แสดงสินค้าคงคลัง' },
      { href: '/receive', label: 'Receive', icon: ArrowDownToLine, badge: 'รับสินค้าเข้า' },
      { href: '/issue', label: 'Issue', icon: ArrowUpFromLine, badge: 'เบิกสินค้าออก' },
      { href: '/transactions', label: 'Transactions', icon: ScrollText, badge: 'ประวัติรับ/เบิก' },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { href: '/products', label: 'Products', icon: Package, badge: 'จัดการสินค้า' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 border-r border-ink-200 bg-white flex flex-col h-screen sticky top-0">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-ink-100">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-ink-900 flex items-center justify-center">
            <Warehouse size={18} className="text-coral-400" />
          </div>
          <div>
            <div className="font-display text-base font-semibold text-ink-900 leading-tight">
              Stockwell
            </div>
            <div className="text-[10px] uppercase tracking-wider text-ink-500 font-medium">
              Warehouse OS
            </div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(item.href));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all',
                        active
                          ? 'bg-ink-900 text-white font-medium shadow-sm'
                          : 'text-ink-700 hover:bg-ink-100'
                      )}
                    >
                      <Icon
                        size={16}
                        className={cn(active ? 'text-coral-400' : 'text-ink-500 group-hover:text-ink-700')}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User card */}
      <div className="border-t border-ink-100 p-3">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-ink-50 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-coral-400 to-coral-600 flex items-center justify-center text-white text-xs font-semibold">
            NW
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-ink-900 truncate">Nathawat W.</div>
            <div className="text-xs text-ink-500 truncate">Warehouse Manager</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
