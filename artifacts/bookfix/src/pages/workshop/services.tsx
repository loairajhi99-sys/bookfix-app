import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useCreateService, useDeleteService, useListMyServices, useUpdateService, type Service } from '@workspace/api-client-react';
import { ActionDialog, EmptyState, Field, PageHeader, QueryView, Toggle } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { minText } from '@/components/workshop-fields';
import { useNotify } from '@/hooks/use-notify';
import { formatDuration, formatMoney, toNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

function ServiceDialog({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const notify = useNotify();
  const create = useCreateService();
  const update = useUpdateService();
  const [active, setActive] = useState(service?.active ?? true);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      name: service?.name ?? '',
      description: service?.description ?? '',
      price: service ? String(service.basePrice) : '',
      minutes: service ? String(service.durationMinutes) : '',
    },
  });
  const save = handleSubmit((values) => {
    const data = {
      name: values.name.trim(),
      description: values.description.trim(),
      basePrice: toNumber(values.price) ?? 0,
      durationMinutes: toNumber(values.minutes) ?? 0,
      active,
    };
    const options = {
      onSuccess: () => {
        notify.done(service ? 'تم حفظ الخدمة' : 'تمت إضافة الخدمة');
        onClose();
      },
      onError: notify.fail,
    };
    if (service) update.mutate({ serviceId: service.id, data }, options);
    else create.mutate({ data }, options);
  });
  return (
    <ActionDialog open onClose={onClose} title={service ? 'تعديل الخدمة' : 'خدمة جديدة'} submitLabel={service ? 'حفظ التعديلات' : 'أضف الخدمة'} pending={create.isPending || update.isPending} onSubmit={() => void save()}>
      <Field label="اسم الخدمة" error={errors.name?.message}><Input placeholder="تغيير زيت وفلتر" {...register('name', { validate: minText(2, 'اكتب اسم الخدمة') })} data-testid="input-service-name" /></Field>
      <Field label="الوصف" hint="ماذا يشمل السعر؟" optional><Textarea className="min-h-20" {...register('description')} data-testid="input-service-description" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="يبدأ من (ر.س)" error={errors.price?.message}><Input inputMode="decimal" {...register('price', { validate: (value) => (toNumber(value) ?? -1) >= 0 || 'اكتب السعر بالأرقام' })} data-testid="input-service-price" /></Field>
        <Field label="المدة بالدقائق" error={errors.minutes?.message}><Input inputMode="numeric" {...register('minutes', { validate: (value) => { const n = toNumber(value); return (n !== null && Number.isInteger(n) && n >= 5) || '5 دقائق على الأقل'; } })} data-testid="input-service-minutes" /></Field>
      </div>
      <Toggle checked={active} onChange={setActive} label="متاحة للحجز" testId="toggle-service-form-active" />
    </ActionDialog>
  );
}

export default function WorkshopServices() {
  const query = useListMyServices();
  const update = useUpdateService();
  const remove = useDeleteService();
  const notify = useNotify();
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const add = <Button onClick={() => setEditing('new')} data-testid="button-add-service"><Plus aria-hidden /> أضف خدمة</Button>;

  const toggle = ({ id, workshopId: _workshopId, ...service }: Service, active: boolean) =>
    update.mutate({ serviceId: id, data: { ...service, active } }, { onSuccess: () => notify.done(active ? 'الخدمة متاحة للحجز' : 'أُوقفت الخدمة'), onError: notify.fail });

  return (
    <>
      <PageHeader title="الخدمات" note="السعر هنا سعر بداية. السعر الفعلي تحدده في عرضك لكل طلب." action={query.data?.length ? add : undefined} />
      <QueryView query={query}>
        {(services) =>
          services.length === 0 ? (
            <EmptyState title="لم تضف خدمات بعد" note="العميل يختار خدمة حتى يرسل طلبه، فابدأ بأكثر ما تعمل عليه." action={add} />
          ) : (
            <ul className="divide-y rounded-2xl border bg-card">
              {services.map((service) => (
                <li key={service.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 p-4 sm:p-5" data-testid={`row-service-${service.id}`}>
                  <div className={cn('min-w-0 flex-1 basis-56', !service.active && 'text-muted-foreground')}>
                    <h2 className="font-semibold">{service.name}</h2>
                    {service.description && <p className="text-sm text-muted-foreground">{service.description}</p>}
                    <p className="mt-1 text-sm">من <strong>{formatMoney(service.basePrice)}</strong>، حوالي {formatDuration(service.durationMinutes)}</p>
                  </div>
                  <Toggle checked={service.active} onChange={(next) => toggle(service, next)} disabled={update.isPending} label={service.active ? 'متاحة' : 'موقوفة'} testId={`toggle-service-${service.id}`} />
                  <div className="ms-auto flex">
                    <Button variant="ghost" size="icon" aria-label={`تعديل ${service.name}`} onClick={() => setEditing(service)} data-testid={`button-edit-service-${service.id}`}><Pencil /></Button>
                    <Button variant="ghost" size="icon" className="text-destructive" aria-label={`حذف ${service.name}`} onClick={() => setDeleting(service)} data-testid={`button-delete-service-${service.id}`}><Trash2 /></Button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      {editing && <ServiceDialog service={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ActionDialog open={deleting !== null} onClose={() => setDeleting(null)} title="حذف الخدمة؟" description={deleting ? `لن تظهر «${deleting.name}» للعملاء. إذا كان التوقف مؤقتًا، يكفي إيقافها.` : undefined} submitLabel="احذف الخدمة" danger pending={remove.isPending}
        onSubmit={() => deleting && remove.mutate({ serviceId: deleting.id }, { onSuccess: () => { notify.done('حُذفت الخدمة'); setDeleting(null); }, onError: notify.fail })} />
    </>
  );
}
