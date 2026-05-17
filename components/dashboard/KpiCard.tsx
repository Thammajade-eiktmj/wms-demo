import { type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  label: string;
  value: string;
  delta?: { value: string; tone: 'up' | 'down' | 'neutral' };
  icon: LucideIcon;
  accent?: 'coral' | 'teal' | 'amber' | 'ink';
}

const accents = {
  coral: 'bg-coral-50 text-coral-600',
  teal: 'bg-teal-50 text-teal-700',
  amber: 'bg-amber-50 text-amber-700',
  ink: 'bg-ink-100 text-ink-700',
};

const deltaTone = {
  up: 'text-teal-700',
  down: 'text-rose-600',
  neutral: 'text-ink-500',
};

export function KpiCard({ label, value, delta, icon: Icon, accent = 'ink' }: KpiCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-xs uppercase tracking-wider text-ink-500 font-medium">
            {label}
          </div>
          <div className="mt-1.5 font-display text-3xl font-semibold text-ink-900 tabular leading-none">
            {value}
          </div>
          {delta && (
            <div className={cn('mt-2 text-xs font-medium', deltaTone[delta.tone])}>
              {delta.value}
            </div>
          )}
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', accents[accent])}>
          <Icon size={18} />
        </div>
      </div>
    </Card>
  );
}
