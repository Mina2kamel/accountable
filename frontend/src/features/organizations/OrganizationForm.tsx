import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { blankToNull, showSaveError } from "../../shared/lib/forms";
import { Field, FormDialog } from "../../shared/ui/FormDialog";
import {
  useCreateOrganization,
  useUpdateOrganization,
  type Organization,
  type OrganizationDetail,
} from "./api";

const schema = z.object({
  name: z.string().trim().min(1, "Enter the organization's name"),
  industry: z.string(),
  website: z.string(),
  notes: z.string(),
});
type Values = z.infer<typeof schema>;

interface OrganizationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The organization to edit; leave out to add a new one. */
  organization?: Pick<Organization, "id" | "name" | "industry" | "website" | "notes">;
  onSaved?: (organization: OrganizationDetail) => void;
}

function initial(o?: OrganizationFormProps["organization"]): Values {
  return {
    name: o?.name ?? "",
    industry: o?.industry ?? "",
    website: o?.website ?? "",
    notes: o?.notes ?? "",
  };
}

export function OrganizationForm({
  open,
  onOpenChange,
  organization,
  onSaved,
}: OrganizationFormProps) {
  const create = useCreateOrganization();
  const update = useUpdateOrganization();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial(organization),
  });

  useEffect(() => {
    if (open) reset(initial(organization));
    // Reset only when the dialog opens, so a refresh behind it never wipes what was typed.
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = handleSubmit(async (values) => {
    const body = {
      name: values.name.trim(),
      industry: blankToNull(values.industry),
      website: blankToNull(values.website),
      notes: blankToNull(values.notes),
    };
    try {
      const saved = organization
        ? await update.mutateAsync({ id: organization.id, body })
        : await create.mutateAsync(body);
      toast.success("Organization saved");
      onOpenChange(false);
      onSaved?.(saved);
    } catch (error) {
      showSaveError(error, setError, Object.keys(body));
    }
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? "Edit organization" : "New organization"}
      onSubmit={submit}
      saving={create.isPending || update.isPending}
    >
      <Field label="Name" htmlFor="org-name" required error={errors.name?.message}>
        <input id="org-name" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <div className="field-row">
        <Field label="Industry" htmlFor="org-industry">
          <input id="org-industry" {...register("industry")} />
        </Field>
        <Field label="Website" htmlFor="org-website">
          <input id="org-website" placeholder="example.com" {...register("website")} />
        </Field>
      </div>
      <Field label="Notes" htmlFor="org-notes">
        <textarea id="org-notes" {...register("notes")} />
      </Field>
    </FormDialog>
  );
}
