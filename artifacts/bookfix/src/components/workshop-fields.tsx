import type { UseFormReturn } from 'react-hook-form';
import { LocateFixed } from 'lucide-react';
import type { WorkshopInput } from '@workspace/api-client-react';
import { Field } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useLocationFix } from '@/hooks/use-location-fix';
import { toLatinDigits, toNumber } from '@/lib/format';

export interface WorkshopValues {
  name: string;
  phone: string;
  crNumber: string;
  city: string;
  address: string;
  specialty: string;
  description: string;
  workingHours: string;
  lat: string;
  lng: string;
}

export const emptyWorkshop: WorkshopValues = {
  name: '', phone: '', crNumber: '', city: 'الرياض', address: '', specialty: '', description: '', workingHours: '', lat: '', lng: '',
};

export const toWorkshopInput = (values: WorkshopValues): WorkshopInput => ({
  name: values.name.trim(),
  phone: toLatinDigits(values.phone),
  crNumber: toLatinDigits(values.crNumber),
  city: values.city.trim(),
  address: values.address.trim(),
  specialty: values.specialty.trim(),
  description: values.description.trim(),
  workingHours: values.workingHours.trim(),
  lat: toNumber(values.lat),
  lng: toNumber(values.lng),
});

export const minText = (length: number, message: string) => (value: string) => value.trim().length >= length || message;
export const phoneRule = (value: string) =>
  /^\+?[\d\s-]{8,16}$/.test(toLatinDigits(value)) || 'اكتب رقم جوال صحيح، مثل 05xxxxxxxx';

export function WorkshopFields({ form }: { form: UseFormReturn<WorkshopValues> }) {
  const { register, setValue, getValues, formState: { errors } } = form;
  const { locating, error: locationError, locate } = useLocationFix();
  const coordinate = (limit: number, other: 'lat' | 'lng') => (value: string) => {
    if (!value.trim()) return !getValues(other).trim() || 'أكمل خط العرض وخط الطول معًا';
    const number = toNumber(value);
    return (number !== null && Math.abs(number) <= limit) || 'القيمة غير صحيحة';
  };

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="اسم الورشة" error={errors.name?.message}>
        <Input {...register('name', { validate: minText(2, 'اكتب اسم الورشة') })} data-testid="input-workshop-name" />
      </Field>
      <Field label="جوال الورشة" error={errors.phone?.message}>
        <Input type="tel" dir="ltr" className="text-right" {...register('phone', { validate: phoneRule })} data-testid="input-workshop-phone" />
      </Field>
      <Field label="رقم السجل التجاري" hint="تراجعه الإدارة قبل اعتماد الورشة" error={errors.crNumber?.message}>
        <Input inputMode="numeric" dir="ltr" className="text-right" {...register('crNumber', { validate: minText(5, 'اكتب رقم السجل التجاري') })} data-testid="input-cr-number" />
      </Field>
      <Field label="المدينة" error={errors.city?.message}>
        <Input {...register('city', { validate: minText(2, 'اكتب اسم المدينة') })} data-testid="input-city" />
      </Field>
      <Field label="العنوان" hint="الحي والشارع وأقرب معلم" error={errors.address?.message} className="sm:col-span-2">
        <Input {...register('address', { validate: minText(2, 'اكتب عنوان الورشة') })} data-testid="input-address" />
      </Field>
      <Field label="التخصص" hint="مثل: ميكانيكا عامة، كهرباء، مكيفات" error={errors.specialty?.message}>
        <Input {...register('specialty', { validate: minText(2, 'اكتب تخصص الورشة') })} data-testid="input-specialty" />
      </Field>
      <Field label="ساعات العمل" hint="مثل: السبت إلى الخميس، 8 ص إلى 9 م" error={errors.workingHours?.message}>
        <Input {...register('workingHours', { validate: minText(2, 'اكتب ساعات العمل') })} data-testid="input-working-hours" />
      </Field>
      <Field label="وصف الورشة" hint="الخبرة، أنواع السيارات، وما يميز خدمتكم" error={errors.description?.message} className="sm:col-span-2">
        <Textarea {...register('description', { validate: minText(2, 'اكتب وصفًا قصيرًا') })} data-testid="input-description" />
      </Field>
      <fieldset className="rounded-2xl bg-muted p-4 sm:col-span-2">
        <legend className="float-start text-sm font-semibold">الموقع على الخريطة <span className="text-xs font-normal text-muted-foreground">اختياري</span></legend>
        <p className="clear-both mb-3 text-sm text-muted-foreground">يساعد العملاء على ترتيب الورش حسب الأقرب وفتح موقعك في خرائط Google.</p>
        <Button
          type="button"
          variant="secondary"
          disabled={locating}
          data-testid="button-use-location"
          onClick={() =>
            locate(({ lat, lng }) => {
              setValue('lat', lat.toFixed(6), { shouldDirty: true });
              setValue('lng', lng.toFixed(6), { shouldDirty: true });
              form.clearErrors(['lat', 'lng']);
            })
          }
        >
          <LocateFixed aria-hidden /> {locating ? 'جارٍ تحديد الموقع' : 'استخدم موقعي الحالي'}
        </Button>
        {locationError && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{locationError}</p>}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="خط العرض" error={errors.lat?.message}>
            <Input inputMode="decimal" dir="ltr" {...register('lat', { validate: coordinate(90, 'lng') })} data-testid="input-lat" />
          </Field>
          <Field label="خط الطول" error={errors.lng?.message}>
            <Input inputMode="decimal" dir="ltr" {...register('lng', { validate: coordinate(180, 'lat') })} data-testid="input-lng" />
          </Field>
        </div>
      </fieldset>
    </div>
  );
}
