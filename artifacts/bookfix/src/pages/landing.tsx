import { useState, type FormEvent } from 'react';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useListWorkshops } from '@workspace/api-client-react';
import { CalendarCard, Logo, Plate, Stars } from '@/components/kit';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { assetUrl, formatMoney, reviewCountLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

const stages = [
  {
    label: 'الطلب',
    title: 'تشرح المشكلة',
    body: (
      <>
        <p className="font-medium">«صوت صفير من الفرامل الأمامية، يزيد مع السرعة.»</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">تويوتا كامري 2019 <Plate value="أ ب ج 1234" /></p>
      </>
    ),
  },
  {
    label: 'السعر',
    title: 'تستلم عرض السعر',
    body: (
      <>
        <p className="font-display text-3xl font-bold">{formatMoney(345)}</p>
        <p className="mt-2 text-sm text-muted-foreground">تغيير الفحمات الأمامية وفحص الهوبات. المدة المتوقعة ساعتان.</p>
      </>
    ),
  },
  {
    label: 'الموعد',
    title: 'تقبل وتحدد الموعد',
    body: (
      <>
        <p className="font-display text-xl font-bold">الثلاثاء، 4:30 م</p>
        <p className="mt-2 text-sm text-muted-foreground">موقع الورشة ورقمها عندك في صفحة الحجز.</p>
      </>
    ),
  },
  {
    label: 'الإصلاح',
    title: 'تتابع حالة الطلب',
    body: (
      <>
        <p className="font-display text-xl font-bold">قيد التنفيذ</p>
        <p className="mt-2 text-sm text-muted-foreground">تحدّث الورشة الحالة، وتكتب ملاحظات الإصلاح عند الانتهاء.</p>
      </>
    ),
  },
  {
    label: 'التقييم',
    title: 'تدفع للورشة وتقيّمها',
    body: (
      <>
        <Stars value={4} className="[&_svg]:size-7" />
        <p className="mt-3 text-sm text-muted-foreground">السعر النهائي وملاحظات الإصلاح محفوظة في سجل حجوزاتك.</p>
      </>
    ),
  },
];

/** The booking as a calendar page. Tapping a cell moves it to that stage. */
function JobCard() {
  const [active, setActive] = useState(1);
  const stage = stages[active];
  return (
    <CalendarCard title="رحلة الحجز" aside={<span className="text-xs">مثال توضيحي</span>} className="shadow-[0_24px_50px_-24px_hsl(220_72%_20%/0.55)] rounded-[1.6rem]">
      <div className="p-4 sm:p-5">
        <div role="tablist" aria-label="مراحل الحجز" className="grid grid-cols-5 gap-1.5">
          {stages.map((item, index) => (
            <button
              key={item.label}
              type="button"
              role="tab"
              id={`stage-tab-${index}`}
              aria-selected={index === active}
              aria-controls="stage-panel"
              data-testid={`button-stage-${index}`}
              onClick={() => setActive(index)}
              className={cn(
                'min-h-14 rounded-xl text-xs font-semibold transition-colors',
                index < active && 'bg-primary/25 text-secondary-foreground',
                index === active && (index === 4 ? 'bg-brand-green text-brand-deep' : 'bg-primary text-primary-foreground'),
                index > active && 'bg-primary/10 text-secondary-foreground hover:bg-primary/20',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div key={active} id="stage-panel" role="tabpanel" aria-labelledby={`stage-tab-${active}`} className="min-h-40 pt-5 animate-in slide-in-from-left-3 duration-300">
          <h2 className="mb-2 text-sm font-semibold text-primary">{stage.title}</h2>
          {stage.body}
        </div>
      </div>
    </CalendarCard>
  );
}

function WorkshopShelf() {
  const { data } = useListWorkshops();
  const [term, setTerm] = useState('');
  const [, setLocation] = useLocation();
  const top = [...(data ?? [])].sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0)).slice(0, 4);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setLocation(term.trim() ? `/workshops?search=${encodeURIComponent(term.trim())}` : '/workshops');
  };
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <div className="grid gap-8 md:grid-cols-[5fr_7fr] md:gap-14">
        <div>
          <h2 className="text-2xl font-bold md:text-4xl">وش تحتاج سيارتك؟</h2>
          <p className="mt-3 text-muted-foreground">ابحث باسم الورشة أو التخصص، وقارن التقييمات وبداية الأسعار. التصفح لا يحتاج حسابًا.</p>
          <form onSubmit={submit} className="mt-6 flex gap-2">
            <Input value={term} onChange={(event) => setTerm(event.target.value)} aria-label="ابحث عن ورشة أو تخصص" placeholder="فرامل، مكيف، كهرباء" data-testid="input-landing-search" />
            <Button type="submit" className="min-h-12" data-testid="button-landing-search"><Search aria-hidden /> بحث</Button>
          </form>
        </div>
        <div className="border-t-2 border-foreground">
          {top.map((shop) => (
            <Link key={shop.id} href={`/workshops/${shop.id}`} data-testid={`link-workshop-${shop.id}`} className="group flex items-center gap-4 border-b py-4 transition-colors hover:text-primary">
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-semibold">{shop.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{shop.specialty}</span>
              </span>
              <span className="shrink-0 text-start text-sm">
                {shop.ratingAvg !== null && <Stars value={shop.ratingAvg} />}
                <span className="block text-muted-foreground">{reviewCountLabel(shop.reviewCount)}</span>
              </span>
              <ArrowLeft aria-hidden className="size-5 shrink-0 transition-transform group-hover:-translate-x-1" />
            </Link>
          ))}
          <Link href="/workshops" className="flex min-h-14 items-center gap-2 font-semibold text-primary" data-testid="link-all-workshops">
            تصفح كل الورش <ArrowLeft aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const faqs = [
  ['هل أدفع عن طريق BookFix؟', 'لا. تدفع للورشة مباشرة بعد انتهاء العمل، وبالطريقة التي تتفقان عليها.'],
  ['هل السعر في العرض نهائي؟', 'العرض سعر تقديري مبني على وصفك. بعد الفحص والإصلاح تسجل الورشة السعر النهائي وملاحظاتها في صفحة الحجز.'],
  ['هل يلزمني قبول العرض؟', 'لا. تقدر تلغي الطلب قبل بدء العمل، وتطلب من ورشة ثانية.'],
  ['كيف تتحققون من الورش؟', 'تراجع الإدارة رقم السجل التجاري لكل ورشة قبل أن تظهر في نتائج البحث.'],
  ['صار خلاف مع الورشة، وش أسوي؟', 'افتح صفحة الحجز وقدّم شكوى، وتصل إلى إدارة BookFix لمراجعتها.'],
];

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <header className="relative z-20 border-b bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="BookFix، الصفحة الرئيسية"><Logo /></Link>
          <nav aria-label="القائمة الرئيسية" className="ms-auto flex items-center gap-1 sm:gap-2">
            <Link href="/workshops" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'hidden sm:inline-flex')} data-testid="link-browse">الورش</Link>
            <Link href="/sign-in" className={buttonVariants({ variant: 'ghost', size: 'sm' })} data-testid="link-sign-in">دخول</Link>
            <Link href="/sign-up" className={buttonVariants({ size: 'sm' })} data-testid="link-sign-up">حساب جديد</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative">
          <div className="mx-auto grid max-w-7xl md:min-h-[min(46rem,calc(100dvh-4rem))] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex flex-col justify-center px-4 pb-10 pt-10 sm:px-6 md:py-16 md:pe-12">
              <h1 className="text-[2.35rem] font-extrabold leading-[1.35] md:text-5xl md:leading-[1.35] lg:text-6xl lg:leading-[1.3]">
                اعرف السعر قبل ما توصل <span className="text-primary">الورشة</span>
              </h1>
              <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">
                اختر ورشة في الرياض، اشرح مشكلة سيارتك، ويوصلك عرض السعر داخل الموقع. إذا ناسبك، حدد موعدك.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/workshops" className={buttonVariants({ size: 'lg' })} data-testid="link-hero-browse">ابحث عن ورشة</Link>
                <Link href="/sign-up" className={buttonVariants({ size: 'lg', variant: 'outline' })} data-testid="link-hero-register">أنشئ حسابك</Link>
              </div>
              <p className="mt-10 hidden font-display text-sm font-semibold text-secondary-foreground md:block" lang="en" dir="ltr" style={{ textAlign: 'right' }}>Book. Track. Trust</p>
            </div>
            <div className="relative px-4 pb-4 sm:px-6 md:px-0 md:pb-0">
              <div className="absolute inset-x-0 top-0 h-72 bg-secondary md:inset-y-0 md:start-0 md:h-auto md:end-[calc((100vw-min(100vw,80rem))/-2)]">
                <img src={assetUrl('images/hero-garage.jpg')} alt="ميكانيكي يفحص محرك سيارة بيضاء داخل ورشة في الرياض" className="size-full object-cover object-[45%_35%]" fetchPriority="high" />
              </div>
              <div className="relative pt-48 md:absolute md:-bottom-10 md:-start-10 md:w-[25rem] md:pt-0">
                <JobCard />
              </div>
            </div>
          </div>
        </section>

        <WorkshopShelf />

        <section className="bg-brand-deep text-primary-foreground">
          <div className="mx-auto grid max-w-7xl md:grid-cols-[6fr_5fr]">
            <img src={assetUrl('images/quote-talk.jpg')} alt="صاحب سيارة وصاحب ورشة يراجعان ورقة العمل عند مدخل الورشة" loading="lazy" className="aspect-[4/3] w-full bg-primary/30 object-cover md:order-2 md:aspect-auto md:h-full" />
            <div className="px-4 py-14 sm:px-6 md:py-24 md:pe-16">
              <h2 className="text-2xl font-bold md:text-4xl">كل شيء مكتوب، لا شيء على الكلام</h2>
              <dl className="mt-8 space-y-7">
                {[
                  ['قبل الزيارة', 'السعر التقديري والمدة وملاحظة الورشة أمامك، والقرار لك.'],
                  ['أثناء العمل', 'حالة الطلب واضحة: بانتظار الوصول، قيد التنفيذ، مكتمل.'],
                  ['بعد الاستلام', 'السعر النهائي وملاحظات الإصلاح محفوظة، والتقييم متاح فقط لمن أكمل حجزًا.'],
                ].map(([term, text]) => (
                  <div key={term} className="grid gap-1 sm:grid-cols-[8rem_1fr]">
                    <dt className="font-display font-semibold text-[hsl(152_65%_62%)]">{term}</dt>
                    <dd className="text-primary-foreground/85">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-28">
          <div className="relative overflow-hidden rounded-3xl bg-primary text-primary-foreground md:grid md:grid-cols-[1fr_22rem]">
            <div className="p-6 sm:p-10 md:p-14">
              <h2 className="text-2xl font-bold md:text-4xl">عندك ورشة؟ خلّ الزبون يجيك وهو عارف السعر</h2>
              <p className="mt-4 max-w-[52ch] text-primary-foreground/90">سجّل ورشتك، أضف خدماتك وبداية أسعارها، ورد على الطلبات من جوالك. الزبون يدفع لك مباشرة، وعمولة المنصة تظهر لكل حجز مكتمل.</p>
              <Link href="/sign-up" className={cn(buttonVariants({ variant: 'success', size: 'lg' }), 'mt-8')} data-testid="link-register-workshop">سجّل ورشتك</Link>
            </div>
            <img src={assetUrl('images/workbench.jpg')} alt="مفاتيح ربط وفلتر زيت وفحمات مرتبة على طاولة عمل زرقاء" loading="lazy" className="h-52 w-full object-cover md:h-full" />
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 md:pb-28">
          <h2 className="mb-6 text-2xl font-bold md:text-3xl">قبل أن تحجز</h2>
          {faqs.map(([question, answer], index) => (
            <details key={question} className="group border-b" data-testid={`details-faq-${index}`}>
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {question}
                <Plus aria-hidden className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45" />
              </summary>
              <p className="max-w-[62ch] pb-5 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-4 py-8 text-sm sm:px-6">
          <Logo />
          <p className="font-semibold">احجز. تابع. ثق.</p>
          <nav aria-label="روابط أسفل الصفحة" className="flex gap-6 sm:ms-auto">
            <Link href="/workshops" className="py-2 hover:text-primary">الورش</Link>
            <Link href="/sign-in" className="py-2 hover:text-primary">دخول</Link>
            <Link href="/sign-up" className="py-2 hover:text-primary">حساب جديد</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
