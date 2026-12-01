import { useQuery } from "@tanstack/react-query";

import { api } from "../../shared/api/client";
import { useSave } from "../../shared/api/hooks";
import type { Stage, Status } from "../../shared/lib/stages";

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_value: number;
}

export interface LinkedDeal {
  id: number;
  name: string;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string | null;
  expected_revenue: number;
  late: boolean;
}

export interface OrganizationDetail extends Organization {
  contacts: {
    id: number;
    name: string;
    job_title: string | null;
    email: string | null;
    status: Status;
  }[];
  deals: LinkedDeal[];
}

export interface OrganizationInput {
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
}

export interface OrganizationImpact {
  contacts: number;
  deals: number;
}

export const useOrganizations = () =>
  useQuery({
    queryKey: ["organizations"],
    queryFn: () => api.get<Organization[]>("/organizations"),
  });

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: ["organization", id],
    queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`),
  });

export const organizationImpact = (id: number) =>
  api.get<OrganizationImpact>(`/organizations/${id}/delete-impact`);

export const useCreateOrganization = () =>
  useSave((body: OrganizationInput) => api.post<OrganizationDetail>("/organizations", body));

export const useUpdateOrganization = () =>
  useSave(({ id, body }: { id: number; body: Partial<OrganizationInput> }) =>
    api.patch<OrganizationDetail>(`/organizations/${id}`, body),
  );

export const useDeleteOrganization = () =>
  useSave(
    (id: number) => api.delete(`/organizations/${id}`),
    (id) => ["organization", id],
  );

/** Website as a link, adding https:// when it's missing (V3). */
export function websiteHref(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}
