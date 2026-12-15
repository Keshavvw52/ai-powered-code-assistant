import { forwardRef, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

export const BRAND = 'AI Code Assistant';

// ── Logo ────────────────────────────────────────────────────────────────────
export function LogoMark({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-6 w-6 shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="7" fill={dark ? '#ECEAE4' : '#16150F'} />
      <path d="M12.5 10 7 16l5.5 6" fill="none" stroke={dark ? '#0D0D0C' : '#F4F1EA'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 10 25 16l-5.5 6" fill="none" stroke={dark ? '#0D0D0C' : '#F4F1EA'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity=".45" />
      <circle cx="16" cy="16" r="2.2" fill="#E8590C" />
    </svg>
  );
}

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark dark={dark} />
      <span className={cn('text-[15px] font-semibold tracking-tightish', dark ? 'text-app-text' : 'text-ink')}>{BRAND}</span>
    </span>
  );
}

// ── Buttons ─────────────────────────────────────────────────────────────────
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const variantClass: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover border border-accent hover:border-accent-hover',
  secondary: 'bg-app-raised text-app-text border border-app-line hover:bg-app-hover hover:border-app-strong',
  ghost: 'text-app-muted hover:text-app-text hover:bg-app-hover border border-transparent',
  danger: 'text-sev-error border border-app-line hover:bg-sev-error/10 hover:border-sev-error/40',
};

const sizeClass: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-xs gap-1.5',
  md: 'h-8 px-3 text-[13px] gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
});

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-md text-app-muted transition-colors hover:bg-app-hover hover:text-app-text disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

// ── Small bits ──────────────────────────────────────────────────────────────
export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn('h-3.5 w-3.5 animate-spin', className)} aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn('inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-app-line bg-app-bg px-1 font-mono text-[10px] text-app-muted', className)}>
      {children}
    </kbd>
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn('relative', className)}>
      <select
        className="h-8 w-full appearance-none rounded-md border border-app-line bg-app-bg pl-2.5 pr-7 text-[13px] text-app-text transition-colors hover:border-app-strong focus:border-app-strong focus:outline-none"
        {...rest}
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-app-faint" />
    </div>
  );
}

export function Segmented<T extends string>({
  value, options, onChange, className,
}: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cn('flex rounded-md border border-app-line bg-app-bg p-0.5', className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-7 flex-1 rounded-[5px] px-2 text-xs font-medium transition-colors',
            value === o.value ? 'bg-app-hover text-app-text shadow-[inset_0_0_0_1px_#34332F]' : 'text-app-muted hover:text-app-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function LangDot({ color, className }: { color: string; className?: string }) {
  return <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', className)} style={{ background: color }} />;
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
      {icon && <div className="mb-3 text-app-faint">{icon}</div>}
      <div className="text-[13px] font-medium text-app-text">{title}</div>
      {children && <div className="mt-1 max-w-[260px] text-xs leading-relaxed text-app-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mb-2 text-2xs font-medium text-app-faint', className)}>{children}</div>;
}
