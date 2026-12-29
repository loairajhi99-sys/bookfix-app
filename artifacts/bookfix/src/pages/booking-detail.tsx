import { useState } from 'react';
import { ArrowRight, Navigation, Phone } from 'lucide-react';
import { Link, useParams } from 'wouter';
import {
  getGetBookingQueryKey, useAcceptQuote, useCancelBooking, useCompleteBooking, useFileComplaint, useGetBooking,
  useQuoteBooking, useRejectBooking, useReviewBooking, useStartBooking, type Booking, type Me,
} from '@workspace/api-client-react';
import { SlotPicker, StatusTrack, type Slot } from '@/components/booking-parts';
import { ActionDialog, CalendarCard, Detail, Field, Panel, Plate, QueryView, StarPicker, Stars, StatusPill } from '@/components/kit';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useNotify } from '@/hooks/use-notify';
import { useSession } from '@/hooks/use-session';
import { formatDate, formatDateTime, formatMoney, isoToRiyadh, mapsUrl, photoUrl, riyadhToIso, timeSlots, toNumber, upcomingDays } from '@/lib/format';
import { cn } from '@/lib/utils';

type Role = NonNullable<Me['role']>;
type DialogName = 'accept' | 'cancel' | 'review' | 'complaint' | 'quote' | 'reject' | 'start' | 'complete';

function nextStep(booking: Booking, role: Role): string {
  const customer = role === 'customer';
  switch (booking.status) {
    case 'pending':
      return customer ? 'وصل طلبك إلى الورشة. ننتظر عرض السعر.' : role === 'workshop' ? 'اقرأ المشكلة وأرسل عرض السعر للعميل.' : 'الورشة لم ترسل عرض السعر بعد.';
    case 'quote_sent':
      return customer ? 'وصلك عرض السعر. إذا ناسبك، اقبله وحدد موعد الزيارة.' : 'العرض عند العميل، بانتظار رده.';
    case 'accepted':
      return customer ? 'موعدك مؤكد. توجه إلى الورشة في الوقت المحدد.' : 'العميل قبل العرض وحدد موعد الزيارة.';
    case 'in_progress':
      return customer ? 'السيارة في الورشة والعمل جارٍ.' : 'العمل جارٍ على السيارة.';
    case 'completed':
      return 'اكتمل العمل. الدفع للورشة مباشرة.';
    case 'cancelled':
      return 'أُلغي هذا الحجز.';
    case 'rejected':
      return booking.rejectReason ? `اعتذرت الورشة عن الطلب: ${booking.rejectReason}` : 'اعتذرت الورشة عن هذا الطلب.';
  }
}

function initialSlot(booking: Booking): Slot {
  const slot = isoToRiyadh(booking.preferredDate);
  if (!slot || !upcomingDays(21).some((day) => day.key === slot.day)) return { day: '', time: '' };
  return { day: slot.day, time: timeSlots(slot.day).some((item) => item.value === slot.time) ? slot.time : '' };
}

function Actions({ booking, role }: { booking: Booking; role: Role }) {
  const notify = useNotify();
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [text, setText] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [rating, setRating] = useState(0);
  const [slot, setSlot] = useState<Slot>({ day: '', time: '' });
  const [error, setError] = useState<string>();

  const accept = useAcceptQuote();
  const cancel = useCancelBooking();
  const reviewBooking = useReviewBooking();
  const complain = useFileComplaint();
  const quote = useQuoteBooking();
  const reject = useRejectBooking();
  const start = useStartBooking();
  const complete = useCompleteBooking();

  const open = (name: DialogName) => {
    setText('');
    setError(undefined);
    setDuration('');
    setRating(0);
    setPrice(name === 'complete' && booking.estimatedPrice !== null ? String(booking.estimatedPrice) : '');
    if (name === 'accept') setSlot(initialSlot(booking));
    setDialog(name);
  };
  const close = () => setDialog(null);
  const options = (message: string) => ({
    onSuccess: () => {
      close();
      notify.done(message);
    },
    onError: notify.fail,
  });
  const bookingId = booking.id;
  const note = text.trim() || undefined;
  const validPrice = () => {
    const value = toNumber(price);
    if (value !== null && value >= 0) return value;
    setError('اكتب السعر بالأرقام');
    return null;
  };

  const { status } = booking;
  const customer = role === 'customer';
  const workshop = role === 'workshop';
  const canCancel = customer && (status === 'pending' || status === 'quote_sent' || status === 'accepted');
  const canReview = customer && status === 'completed' && !booking.review;
  const phone = customer ? booking.workshopPhone : booking.customerPhone;

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {customer && status === 'quote_sent' && <Button variant="success" onClick={() => open('accept')} data-testid="button-accept">اقبل العرض وحدد الموعد</Button>}
        {canReview && <Button onClick={() => open('review')} data-testid="button-review">قيّم الورشة</Button>}
        {workshop && status === 'pending' && <Button onClick={() => open('quote')} data-testid="button-quote">أرسل عرض السعر</Button>}
        {workshop && status === 'accepted' && <Button onClick={() => open('start')} data-testid="button-start">ابدأ العمل</Button>}
        {workshop && status === 'in_progress' && <Button variant="success" onClick={() => open('complete')} data-testid="button-complete">أنهِ العمل</Button>}
        {phone && status !== 'cancelled' && status !== 'rejected' && <a href={`tel:${phone}`} className={buttonVariants({ variant: 'outline' })} data-testid="link-call"><Phone aria-hidden /> {customer ? 'اتصل بالورشة' : 'اتصل بالعميل'}</a>}
        {workshop && status === 'pending' && <Button variant="ghost" className="text-destructive" onClick={() => open('reject')} data-testid="button-reject">اعتذر عن الطلب</Button>}
        {canCancel && <Button variant="ghost" className="text-destructive" onClick={() => open('cancel')} data-testid="button-cancel">ألغِ الحجز</Button>}
        {customer && !booking.hasOpenComplaint && <Button variant="ghost" className="text-muted-foreground" onClick={() => open('complaint')} data-testid="button-complaint">قدّم شكوى</Button>}
      </div>

      <ActionDialog open={dialog === 'accept'} onClose={close} title="حدد موعد الزيارة" description={booking.estimatedPrice !== null ? `بقبولك العرض توافق على سعر تقديري ${formatMoney(booking.estimatedPrice)}.` : undefined} submitLabel="أكد الموعد" pending={accept.isPending}
        onSubmit={() => {
          if (!slot.day || !slot.time) return setError('اختر اليوم والوقت');
          accept.mutate({ bookingId, data: { scheduledDate: riyadhToIso(slot.day, slot.time) } }, options('تأكد موعدك'));
        }}>
        <SlotPicker value={slot} onChange={(next) => { setSlot(next); setError(undefined); }} error={error} />
      </ActionDialog>

      <ActionDialog open={dialog === 'cancel'} onClose={close} title="إلغاء الحجز؟" description="سيصل الإلغاء إلى الورشة، ولا يمكن التراجع عنه." submitLabel="ألغِ الحجز" danger pending={cancel.isPending} onSubmit={() => cancel.mutate({ bookingId }, options('أُلغي الحجز'))} />

      <ActionDialog open={dialog === 'review'} onClose={close} title={`كيف كانت تجربتك مع ${booking.workshopName}؟`} submitLabel="انشر التقييم" pending={reviewBooking.isPending}
        onSubmit={() => {
          if (!rating) return setError('اختر عدد النجوم');
          reviewBooking.mutate({ bookingId, data: { rating, comment: note } }, options('شكرًا، نُشر تقييمك'));
        }}>
        <div><StarPicker value={rating} onChange={(value) => { setRating(value); setError(undefined); }} />{error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}</div>
        <Field label="تعليقك" optional><Textarea value={text} onChange={(event) => setText(event.target.value)} data-testid="input-review" /></Field>
      </ActionDialog>

      <ActionDialog open={dialog === 'complaint'} onClose={close} title="تقديم شكوى" description="تصل الشكوى إلى إدارة BookFix لمراجعتها." submitLabel="أرسل الشكوى" pending={complain.isPending}
        onSubmit={() => {
          if (text.trim().length < 5) return setError('اشرح ما حدث بتفصيل أكثر');
          complain.mutate({ bookingId, data: { message: text.trim() } }, options('وصلت شكواك إلى الإدارة'));
        }}>
        <Field label="ماذا حدث؟" error={error}><Textarea value={text} onChange={(event) => setText(event.target.value)} rows={5} data-testid="input-complaint" /></Field>
      </ActionDialog>

      <ActionDialog open={dialog === 'quote'} onClose={close} title="عرض السعر" description={`${booking.serviceName}، ${booking.vehicleName}. السعر المبدئي للخدمة ${formatMoney(booking.servicePrice)}.`} submitLabel="أرسل العرض" pending={quote.isPending}
        onSubmit={() => {
          const value = validPrice();
          if (value === null) return;
          quote.mutate({ bookingId, data: { estimatedPrice: value, note, duration: duration.trim() || undefined } }, options('وصل العرض إلى العميل'));
        }}>
        <Field label="السعر التقديري (ر.س)" error={error}><Input inputMode="decimal" value={price} onChange={(event) => { setPrice(event.target.value); setError(undefined); }} className="text-lg font-bold" data-testid="input-price" /></Field>
        <Field label="المدة المتوقعة" optional><Input value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="مثل: ساعتان" data-testid="input-duration" /></Field>
        <Field label="ملاحظة للعميل" hint="ماذا يشمل السعر؟ وهل قد يتغير بعد الفحص؟" optional><Textarea value={text} onChange={(event) => setText(event.target.value)} data-testid="input-quote-note" /></Field>
      </ActionDialog>

      <ActionDialog open={dialog === 'reject'} onClose={close} title="الاعتذار عن الطلب" description="يظهر السبب للعميل حتى يبحث عن ورشة مناسبة." submitLabel="أرسل الاعتذار" danger pending={reject.isPending}
        onSubmit={() => {
          if (text.trim().length < 2) return setError('اكتب سبب الاعتذار');
          reject.mutate({ bookingId, data: { reason: text.trim() } }, options('أُرسل الاعتذار إلى العميل'));
        }}>
        <Field label="السبب" error={error}><Textarea value={text} onChange={(event) => setText(event.target.value)} data-testid="input-reject-reason" /></Field>
      </ActionDialog>

      <ActionDialog open={dialog === 'start'} onClose={close} title="وصلت السيارة؟" description="تتحول حالة الحجز إلى «قيد التنفيذ» ويراها العميل. بعدها لا يمكن للعميل إلغاء الحجز." submitLabel="ابدأ العمل" pending={start.isPending} onSubmit={() => start.mutate({ bookingId }, options('بدأ العمل على السيارة'))} />

      <ActionDialog open={dialog === 'complete'} onClose={close} title="إنهاء العمل" description="السعر النهائي هو ما يدفعه العميل لك مباشرة، وتُحسب عليه عمولة المنصة." submitLabel="أكد الإنهاء" pending={complete.isPending}
        onSubmit={() => {
          const value = validPrice();
          if (value === null) return;
          complete.mutate({ bookingId, data: { finalPrice: value, repairNotes: note } }, options('اكتمل الحجز'));
        }}>
        <Field label="السعر النهائي (ر.س)" error={error}><Input inputMode="decimal" value={price} onChange={(event) => { setPrice(event.target.value); setError(undefined); }} className="text-lg font-bold" data-testid="input-final-price" /></Field>
        <Field label="ملاحظات الإصلاح" hint="القطع المستبدلة وأي توصيات للعميل" optional><Textarea value={text} onChange={(event) => setText(event.target.value)} data-testid="input-repair-notes" /></Field>
      </ActionDialog>
    </>
  );
}

export default function BookingDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { me } = useSession();
  const query = useGetBooking(id, { query: { enabled: id > 0, queryKey: getGetBookingQueryKey(id), refetchInterval: 30_000 } });
  const role = me?.role;
  if (!role) return null;
  const back = role === 'customer' ? '/bookings' : role === 'workshop' ? '/workshop/requests' : '/admin/bookings';

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={back} className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="link-back"><ArrowRight aria-hidden className="size-4" /> {role === 'workshop' ? 'كل الطلبات' : 'كل الحجوزات'}</Link>
      <QueryView query={query}>
        {(booking) => (
          <div className="space-y-5">
            <CalendarCard title={<h1 className="text-xl font-bold">{booking.serviceName}</h1>} aside={<span className="shrink-0 text-sm">حجز {booking.id}</span>}>
              <div className="space-y-6 p-4 sm:p-7">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusPill status={booking.status} />
                  <p className="min-w-0 flex-1 basis-60 font-medium" data-testid="text-next-step">{nextStep(booking, role)}</p>
                </div>
                <StatusTrack status={booking.status} />
                {(booking.estimatedPrice !== null || booking.finalPrice !== null) && (
                  <div className="flex flex-wrap gap-x-10 gap-y-4 border-t pt-5">
                    {booking.finalPrice !== null && <div><p className="text-sm text-muted-foreground">السعر النهائي</p><p className="font-display text-3xl font-bold" data-testid="text-final-price">{formatMoney(booking.finalPrice)}</p></div>}
                    {booking.estimatedPrice !== null && <div><p className="text-sm text-muted-foreground">السعر التقديري</p><p className={cn('font-display font-bold', booking.finalPrice === null ? 'text-3xl' : 'text-xl leading-10')} data-testid="text-estimated-price">{formatMoney(booking.estimatedPrice)}</p></div>}
                    {booking.quoteDuration && <div><p className="text-sm text-muted-foreground">المدة المتوقعة</p><p className="font-display text-xl font-semibold leading-10">{booking.quoteDuration}</p></div>}
                  </div>
                )}
                {booking.quoteNote && <div><p className="text-sm text-muted-foreground">ملاحظة الورشة</p><p className="whitespace-pre-line">{booking.quoteNote}</p></div>}
                {booking.hasOpenComplaint && <p className="rounded-xl bg-[hsl(40_90%_90%)] px-4 py-3 text-sm font-medium text-[hsl(28_85%_24%)]" data-testid="status-complaint">توجد شكوى مفتوحة على هذا الحجز، وهي عند الإدارة للمراجعة.</p>}
                <Actions booking={booking} role={role} />
              </div>
            </CalendarCard>

            <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
              <Panel title="المشكلة">
                <p className="whitespace-pre-line" data-testid="text-description">{booking.description}</p>
                {me.photoUploadsEnabled && booking.photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {booking.photos.map((path, index) => (
                      <a key={path} href={photoUrl(path)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl bg-muted" data-testid={`link-photo-${index}`}><img src={photoUrl(path)} alt={`صورة المشكلة ${index + 1}`} loading="lazy" className="aspect-square w-full object-cover" /></a>
                    ))}
                  </div>
                )}
                {booking.repairNotes && <div className="mt-5 border-t pt-4"><h3 className="mb-1 font-semibold">ملاحظات الإصلاح</h3><p className="whitespace-pre-line" data-testid="text-repair-notes">{booking.repairNotes}</p></div>}
                {booking.review && (
                  <div className="mt-5 border-t pt-4" data-testid="text-review">
                    <h3 className="mb-1 font-semibold">{role === 'customer' ? 'تقييمك' : 'تقييم العميل'}</h3>
                    <Stars value={booking.review.rating} />
                    {booking.review.comment && <p className="mt-1 whitespace-pre-line">{booking.review.comment}</p>}
                  </div>
                )}
              </Panel>
              <Panel title="التفاصيل">
                <dl className="space-y-4">
                  {role !== 'workshop' && <Detail label="الورشة"><Link href={`/workshops/${booking.workshopId}`} className="text-primary underline-offset-4 hover:underline">{booking.workshopName}</Link><span className="block text-sm font-normal text-muted-foreground">{booking.workshopAddress}</span></Detail>}
                  {role !== 'customer' && <Detail label="العميل">{booking.customerName}{booking.customerPhone && <span dir="ltr" className="block text-right text-sm font-normal text-muted-foreground">{booking.customerPhone}</span>}</Detail>}
                  <Detail label="السيارة"><span className="flex flex-wrap items-center gap-2">{booking.vehicleName} <Plate value={booking.plateNumber} /></span></Detail>
                  {booking.scheduledDate
                    ? <Detail label="موعد الزيارة">{formatDateTime(booking.scheduledDate)}</Detail>
                    : <Detail label="الموعد المفضل">{formatDateTime(booking.preferredDate)}</Detail>}
                  <Detail label="تاريخ الطلب">{formatDate(booking.createdAt)}</Detail>
                  {role !== 'customer' && booking.commissionAmount !== null && <Detail label="عمولة المنصة">{formatMoney(booking.commissionAmount)} <span className="text-sm font-normal text-muted-foreground">({booking.commissionSettled ? 'تمت تسويتها' : 'غير مسواة'})</span></Detail>}
                </dl>
                {role === 'customer' && booking.workshopLat !== null && booking.workshopLng !== null && (
                  <a href={mapsUrl(booking.workshopLat, booking.workshopLng)} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: 'secondary' }), 'mt-5 w-full')} data-testid="link-map"><Navigation aria-hidden /> الطريق إلى الورشة</a>
                )}
              </Panel>
            </div>
          </div>
        )}
      </QueryView>
    </div>
  );
}
