import { Link } from 'wouter';
import { getListBookingsQueryKey, useGetWorkshopSummary, useListBookings } from '@workspace/api-client-react';
import { EmptyState, PageHeader, QueryView } from '@/components/kit';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function WorkshopEarnings() {
  const summary = useGetWorkshopSummary();
  const params = { status: 'completed' as const };
  const query = useListBookings(params, { query: { queryKey: getListBookingsQueryKey(params) } });
  return (
    <>
      <PageHeader title="الأرباح" note="العميل يدفع لك مباشرة. العمولة تُسوّى مع إدارة BookFix." />
      <QueryView query={summary} rows={1}>
        {(data) => (
          <dl className="mb-9 grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[2fr_1fr_1fr_1fr_1.4fr]">
            {[
              ['إجمالي المبالغ', data.earningsTotal, 'bg-brand-deep text-primary-foreground'],
              ['اليوم', data.earningsToday, ''],
              ['هذا الأسبوع', data.earningsWeek, ''],
              ['هذا الشهر', data.earningsMonth, ''],
              ['عمولة غير مسواة', data.commissionOwed, 'bg-secondary text-secondary-foreground'],
            ].map(([label, value, tone], index) => (
              <div key={label} className={cn('flex items-center justify-between gap-4 p-4 md:block md:p-5', tone as string)}>
                <dt className="text-sm">{label}</dt>
                <dd className={cn('font-display font-bold', index === 0 ? 'text-2xl md:text-3xl' : 'text-lg')}>{formatMoney(value as number)}</dd>
              </div>
            ))}
          </dl>
        )}
      </QueryView>
      <h2 className="mb-3 text-lg font-semibold">الحجوزات المكتملة</h2>
      <QueryView query={query}>
        {(bookings) =>
          bookings.length === 0 ? (
            <EmptyState title="لا توجد حجوزات مكتملة" note="عند إنهاء أول حجز يظهر هنا سعره النهائي وعمولته." />
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <div aria-hidden className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 border-b bg-muted px-5 py-3 text-sm font-semibold md:grid"><span>الحجز</span><span>تاريخ الطلب</span><span>السعر النهائي</span><span>العمولة</span><span>التسوية</span></div>
              <ul className="divide-y">
                {bookings.map((booking) => (
                  <li key={booking.id}>
                    <Link href={`/bookings/${booking.id}`} className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-4 hover:bg-secondary/40 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] md:items-center md:px-5" data-testid={`row-earning-${booking.id}`}>
                      <span className="col-span-2 md:col-span-1"><span className="block font-semibold">{booking.serviceName}</span><span className="text-sm text-muted-foreground">{booking.customerName}، {booking.vehicleName}</span></span>
                      <span className="text-sm text-muted-foreground">{formatDate(booking.createdAt)}</span>
                      <span className="font-bold">{booking.finalPrice !== null ? formatMoney(booking.finalPrice) : 'غير مسجل'}</span>
                      <span className="text-sm"><span className="md:hidden">العمولة: </span>{formatMoney(booking.commissionAmount ?? 0)}</span>
                      <span className={cn('text-sm font-semibold', booking.commissionSettled ? 'text-accent-foreground' : 'text-[hsl(28_85%_30%)]')}>{booking.commissionSettled ? 'تمت التسوية' : 'غير مسواة'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        }
      </QueryView>
    </>
  );
}
