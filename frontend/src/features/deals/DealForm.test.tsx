import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { fakeApi, renderWithProviders, writes } from "../../test/render";
import type { Contact } from "../contacts/api";
import { DealForm, contactOptions } from "./DealForm";

const ORGS = [
  { id: 1, name: "Acme", industry: "Retail" },
  { id: 2, name: "Globex", industry: null },
];

function contact(id: number, name: string, organization_id: number | null): Contact {
  const org = ORGS.find((o) => o.id === organization_id);
  return {
    id,
    name,
    email: null,
    phone: null,
    job_title: null,
    organization_id,
    organization_name: org?.name ?? null,
    status: "lead",
  };
}

const CONTACTS = [
  contact(1, "Ada", 2),
  contact(2, "Bo", 1),
  contact(3, "Cy", null),
  contact(4, "Di", 1),
];

function api() {
  return fakeApi((method, path, body) => {
    if (method === "POST") return { id: 9, ...(body as object), timeline: [] };
    if (path === "/organizations") return ORGS;
    if (path === "/contacts") return CONTACTS;
    return [];
  });
}

describe("DealForm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("needs a name and a value, with errors next to the fields (V1, V4)", async () => {
    const mock = api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter the deal's name")).toBeInTheDocument();
    expect(screen.getByText("Enter the deal's value")).toBeInTheDocument();
    expect(writes(mock)).toHaveLength(0);
  });

  it("refuses values that aren't whole dollars, and probabilities outside 0 to 100 (V2)", async () => {
    const mock = api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/Name/), "Deal");
    await userEvent.type(screen.getByLabelText(/Value/), "10.5");
    const probability = screen.getByLabelText(/Probability/);
    await userEvent.clear(probability);
    await userEvent.type(probability, "120");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter whole dollars, 0 or more")).toBeInTheDocument();
    expect(screen.getByText("Enter a whole number from 0 to 100")).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText(/Value/));
    await userEvent.type(screen.getByLabelText(/Value/), "-5");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter whole dollars, 0 or more")).toBeInTheDocument();
    expect(writes(mock)).toHaveLength(0);
  });

  it("lets probability follow the stage until one is typed (Decision 6)", async () => {
    api();
    renderWithProviders(
      <DealForm open onOpenChange={() => {}} defaults={{ stage: "qualified" }} />,
    );
    const probability = screen.getByLabelText(/Probability/) as HTMLInputElement;
    const stage = screen.getByLabelText(/Stage/);
    expect(probability.value).toBe("25");
    await userEvent.selectOptions(stage, "proposal");
    expect(probability.value).toBe("50");
    await userEvent.clear(probability);
    await userEvent.type(probability, "65");
    await userEvent.selectOptions(stage, "negotiation");
    expect(probability.value).toBe("65");
  });

  it("saves name, stage and value only, at the column's stage (P5)", async () => {
    const mock = api();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <DealForm open onOpenChange={onOpenChange} defaults={{ stage: "proposal" }} />,
    );
    await userEvent.type(screen.getByLabelText(/Name/), "Shop fit-out");
    await userEvent.type(screen.getByLabelText(/Value/), "48500");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(JSON.parse(String(writes(mock)[0][1]!.body))).toEqual({
      name: "Shop fit-out",
      stage: "proposal",
      value: 48500,
      close_date: null,
      organization_id: null,
      contact_id: null,
    });
  });

  it("sends a typed probability even when it equals the stored one, so a stage change keeps it (Decision 6)", async () => {
    const mock = api();
    const onOpenChange = vi.fn();
    const deal = {
      id: 3,
      name: "Fit-out",
      stage: "new" as const,
      value: 1000,
      probability: 33,
      close_date: null,
      organization_id: null,
      contact_id: null,
    };
    renderWithProviders(<DealForm open onOpenChange={onOpenChange} deal={deal} />);
    const probability = screen.getByLabelText(/Probability/);
    await userEvent.clear(probability);
    await userEvent.type(probability, "33");
    await userEvent.selectOptions(screen.getByLabelText(/Stage/), "proposal");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(JSON.parse(String(writes(mock)[0][1]!.body))).toMatchObject({
      stage: "proposal",
      probability: 33,
    });
  });

  it("lists the organization's contacts first, but offers every contact (Decision 7)", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} defaults={{ organizationId: 1 }} />);
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Organization" })).toHaveTextContent("Acme"),
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Main contact" }));
    const list = await screen.findByRole("listbox");
    const options = within(list)
      .getAllByRole("option")
      .map((o) => o.textContent);
    // "No main contact" first, then the organization's own contacts, then everyone else.
    expect(options).toEqual(["No main contact", "BoAcme", "DiAcme", "AdaGlobex", "Cy"]);
    const theirs = within(list).getByRole("group", { name: "At Acme" });
    expect(
      within(theirs)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["BoAcme", "DiAcme"]);
    expect(within(list).getByRole("group", { name: "Other contacts" })).toBeInTheDocument();
  });

  it("orders contact options with no organization picked", () => {
    expect(contactOptions(CONTACTS, null).map((o) => o.label)).toEqual(["Ada", "Bo", "Cy", "Di"]);
    expect(contactOptions(CONTACTS, 2, "Globex").map((o) => [o.label, o.group])).toEqual([
      ["Ada", "At Globex"],
      ["Bo", "Other contacts"],
      ["Cy", "Other contacts"],
      ["Di", "Other contacts"],
    ]);
  });
});
