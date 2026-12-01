import { screen, waitFor } from "@testing-library/react";

import { renderWithProviders, fakeApi } from "../../test/render";
import { OrganizationsPage } from "../../features/organizations/OrganizationsPage";
import { api } from "../api/client";

describe("ServerDown", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the message when the API can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    renderWithProviders(<OrganizationsPage />);
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Can't reach Accountable's server."),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Is npm run dev still running?");
  });

  it("treats a proxy error as the server being down", async () => {
    fakeApi(() => new Response("", { status: 502 }));
    await expect(api.get("/organizations")).rejects.toThrow("Can't reach Accountable's server.");
  });
});
