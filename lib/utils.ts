import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('th-TH').format(value);
}

export function formatDate(ts: number): string {
  return format(new Date(ts), 'dd MMM yyyy');
}

export function formatDateTime(ts: number): string {
  return format(new Date(ts), 'dd MMM yyyy, HH:mm');
}

export function formatRelative(ts: number): string {
  return formatDistanceToNow(new Date(ts), { addSuffix: true });
}

export function generateId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function generateRefNo(type: 'RECEIVE' | 'ISSUE', seq: number): string {
  const prefix = type === 'RECEIVE' ? 'RCV' : 'ISS';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${seq.toString().padStart(4, '0')}`;
}
