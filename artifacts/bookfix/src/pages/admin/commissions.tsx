import { useState } from 'react';
import { useListCommissions, useSettleCommission, type CommissionRow } from '@workspace/api-client-react';
import { ActionDialog, EmptyState, PageHeader, QueryView } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { useNotify } from '@/hooks/use-notify';
import { bookingCountLabel, formatMoney, formatNumber } from '@/lib/format';

export default function AdminCommissions() {
  const query = useListCommissions();
  const settle = useSettleCommission();
  const notify = useNotify();
  const [target, setTarget] = useState<CommissionRow | null>(null);
  return (
    <>
      <PageHeader title="العمولات" note="سجّل التسوية بعد استلام المبلغ من الورشة." />
      <QueryView query={query}>
        {(rows) => {
          const total = rows.reduce((sum, row) => sum + row.outstandingBalance, 0);
          return rows.length === 0 ? (
            <EmptyState title="لا توجد عمولات" note="تُحسب العمولة عند اكتمال كل حجز." />
          ) : (
            <>
              <p className="mb-6 rounded-2xl bg-brand-deep p-5 text-primary-foreground sm:p-6"><span className="block text-sm">إجمالي غير المسوى</span><strong className="font-display text-3xl" data-testid="text-total-outstanding">{formatMoney(total)}</strong></p>
              <ul className="divide-y rounded-2xl border bg-card">
                {rows.map((row) => (
                  <li key={row.workshopId} className="grid grid-cols-2 items-center gap-x-4 gap-y-3 p-4 sm:p-5 md:grid-cols-[2fr_1fr_1fr_auto]" data-testid={`row-commission-${row.workshopId}`}>
                    <div className="col-span-2 md:col-span-1"><h2 className="font-semibold">{row.workshopName}</h2><p className="text-sm text-muted-foreground">{row.commissionType === 'percentage' ? `${formatNumber(row.commissionValue)}% من السعر` : `${formatMoney(row.commissionValue)} لكل حجز`}، {bookingCountLabel(row.completedCount)}</p></div>
                    <p className="text-sm text-muted-foreground">الإجمالي<span className="block text-base font-medium text-foreground">{formatMoney(row.totalCommission)}</span></p>
                    <p className="text-sm text-muted-foreground">غير مسوى<span className="block text-base font-bold text-foreground">{formatMoney(row.outstandingBalance)}</span></p>
                    <Button size="sm" className="col-span-2 md:col-span-1" disabled={row.outstandingBalance <= 0} onClick={() => setTarget(row)} data-testid={`button-settle-${row.workshopId}`}>{row.outstandingBalance > 0 ? 'سجّل التسوية' : 'لا مبالغ مستحقة'}</Button>
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </QueryView>
      {target && (
        <ActionDialog open onClose={() => setTarget(null)} title="تأكيد التسوية" description={`هل استلمت ${formatMoney(target.outstandingBalance)} من ${target.workshopName}؟ سيصبح رصيد الورشة صفرًا، ولا يمكن التراجع.`} submitLabel="استلمت المبلغ" pending={settle.isPending}
          onSubmit={() => settle.mutate({ workshopId: target.workshopId }, { onSuccess: () => { notify.done('سُجلت التسوية'); setTarget(null); }, onError: notify.fail })} />
      )}
    </>
  );
}
