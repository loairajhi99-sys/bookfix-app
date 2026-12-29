import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { arSA } from '@clerk/localizations';
import { ClerkProvider, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import type { Me } from '@workspace/api-client-react';
import { AppShell, Guard, SessionError } from '@/components/app-shell';
import { ErrorBoundary } from '@/components/error-boundary';
import { Logo } from '@/components/kit';
import { Toaster } from '@/components/ui/toaster';
import { useSession } from '@/hooks/use-session';
import AdminBookings from '@/pages/admin/bookings';
import AdminCommissions from '@/pages/admin/commissions';
import AdminComplaints from '@/pages/admin/complaints';
import AdminOverview from '@/pages/admin/overview';
import AdminUsers from '@/pages/admin/users';
import AdminWorkshops from '@/pages/admin/workshops';
import { SignInPage, SignUpPage } from '@/pages/auth';
import BookingDetailPage from '@/pages/booking-detail';
import BookPage from '@/pages/customer/book';
import BookingsPage from '@/pages/customer/bookings';
import VehiclesPage from '@/pages/customer/vehicles';
import WorkshopDetailPage from '@/pages/customer/workshop-detail';
import WorkshopsPage from '@/pages/customer/workshops';
import LandingPage from '@/pages/landing';
import NotFound from '@/pages/not-found';
import OnboardingPage from '@/pages/onboarding';
import ProfilePage from '@/pages/profile';
import WorkshopDashboard from '@/pages/workshop/dashboard';
import WorkshopEarnings from '@/pages/workshop/earnings';
import WorkshopProfile from '@/pages/workshop/profile';
import WorkshopRequests from '@/pages/workshop/requests';
import WorkshopServices from '@/pages/workshop/services';

// Resolves the key from window.location.hostname so the same build serves
// multiple Clerk custom domains.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in dev, auto-set in prod. Do not gate on PROD / NODE_ENV.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

// Clerk passes full paths to routerPush/routerReplace, but wouter's
// setLocation prepends the base, so strip it to avoid doubling.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (count, error) => {
        const status = (error as { status?: number }).status;
        return count < 2 && !(status && status >= 400 && status < 500);
      },
    },
  },
});

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo-trimmed.png`,
  },
  variables: {
    colorPrimary: '#0f66f5',
    colorForeground: '#12203a',
    colorMutedForeground: '#50607c',
    colorDanger: '#c52637',
    colorBackground: '#fcfdfe',
    colorInput: '#fcfdfe',
    colorInputForeground: '#12203a',
    colorNeutral: '#12203a',
    fontFamily: "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif",
    borderRadius: '0.8rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-card rounded-2xl w-[440px] max-w-full overflow-hidden border border-border !shadow-none',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-foreground text-2xl font-bold',
    headerSubtitle: 'text-muted-foreground',
    socialButtonsBlockButtonText: 'text-foreground font-semibold',
    formFieldLabel: 'text-foreground font-semibold',
    footerActionLink: 'text-primary font-semibold',
    footerActionText: 'text-muted-foreground',
    dividerText: 'text-muted-foreground',
    identityPreviewEditButton: 'text-primary',
    formFieldSuccessText: 'text-accent-foreground',
    alertText: 'text-foreground',
    logoBox: 'h-24 justify-center',
    logoImage: 'h-24 w-auto object-contain mix-blend-multiply',
    socialButtonsBlockButton: 'min-h-11 border-input',
    formButtonPrimary: 'min-h-11 bg-primary text-primary-foreground font-semibold',
    formFieldInput: 'min-h-11 border-input bg-card text-foreground',
    footerAction: 'justify-center',
    dividerLine: 'bg-border',
    alert: 'bg-muted border-border',
    otpCodeFieldInput: 'border-input text-foreground',
    formFieldRow: 'w-full',
    main: 'gap-5',
  },
};

const localization = {
  ...arSA,
  signIn: {
    ...arSA.signIn,
    start: { ...arSA.signIn?.start, title: 'أهلًا بعودتك', subtitle: 'ادخل إلى حسابك في BookFix' },
  },
  signUp: {
    ...arSA.signUp,
    start: { ...arSA.signUp?.start, title: 'أنشئ حسابك', subtitle: 'لأصحاب السيارات وأصحاب الورش' },
  },
};

// Keeps the cache correct when the signed-in user changes.
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const client = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        client.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, client]);

  return null;
}

const homes = { customer: '/workshops', workshop: '/workshop', admin: '/admin' } as const;

function HomeRedirect() {
  const { isLoaded, isSignedIn, me, query } = useSession();
  if (isLoaded && !isSignedIn) return <LandingPage />;
  if (me) return <Redirect to={me.role ? homes[me.role] : '/onboarding'} replace />;
  if (isSignedIn && query.isError) return <SessionError error={query.error} onRetry={() => void query.refetch()} />;
  return (
    <div role="status" aria-label="جارٍ التحميل" className="grid min-h-[100dvh] place-items-center bg-card">
      <Logo className="animate-pulse" />
    </div>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

type Role = NonNullable<Me['role']>;
const guarded = (roles: Role[], Page: ComponentType) =>
  function GuardedPage() {
    return <Guard roles={roles}><Page /></Guard>;
  };

const everyone: Role[] = ['customer', 'workshop', 'admin'];
const Book = guarded(['customer'], BookPage);
const Bookings = guarded(['customer'], BookingsPage);
const BookingDetail = guarded(everyone, BookingDetailPage);
const Vehicles = guarded(['customer'], VehiclesPage);
const Profile = guarded(everyone, ProfilePage);
const ShopHome = guarded(['workshop'], WorkshopDashboard);
const ShopRequests = guarded(['workshop'], WorkshopRequests);
const ShopServices = guarded(['workshop'], WorkshopServices);
const ShopEarnings = guarded(['workshop'], WorkshopEarnings);
const ShopProfile = guarded(['workshop'], WorkshopProfile);
const AdminHome = guarded(['admin'], AdminOverview);
const AdminBookingList = guarded(['admin'], AdminBookings);
const AdminWorkshopList = guarded(['admin'], AdminWorkshops);
const AdminCommissionList = guarded(['admin'], AdminCommissions);
const AdminUserList = guarded(['admin'], AdminUsers);
const AdminComplaintList = guarded(['admin'], AdminComplaints);

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={localization}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <AppShell>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={HomeRedirect} />
              {/* The /*? wildcard also matches Clerk's OAuth sub-paths. Keep both paths as they are. */}
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/onboarding" component={OnboardingPage} />
              <Route path="/workshops" component={WorkshopsPage} />
              <Route path="/workshops/:id" component={WorkshopDetailPage} />
              <Route path="/book/:workshopId" component={Book} />
              <Route path="/bookings" component={Bookings} />
              <Route path="/bookings/:id" component={BookingDetail} />
              <Route path="/vehicles" component={Vehicles} />
              <Route path="/profile" component={Profile} />
              <Route path="/workshop" component={ShopHome} />
              <Route path="/workshop/requests" component={ShopRequests} />
              <Route path="/workshop/services" component={ShopServices} />
              <Route path="/workshop/earnings" component={ShopEarnings} />
              <Route path="/workshop/profile" component={ShopProfile} />
              <Route path="/admin" component={AdminHome} />
              <Route path="/admin/bookings" component={AdminBookingList} />
              <Route path="/admin/workshops" component={AdminWorkshopList} />
              <Route path="/admin/commissions" component={AdminCommissionList} />
              <Route path="/admin/users" component={AdminUserList} />
              <Route path="/admin/complaints" component={AdminComplaintList} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
        </AppShell>
        <Toaster />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
