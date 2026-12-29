import { type FormEvent, type ReactNode, type SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown, CloudOff, Loader2, Star } from 'lucide-react';
import type { BookingStatus, WorkshopAccountStatus } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { errorMessage } from '@/hooks/use-notify';
import { assetUrl, formatNumber } from '@/lib/format';
import { bookingLabel, bookingTone, workshopLabel, workshopTone } from '@/lib/labels';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2 mix-blend-multiply', className)} dir="ltr">
      <img src={assetUrl('logo-mark.png')} alt="" width={580} height={520} className="h-10 w-auto" />
      <img src={assetUrl('logo-word.png')} alt="BookFix" width={700} height={142} className="h-[19px] w-auto" />
    </span>
  );
}

export function PageHeader({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        {note && <p className="mt-1 max-w-[60ch] text-muted-foreground">{note}</p>}
      </div>
      {action}
    </header>
  );
}

export function Panel({ title, children, className, action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn('rounded-2xl border bg-card p-4 sm:p-6', className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** The logo's calendar page as a frame. Reserved for the booking itself. */
export function CalendarCard({ title, aside, children, className }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative pt-3', className)}>
      <span aria-hidden className="absolute start-[14%] top-0 z-10 h-8 w-3.5 rounded-full bg-primary ring-4 ring-card" />
      <span aria-hidden className="absolute end-[14%] top-0 z-10 h-8 w-3.5 rounded-full bg-primary ring-4 ring-card" />
      <div className="overflow-hidden rounded-[1.6rem] border-[3px] border-primary bg-card">
        <div className="flex items-end justify-between gap-3 bg-primary px-5 pb-3 pt-7 text-primary-foreground">
          <div className="font-display font-semibold">{title}</div>
          {aside}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, optional, children, className }: { label: string; error?: string; hint?: string; optional?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 flex items-baseline gap-2 text-sm font-semibold">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">اختياري</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-sm font-medium text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}

export const SelectBox = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <span className="relative block">
      <select
        ref={ref}
        className={cn(
          'h-12 w-full appearance-none rounded-xl border border-input bg-card pe-10 ps-3.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:text-sm',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  ),
);
SelectBox.displayName = 'SelectBox';

const pill = 'inline-flex shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold';
export function StatusPill({ status }: { status: BookingStatus }) {
  return <span data-testid={`status-booking-${status}`} className={cn(pill, bookingTone[status])}>{bookingLabel[status]}</span>;
}
export function WorkshopPill({ status }: { status: WorkshopAccountStatus }) {
  return <span data-testid={`status-workshop-${status}`} className={cn(pill, workshopTone[status])}>{workshopLabel[status]}</span>;
}

export function Plate({ value }: { value: string }) {
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded-md border-2 border-foreground/70 bg-card text-xs font-bold leading-none">
      <span className="px-2 py-1.5" dir="auto">{value}</span>
      <span aria-hidden className="w-1.5 bg-primary" />
    </span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${formatNumber(value)} من 5`} className={cn('inline-flex gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cn('size-4', n <= Math.round(value) ? 'fill-[hsl(38_95%_50%)] text-[hsl(38_95%_50%)]' : 'text-input')}
        />
      ))}
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const words = ['', 'سيئة', 'أقل من المتوقع', 'مقبولة', 'جيدة', 'ممتازة'];
  return (
    <div>
      <div role="radiogroup" aria-label="تقييمك للورشة" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} من 5`}
            data-testid={`button-rating-${n}`}
            onClick={() => onChange(n)}
            className="grid size-12 place-items-center rounded-xl transition-transform active:scale-90"
          >
            <Star className={cn('size-8', n <= value ? 'fill-[hsl(38_95%_50%)] text-[hsl(38_95%_50%)]' : 'text-input')} />
          </button>
        ))}
      </div>
      <p className="h-6 text-sm text-muted-foreground" aria-live="polite">{words[value]}</p>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled, testId }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; testId: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 items-center gap-2.5 text-sm font-medium disabled:opacity-50"
    >
      <span className={cn('relative h-7 w-12 rounded-full transition-colors', checked ? 'bg-brand-green' : 'bg-input')}>
        <span className={cn('absolute right-1 top-1 size-5 rounded-full bg-card transition-transform', checked && '-translate-x-5')} />
      </span>
      {label}
    </button>
  );
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: { value: NoInfer<T>; label: string; count?: number }[]; value: T; onChange: (value: NoInfer<T>) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          data-testid={`filter-${option.value}`}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors',
            value === option.value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/50',
          )}
        >
          {option.label}
          {option.count !== undefined && option.count > 0 && <span className="ms-2 tabular-nums opacity-80">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, note, action }: { title: string; note: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-input px-6 py-12 text-center" data-testid="status-empty">
      <span aria-hidden className="mb-5 grid grid-cols-4 gap-1.5">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={cn('size-5 rounded-[5px]', i === 5 ? 'bg-brand-green' : 'bg-primary/20')} />
        ))}
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mb-5 mt-1 max-w-[44ch] text-muted-foreground">{note}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border bg-card px-6 py-12 text-center">
      <CloudOff aria-hidden className="mb-4 size-9 text-destructive" />
      <h2 className="text-lg font-semibold">تعذر تحميل البيانات</h2>
      <p className="mb-5 mt-1 max-w-[44ch] text-muted-foreground">{errorMessage(error)}</p>
      <Button variant="outline" onClick={onRetry} data-testid="button-retry">إعادة المحاولة</Button>
    </div>
  );
}

export function SkeletonRows({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="جارٍ التحميل" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn('animate-pulse rounded-2xl border bg-card p-5', className)}>
          <div className="h-5 w-2/5 rounded-md bg-muted" />
          <div className="mt-3 h-4 w-3/4 rounded-md bg-muted" />
          <div className="mt-2 h-4 w-1/2 rounded-md bg-muted" />
        </div>
      ))}
    </div>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}
/** One place for the loading and error states of every screen. */
export function QueryView<T>({ query, rows, children }: { query: QueryLike<T>; rows?: number; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <SkeletonRows rows={rows} />;
}

export function SubmitButton({ pending, children, variant, className, testId = 'button-submit', disabled }: { pending: boolean; children: ReactNode; variant?: 'default' | 'success' | 'destructive'; className?: string; testId?: string; disabled?: boolean }) {
  return (
    <Button type="submit" variant={variant} disabled={pending || disabled} className={className} data-testid={testId}>
      {pending && <Loader2 aria-hidden className="animate-spin" />}
      {children}
    </Button>
  );
}

/** Every confirmation and short form uses this dialog. */
export function ActionDialog({ open, onClose, title, description, children, onSubmit, submitLabel, pending, danger }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  onSubmit: () => void;
  submitLabel: string;
  pending: boolean;
  danger?: boolean;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onSubmit();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent dir="rtl" {...(description ? {} : { 'aria-describedby': undefined })}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription className="leading-relaxed">{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          {children}
          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <SubmitButton pending={pending} variant={danger ? 'destructive' : 'default'} testId="button-dialog-confirm">{submitLabel}</SubmitButton>
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending} data-testid="button-dialog-cancel">رجوع</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{children}</dd>
    </div>
  );
}
