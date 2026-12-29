import { useState } from 'react';
import { useListUsers } from '@workspace/api-client-react';
import { Chips, EmptyState, PageHeader, QueryView } from '@/components/kit';
import { bookingCountLabel, formatDate, formatNumber } from '@/lib/format';
import { roleLabel } from '@/lib/labels';

export default function AdminUsers() {
  const query = useListUsers();
  const [role, setRole] = useState('all');
  return (
    <>
      <PageHeader title="المستخدمون" />
      <Chips label="نوع الحساب" value={role} onChange={setRole} options={[{ value: 'all', label: 'الكل' }, { value: 'customer', label: 'العملاء' }, { value: 'workshop', label: 'أصحاب الورش' }, { value: 'admin', label: 'الإدارة' }]} />
      <QueryView query={query} rows={5}>
        {(users) => {
          const list = users.filter((user) => role === 'all' || user.role === role);
          return list.length === 0 ? (
            <EmptyState title="لا يوجد مستخدمون هنا" note="تظهر الحسابات الجديدة بعد التسجيل." />
          ) : (
            <ul className="divide-y rounded-2xl border bg-card">
              {list.map((user) => (
                <li key={user.id} className="grid gap-x-5 gap-y-2 p-4 sm:p-5 md:grid-cols-[2fr_2fr_1fr_1fr] md:items-center" data-testid={`row-user-${user.id}`}>
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground">{user.name.trim().charAt(0) || 'م'}</span>
                    <div><h2 className="font-semibold">{user.name || 'بدون اسم'}</h2><p className="text-sm text-muted-foreground">{user.role ? roleLabel[user.role] ?? user.role : 'لم يكمل التسجيل'}</p></div>
                  </div>
                  <div className="min-w-0 text-sm">
                    {user.phone && <a href={`tel:${user.phone}`} dir="ltr" className="block w-fit hover:text-primary">{user.phone}</a>}
                    {user.email && <span dir="ltr" className="block w-fit max-w-full break-all text-muted-foreground">{user.email}</span>}
                  </div>
                  <p className="text-sm">{bookingCountLabel(user.bookingCount)}{user.bookingCount > 0 && <span className="text-muted-foreground">، اكتمل {formatNumber(user.completedCount)}</span>}</p>
                  <p className="text-sm text-muted-foreground">انضم {formatDate(user.createdAt)}</p>
                </li>
              ))}
            </ul>
          );
        }}
      </QueryView>
    </>
  );
}
