import { ArrowRight, Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { getGetWorkshopQueryKey, useGetWorkshop } from '@workspace/api-client-react';
import { Panel, QueryView, Stars } from '@/components/kit';
import { buttonVariants } from '@/components/ui/button';
import { useSession } from '@/hooks/use-session';
import { formatDate, formatDuration, formatMoney, formatNumber, mapsUrl, reviewCountLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function WorkshopDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { me } = useSession();
  const query = useGetWorkshop(id, { query: { enabled: id > 0, queryKey: getGetWorkshopQueryKey(id) } });
  const canBook = !me?.role || me.role === 'customer';

  return (
    <>
      <Link href="/workshops" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="link-back"><ArrowRight aria-hidden className="size-4" /> كل الورش</Link>
      <QueryView query={query}>
        {({ workshop, services, reviews }) => {
          const active = services.filter((service) => service.active);
          const bookable = canBook && active.length > 0;
          return (
            <div className={cn(bookable && 'pb-20 lg:pb-0')}>
              <header className="mb-8 border-b pb-7">
                <p className="font-semibold text-primary">{workshop.specialty}</p>
                <h1 className="text-3xl font-bold md:text-4xl" data-testid="text-workshop-name">{workshop.name}</h1>
                <p className="mt-2 flex flex-wrap items-center gap-2">
                  {workshop.ratingAvg !== null && <><Stars value={workshop.ratingAvg} /><strong>{formatNumber(Math.round(workshop.ratingAvg * 10) / 10)}</strong></>}
                  <span className="text-muted-foreground">{reviewCountLabel(workshop.reviewCount)}</span>
                </p>
                <p className="mt-4 max-w-[65ch] whitespace-pre-line text-muted-foreground">{workshop.description}</p>
              </header>

              <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
                <div className="space-y-10 lg:order-1">
                  <section>
                    <h2 className="text-xl font-semibold">الخدمات</h2>
                    <p className="mb-3 text-sm text-muted-foreground">الأسعار بداية تقديرية. يصلك عرض السعر بعد وصف المشكلة.</p>
                    {active.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-input p-6 text-muted-foreground">لم تضف الورشة خدمات متاحة للحجز بعد.</p>
                    ) : (
                      <ul className="divide-y rounded-2xl border bg-card">
                        {active.map((service) => (
                          <li key={service.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5" data-testid={`row-service-${service.id}`}>
                            <div className="min-w-0 flex-1 basis-48">
                              <h3 className="font-semibold">{service.name}</h3>
                              {service.description && <p className="text-sm text-muted-foreground">{service.description}</p>}
                              <p className="mt-1 text-sm">من <strong>{formatMoney(service.basePrice)}</strong> <span className="text-muted-foreground">، حوالي {formatDuration(service.durationMinutes)}</span></p>
                            </div>
                            {canBook && <Link href={`/book/${workshop.id}?service=${service.id}`} className={buttonVariants({ variant: 'secondary', size: 'sm' })} data-testid={`link-book-service-${service.id}`}>اطلب عرض سعر</Link>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                  <section>
                    <h2 className="mb-3 text-xl font-semibold">تقييمات العملاء</h2>
                    {reviews.length === 0 ? (
                      <p className="text-muted-foreground">لا توجد تقييمات بعد. التقييم متاح لمن أكمل حجزًا عند الورشة.</p>
                    ) : (
                      <ul className="divide-y">
                        {reviews.map((review) => (
                          <li key={review.id} className="py-4" data-testid={`row-review-${review.id}`}>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <strong>{review.customerName}</strong><Stars value={review.rating} />
                              <span className="text-sm text-muted-foreground">{formatDate(review.createdAt)}</span>
                            </div>
                            {review.comment && <p className="mt-1.5 max-w-[65ch] whitespace-pre-line">{review.comment}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                <aside className="order-first lg:order-2">
                  <Panel className="space-y-5 lg:sticky lg:top-24">
                    <div className="flex gap-3"><Clock aria-hidden className="mt-1 size-5 shrink-0 text-primary" /><div><h2 className="text-sm font-semibold">ساعات العمل</h2><p className="whitespace-pre-line text-muted-foreground">{workshop.workingHours}</p></div></div>
                    <div className="flex gap-3"><MapPin aria-hidden className="mt-1 size-5 shrink-0 text-primary" /><div><h2 className="text-sm font-semibold">العنوان</h2><p className="text-muted-foreground">{workshop.address}، {workshop.city}</p></div></div>
                    <div className="flex flex-wrap gap-2">
                      {workshop.lat !== null && workshop.lng !== null && (
                        <a href={mapsUrl(workshop.lat, workshop.lng)} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')} data-testid="link-map"><Navigation aria-hidden /> افتح الخريطة</a>
                      )}
                      <a href={`tel:${workshop.phone}`} className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')} data-testid="link-call"><Phone aria-hidden /> اتصل</a>
                    </div>
                    {bookable && <Link href={`/book/${workshop.id}`} className={cn(buttonVariants(), 'hidden w-full lg:inline-flex')} data-testid="link-book-desktop">احجز عند هذه الورشة</Link>}
                  </Panel>
                </aside>
              </div>
              {bookable && (
                <div className={cn('fixed inset-x-0 z-20 border-t bg-card p-3 lg:hidden', me?.role ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0' : 'bottom-0')}>
                  <Link href={`/book/${workshop.id}`} className={cn(buttonVariants(), 'min-h-12 w-full')} data-testid="link-book-mobile">احجز عند هذه الورشة</Link>
                </div>
              )}
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
