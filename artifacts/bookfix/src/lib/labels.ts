import type { BookingStatus, WorkshopAccountStatus } from '@workspace/api-client-react';

export const bookingStatuses: BookingStatus[] = [
  'pending',
  'quote_sent',
  'accepted',
  'in_progress',
  'completed',
  'cancelled',
  'rejected',
];

export const bookingLabel: Record<BookingStatus, string> = {
  pending: 'قيد الانتظار',
  quote_sent: 'تم إرسال عرض السعر',
  accepted: 'بانتظار الوصول',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  rejected: 'مرفوض',
};

export const bookingTone: Record<BookingStatus, string> = {
  pending: 'bg-[hsl(40_90%_88%)] text-[hsl(28_85%_24%)]',
  quote_sent: 'bg-primary text-primary-foreground',
  accepted: 'bg-secondary text-secondary-foreground',
  in_progress: 'bg-brand-deep text-primary-foreground',
  completed: 'bg-accent text-accent-foreground',
  cancelled: 'bg-muted text-muted-foreground',
  rejected: 'bg-[hsl(355_75%_93%)] text-[hsl(355_70%_32%)]',
};

export const workshopStatuses: WorkshopAccountStatus[] = ['pending', 'approved', 'rejected', 'suspended'];

export const workshopLabel: Record<WorkshopAccountStatus, string> = {
  pending: 'بانتظار التحقق',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
  suspended: 'موقوفة',
};

export const workshopTone: Record<WorkshopAccountStatus, string> = {
  pending: bookingTone.pending,
  approved: bookingTone.completed,
  rejected: bookingTone.rejected,
  suspended: bookingTone.cancelled,
};

export const roleLabel: Record<string, string> = {
  customer: 'عميل',
  workshop: 'ورشة',
  admin: 'إدارة',
};
