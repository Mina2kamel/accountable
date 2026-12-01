import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { fakeApi, renderWithProviders, writes } from "../../test/render";
import { ContactForm } from "./ContactForm";

describe("ContactForm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("needs a name and saves nothing without one (V1, V4)", async () => {
    const api = fakeApi(() => []);
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter the contact's name")).toBeInTheDocument();
    expect(writes(api)).toHaveLength(0);
  });

  it("checks the email format (V3)", async () => {
    const api = fakeApi(() => []);
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/Name/), "Ada Lane");
    await userEvent.type(screen.getByLabelText("Email"), "ada@nowhere");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Enter an email address like name@example.com"),
    ).toBeInTheDocument();
    expect(writes(api)).toHaveLength(0);
  });

  it("saves a lead by default, with the organization it was added from", async () => {
    const api = fakeApi((method, _path, body) =>
      method === "POST"
        ? { id: 5, ...(body as object) }
        : [{ id: 3, name: "Acme", industry: null }],
    );
    const onOpenChange = vi.fn();
    renderWithProviders(<ContactForm open onOpenChange={onOpenChange} organizationId={3} />);
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Name/), "Ada Lane");
    await userEvent.type(screen.getByLabelText("Email"), "ada@acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(JSON.parse(String(writes(api)[0][1]!.body))).toEqual({
      name: "Ada Lane",
      email: "ada@acme.com",
      phone: null,
      job_title: null,
      organization_id: 3,
      status: "lead",
    });
  });
});
