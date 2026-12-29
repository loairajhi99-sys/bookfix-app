import { useState } from 'react';
import { useSearch } from 'wouter';
import {
  getListAdminWorkshopsQueryKey, useListAdminWorkshops, useSetWorkshopCommission, useSetWorkshopStatus,
  type CommissionInputCommissionType, type WorkshopAccount, type WorkshopAccountStatus, type WorkshopStatusInputStatus,
} from '@workspace/api-client-react';
import { ActionDialog, Chips, Detail, EmptyState, Field, PageHeader, QueryView, SelectBox, WorkshopPill } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotify } from '@/hooks/use-notify';
import { formatDate, formatMoney, formatNumber, mapsUrl, toNumber } from '@/lib/format';
import { workshopLabel, workshopStatuses } from '@/lib/labels';

const copy: Record<WorkshopStatusInputStatus, { title: string; note: string; submit: string; done: string }> = {
  approved: { title: 'اعتماد الورشة؟', note: 'ستظهر الورشة للعملاء وتستقبل الطلبات. تأكد من مطابقة السجل التجاري.', submit: 'اعتمد الورشة', done: 'اعتُمدت الورشة' },
  rejected: { title: 'رفض الورشة؟', note: 'لن تظهر الورشة للعملاء.', submit: 'ارفض الورشة', done: 'رُفضت الورشة' },
  suspended: { title: 'إيقاف الورشة؟', note: 'ستختفي الورشة من نتائج البحث حتى تعيد اعتمادها.', submit: 'أوقف الورشة', done: 'أُوقفت الورشة' },
};

function CommissionDialog({ shop, onClose }: { shop: WorkshopAccount; onClose: () => void }) {
  const [type, setType] = useState<CommissionInputCommissionType>(shop.commissionType);
  const [value, setValue] = useState(String(shop.commissionValue));
  const [error, setError] = useState<string>();
  const save = useSetWorkshopCommission();
  const notify = useNotify();
  return (
    <ActionDialog open onClose={onClose} title={`عمولة ${shop.name}`} submitLabel="حفظ العمولة" pending={save.isPending}
      onSubmit={() => {
        const amount = toNumber(value);
        if (amount === null || amount < 0) return setError('اكتب قيمة صحيحة');
        if (type === 'percentage' && amount > 100) return setError('النسبة لا تتجاوز 100');
        save.mutate({ workshopId: shop.id, data: { commissionType: type, commissionValue: amount } }, { onSuccess: () => { notify.done('تم حفظ العمولة'); onClose(); }, onError: notify.fail });
      }}>
      <Field label="طريقة الحساب">
        <SelectBox value={type} onChange={(event) => setType(event.target.value as CommissionInputCommissionType)} data-testid="select-commission-type">
          <option value="percentage">نسبة من السعر النهائي</option>
          <option value="flat">مبلغ ثابت لكل حجز</option>
        </SelectBox>
      </Field>
      <Field label={type === 'percentage' ? 'النسبة (%)' : 'المبلغ (ر.س)'} error={error}>
        <Input inputMode="decimal" value={value} onChange={(event) => { setValue(event.target.value); setError(undefined); }} data-testid="input-commission-value" />
      </Field>
    </ActionDialog>
  );
}

export default function AdminWorkshops() {
  const wanted = new URLSearchParams(useSearch()).get('status');
  const [status, setStatus] = useState<WorkshopAccountStatus | 'all'>(workshopStatuses.find((item) => item === wanted) ?? 'all');
  const [change, setChange] = useState<{ shop: WorkshopAccount; to: WorkshopStatusInputStatus } | null>(null);
  const [commission, setCommission] = useState<WorkshopAccount | null>(null);
  const params = status === 'all' ? undefined : { status };
  const query = useListAdminWorkshops(params, { query: { queryKey: getListAdminWorkshopsQueryKey(params) } });
  const setWorkshopStatus = useSetWorkshopStatus();
  const notify = useNotify();

  return (
    <>
      <PageHeader title="الورش" note="راجع السجل التجاري قبل الاعتماد." />
      <Chips label="حالة الورشة" value={status as WorkshopAccountStatus | 'all'} onChange={setStatus} options={[{ value: 'all', label: 'الكل' }, ...workshopStatuses.map((value) => ({ value, label: workshopLabel[value] }))]} />
      <QueryView query={query}>
        {(shops) =>
          shops.length === 0 ? (
            <EmptyState title={status === 'pending' ? 'لا توجد ورش بانتظار التحقق' : 'لا توجد ورش هنا'} note="تظهر الورش الجديدة هنا فور تسجيلها." />
          ) : (
            <ul className="space-y-4">
              {shops.map((shop) => (
                <li key={shop.id} className="rounded-2xl border bg-card p-4 sm:p-6" data-testid={`card-admin-workshop-${shop.id}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h2 className="text-lg font-semibold">{shop.name}</h2><p className="text-sm text-muted-foreground">{shop.specialty}، سُجلت {formatDate(shop.createdAt)}</p></div>
                    <WorkshopPill status={shop.status} />
                  </div>
                  <dl className="my-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Detail label="السجل التجاري"><span className="font-bold tracking-wide" data-testid={`text-cr-${shop.id}`}>{shop.crNumber}</span></Detail>
                    <Detail label="الجوال"><a href={`tel:${shop.phone}`} dir="ltr" className="inline-block hover:text-primary">{shop.phone}</a></Detail>
                    <Detail label="العمولة">{shop.commissionType === 'percentage' ? `${formatNumber(shop.commissionValue)}%` : `${formatMoney(shop.commissionValue)} لكل حجز`}</Detail>
                    <Detail label="الحجوزات">{formatNumber(shop.bookingCount)}</Detail>
                    <div className="col-span-2 lg:col-span-4"><Detail label="العنوان">{shop.address}، {shop.city} {shop.lat !== null && shop.lng !== null && <a href={mapsUrl(shop.lat, shop.lng)} target="_blank" rel="noreferrer" className="ms-2 text-primary underline underline-offset-4">على الخريطة</a>}</Detail></div>
                  </dl>
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    {shop.status !== 'approved' && <Button size="sm" onClick={() => setChange({ shop, to: 'approved' })} data-testid={`button-approve-${shop.id}`}>{shop.status === 'pending' ? 'اعتمد' : 'أعد الاعتماد'}</Button>}
                    {shop.status === 'pending' && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setChange({ shop, to: 'rejected' })} data-testid={`button-reject-${shop.id}`}>ارفض</Button>}
                    {shop.status === 'approved' && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setChange({ shop, to: 'suspended' })} data-testid={`button-suspend-${shop.id}`}>أوقف</Button>}
                    <Button size="sm" variant="outline" onClick={() => setCommission(shop)} data-testid={`button-commission-${shop.id}`}>عدّل العمولة</Button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      {change && (
        <ActionDialog open onClose={() => setChange(null)} title={copy[change.to].title} description={`${change.shop.name}، سجل تجاري ${change.shop.crNumber}. ${copy[change.to].note}`} submitLabel={copy[change.to].submit} danger={change.to !== 'approved'} pending={setWorkshopStatus.isPending}
          onSubmit={() => setWorkshopStatus.mutate({ workshopId: change.shop.id, data: { status: change.to } }, { onSuccess: () => { notify.done(copy[change.to].done); setChange(null); }, onError: notify.fail })} />
      )}
      {commission && <CommissionDialog shop={commission} onClose={() => setCommission(null)} />}
    </>
  );
}
