import { useQuery } from "@tanstack/react-query";

import { api } from "../../shared/api/client";
import type { Stage } from "../../shared/lib/stages";
import type { ActivityKind, TimelineEntry } from "../activities/api";

export interface FunnelStep {
  stage: Stage;
  value: number;
  count: number;
}

export interface FollowUp {
  id: number;
  kind: ActivityKind;
  description: string;
  follow_up_date: string;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  organization_name: string | null;
  days: number;
  overdue: boolean;
  linked: boolean;
}

export interface Dashboard {
  today: string;
  open_value: number;
  open_count: number;
  expected_revenue: number;
  late_count: number;
  overdue_follow_up_count: number;
  won_this_month: { revenue: number; count: number };
  won_last_month: { month: string; revenue: number; won: number };
  win_rate: { rate: number | null; won: number; lost: number };
  months: { month: string; revenue: number; won: number; lost: number }[];
  funnel: FunnelStep[];
  follow_ups: FollowUp[];
  recent: TimelineEntry[];
}

/** Worked out from current data on every visit (H7). */
export const useDashboard = () =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<Dashboard>("/dashboard"),
    staleTime: 0,
    refetchOnMount: "always",
  });
