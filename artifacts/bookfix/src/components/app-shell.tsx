import { useEffect, type ReactNode } from 'react';
import { useClerk } from '@clerk/react';
import {
  CalendarCheck2, CarFront, CircleUserRound, ClipboardList, Coins, LayoutDashboard, MessageSquareWarning,
  Search, Store, Users, Wrench, type LucideIcon,
} from 'lucide-react';
import { Link, Redirect, useLocation, useSearch } from 'wouter';
import type { Me } from '@workspace/api-client-react';
import { DevRoleSwitch } from '@/components/dev-role-switch';
import { ErrorState, Logo, SkeletonRows } from '@/components/kit';
import { Button, buttonVariants } from '@/components/ui/button';
import { useSession } from '@/hooks/use-session';
import { cn } from '@/lib/utils';

export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
export const NEXT_KEY = 'bookfix:next';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}
type Role = NonNullable<Me['role']>;

const nav: Record<Role, NavItem[]> = {
  customer: [
    { href: '/workshops', label: 'الورش', icon: Search },
    { href: '/bookings', label: 'حجوزاتي', icon: CalendarCheck2 },
    { href: '/vehicles', label: 'سياراتي', icon: CarFront },
    { href: '/profile', label: 'حسابي', icon: CircleUserRound },
  ],
  workshop: [
    { href: '/workshop', label: 'الرئيسية', icon: LayoutDashboard },
    { href: '/workshop/requests', label: 'الطلبات', icon: ClipboardList },
    { href: '/workshop/services', label: 'الخدمات', icon: Wrench },
    { href: '/workshop/earnings', label: 'الأرباح', icon: Coins },
    { href: '/workshop/profile', label: 'الورشة', icon: Store },
  ],
  admin: [
    { href: '/admin', label: 'نظرة عامة', icon: LayoutDashboard },
    { href: '/admin/bookings', label: 'الحجوزات', icon: CalendarCheck2 },
    { href: '/admin/workshops', label: 'الورش', icon: Store },
    { href: '/admin/commissions', label: 'العمولات', icon: Coins },
    { href: '/admin/users', label: 'المستخدمون', icon: Users },
    { href: '/admin/complaints', label: 'الشكاوى', icon: MessageSquareWarning },
  ],
};

function isActive(location: string, href: string) {
  if (location === href) return true;
  if (href === '/workshop' || href === '/admin') return false;
  return location.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { me, isSignedIn } = useSession();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  const bare = location === '/' || location === '/onboarding' || location.startsWith('/sign-');
  if (bare) return <>{children}</>;

  const items = me?.role ? nav[me.role] : [];
  const desk = me?.role === 'workshop' || me?.role === 'admin';

  return (
    <div className="min-h-[100dvh]">
      {me && <DevRoleSwitch me={me} />}
      <header className="sticky top-0 z-30 border-b bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link href={isSignedIn && !me ? '/workshops' : '/'} aria-label="BookFix، الصفحة الرئيسية" data-testid="link-home"><Logo /></Link>
          {!desk && (
            <nav aria-label="القائمة الرئيسية" className="hidden gap-1 md:flex">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(location, item.href) ? 'page' : undefined}
                  data-testid={`link-nav-${item.href.slice(1)}`}
                  className={cn('flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold', isActive(location, item.href) ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="ms-auto flex items-center gap-2">
            {isSignedIn ? (
              me && (
                <Link href={me.role ? '/profile' : '/onboarding'} data-testid="link-account" className={cn('flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2 text-sm font-semibold hover:text-primary', me.role === 'customer' && 'hidden md:flex')}>
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">{me.name.trim().charAt(0) || 'ح'}</span>
                  <span className="hidden max-w-36 truncate sm:block" data-testid="text-username">{me.name || 'حسابي'}</span>
                  <span className="sr-only sm:hidden">حسابي</span>
                </Link>
              )
            ) : (
              <>
                <Link href="/sign-in" className={buttonVariants({ variant: 'ghost', size: 'sm' })} data-testid="link-sign-in">دخول</Link>
                <Link href="/sign-up" className={buttonVariants({ size: 'sm' })} data-testid="link-sign-up">حساب جديد</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <div className={cn('mx-auto max-w-7xl', desk && 'md:grid md:grid-cols-[13rem_minmax(0,1fr)]')}>
        {desk && (
          <nav aria-label="القائمة الرئيسية" className="sticky top-16 hidden h-fit space-y-1 py-8 ps-6 md:block">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(location, item.href) ? 'page' : undefined}
                data-testid={`link-side-${item.href.slice(1).replace('/', '-')}`}
                className={cn('flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold', isActive(location, item.href) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
              >
                <item.icon aria-hidden className="size-5" /> {item.label}
              </Link>
            ))}
          </nav>
        )}
        <main className={cn('min-w-0 px-4 py-6 sm:px-6 md:py-8', items.length > 0 && 'pb-28 md:pb-12')}>{children}</main>
      </div>

      {items.length > 0 && (
        <nav aria-label="التنقل السفلي" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
          {items.map((item) => {
            const active = isActive(location, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                data-testid={`link-tab-${item.href.slice(1).replace('/', '-')}`}
                className={cn('flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold', active ? 'text-primary' : 'text-muted-foreground')}
              >
                <item.icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.5 : 2} />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function SessionError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { signOut } = useClerk();
  return (
    <div className="mx-auto max-w-lg space-y-3 px-4 py-10 text-center">
      <ErrorState error={error} onRetry={onRetry} />
      <Button variant="ghost" onClick={() => void signOut({ redirectUrl: basePath || '/' })} data-testid="button-sign-out">تسجيل الخروج</Button>
    </div>
  );
}

/** Lets a page through only for a signed-in account with one of the given roles. */
export function Guard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { isLoaded, isSignedIn, me, query } = useSession();
  const [location] = useLocation();
  const search = useSearch();
  const here = `${location}${search ? `?${search}` : ''}`;

  if (!isLoaded) return <SkeletonRows />;
  if (!isSignedIn) return <Redirect to={`/sign-in?redirect_url=${encodeURIComponent(basePath + here)}`} replace />;
  if (!me) {
    return query.isError ? <SessionError error={query.error} onRetry={() => void query.refetch()} /> : <SkeletonRows />;
  }
  if (!me.role) {
    sessionStorage.setItem(NEXT_KEY, here);
    return <Redirect to="/onboarding" replace />;
  }
  if (!roles.includes(me.role)) return <Redirect to="/" replace />;
  return <>{children}</>;
}
