import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConfirmDelete, impactLines } from "./ConfirmDelete";

describe("ConfirmDelete (T4)", () => {
  it("names the record and shows the impact counts and wording", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDelete
        open
        onOpenChange={() => {}}
        name="Acme Ltd"
        confirmLabel="Delete organization"
        lines={impactLines.organization({ contacts: 4, deals: 3 })}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByRole("heading", { name: "Delete Acme Ltd?" })).toBeInTheDocument();
    expect(
      screen.getByText("Its 4 contacts and 3 deals will be kept, with no organization."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Delete organization" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("waits for the counts before allowing delete", () => {
    render(
      <ConfirmDelete
        open
        onOpenChange={() => {}}
        name="Acme"
        confirmLabel="Delete organization"
        lines={undefined}
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "Delete organization" })).toBeDisabled();
  });

  it("words each kind of record", () => {
    expect(impactLines.organization({ contacts: 1, deals: 0 })).toEqual([
      "Its 1 contact will be kept, with no organization.",
    ]);
    expect(impactLines.organization({ contacts: 0, deals: 0 })).toEqual([
      "No contacts or deals are linked to it.",
    ]);
    expect(impactLines.contact({ deals: 2, activities: 1 })).toEqual([
      "Their 2 deals will be kept, with no main contact.",
      "Their 1 activity will be kept, but won't show on any timeline.",
    ]);
    expect(impactLines.deal({ activities: 3, stage_changes: 2 })).toEqual([
      "Its 3 activities will be kept, but won't show on any timeline.",
      "Its 2 stage changes will be deleted with it.",
    ]);
  });
});
