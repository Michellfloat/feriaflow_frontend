import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export function Card({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl border border-border bg-raised', className)} {...resto} />;
}