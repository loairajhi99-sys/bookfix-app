import { Link } from 'wouter';
import { getListBookingsQueryKey, useListBookings } from '@workspace/api-client-react';
import { BookingRow } from '@/components/booking-parts';
import { EmptyState, PageHeader, QueryView } from '@/components/kit';
import { buttonVariants } from '@/components/ui/button';
import { bookingLabel } from '@/lib/labels';

const order = ['quote_sent', 'accepted', 'in_progress', 'pending', 'completed', 'rejected', 'cancelled'] as const;
const hints: Partial<Record<(typeof order)[number], string>> = {
  quote_sent: 'راجع السعر واختر موعدك.',
  pending: 'ننتظر رد الورشة بعرض السعر.',
};

export default function BookingsPage() {
  const query = useListBookings(undefined, { query: { queryKey: getListBookingsQueryKey(), refetchInterval: 30_000 } });
  return (
    <>
      <PageHeader title="حجوزاتي" action={<Link href="/workshops" className={buttonVariants()} data-testid="link-new-booking">حجز جديد</Link>} />
      <QueryView query={query}>
        {(bookings) =>
          bookings.length === 0 ? (
            <EmptyState title="لا توجد حجوزات بعد" note="اختر ورشة واشرح مشكلة سيارتك، ويظهر طلبك هنا." action={<Link href="/workshops" className={buttonVariants()} data-testid="link-empty-browse">ابحث عن ورشة</Link>} />
          ) : (
            <div className="space-y-9">
              {order.map((status) => {
                const group = bookings.filter((booking) => booking.status === status);
                if (!group.length) return null;
                return (
                  <section key={status} data-testid={`group-${status}`}>
                    <h2 className="text-lg font-semibold">{bookingLabel[status]} <span className="ms-1 font-normal text-muted-foreground">{group.length}</span></h2>
                    {hints[status] && <p className="text-sm text-muted-foreground">{hints[status]}</p>}
                    <div className="mt-3 grid gap-3 lg:grid-cols-2">{group.map((booking) => <BookingRow key={booking.id} booking={booking} show="workshop" />)}</div>
                  </section>
                );
              })}
            </div>
          )
        }
      </QueryView>
    </>
  );
}
