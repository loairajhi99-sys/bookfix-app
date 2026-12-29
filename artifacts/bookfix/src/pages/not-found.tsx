import { Link } from 'wouter';
import { CalendarCard } from '@/components/kit';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-10">
      <CalendarCard title="404">
        <div className="p-6">
          <h1 className="text-2xl font-bold">هذه الصفحة غير موجودة</h1>
          <p className="mb-6 mt-1 text-muted-foreground">قد يكون الرابط قديمًا أو ناقصًا.</p>
          <Link href="/" className={buttonVariants()} data-testid="link-home-404">الصفحة الرئيسية</Link>
        </div>
      </CalendarCard>
    </div>
  );
}
