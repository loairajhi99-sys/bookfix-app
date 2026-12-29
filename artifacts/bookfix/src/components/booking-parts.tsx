import { Check, ChevronLeft } from 'lucide-react';
import { Link } from 'wouter';
import type { Booking, BookingStatus } from '@workspace/api-client-react';
import { Plate, SelectBox, StatusPill } from '@/components/kit';
import { formatDateTime, formatMoney, timeSlots, upcomingDays } from '@/lib/format';
import { cn } from '@/lib/utils';

const steps: { status: BookingStatus; label: string }[] = [
  { status: 'pending', label: 'أُرسل الطلب' },
  { status: 'quote_sent', label: 'عرض السعر' },
  { status: 'accepted', label: 'حُدد الموعد' },
  { status: 'in_progress', label: 'قيد التنفيذ' },
  { status: 'completed', label: 'مكتمل' },
];

/** Five calendar cells, filled in as the booking moves forward. */
export function StatusTrack({ status }: { status: BookingStatus }) {
  const current = steps.findIndex((step) => step.status === status);
  if (current < 0) return null;
  return (
    <ol className="grid grid-cols-5 gap-1.5 sm:gap-3" aria-label="مراحل الحجز">
      {steps.map((step, index) => {
        const finished = index < current || status === 'completed';
        const active = index === current && !finished;
        return (
          <li key={step.status} aria-current={index === current ? 'step' : undefined} className="text-center">
            <span
              className={cn(
                'grid h-11 place-items-center rounded-xl text-sm font-bold sm:h-14',
                finished && 'bg-primary text-primary-foreground',
                index === 4 && finished && 'bg-brand-green text-brand-deep',
                active && 'border-[3px] border-primary bg-card text-primary',
                !finished && !active && 'bg-primary/15 text-secondary-foreground',
              )}
            >
              {finished ? <Check aria-label="تم" className="size-5" strokeWidth={3} /> : index + 1}
            </span>
            <span className={cn('mt-1.5 block text-xs leading-snug sm:text-sm', index === current ? 'font-bold' : 'text-muted-foreground')}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function BookingRow({ booking, show }: { booking: Booking; show: 'workshop' | 'customer' | 'both' }) {
  const price = booking.finalPrice ?? booking.estimatedPrice;
  const party =
    show === 'workshop' ? booking.workshopName : show === 'customer' ? booking.customerName : `${booking.customerName}، ${booking.workshopName}`;
  return (
    <Link
      href={`/bookings/${booking.id}`}
      data-testid={`card-booking-${booking.id}`}
      className="group block rounded-2xl border bg-card p-4 transition-colors hover:border-primary/60 sm:p-5"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block font-display font-semibold">{booking.serviceName}</span>
          <span className="block text-sm text-muted-foreground">{party}</span>
        </span>
        <StatusPill status={booking.status} />
      </span>
      <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="flex items-center gap-2">{booking.vehicleName} <Plate value={booking.plateNumber} /></span>
        <span className="text-muted-foreground">{formatDateTime(booking.scheduledDate ?? booking.preferredDate)}</span>
        {price !== null && <span className="font-bold">{formatMoney(price)}</span>}
        <ChevronLeft aria-hidden className="ms-auto size-5 text-primary transition-transform group-hover:-translate-x-1" />
      </span>
    </Link>
  );
}

export interface Slot {
  day: string;
  time: string;
}

/** Three weeks of day cells and half-hour slots, always in Riyadh time. */
export function SlotPicker({ value, onChange, error }: { value: Slot; onChange: (slot: Slot) => void; error?: string }) {
  const days = upcomingDays(21);
  const slots = value.day ? timeSlots(value.day) : [];
  const selected = days.find((day) => day.key === value.day);
  const first = days[0];
  const last = days[days.length - 1];
  const months = first.month === last.month ? first.month : `${first.month} و${last.month}`;
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">{months}</p>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="اختر اليوم">
        {days.map((day) => (
          <button
            key={day.key}
            type="button"
            aria-label={day.label}
            aria-pressed={day.key === value.day}
            data-testid={`button-day-${day.key}`}
            onClick={() => {
              const keep = timeSlots(day.key).some((slot) => slot.value === value.time);
              onChange({ day: day.key, time: keep ? value.time : '' });
            }}
            className={cn(
              'flex min-h-14 min-w-0 flex-col items-center justify-center rounded-xl leading-tight transition-colors',
              day.key === value.day ? 'bg-primary text-primary-foreground' : 'bg-primary/10 hover:bg-primary/20',
            )}
          >
            <span className="max-w-full truncate text-[11px]">{day.weekday}</span>
            <span className="text-base font-bold">{day.number}</span>
          </button>
        ))}
      </div>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold">الوقت{selected ? `، ${selected.label}` : ''}</span>
        <SelectBox value={value.time} disabled={!value.day} onChange={(event) => onChange({ ...value, time: event.target.value })} data-testid="select-time">
          <option value="">{!value.day ? 'اختر اليوم أولًا' : slots.length ? 'اختر الوقت' : 'انتهت أوقات هذا اليوم، اختر يومًا آخر'}</option>
          {slots.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}
        </SelectBox>
      </label>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
