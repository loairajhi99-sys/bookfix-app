import { useState } from 'react';
import { useSearch } from 'wouter';
import { getListBookingsQueryKey, useListBookings, type BookingStatus } from '@workspace/api-client-react';
import { BookingRow } from '@/components/booking-parts';
import { Chips, EmptyState, PageHeader, QueryView } from '@/components/kit';

const tabs = [
  { value: 'pending', label: 'جديدة', statuses: ['pending'], empty: 'لا توجد طلبات جديدة الآن.' },
  { value: 'quote_sent', label: 'بانتظار العميل', statuses: ['quote_sent'], empty: 'لا توجد عروض بانتظار رد العملاء.' },
  { value: 'accepted', label: 'زيارات قادمة', statuses: ['accepted'], empty: 'لا توجد زيارات مؤكدة.' },
  { value: 'in_progress', label: 'قيد التنفيذ', statuses: ['in_progress'], empty: 'لا توجد سيارات تحت العمل.' },
  { value: 'history', label: 'السجل', statuses: ['completed', 'cancelled', 'rejected'], empty: 'لم يكتمل أي طلب بعد.' },
] satisfies { value: string; label: string; statuses: BookingStatus[]; empty: string }[];

export default function WorkshopRequests() {
  const wanted = new URLSearchParams(useSearch()).get('tab');
  const [tab, setTab] = useState(tabs.some((item) => item.value === wanted) && wanted ? wanted : 'pending');
  const query = useListBookings(undefined, { query: { queryKey: getListBookingsQueryKey(), refetchInterval: 30_000 } });
  const active = tabs.find((item) => item.value === tab) ?? tabs[0];
  const matches = (statuses: BookingStatus[], status: BookingStatus) => statuses.includes(status);

  return (
    <>
      <PageHeader title="الطلبات" note="افتح الطلب لإرسال السعر أو تحديث الحالة." />
      <Chips
        label="حالة الطلبات"
        value={tab}
        onChange={setTab}
        options={tabs.map((item) => ({
          value: item.value,
          label: item.label,
          count: item.value === 'history' ? undefined : query.data?.filter((booking) => matches(item.statuses, booking.status)).length,
        }))}
      />
      <QueryView query={query}>
        {(bookings) => {
          const list = bookings.filter((booking) => matches(active.statuses, booking.status));
          return list.length ? (
            <div className="grid gap-3 xl:grid-cols-2">{list.map((booking) => <BookingRow key={booking.id} booking={booking} show="customer" />)}</div>
          ) : (
            <EmptyState title={active.empty} note="تتحدث القائمة تلقائيًا عند وصول طلب أو تغير حالته." />
          );
        }}
      </QueryView>
    </>
  );
}
