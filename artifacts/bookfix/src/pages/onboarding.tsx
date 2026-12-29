import { useEffect, useRef, useState } from 'react';
import { useClerk } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { CarFront, Check, Store } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Redirect, useLocation } from 'wouter';
import { getGetMeQueryKey, useCompleteOnboarding, type OnboardingInputRole } from '@workspace/api-client-react';
import { basePath, NEXT_KEY, SessionError } from '@/components/app-shell';
import { DevRoleSwitch } from '@/components/dev-role-switch';
import { Field, Logo, SkeletonRows, SubmitButton } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { emptyWorkshop, minText, phoneRule, toWorkshopInput, WorkshopFields, type WorkshopValues } from '@/components/workshop-fields';
import { useNotify } from '@/hooks/use-notify';
import { useSession } from '@/hooks/use-session';
import { toLatinDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

const choices = [
  { value: 'customer' as const, title: 'صاحب سيارة', note: 'أبحث عن ورشة وأطلب عرض سعر', icon: CarFront },
  { value: 'workshop' as const, title: 'صاحب ورشة', note: 'أستقبل الطلبات وأرسل عروض الأسعار', icon: Store },
];

export default function OnboardingPage() {
  const { isLoaded, isSignedIn, me, query } = useSession();
  const { signOut } = useClerk();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const complete = useCompleteOnboarding();
  const [role, setRole] = useState<OnboardingInputRole | null>(null);
  const account = useForm<{ name: string; phone: string }>({ defaultValues: { name: '', phone: '' } });
  const workshop = useForm<WorkshopValues>({ defaultValues: emptyWorkshop });
  const filled = useRef(false);
  const finishing = useRef(false);
  const { reset } = account;

  useEffect(() => {
    if (me && !filled.current) {
      filled.current = true;
      reset({ name: me.name ?? '', phone: me.phone ?? '' });
    }
  }, [me, reset]);

  if (!isLoaded) return <div className="mx-auto max-w-2xl px-4 py-16"><SkeletonRows /></div>;
  if (!isSignedIn) return <Redirect to="/" replace />;
  if (!me) {
    return query.isError
      ? <SessionError error={query.error} onRetry={() => void query.refetch()} />
      : <div className="mx-auto max-w-2xl px-4 py-16"><SkeletonRows /></div>;
  }
  if (me.role && !finishing.current) return <Redirect to="/" replace />;

  const submit = async () => {
    if (!role) return;
    const accountOk = await account.trigger(undefined, { shouldFocus: true });
    const workshopOk = role === 'customer' || (await workshop.trigger(undefined, { shouldFocus: accountOk }));
    if (!accountOk || !workshopOk) return;
    const values = account.getValues();
    complete.mutate(
      {
        data: {
          role,
          name: values.name.trim(),
          phone: toLatinDigits(values.phone),
          ...(role === 'workshop' ? { workshop: toWorkshopInput(workshop.getValues()) } : {}),
        },
      },
      {
        onSuccess: (next) => {
          finishing.current = true;
          const target = sessionStorage.getItem(NEXT_KEY);
          sessionStorage.removeItem(NEXT_KEY);
          queryClient.setQueryData(getGetMeQueryKey(), next);
          setLocation(role === 'customer' && target ? target : '/', { replace: true });
        },
        onError: notify.fail,
      },
    );
  };

  return (
    <div className="min-h-[100dvh]">
      <DevRoleSwitch me={me} />
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Logo />
          <Button variant="ghost" size="sm" onClick={() => void signOut({ redirectUrl: basePath || '/' })} data-testid="button-sign-out">خروج</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 md:py-14">
        <h1 className="text-3xl font-bold md:text-4xl">حيّاك الله. كيف بتستخدم BookFix؟</h1>
        <p className="mt-2 text-muted-foreground">اختر نوع الحساب، ثم أكمل بياناتك.</p>

        <div role="radiogroup" aria-label="نوع الحساب" className="mt-7 grid gap-3 sm:grid-cols-2">
          {choices.map((choice) => {
            const selected = role === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                role="radio"
                aria-checked={selected}
                data-testid={`button-role-${choice.value}`}
                onClick={() => setRole(choice.value)}
                className={cn('relative flex items-center gap-4 rounded-2xl border-2 bg-card p-5 text-start transition-colors', selected ? 'border-primary' : 'hover:border-primary/40')}
              >
                <choice.icon aria-hidden className="size-9 shrink-0 text-primary" strokeWidth={1.6} />
                <span>
                  <span className="block font-display text-lg font-semibold">{choice.title}</span>
                  <span className="block text-sm text-muted-foreground">{choice.note}</span>
                </span>
                {selected && <span className="absolute end-3 top-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden className="size-4" strokeWidth={3} /></span>}
              </button>
            );
          })}
        </div>

        {role && (
          <form
            noValidate
            className="mt-9 space-y-9"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <section>
              <h2 className="mb-4 text-xl font-semibold">بياناتك</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="الاسم" error={account.formState.errors.name?.message}>
                  <Input autoComplete="name" {...account.register('name', { validate: minText(2, 'اكتب اسمك') })} data-testid="input-name" />
                </Field>
                <Field label="رقم الجوال" error={account.formState.errors.phone?.message}>
                  <Input type="tel" autoComplete="tel" dir="ltr" className="text-right" {...account.register('phone', { validate: phoneRule })} data-testid="input-phone" />
                </Field>
              </div>
            </section>
            {role === 'workshop' && (
              <section>
                <h2 className="mb-1 text-xl font-semibold">بيانات الورشة</h2>
                <p className="mb-4 text-sm text-muted-foreground">تظهر ورشتك للعملاء بعد أن تتحقق الإدارة من السجل التجاري.</p>
                <WorkshopFields form={workshop} />
              </section>
            )}
            <SubmitButton pending={complete.isPending} className="w-full sm:w-auto" testId="button-complete-onboarding">
              {role === 'workshop' ? 'أرسل الورشة للتحقق' : 'ابدأ البحث عن ورشة'}
            </SubmitButton>
          </form>
        )}
      </main>
    </div>
  );
}
