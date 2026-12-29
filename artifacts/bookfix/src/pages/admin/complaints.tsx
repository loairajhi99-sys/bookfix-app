import { useState } from 'react';
import { Link } from 'wouter';
import { useListComplaints, useResolveComplaint, type Complaint, type ComplaintStatus } from '@workspace/api-client-react';
import { ActionDialog, Chips, EmptyState, Field, PageHeader, QueryView } from '@/components/kit';
import { Button, buttonVariants } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useNotify } from '@/hooks/use-notify';
import { formatDate } from '@/lib/format';

export default function AdminComplaints() {
  const query = useListComplaints();
  const resolve = useResolveComplaint();
  const notify = useNotify();
  const [status, setStatus] = useState<ComplaintStatus>('open');
  const [target, setTarget] = useState<Complaint | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  return (
    <>
      <PageHeader title="الشكاوى" />
      <Chips label="حالة الشكوى" value={status as ComplaintStatus} onChange={setStatus} options={[{ value: 'open', label: 'مفتوحة', count: query.data?.filter((item) => item.status === 'open').length }, { value: 'resolved', label: 'تم حلها' }]} />
      <QueryView query={query}>
        {(all) => {
          const list = all.filter((item) => item.status === status);
          return list.length === 0 ? (
            <EmptyState title={status === 'open' ? 'لا توجد شكاوى مفتوحة' : 'لا توجد شكاوى محلولة'} note="تصل الشكاوى من صفحة الحجز عند العميل." />
          ) : (
            <ul className="grid gap-4 xl:grid-cols-2">
              {list.map((item) => (
                <li key={item.id} className="flex flex-col rounded-2xl border bg-card p-5" data-testid={`card-complaint-${item.id}`}>
                  <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">{item.customerName} <span className="font-normal text-muted-foreground">ضد</span> {item.workshopName}</h2><span className="text-sm text-muted-foreground">{formatDate(item.createdAt)}</span></div>
                  <p className="my-4 whitespace-pre-line">{item.message}</p>
                  {item.resolution && <div className="mb-4 rounded-xl bg-accent p-4 text-accent-foreground"><h3 className="text-sm font-semibold">القرار</h3><p className="whitespace-pre-line">{item.resolution}</p></div>}
                  <div className="mt-auto flex flex-wrap gap-2">
                    {item.status === 'open' && <Button size="sm" onClick={() => { setText(''); setError(undefined); setTarget(item); }} data-testid={`button-resolve-${item.id}`}>اكتب القرار</Button>}
                    <Link href={`/bookings/${item.bookingId}`} className={buttonVariants({ variant: 'outline', size: 'sm' })} data-testid={`link-complaint-booking-${item.id}`}>افتح الحجز {item.bookingId}</Link>
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </QueryView>
      <ActionDialog open={target !== null} onClose={() => setTarget(null)} title="حل الشكوى" description={target ? `${target.customerName} ضد ${target.workshopName}` : undefined} submitLabel="احفظ القرار وأغلق الشكوى" pending={resolve.isPending}
        onSubmit={() => {
          if (!target) return;
          if (text.trim().length < 2) return setError('اكتب القرار');
          resolve.mutate({ complaintId: target.id, data: { resolution: text.trim() } }, { onSuccess: () => { notify.done('أُغلقت الشكوى'); setTarget(null); }, onError: notify.fail });
        }}>
        <Field label="القرار" hint="ما الذي تحققت منه، وما الإجراء المتخذ؟" error={error}><Textarea rows={5} value={text} onChange={(event) => setText(event.target.value)} data-testid="input-resolution" /></Field>
      </ActionDialog>
    </>
  );
}
