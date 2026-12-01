import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";

export interface Option {
  value: number;
  label: string;
  hint?: string;
  group?: string;
}

interface SearchSelectProps {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  options: Option[];
  placeholder: string;
  /** Text for the choice that clears the field, such as "No organization". */
  noneLabel: string;
  invalid?: boolean;
}

/** A select you can type into to find an option (organizations and contacts). */
export function SearchSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  noneLabel,
  invalid,
}: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  const popupId = `${id}-options`;

  const choose = (next: number | null) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          className="combo-trigger"
          role="combobox"
          aria-expanded={open}
          aria-controls={popupId}
          aria-invalid={invalid || undefined}
        >
          {selected ? (
            <span>{selected.label}</span>
          ) : (
            <span className="placeholder">{placeholder}</span>
          )}
          <ChevronsUpDown size={15} opacity={0.5} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content id={popupId} className="combo-pop" align="start" sideOffset={4}>
          <Command label={placeholder}>
            <Command.Input placeholder="Type to search" />
            <Command.List>
              <Command.Empty>No matches</Command.Empty>
              <Command.Item value={`__none ${noneLabel}`} onSelect={() => choose(null)}>
                <span className="unlinked">{noneLabel}</span>
              </Command.Item>
              {groups.map((group) => (
                <Command.Group key={group} heading={group || undefined}>
                  {options
                    .filter((o) => (o.group ?? "") === group)
                    .map((o) => (
                      <Command.Item
                        key={o.value}
                        value={`${o.label} #${o.value}`}
                        keywords={o.hint ? [o.hint] : undefined}
                        onSelect={() => choose(o.value)}
                      >
                        <span>{o.label}</span>
                        {o.hint && <small>{o.hint}</small>}
                      </Command.Item>
                    ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
