import { useQuery } from "@tanstack/react-query";

import { api } from "../../shared/api/client";
import { useSave } from "../../shared/api/hooks";
import type { Status } from "../../shared/lib/stages";
import type { TimelineEntry } from "../activities/api";
import type { LinkedDeal } from "../organizations/api";

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
}

export interface ContactDetail extends Contact {
  deals: LinkedDeal[];
  timeline: TimelineEntry[];
}

export interface ContactInput {
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: Status;
}

export interface ContactImpact {
  deals: number;
  activities: number;
}

export const useContacts = () =>
  useQuery({ queryKey: ["contacts"], queryFn: () => api.get<Contact[]>("/contacts") });

export const useContact = (id: number) =>
  useQuery({ queryKey: ["contact", id], queryFn: () => api.get<ContactDetail>(`/contacts/${id}`) });

export const contactImpact = (id: number) =>
  api.get<ContactImpact>(`/contacts/${id}/delete-impact`);

export const useCreateContact = () =>
  useSave((body: ContactInput) => api.post<ContactDetail>("/contacts", body));

export const useUpdateContact = () =>
  useSave(({ id, body }: { id: number; body: Partial<ContactInput> }) =>
    api.patch<ContactDetail>(`/contacts/${id}`, body),
  );

export const useDeleteContact = () =>
  useSave(
    (id: number) => api.delete(`/contacts/${id}`),
    (id) => ["contact", id],
  );
