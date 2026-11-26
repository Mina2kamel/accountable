import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "../../shared/api/client";
import { refreshAll } from "../../shared/api/hooks";
import type { Stage } from "../../shared/lib/stages";
import { DEALS_KEY, type Deal, type DealDetail } from "../deals/api";
import { applyMove } from "./reorder";

interface MoveVars {
  dealId: number;
  stage: Stage;
  index: number;
  previous: Deal[] | undefined;
}

/** Move a card with an optimistic update: the board changes at once, the server is told, and
 *  if it fails the board goes back and a toast says so (P3, P4, G6). */
export function useMoveDeal() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ dealId, stage, index }: MoveVars) =>
      api.post<DealDetail>(`/deals/${dealId}/move`, { stage, index }),
    onError: (_error, vars) => {
      if (vars.previous) queryClient.setQueryData(DEALS_KEY, vars.previous);
      toast.error("Couldn't move the deal. Try again.");
    },
    // The server is the truth: refetch the board and everything else after every move.
    onSettled: () => refreshAll(queryClient),
  });

  return (dealId: number, stage: Stage, index: number) => {
    void queryClient.cancelQueries({ queryKey: DEALS_KEY });
    const previous = queryClient.getQueryData<Deal[]>(DEALS_KEY);
    // Update the cache straight away, in the same tick as the drop, so the card never jumps back.
    if (previous) queryClient.setQueryData(DEALS_KEY, applyMove(previous, dealId, stage, index));
    mutation.mutate({ dealId, stage, index, previous });
  };
}
