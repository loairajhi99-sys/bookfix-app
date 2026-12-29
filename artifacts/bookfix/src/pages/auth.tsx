import type { ReactNode } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { basePath } from '@/components/app-shell';
import { assetUrl } from '@/lib/format';

function AuthFrame({ line, children }: { line: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] bg-background lg:grid-cols-[1fr_1fr]">
      <main className="flex flex-col items-center justify-center px-4 py-8">
        <Link href="/" className="mb-5 flex min-h-11 w-[440px] max-w-full items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="link-back-home">
          <ArrowRight aria-hidden className="size-4" /> الصفحة الرئيسية
        </Link>
        {children}
      </main>
      <div className="relative hidden bg-brand-deep lg:block">
        <img src={assetUrl('images/quote-talk.jpg')} alt="" className="absolute inset-0 size-full object-cover" />
        <p className="absolute inset-x-0 bottom-0 bg-primary px-10 py-8 font-display text-2xl font-bold text-primary-foreground">{line}</p>
      </div>
    </div>
  );
}

export function SignInPage() {
  return (
    <AuthFrame line="طلباتك ومواعيدك في مكان واحد">
      {/* path must be the full browser path: Clerk reads window.location.pathname directly */}
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthFrame>
  );
}

export function SignUpPage() {
  return (
    <AuthFrame line="اعرف السعر قبل ما توصل الورشة">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthFrame>
  );
}
