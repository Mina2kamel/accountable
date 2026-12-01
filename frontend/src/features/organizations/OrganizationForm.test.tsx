import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { fakeApi, renderWithProviders, writes } from "../../test/render";
import { OrganizationForm } from "./OrganizationForm";

describe("OrganizationForm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("needs a name, shows the error next to it and saves nothing (V1, V4)", async () => {
    const api = fakeApi(() => []);
    renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText("Industry"), "Retail");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter the organization's name")).toBeInTheDocument();
    expect(screen.getByLabelText(/Name/)).toHaveAttribute("aria-invalid", "true");
    expect(writes(api)).toHaveLength(0);
  });

  it("saves with a name only, sending empty fields as null", async () => {
    const api = fakeApi((method, _path, body) =>
      method === "POST" ? { id: 1, ...(body as object) } : [],
    );
    const onOpenChange = vi.fn();
    renderWithProviders(<OrganizationForm open onOpenChange={onOpenChange} />);
    await userEvent.type(screen.getByLabelText(/Name/), "  Acme Ltd ");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    const [url, init] = writes(api)[0];
    expect(url).toBe("/api/organizations");
    expect(JSON.parse(String(init!.body))).toEqual({
      name: "Acme Ltd",
      industry: null,
      website: null,
      notes: null,
    });
  });

  it("shows a server's field error next to its field", async () => {
    fakeApi((method) =>
      method === "POST"
        ? new Response(JSON.stringify({ detail: [{ loc: ["body", "name"], msg: "Name taken" }] }), {
            status: 422,
          })
        : [],
    );
    renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/Name/), "Acme");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name taken")).toBeInTheDocument();
  });
});
