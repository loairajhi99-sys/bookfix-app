import { useAuth } from '@clerk/react';
import { getGetMeQueryKey, useGetMe } from '@workspace/api-client-react';

/** Clerk session plus the BookFix account behind it. */
export function useSession() {
  const { isLoaded, isSignedIn } = useAuth();
  const query = useGetMe({
    query: { enabled: !!isSignedIn, queryKey: getGetMeQueryKey(), staleTime: 60_000 },
  });
  return {
    isLoaded,
    isSignedIn: !!isSignedIn,
    me: isSignedIn ? query.data : undefined,
    query,
  };
}
