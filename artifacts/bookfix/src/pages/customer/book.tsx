import { useState, type ReactNode } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { getGetWorkshopQueryKey, useCreateBooking, useGetWorkshop, useListVehicles } from '@workspace/api-client-react';
import { SlotPicker, type Slot } from '@/components/booking-parts';
import { EmptyState, Field, Plate, QueryView, SubmitButton } from '@/components/kit';
import { PhotoUploader } from '@/components/photo-uploader';
import { Button, buttonVariants } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { VehicleForm } from '@/components/vehicle-form';
import { useNotify } from '@/hooks/use-notify';
import { useSession } from '@/hooks/use-session';
import { formatDuration, formatMoney, riyadhToIso } from '@/lib/format';
import { cn } from '@/lib/utils';

function Step({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
  return (
    <section className="border-t py-7">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{error}</p>}
    </section>
  );
}

const optionClass = (selected: boolean) =>
  cn('flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border-2 bg-card p-4 text-start transition-colors', selected ? 'border-primary bg-secondary/40' : 'hover:border-primary/40');

export default function BookPage() {
  const workshopId = Number(useParams<{ workshopId: string }>().workshopId);
  const preselected = Number(new URLSearchParams(useSearch()).get('service')) || null;
  const [, setLocation] = useLocation();
  const { me } = useSession();
  const notify = useNotify();
  const shop = useGetWorkshop(workshopId, { query: { enabled: workshopId > 0, queryKey: getGetWorkshopQueryKey(workshopId) } });
  const vehicles = useListVehicles();
  const create = useCreateBooking();

  const [serviceId, setServiceId] = useState<number | null>(preselected);
  const [pickedVehicle, setPickedVehicle] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [description, setDescription] = useState('');
  const [slot, setSlot] = useState<Slot>({ day: '', time: '' });
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [tried, setTried] = useState(false);

  const services = shop.data?.services.filter((service) => service.active) ?? [];
  const service = services.find((item) => item.id === serviceId);
  const vehicleId = pickedVehicle ?? (vehicles.data?.length === 1 ? vehicles.data[0].id : null);
  const errors = {
    service: service ? undefined : 'اختر الخدمة المطلوبة',
    vehicle: vehicleId ? undefined : 'اختر السيارة أو أضف سيارة جديدة',
    description: description.trim().length >= 5 ? undefined : 'اكتب وصفًا أوضح للمشكلة',
    slot: slot.day && slot.time ? undefined : 'اختر اليوم والوقت المناسبين لك',
  };

  const submit = () => {
    setTried(true);
    if (!service || !vehicleId || errors.description || errors.slot) {
      requestAnimationFrame(() => document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center' }));
      return;
    }
    create.mutate(
      {
        data: {
          workshopId,
          serviceId: service.id,
          vehicleId,
          description: description.trim(),
          preferredDate: riyadhToIso(slot.day, slot.time),
          ...(me?.photoUploadsEnabled && photos.length ? { photos } : {}),
        },
      },
      {
        onSuccess: (booking) => {
          notify.done('وصل طلبك إلى الورشة');
          setLocation(`/bookings/${booking.id}`);
        },
        onError: notify.fail,
      },
    );
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/workshops/${workshopId}`} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="link-back"><ArrowRight aria-hidden className="size-4" /> صفحة الورشة</Link>
      <QueryView query={shop}>
        {({ workshop }) =>
          services.length === 0 ? (
            <EmptyState title="لا توجد خدمات متاحة" note="لم تضف هذه الورشة خدمات للحجز بعد." action={<Link href="/workshops" className={buttonVariants({ variant: 'outline' })}>اختر ورشة أخرى</Link>} />
          ) : (
            <>
              <h1 className="text-2xl font-bold md:text-3xl">اطلب عرض سعر</h1>
              <p className="mb-7 mt-1 text-muted-foreground">من {workshop.name}. لا يلزمك قبول العرض.</p>

              <Step title="الخدمة" error={tried ? errors.service : undefined}>
                <div className="space-y-2" role="radiogroup" aria-label="الخدمة">
                  {services.map((item) => (
                    <button key={item.id} type="button" role="radio" aria-checked={item.id === serviceId} onClick={() => setServiceId(item.id)} className={optionClass(item.id === serviceId)} data-testid={`button-service-${item.id}`}>
                      <span><span className="block font-semibold">{item.name}</span><span className="text-sm text-muted-foreground">حوالي {formatDuration(item.durationMinutes)}</span></span>
                      <span className="shrink-0 text-sm">من <strong>{formatMoney(item.basePrice)}</strong></span>
                    </button>
                  ))}
                </div>
              </Step>

              <Step title="السيارة" error={tried ? errors.vehicle : undefined}>
                <QueryView query={vehicles} rows={1}>
                  {(list) => (
                    <div className="space-y-2">
                      {list.length > 0 && (
                        <div role="radiogroup" aria-label="السيارة" className="space-y-2">
                          {list.map((vehicle) => (
                            <button key={vehicle.id} type="button" role="radio" aria-checked={vehicle.id === vehicleId} onClick={() => setPickedVehicle(vehicle.id)} className={optionClass(vehicle.id === vehicleId)} data-testid={`button-vehicle-${vehicle.id}`}>
                              <span className="font-semibold">{vehicle.make} {vehicle.model} {vehicle.year}</span><Plate value={vehicle.plateNumber} />
                            </button>
                          ))}
                        </div>
                      )}
                      {adding || list.length === 0 ? (
                        <div className="rounded-2xl border bg-card p-4">
                          <h3 className="mb-3 font-semibold">{list.length ? 'سيارة جديدة' : 'أضف سيارتك أولًا'}</h3>
                          <VehicleForm onSaved={(vehicle) => { setPickedVehicle(vehicle.id); setAdding(false); }} onCancel={list.length ? () => setAdding(false) : undefined} />
                        </div>
                      ) : (
                        <Button variant="ghost" onClick={() => setAdding(true)} className="text-primary" data-testid="button-add-vehicle"><Plus aria-hidden /> سيارة أخرى</Button>
                      )}
                    </div>
                  )}
                </QueryView>
              </Step>

              <form noValidate onSubmit={(event) => { event.preventDefault(); submit(); }}>
                <Step title="المشكلة">
                  <Field label="وصف المشكلة" hint="متى تظهر؟ هل فيه صوت أو لمبة تحذير؟ كلما كان الوصف أوضح كان السعر أدق." error={tried ? errors.description : undefined}>
                    <Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={5} data-testid="input-problem" />
                  </Field>
                  {me?.photoUploadsEnabled && <div className="mt-5"><PhotoUploader photos={photos} onChange={setPhotos} onBusy={setUploading} /></div>}
                </Step>
                <Step title="الموعد المفضل">
                  <SlotPicker value={slot} onChange={setSlot} error={tried ? errors.slot : undefined} />
                  <p className="mt-3 text-sm text-muted-foreground">تؤكد الموعد النهائي عند قبول عرض السعر.</p>
                </Step>
                <SubmitButton pending={create.isPending} disabled={uploading} className="min-h-13 w-full text-base" testId="button-submit-booking">{uploading ? 'جارٍ رفع الصور' : 'أرسل الطلب إلى الورشة'}</SubmitButton>
                <p className="mt-3 text-center text-sm text-muted-foreground">الدفع للورشة مباشرة بعد انتهاء العمل.</p>
              </form>
            </>
          )
        }
      </QueryView>
    </div>
  );
}
