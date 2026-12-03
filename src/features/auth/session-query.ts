import { queryOptions, useQuery } from '@tanstack/react-query';

import { getCurrentAccount } from './api';

export const sessionQuery = queryOptions({
  queryKey: ['session', 'account'],
  queryFn: ({ signal }) => getCurrentAccount(signal),
  retry: false,
});

export function useCurrentAccount() {
  return useQuery(sessionQuery);
}
