import { api } from "../../shared/api/client";
import { useSave } from "../../shared/api/hooks";
import type { Kind, Stage } from "../../shared/lib/stages";

export interface TimelineEntry {
  id: number;
  kind: Kind;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  follow_up_done: boolean;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  from_stage: Stage | null;
  to_stage: Stage | null;
  linked: boolean;
}

export type ActivityKind = "note" | "call" | "email";

export interface ActivityInput {
  kind: ActivityKind;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
}

export type ActivityTarget = { contact_id: number } | { deal_id: number };

export const useLogActivity = () =>
  useSave(({ target, body }: { target: ActivityTarget; body: ActivityInput }) =>
    api.post<TimelineEntry>("/activities", { ...body, ...target }),
  );

export const useUpdateActivity = () =>
  useSave(
    ({ id, body }: { id: number; body: Partial<ActivityInput> & { follow_up_done?: boolean } }) =>
      api.patch<TimelineEntry>(`/activities/${id}`, body),
  );

export const useDeleteActivity = () => useSave((id: number) => api.delete(`/activities/${id}`));
