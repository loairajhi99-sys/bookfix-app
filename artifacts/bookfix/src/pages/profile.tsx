import { useClerk } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { getGetMeQueryKey, useUpdateProfile, type Me } from '@workspace/api-client-react';
import { basePath } from '@/components/app-shell';
import { Field, PageHeader, Panel, SubmitButton } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { minText, phoneRule } from '@/components/workshop-fields';
import { useNotify } from '@/hooks/use-notify';
import { useSession } from '@/hooks/use-session';
import { toLatinDigits } from '@/lib/format';

function ProfileForm({ me }: { me: Me }) {
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const update = useUpdateProfile();
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm({ defaultValues: { name: me.name, phone: me.phone ?? '' } });
  const save = handleSubmit((values) =>
    update.mutate(
      { data: { name: values.name.trim(), phone: toLatinDigits(values.phone) } },
      {
        onSuccess: (next) => {
          queryClient.setQueryData(getGetMeQueryKey(), next);
          reset({ name: next.name, phone: next.phone ?? '' });
          notify.done('تم حفظ بياناتك');
        },
        onError: notify.fail,
      },
    ),
  );
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="حسابي" />
      <Panel>
        <form noValidate onSubmit={(event) => void save(event)} className="space-y-5">
          <Field label="الاسم" error={errors.name?.message}><Input autoComplete="name" {...register('name', { validate: minText(2, 'اكتب اسمك') })} data-testid="input-name" /></Field>
          <Field label="رقم الجوال" hint="يظهر للطرف الآخر في صفحة الحجز" error={errors.phone?.message}><Input type="tel" autoComplete="tel" dir="ltr" className="text-right" {...register('phone', { validate: phoneRule })} data-testid="input-phone" /></Field>
          {me.email && <div><p className="text-sm font-semibold">البريد الإلكتروني</p><p className="text-muted-foreground" dir="ltr" style={{ textAlign: 'right' }} data-testid="text-email">{me.email}</p></div>}
          <SubmitButton pending={update.isPending} disabled={!isDirty} testId="button-save-profile">حفظ التعديلات</SubmitButton>
        </form>
      </Panel>
      <Button variant="outline" className="text-destructive" onClick={() => void signOut({ redirectUrl: basePath || '/' })} data-testid="button-sign-out"><LogOut aria-hidden className="-scale-x-100" /> تسجيل الخروج</Button>
    </div>
  );
}

export default function ProfilePage() {
  const { me } = useSession();
  return me ? <ProfileForm key={me.id} me={me} /> : null;
}
