import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EMAIL_PATTERN, blankToNull, showSaveError } from "../../shared/lib/forms";
import { STATUSES, type Status } from "../../shared/lib/stages";
import { Field, FormDialog } from "../../shared/ui/FormDialog";
import { SearchSelect } from "../../shared/ui/SearchSelect";
import { useOrganizations } from "../organizations/api";
import { useCreateContact, useUpdateContact, type Contact, type ContactDetail } from "./api";

const schema = z.object({
  name: z.string().trim().min(1, "Enter the contact's name"),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || EMAIL_PATTERN.test(v),
      "Enter an email address like name@example.com",
    ),
  phone: z.string(),
  job_title: z.string(),
  organization_id: z.number().nullable(),
  status: z.enum(["lead", "qualified", "customer"]),
});
type Values = z.infer<typeof schema>;

interface ContactFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Pick<
    Contact,
    "id" | "name" | "email" | "phone" | "job_title" | "organization_id" | "status"
  >;
  /** For a new contact added from an organization's page. */
  organizationId?: number;
  onSaved?: (contact: ContactDetail) => void;
}

function initial(c?: ContactFormProps["contact"], organizationId?: number): Values {
  return {
    name: c?.name ?? "",
    email: c?.email ?? "",
    phone: c?.phone ?? "",
    job_title: c?.job_title ?? "",
    organization_id: c ? c.organization_id : (organizationId ?? null),
    status: (c?.status ?? "lead") as Status,
  };
}

export function ContactForm({
  open,
  onOpenChange,
  contact,
  organizationId,
  onSaved,
}: ContactFormProps) {
  const create = useCreateContact();
  const update = useUpdateContact();
  const organizations = useOrganizations();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial(contact, organizationId),
  });

  useEffect(() => {
    if (open) reset(initial(contact, organizationId));
    // Reset only when the dialog opens, so a refresh behind it never wipes what was typed.
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = handleSubmit(async (values) => {
    const body = {
      name: values.name.trim(),
      email: blankToNull(values.email),
      phone: blankToNull(values.phone),
      job_title: blankToNull(values.job_title),
      organization_id: values.organization_id,
      status: values.status,
    };
    try {
      const saved = contact
        ? await update.mutateAsync({ id: contact.id, body })
        : await create.mutateAsync(body);
      toast.success("Contact saved");
      onOpenChange(false);
      onSaved?.(saved);
    } catch (error) {
      showSaveError(error, setError, Object.keys(body));
    }
  });

  const orgOptions = (organizations.data ?? []).map((o) => ({
    value: o.id,
    label: o.name,
    hint: o.industry ?? undefined,
  }));

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? "Edit contact" : "New contact"}
      onSubmit={submit}
      saving={create.isPending || update.isPending}
    >
      <Field label="Name" htmlFor="contact-name" required error={errors.name?.message}>
        <input id="contact-name" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <div className="field-row">
        <Field label="Email" htmlFor="contact-email" error={errors.email?.message}>
          <input
            id="contact-email"
            type="email"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </Field>
        <Field label="Phone" htmlFor="contact-phone">
          <input id="contact-phone" type="tel" {...register("phone")} />
        </Field>
      </div>
      <div className="field-row">
        <Field label="Job title" htmlFor="contact-job">
          <input id="contact-job" {...register("job_title")} />
        </Field>
        <Field label="Organization" htmlFor="contact-org" error={errors.organization_id?.message}>
          <Controller
            control={control}
            name="organization_id"
            render={({ field }) => (
              <SearchSelect
                id="contact-org"
                value={field.value}
                onChange={field.onChange}
                options={orgOptions}
                placeholder="Choose an organization"
                noneLabel="No organization"
              />
            )}
          />
        </Field>
      </div>
      <div className="field">
        <span className="label" id="contact-status-label">
          Status
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="contact-status-label">
          {STATUSES.map((s) => (
            <label key={s.key}>
              <input type="radio" value={s.key} {...register("status")} />
              <i
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  background: s.color,
                  display: "inline-block",
                }}
              />
              {s.name}
            </label>
          ))}
        </div>
      </div>
    </FormDialog>
  );
}
