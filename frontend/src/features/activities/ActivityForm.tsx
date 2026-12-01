import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { toLocalInput } from "../../shared/lib/dates";
import { showSaveError } from "../../shared/lib/forms";
import { Field, FormDialog } from "../../shared/ui/FormDialog";
import { useLogActivity, useUpdateActivity, type ActivityTarget, type TimelineEntry } from "./api";

const KINDS = [
  { key: "note", name: "Note" },
  { key: "call", name: "Call" },
  { key: "email", name: "Email" },
] as const;

const schema = z.object({
  kind: z.enum(["note", "call", "email"]),
  description: z.string().trim().min(1, "Say what happened or what needs doing"),
  occurred_at: z.string().min(1, "Enter when it happened"),
  follow_up_date: z.string(),
});
type Values = z.infer<typeof schema>;

interface ActivityFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The contact or deal a new activity is logged on. */
  target: ActivityTarget;
  /** The activity to edit; leave out to log a new one. */
  activity?: TimelineEntry;
}

function initial(a?: TimelineEntry): Values {
  return {
    kind: a && a.kind !== "stage_change" ? a.kind : "note",
    description: a?.description ?? "",
    occurred_at: a ? a.occurred_at.slice(0, 16) : toLocalInput(new Date()),
    follow_up_date: a?.follow_up_date ?? "",
  };
}

export function ActivityForm({ open, onOpenChange, target, activity }: ActivityFormProps) {
  const log = useLogActivity();
  const update = useUpdateActivity();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial(activity),
  });

  useEffect(() => {
    if (open) reset(initial(activity));
    // Reset only when the dialog opens, so a refresh behind it never wipes what was typed.
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = handleSubmit(async (values) => {
    const body = {
      kind: values.kind,
      description: values.description.trim(),
      occurred_at:
        values.occurred_at.length === 16 ? `${values.occurred_at}:00` : values.occurred_at,
      follow_up_date: values.follow_up_date || null,
    };
    try {
      if (activity) await update.mutateAsync({ id: activity.id, body });
      else await log.mutateAsync({ target, body });
      toast.success("Activity saved");
      onOpenChange(false);
    } catch (error) {
      showSaveError(error, setError, Object.keys(body));
    }
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? "Edit activity" : "Log activity"}
      onSubmit={submit}
      saving={log.isPending || update.isPending}
      initialFocus="activity-description"
    >
      <div className="field">
        <span className="label" id="activity-kind-label">
          Type
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="activity-kind-label">
          {KINDS.map((k) => (
            <label key={k.key}>
              <input type="radio" value={k.key} {...register("kind")} />
              {k.name}
            </label>
          ))}
        </div>
      </div>
      <Field
        label="Description"
        htmlFor="activity-description"
        required
        error={errors.description?.message}
      >
        <textarea
          id="activity-description"
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </Field>
      <div className="field-row">
        <Field
          label="When it happened"
          htmlFor="activity-when"
          required
          error={errors.occurred_at?.message}
        >
          <input id="activity-when" type="datetime-local" {...register("occurred_at")} />
        </Field>
        <Field
          label="Follow-up date"
          htmlFor="activity-follow-up"
          hint="Shows on the dashboard until done"
        >
          <input id="activity-follow-up" type="date" {...register("follow_up_date")} />
        </Field>
      </div>
    </FormDialog>
  );
}
