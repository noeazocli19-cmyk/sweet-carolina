import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/lib/format';

type Variant = 'primary' | 'outline' | 'gold' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';
interface CommonProps {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
  className?: string;
  fullWidth?: boolean;
}
const cls = (variant: Variant = 'primary', size: Size = 'md', fullWidth = false, className?: string) =>
  cn('btn', variant === 'primary' && 'btn-primary', variant === 'outline' && 'btn-outline', variant === 'gold' && 'btn-gold', variant === 'ghost' && 'btn-ghost', variant === 'dark' && 'btn-dark', size === 'sm' && 'btn-sm', size === 'lg' && 'btn-lg', fullWidth && 'w-full', className);

export function Button({ variant, size, loading, fullWidth, className, children, disabled, ...rest }: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cls(variant, size, fullWidth, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, fullWidth, className, children, ...rest }: CommonProps & Omit<LinkProps, 'className' | 'children'>) {
  return (
    <Link className={cls(variant, size, fullWidth, className)} {...rest}>
      {children}
    </Link>
  );
}
