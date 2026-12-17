import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { getCurrentAccount, signOut } from './api';

export const sessionQuery = queryOptions({
  queryKey: ['session', 'account'],
  queryFn: ({ signal }) => getCurrentAccount(signal),
  retry: false,
});

export function useCurrentAccount() {
  return useQuery(sessionQuery);
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: sessionQuery.queryKey });
      client.setQueryData(sessionQuery.queryKey, null);
    },
  });
}
