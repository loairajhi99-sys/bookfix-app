import { useState } from 'react';
import { getListBookingsQueryKey, useListBookings, type BookingStatus } from '@workspace/api-client-react';
import { BookingRow } from '@/components/booking-parts';
import { Chips, EmptyState, PageHeader, QueryView } from '@/components/kit';
import { bookingLabel, bookingStatuses } from '@/lib/labels';

export default function AdminBookings() {
  const [status, setStatus] = useState<BookingStatus | 'all'>('all');
  const params = status === 'all' ? undefined : { status };
  const query = useListBookings(params, { query: { queryKey: getListBookingsQueryKey(params) } });
  return (
    <>
      <PageHeader title="الحجوزات" />
      <Chips label="حالة الحجز" value={status as BookingStatus | 'all'} onChange={setStatus} options={[{ value: 'all', label: 'الكل' }, ...bookingStatuses.map((value) => ({ value, label: bookingLabel[value] }))]} />
      <QueryView query={query} rows={5}>
        {(bookings) =>
          bookings.length ? (
            <div className="grid gap-3 xl:grid-cols-2">{bookings.map((booking) => <BookingRow key={booking.id} booking={booking} show="both" />)}</div>
          ) : (
            <EmptyState title="لا توجد حجوزات" note={status === 'all' ? 'تظهر الحجوزات هنا عند أول طلب.' : 'لا يوجد حجز بهذه الحالة الآن.'} />
          )
        }
      </QueryView>
    </>
  );
}
