import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { MapPin, Search } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { getListWorkshopsQueryKey, useListWorkshops } from '@workspace/api-client-react';
import { Chips, EmptyState, PageHeader, QueryView, Stars } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocationFix } from '@/hooks/use-location-fix';
import { distanceKm, formatDistance, formatMoney, formatNumber, reviewCountLabel } from '@/lib/format';

type Sort = 'rating' | 'nearest';

export default function WorkshopsPage() {
  const initial = new URLSearchParams(useSearch()).get('search') ?? '';
  const [term, setTerm] = useState(initial);
  const [search, setSearch] = useState(initial);
  const [sort, setSort] = useState<Sort>('rating');
  const { coords, locating, error, locate } = useLocationFix();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  const params = search ? { search } : undefined;
  const query = useListWorkshops(params, {
    query: { queryKey: getListWorkshopsQueryKey(params), placeholderData: keepPreviousData },
  });

  const list = useMemo(() => {
    const rows = (query.data ?? []).map((shop) => ({
      shop,
      km: coords && shop.lat !== null && shop.lng !== null ? distanceKm(coords.lat, coords.lng, shop.lat, shop.lng) : null,
    }));
    const byRating = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
      (b.shop.ratingAvg ?? 0) - (a.shop.ratingAvg ?? 0) || b.shop.reviewCount - a.shop.reviewCount;
    return rows.sort((a, b) =>
      sort === 'nearest' && coords ? (a.km ?? Infinity) - (b.km ?? Infinity) || byRating(a, b) : byRating(a, b),
    );
  }, [query.data, coords, sort]);

  const changeSort = (next: Sort) => {
    setSort(next);
    if (next === 'nearest' && !coords) locate();
  };

  return (
    <>
      <PageHeader title="اختر ورشتك" note="كل ورشة هنا راجعت الإدارة سجلها التجاري." />
      <label className="relative mb-4 block max-w-2xl">
        <span className="sr-only">ابحث باسم الورشة أو التخصص</span>
        <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="اسم الورشة، التخصص، أو الحي" className="h-14 ps-12 text-base md:text-base" data-testid="input-search" />
      </label>
      <Chips label="ترتيب الورش" value={sort} onChange={changeSort} options={[{ value: 'rating', label: 'الأعلى تقييمًا' }, { value: 'nearest', label: locating ? 'جارٍ تحديد موقعك' : 'الأقرب إليك' }]} />
      {sort === 'nearest' && error && (
        <p role="alert" className="mb-5 rounded-xl bg-[hsl(40_90%_90%)] px-4 py-3 text-sm text-[hsl(28_85%_24%)]">{error} نعرض الأعلى تقييمًا حاليًا.</p>
      )}
      <QueryView query={query} rows={4}>
        {() =>
          list.length === 0 ? (
            <EmptyState
              title={search ? 'لا توجد ورشة بهذا البحث' : 'لا توجد ورش معتمدة حاليًا'}
              note={search ? 'جرّب كلمة أعم مثل «ميكانيكا» أو اسم الحي فقط.' : 'تظهر الورش هنا بعد التحقق من سجلها التجاري.'}
              action={search ? <Button variant="outline" onClick={() => setTerm('')} data-testid="button-clear-search">اعرض كل الورش</Button> : undefined}
            />
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
              {list.map(({ shop, km }) => (
                <li key={shop.id}>
                  <Link href={`/workshops/${shop.id}`} data-testid={`card-workshop-${shop.id}`} className="flex h-full flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-primary/60">
                    <span className="flex items-start justify-between gap-4">
                      <span className="min-w-0">
                        <span className="block font-display text-lg font-semibold">{shop.name}</span>
                        <span className="block text-sm text-secondary-foreground">{shop.specialty}</span>
                      </span>
                      {shop.ratingAvg !== null && <span className="rounded-lg bg-accent px-2.5 py-1 font-bold text-accent-foreground">{formatNumber(Math.round(shop.ratingAvg * 10) / 10)}</span>}
                    </span>
                    <span className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      {shop.ratingAvg !== null && <Stars value={shop.ratingAvg} />} {reviewCountLabel(shop.reviewCount)}
                    </span>
                    <span className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-4 text-sm">
                      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                        <MapPin aria-hidden className="size-4 shrink-0" />
                        <span className="truncate">{shop.address}، {shop.city}</span>
                        {km !== null && <strong className="shrink-0 text-foreground">{formatDistance(km)}</strong>}
                      </span>
                      {shop.minPrice !== null && <span>تبدأ من <strong className="text-base">{formatMoney(shop.minPrice)}</strong></span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}
