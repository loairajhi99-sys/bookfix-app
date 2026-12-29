import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { getGetMeQueryKey, useSwitchDevRole, type DevRoleInputRole, type Me } from '@workspace/api-client-react';
import { useNotify } from '@/hooks/use-notify';
import { cn } from '@/lib/utils';

const roles: { value: DevRoleInputRole; label: string }[] = [
  { value: 'customer', label: 'العميل' },
  { value: 'workshop', label: 'الورشة' },
  { value: 'admin', label: 'الإدارة' },
];

export function DevRoleSwitch({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const notify = useNotify();
  const switchRole = useSwitchDevRole();
  if (!me.devRoleSwitch) return null;

  const change = (role: DevRoleInputRole) =>
    switchRole.mutate(
      { data: { role } },
      {
        onSuccess: async (next) => {
          const meKey = getGetMeQueryKey();
          await queryClient.cancelQueries();
          queryClient.setQueryData(meKey, next);
          setLocation('/');
          queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== meKey[0] });
          void queryClient.invalidateQueries();
        },
        onError: notify.fail,
      },
    );

  return (
    <aside className="border-b border-dashed border-[hsl(38_70%_60%)] bg-[hsl(44_90%_92%)] text-[hsl(28_80%_20%)]" data-testid="panel-dev-role">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5 text-xs sm:px-6">
        <span className="font-semibold">وضع التجربة: التبديل بين العميل والورشة والإدارة</span>
        <span className="flex gap-1">
          {roles.map((role) => (
            <button
              key={role.value}
              type="button"
              disabled={switchRole.isPending}
              aria-pressed={me.role === role.value}
              data-testid={`button-dev-role-${role.value}`}
              onClick={() => change(role.value)}
              className={cn('min-h-9 rounded-lg px-3 font-semibold disabled:opacity-50', me.role === role.value ? 'bg-[hsl(28_80%_20%)] text-[hsl(44_90%_95%)]' : 'hover:bg-[hsl(42_85%_82%)]')}
            >
              {role.label}
            </button>
          ))}
        </span>
      </div>
    </aside>
  );
}
