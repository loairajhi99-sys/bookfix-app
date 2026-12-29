import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { useGetWorkshopSummary, type WorkshopSummary } from '@workspace/api-client-react';
import { BookingRow } from '@/components/booking-parts';
import { Detail, EmptyState, PageHeader, Panel, QueryView } from '@/components/kit';
import { buttonVariants } from '@/components/ui/button';
import { formatMoney, formatNumber, reviewCountLabel } from '@/lib/format';
import { workshopTone } from '@/lib/labels';
import { cn } from '@/lib/utils';

const notices = {
  pending: ['ورشتك بانتظار تحقق الإدارة', 'نراجع رقم السجل التجاري، وبعد الاعتماد تظهر ورشتك للعملاء. أضف خدماتك الآن حتى تكون جاهزًا.'],
  rejected: ['لم تُعتمد الورشة', 'ورشتك لا تظهر للعملاء. راجع بيانات السجل التجاري في صفحة الورشة.'],
  suspended: ['الورشة موقوفة', 'لا تظهر ورشتك للعملاء ما دامت موقوفة.'],
} as const;

export function WorkshopNotice({ status }: { status: WorkshopSummary['status'] }) {
  if (status === 'approved') return null;
  const [title, text] = notices[status];
  return (
    <div role="status" className={cn('mb-6 rounded-2xl p-5', workshopTone[status])} data-testid={`notice-${status}`}>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm">{text}</p>
    </div>
  );
}

export default function WorkshopDashboard() {
  const query = useGetWorkshopSummary();
  return (
    <>
      <PageHeader title="ورشتك اليوم" />
      <QueryView query={query}>
        {(summary) => {
          const queue = [
            { tab: 'pending', label: 'طلبات جديدة', value: summary.newRequests },
            { tab: 'quote_sent', label: 'عروض عند العملاء', value: summary.quoted },
            { tab: 'accepted', label: 'زيارات قادمة', value: summary.upcoming },
            { tab: 'in_progress', label: 'قيد التنفيذ', value: summary.inProgress },
          ];
          return (
            <>
              <WorkshopNotice status={summary.status} />
              <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <ul className="grid grid-cols-2 overflow-hidden rounded-2xl border bg-card">
                  {queue.map((item, index) => {
                    const hot = index === 0 && item.value > 0;
                    return (
                      <li key={item.tab} className={cn(index < 2 && 'border-b', index % 2 === 0 && 'border-e')}>
                        <Link href={`/workshop/requests?tab=${item.tab}`} className={cn('flex h-full flex-col justify-between p-4 transition-colors sm:p-6', hot ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary/50')} data-testid={`link-queue-${item.tab}`}>
                          <span className="text-sm font-medium">{item.label}</span>
                          <span className="mt-2 font-display text-4xl font-bold">{formatNumber(item.value)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Panel title="الأرباح" action={<Link href="/workshop/earnings" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-primary" data-testid="link-earnings">التفاصيل <ArrowLeft aria-hidden className="size-4" /></Link>}>
                  <p className="text-sm text-muted-foreground">هذا الشهر</p>
                  <p className="font-display text-3xl font-bold" data-testid="text-earnings-month">{formatMoney(summary.earningsMonth)}</p>
                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-4">
                    <Detail label="اليوم">{formatMoney(summary.earningsToday)}</Detail>
                    <Detail label="هذا الأسبوع">{formatMoney(summary.earningsWeek)}</Detail>
                    <Detail label="عمولة مستحقة للمنصة">{formatMoney(summary.commissionOwed)}</Detail>
                    <Detail label="تقييم الورشة">{summary.ratingAvg !== null ? `${formatNumber(Math.round(summary.ratingAvg * 10) / 10)} من 5` : reviewCountLabel(0)}</Detail>
                  </dl>
                </Panel>
              </div>
              <section className="mt-9">
                <h2 className="mb-3 text-lg font-semibold">آخر الطلبات</h2>
                {summary.recent.length ? (
                  <div className="grid gap-3 lg:grid-cols-2">{summary.recent.map((booking) => <BookingRow key={booking.id} booking={booking} show="customer" />)}</div>
                ) : (
                  <EmptyState title="لا توجد طلبات بعد" note="الخدمات الواضحة بأسعار بداية تساعد العميل على اختيارك." action={<Link href="/workshop/services" className={buttonVariants()} data-testid="link-add-services">أضف خدماتك</Link>} />
                )}
              </section>
            </>
          );
        }}
      </QueryView>
    </>
  );
}
