import { useQuery } from "@tanstack/react-query";

import { api } from "../../shared/api/client";
import { useSave } from "../../shared/api/hooks";
import type { Stage } from "../../shared/lib/stages";
import type { TimelineEntry } from "../activities/api";

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string | null;
  position: number;
  expected_revenue: number;
  late: boolean;
}

export interface DealDetail extends Deal {
  timeline: TimelineEntry[];
}

export interface DealInput {
  name: string;
  stage: Stage;
  value: number;
  /** Leave out to use the stage's usual probability (Decision 6). */
  probability?: number | null;
  close_date: string | null;
  organization_id: number | null;
  contact_id: number | null;
}

export interface DealImpact {
  activities: number;
  stage_changes: number;
}

export const DEALS_KEY = ["deals"] as const;

export const useDeals = () =>
  useQuery({ queryKey: DEALS_KEY, queryFn: () => api.get<Deal[]>("/deals") });

export const useDeal = (id: number) =>
  useQuery({ queryKey: ["deal", id], queryFn: () => api.get<DealDetail>(`/deals/${id}`) });

export const dealImpact = (id: number) => api.get<DealImpact>(`/deals/${id}/delete-impact`);

export const useCreateDeal = () =>
  useSave((body: DealInput) => api.post<DealDetail>("/deals", body));

export const useUpdateDeal = () =>
  useSave(({ id, body }: { id: number; body: Partial<DealInput> }) =>
    api.patch<DealDetail>(`/deals/${id}`, body),
  );

export const useDeleteDeal = () =>
  useSave(
    (id: number) => api.delete(`/deals/${id}`),
    (id) => ["deal", id],
  );
