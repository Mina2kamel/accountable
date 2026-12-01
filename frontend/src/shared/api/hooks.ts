import {
  useMutation,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";

/** A mutation that refreshes what's on screen when it settles: lists, record pages and the
 *  dashboard (H7). The data is small and local, so refreshing everything is quick.
 *  `deleted` names the query of a record the mutation deletes, so it isn't fetched again
 *  (it would 404 while its page is still on screen). */
export function useSave<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  deleted?: (vars: TVars) => QueryKey,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_result, vars) => {
      if (deleted) void queryClient.cancelQueries({ queryKey: deleted(vars) });
    },
    onSettled: (_result, error, vars) =>
      refreshAll(queryClient, error || !deleted ? undefined : deleted(vars)),
  });
}

const sameKey = (a: QueryKey, b: QueryKey) => JSON.stringify(a) === JSON.stringify(b);

/** Refresh every query except delete-impact counts (they belong to an open delete dialog and
 *  would 404 once their record is gone) and the query of a record just deleted. */
export function refreshAll(queryClient: QueryClient, skip?: QueryKey) {
  return queryClient.invalidateQueries({
    predicate: (q) => q.queryKey[0] !== "delete-impact" && !(skip && sameKey(q.queryKey, skip)),
  });
}
