import { useForm } from 'react-hook-form';
import { useCreateVehicle, useUpdateVehicle, type Vehicle } from '@workspace/api-client-react';
import { Field, SubmitButton } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotify } from '@/hooks/use-notify';
import { toLatinDigits, toNumber } from '@/lib/format';
import { minText } from '@/components/workshop-fields';

const makes = ['تويوتا', 'هيونداي', 'كيا', 'نيسان', 'فورد', 'شيفروليه', 'جمس', 'لكزس', 'هوندا', 'مازدا', 'ميتسوبيشي', 'سوزوكي', 'إم جي', 'شانجان', 'جيلي', 'مرسيدس', 'بي إم دبليو', 'جيب'];

interface Values {
  make: string;
  model: string;
  year: string;
  plateNumber: string;
}

export function VehicleForm({ vehicle, onSaved, onCancel }: { vehicle?: Vehicle; onSaved: (vehicle: Vehicle) => void; onCancel?: () => void }) {
  const notify = useNotify();
  const create = useCreateVehicle();
  const update = useUpdateVehicle();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    defaultValues: {
      make: vehicle?.make ?? '',
      model: vehicle?.model ?? '',
      year: vehicle ? String(vehicle.year) : '',
      plateNumber: vehicle?.plateNumber ?? '',
    },
  });

  const save = handleSubmit((values) => {
    const data = {
      make: values.make.trim(),
      model: values.model.trim(),
      year: toNumber(values.year) ?? 0,
      plateNumber: toLatinDigits(values.plateNumber),
    };
    const options = {
      onSuccess: (saved: Vehicle) => {
        notify.done(vehicle ? 'تم حفظ التعديلات' : 'تمت إضافة السيارة');
        onSaved(saved);
      },
      onError: notify.fail,
    };
    if (vehicle) update.mutate({ vehicleId: vehicle.id, data }, options);
    else create.mutate({ data }, options);
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        void save(event);
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="الشركة" error={errors.make?.message}>
          <Input list="car-makes" autoComplete="off" {...register('make', { validate: minText(1, 'اكتب الشركة') })} data-testid="input-make" />
        </Field>
        <Field label="الموديل" error={errors.model?.message}>
          <Input placeholder="كامري" {...register('model', { validate: minText(1, 'اكتب الموديل') })} data-testid="input-model" />
        </Field>
        <Field label="سنة الصنع" error={errors.year?.message}>
          <Input
            inputMode="numeric"
            maxLength={4}
            {...register('year', {
              validate: (value) => {
                const year = toNumber(value);
                return (year !== null && Number.isInteger(year) && year >= 1970 && year <= 2030) || 'سنة بين 1970 و2030';
              },
            })}
            data-testid="input-year"
          />
        </Field>
        <Field label="رقم اللوحة" error={errors.plateNumber?.message}>
          <Input placeholder="أ ب ج 1234" {...register('plateNumber', { validate: minText(2, 'اكتب رقم اللوحة') })} data-testid="input-plate" />
        </Field>
      </div>
      <datalist id="car-makes">{makes.map((make) => <option key={make} value={make} />)}</datalist>
      <div className="flex gap-2">
        <SubmitButton pending={create.isPending || update.isPending} testId="button-save-vehicle">{vehicle ? 'حفظ التعديلات' : 'إضافة السيارة'}</SubmitButton>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-vehicle">إلغاء</Button>}
      </div>
    </form>
  );
}
