import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data: unknown }).data;
    if (data && typeof data === 'object' && 'error' in data) {
      const message = (data as { error: unknown }).error;
      if (typeof message === 'string' && message) return message;
    }
  }
  return 'تعذر الاتصال بالخدمة. تحقق من الإنترنت وحاول مرة أخرى.';
}

/** Success refreshes everything on screen; failure shows the API's Arabic message. */
export function useNotify() {
  const queryClient = useQueryClient();
  return {
    done: (title: string) => {
      void queryClient.invalidateQueries();
      toast({ title });
    },
    fail: (error: unknown) => {
      toast({ variant: 'destructive', title: 'لم يتم الإجراء', description: errorMessage(error) });
    },
  };
}
