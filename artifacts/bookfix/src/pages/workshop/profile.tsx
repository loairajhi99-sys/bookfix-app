import { useForm } from 'react-hook-form';
import { useGetMyWorkshop, useUpdateMyWorkshop, type WorkshopAccount } from '@workspace/api-client-react';
import { PageHeader, Panel, QueryView, SubmitButton, WorkshopPill } from '@/components/kit';
import { toWorkshopInput, WorkshopFields, type WorkshopValues } from '@/components/workshop-fields';
import { useNotify } from '@/hooks/use-notify';
import { formatMoney, formatNumber } from '@/lib/format';
import { WorkshopNotice } from '@/pages/workshop/dashboard';

const toValues = (shop: WorkshopAccount): WorkshopValues => ({
  name: shop.name, phone: shop.phone, crNumber: shop.crNumber, city: shop.city, address: shop.address,
  specialty: shop.specialty, description: shop.description, workingHours: shop.workingHours,
  lat: shop.lat === null ? '' : String(shop.lat), lng: shop.lng === null ? '' : String(shop.lng),
});

function ShopForm({ shop }: { shop: WorkshopAccount }) {
  const form = useForm<WorkshopValues>({ defaultValues: toValues(shop) });
  const update = useUpdateMyWorkshop();
  const notify = useNotify();
  const save = form.handleSubmit((values) =>
    update.mutate(
      { data: toWorkshopInput(values) },
      {
        onSuccess: (next) => {
          form.reset(toValues(next as WorkshopAccount));
          notify.done('تم حفظ بيانات الورشة');
        },
        onError: notify.fail,
      },
    ),
  );
  return (
    <form noValidate onSubmit={(event) => void save(event)} className="space-y-6">
      <WorkshopFields form={form} />
      <SubmitButton pending={update.isPending} disabled={!form.formState.isDirty} testId="button-save-workshop">حفظ التعديلات</SubmitButton>
    </form>
  );
}

export default function WorkshopProfile() {
  const query = useGetMyWorkshop();
  return (
    <div className="max-w-3xl">
      <PageHeader title="بيانات الورشة" note="هذه البيانات تظهر للعملاء في صفحة ورشتك." action={query.data && <WorkshopPill status={query.data.status} />} />
      <QueryView query={query}>
        {(shop) => (
          <>
            <WorkshopNotice status={shop.status} />
            <p className="mb-5 rounded-2xl bg-secondary px-5 py-4 text-secondary-foreground" data-testid="text-commission">
              عمولة المنصة على كل حجز مكتمل: <strong>{shop.commissionType === 'percentage' ? `${formatNumber(shop.commissionValue)}% من السعر النهائي` : formatMoney(shop.commissionValue)}</strong>
            </p>
            <Panel><ShopForm key={shop.id} shop={shop} /></Panel>
          </>
        )}
      </QueryView>
    </div>
  );
}
