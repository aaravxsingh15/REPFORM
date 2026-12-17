import { type ButtonHTMLAttributes, type ReactNode, useCallback, useEffect, useRef } from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useBackHandler } from '../hooks';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({ variant = 'secondary', className = '', size = 'md', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const v = {
    primary: 'bg-accent text-accent-ink font-semibold hover:brightness-105',
    secondary: 'bg-elevated text-text border border-line hover:border-muted/50',
    ghost: 'text-text hover:bg-elevated',
    danger: 'bg-danger/10 text-danger border border-danger/30 hover:bg-danger/15',
  }[variant];
  const s = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-[15px]', lg: 'h-14 px-5 text-base' }[size];
  return <button type="button" {...p} className={`inline-flex items-center justify-center gap-2 rounded-xl transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none select-none ${s} ${v} ${className}`} />;
}

export function IconButton({ label, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} {...p} className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text hover:bg-elevated active:scale-95 transition disabled:opacity-40 ${className}`} />;
}

export function Card({ children, className = '', ...p }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={`rounded-[var(--radius-card)] border border-line bg-surface ${className}`}>{children}</div>;
}

export function Header({ title, back, right, sub }: { title: ReactNode; back?: boolean | string; right?: ReactNode; sub?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="safe-top sticky top-0 z-20 bg-bg/90 backdrop-blur border-b border-line/60">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-2">
        {back && <IconButton label="Back" onClick={() => (typeof back === 'string' ? nav(back) : history.length > 1 ? nav(-1) : nav('/'))}><ChevronLeft size={24} /></IconButton>}
        <div className={`min-w-0 flex-1 ${back ? '' : 'pl-2'}`}>
          <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
          {sub && <div className="truncate text-xs text-muted -mt-0.5">{sub}</div>}
        </div>
        <div className="flex items-center gap-1">{right}</div>
      </div>
    </header>
  );
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`mx-auto w-full max-w-3xl px-4 pt-4 pb-nav ${className}`}>{children}</main>;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line px-6 py-8 text-center">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <div className="font-semibold">{title}</div>
      {body && <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, footer, full }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; full?: boolean }) {
  const close = useCallback(() => onClose(), [onClose]);
  useBackHandler(open, close);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open, close]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60" onClick={close} />
      <div ref={ref} tabIndex={-1} className={`relative flex w-full max-w-lg flex-col rounded-t-3xl border border-line bg-surface sm:rounded-3xl outline-none ${full ? 'h-[92dvh]' : 'max-h-[88dvh]'}`}>
        <div className="flex items-center gap-2 px-4 pt-3 pb-2">
          <div className="min-w-0 flex-1 text-base font-bold">{title}</div>
          <IconButton label="Close" onClick={close}><X size={20} /></IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, title, body, confirmLabel = 'Confirm', danger, onConfirm, onClose }: { open: boolean; title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title} footer={
      <div className="flex gap-2"><Button className="flex-1" onClick={onClose}>Cancel</Button><Button className="flex-1" variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></div>
    }>
      {body && <div className="text-sm text-muted">{body}</div>}
    </Sheet>
  );
}

export function Segmented<T extends string | number>({ value, onChange, options, className = '' }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string }) {
  return (
    <div role="radiogroup" className={`scroll-x flex gap-1 rounded-xl bg-elevated p-1 ${className}`}>
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-label={o.label} aria-checked={value === o.value} type="button" onClick={() => onChange(o.value)}
          className={`h-9 shrink-0 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition ${value === o.value ? 'bg-surface text-text shadow-sm' : 'text-muted'}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`h-9 shrink-0 whitespace-nowrap rounded-full border px-3 text-sm transition ${active ? 'border-accent bg-accent/15 text-text' : 'border-line text-muted hover:text-text'}`}>{children}</button>;
}

export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
      <div className="min-w-0 flex-1"><div className="text-[15px]">{label}</div>{desc && <div className="text-xs text-muted">{desc}</div>}</div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-accent' : 'bg-line'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${checked ? 'left-6' : 'left-1'}`} />
      </button>
    </label>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1 block text-sm text-muted">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>;
}

export const inputCls = 'h-11 w-full rounded-xl border border-line bg-elevated px-3 text-text placeholder:text-muted/70 outline-none focus:border-accent';

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-elevated px-3 py-2.5">
      <div className="truncate text-xs text-muted">{label}</div>
      <div className="tnum truncate text-lg font-bold">{value}</div>
      {sub && <div className="truncate text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function toast(msg: string) {
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.className = 'fixed left-1/2 top-4 z-[100] -translate-x-1/2 rounded-xl border border-line bg-elevated px-4 py-2 text-sm text-text shadow-lg';
  el.style.marginTop = 'env(safe-area-inset-top)';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
