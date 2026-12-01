import { zodResolver } from "@hookform/resolvers/zod";
import { type ChangeEvent, useEffect, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { showSaveError } from "../../shared/lib/forms";
import { STAGES, usualProbability, type Stage } from "../../shared/lib/stages";
import { Field, FormDialog } from "../../shared/ui/FormDialog";
import { SearchSelect, type Option } from "../../shared/ui/SearchSelect";
import { useContacts, type Contact } from "../contacts/api";
import { useOrganizations } from "../organizations/api";
import { useCreateDeal, useUpdateDeal, type Deal, type DealDetail } from "./api";

const wholeNumber = /^\d+$/;

const schema = z.object({
  name: z.string().trim().min(1, "Enter the deal's name"),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: z
    .string()
    .trim()
    .min(1, "Enter the deal's value")
    .refine((v) => wholeNumber.test(v), "Enter whole dollars, 0 or more"),
  probability: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (wholeNumber.test(v) && Number(v) <= 100),
      "Enter a whole number from 0 to 100",
    ),
  close_date: z.string(),
  organization_id: z.number().nullable(),
  contact_id: z.number().nullable(),
});
type Values = z.infer<typeof schema>;

export interface DealDefaults {
  stage?: Stage;
  organizationId?: number;
  contactId?: number;
}

interface DealFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Pick<
    Deal,
    | "id"
    | "name"
    | "stage"
    | "value"
    | "probability"
    | "close_date"
    | "organization_id"
    | "contact_id"
  >;
  /** For a new deal: the stage of the column it was added from, or the record it was added from. */
  defaults?: DealDefaults;
  onSaved?: (deal: DealDetail) => void;
}

function initial(d?: DealFormProps["deal"], defaults?: DealDefaults): Values {
  if (d) {
    return {
      name: d.name,
      stage: d.stage,
      value: String(d.value),
      probability: String(d.probability),
      close_date: d.close_date ?? "",
      organization_id: d.organization_id,
      contact_id: d.contact_id,
    };
  }
  const stage = defaults?.stage ?? "new";
  return {
    name: "",
    stage,
    value: "",
    probability: String(usualProbability(stage)),
    close_date: "",
    organization_id: defaults?.organizationId ?? null,
    contact_id: defaults?.contactId ?? null,
  };
}

/** Decision 7: once an organization is picked, its contacts come first; any contact can be chosen. */
export function contactOptions(
  contacts: Contact[],
  organizationId: number | null,
  organizationName?: string,
): Option[] {
  const toOption = (c: Contact, group?: string): Option => ({
    value: c.id,
    label: c.name,
    hint: c.organization_name ?? undefined,
    group,
  });
  if (organizationId === null) return contacts.map((c) => toOption(c));
  const theirs = contacts.filter((c) => c.organization_id === organizationId);
  const others = contacts.filter((c) => c.organization_id !== organizationId);
  return [
    ...theirs.map((c) => toOption(c, `At ${organizationName ?? "this organization"}`)),
    ...others.map((c) => toOption(c, "Other contacts")),
  ];
}

export function DealForm({ open, onOpenChange, deal, defaults, onSaved }: DealFormProps) {
  const create = useCreateDeal();
  const update = useUpdateDeal();
  const organizations = useOrganizations();
  const contacts = useContacts();
  // Probability follows the stage until the user types one (Decision 6).
  const typed = useRef(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial(deal, defaults),
  });

  useEffect(() => {
    if (open) {
      reset(initial(deal, defaults));
      typed.current = false;
    }
    // Reset only when the dialog opens, so a refresh behind it never wipes what was typed.
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const organizationId = useWatch({ control, name: "organization_id" });
  const orgName = organizations.data?.find((o) => o.id === organizationId)?.name;

  const stageField = register("stage");
  const probabilityField = register("probability");
  const onStageChange = (e: ChangeEvent<HTMLSelectElement>) => {
    void stageField.onChange(e);
    if (!typed.current) setValue("probability", String(usualProbability(e.target.value as Stage)));
  };
  const onProbabilityChange = (e: ChangeEvent<HTMLInputElement>) => {
    typed.current = true;
    void probabilityField.onChange(e);
  };

  const save = async (values: Values) => {
    const body = {
      name: values.name.trim(),
      stage: values.stage,
      value: Number(values.value),
      // Sent only when typed, so the backend knows to keep it on a stage change; otherwise it
      // uses the stage's usual probability (new deal or new stage) or keeps the stored one.
      ...(typed.current && values.probability !== ""
        ? { probability: Number(values.probability) }
        : {}),
      close_date: values.close_date || null,
      organization_id: values.organization_id,
      contact_id: values.contact_id,
    };
    try {
      const saved = deal
        ? await update.mutateAsync({ id: deal.id, body })
        : await create.mutateAsync(body);
      toast.success("Deal saved");
      onOpenChange(false);
      onSaved?.(saved);
    } catch (error) {
      showSaveError(error, setError, Object.keys(body));
    }
  };

  const orgOptions = (organizations.data ?? []).map((o) => ({
    value: o.id,
    label: o.name,
    hint: o.industry ?? undefined,
  }));

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? "Edit deal" : "New deal"}
      onSubmit={(e) => void handleSubmit(save)(e)}
      saving={create.isPending || update.isPending}
    >
      <Field label="Name" htmlFor="deal-name" required error={errors.name?.message}>
        <input id="deal-name" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <div className="field-row">
        <Field label="Organization" htmlFor="deal-org" error={errors.organization_id?.message}>
          <Controller
            control={control}
            name="organization_id"
            render={({ field }) => (
              <SearchSelect
                id="deal-org"
                value={field.value}
                onChange={field.onChange}
                options={orgOptions}
                placeholder="Choose an organization"
                noneLabel="No organization"
              />
            )}
          />
        </Field>
        <Field label="Main contact" htmlFor="deal-contact" error={errors.contact_id?.message}>
          <Controller
            control={control}
            name="contact_id"
            render={({ field }) => (
              <SearchSelect
                id="deal-contact"
                value={field.value}
                onChange={field.onChange}
                options={contactOptions(contacts.data ?? [], organizationId, orgName)}
                placeholder="Choose a contact"
                noneLabel="No main contact"
              />
            )}
          />
        </Field>
      </div>
      <div className="field-row">
        <Field label="Stage" htmlFor="deal-stage" required error={errors.stage?.message}>
          <select id="deal-stage" {...stageField} onChange={onStageChange}>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value (USD)" htmlFor="deal-value" required error={errors.value?.message}>
          <input
            id="deal-value"
            inputMode="numeric"
            className="mono"
            placeholder="0"
            aria-invalid={!!errors.value}
            {...register("value")}
          />
        </Field>
      </div>
      <div className="field-row">
        <Field
          label="Probability (%)"
          htmlFor="deal-probability"
          error={errors.probability?.message}
          hint="Follows the stage unless you type one"
        >
          <input
            id="deal-probability"
            inputMode="numeric"
            className="mono"
            aria-invalid={!!errors.probability}
            {...probabilityField}
            onChange={onProbabilityChange}
          />
        </Field>
        <Field label="Close date" htmlFor="deal-close" error={errors.close_date?.message}>
          <input id="deal-close" type="date" {...register("close_date")} />
        </Field>
      </div>
    </FormDialog>
  );
}
