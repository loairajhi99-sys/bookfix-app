import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { useGetAdminSummary } from '@workspace/api-client-react';
import { BookingRow } from '@/components/booking-parts';
import { Detail, PageHeader, Panel, QueryView } from '@/components/kit';
import { bookingCountLabel, formatMoney, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function AdminOverview() {
  const query = useGetAdminSummary();
  return (
    <>
      <PageHeader title="نظرة عامة" />
      <QueryView query={query}>
        {(data) => {
          const tasks = [
            { href: '/admin/workshops?status=pending', label: 'ورش بانتظار التحقق', value: formatNumber(data.pendingWorkshops), hot: data.pendingWorkshops > 0 },
            { href: '/admin/complaints', label: 'شكاوى مفتوحة', value: formatNumber(data.openComplaints), hot: data.openComplaints > 0 },
            { href: '/admin/commissions', label: 'عمولات غير مسواة', value: formatMoney(data.commissionOutstanding), hot: false },
          ];
          const peak = Math.max(1, ...data.topServices.map((service) => service.count));
          return (
            <div className="space-y-6">
              <section aria-label="يحتاج إجراء" className="grid gap-3 md:grid-cols-3">
                {tasks.map((task) => (
                  <Link key={task.href} href={task.href} data-testid={`link-task-${task.href.split('/')[2].split('?')[0]}`} className={cn('group flex items-center justify-between gap-3 rounded-2xl border p-5 transition-colors', task.hot ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/60')}>
                    <span><span className="block text-sm">{task.label}</span><span className="font-display text-2xl font-bold">{task.value}</span></span>
                    <ArrowLeft aria-hidden className="size-5 transition-transform group-hover:-translate-x-1" />
                  </Link>
                ))}
              </section>
              <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
                <Panel title="نشاط المنصة">
                  <p className="text-sm text-muted-foreground">قيمة الحجوزات المكتملة</p>
                  <p className="font-display text-4xl font-bold" data-testid="text-revenue">{formatMoney(data.revenue)}</p>
                  <dl className="mt-6 grid grid-cols-2 gap-5 border-t pt-5 sm:grid-cols-3">
                    <Detail label="إجمالي العمولات">{formatMoney(data.commissionTotal)}</Detail>
                    <Detail label="كل الحجوزات">{formatNumber(data.bookings)}</Detail>
                    <Detail label="حجوزات جارية">{formatNumber(data.activeBookings)}</Detail>
                    <Detail label="مكتملة">{formatNumber(data.completedBookings)}</Detail>
                    <Detail label="مرفوضة">{formatNumber(data.rejectedBookings)}</Detail>
                    <Detail label="نسبة الإكمال">{formatNumber(data.completionRate)}%</Detail>
                    <Detail label="العملاء">{formatNumber(data.customers)}</Detail>
                    <Detail label="الورش">{formatNumber(data.workshops)}</Detail>
                    <Detail label="متوسط التقييم">{data.ratingAvg !== null ? `${formatNumber(Math.round(data.ratingAvg * 10) / 10)} من 5` : 'لا تقييمات بعد'}</Detail>
                  </dl>
                </Panel>
                <Panel title="أكثر الخدمات طلبًا">
                  {data.topServices.length === 0 ? <p className="text-muted-foreground">تظهر هنا بعد أول الحجوزات.</p> : (
                    <ol className="space-y-4">
                      {data.topServices.map((service) => (
                        <li key={service.name}>
                          <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="font-medium">{service.name}</span><span className="shrink-0 text-muted-foreground">{bookingCountLabel(service.count)}</span></div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-primary/10"><div className="h-full rounded-full bg-primary" style={{ width: `${(service.count / peak) * 100}%` }} /></div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Panel>
              </div>
              <section>
                <h2 className="mb-3 text-lg font-semibold">آخر الحجوزات</h2>
                {data.recent.length ? <div className="grid gap-3 lg:grid-cols-2">{data.recent.map((booking) => <BookingRow key={booking.id} booking={booking} show="both" />)}</div> : <p className="text-muted-foreground">لا توجد حجوزات بعد.</p>}
              </section>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
