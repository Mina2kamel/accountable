import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { makeDeal, today } from "../../test/data";
import { failure, fakeRoutes, renderApp, writes } from "../../test/render";
import { DEALS_KEY, type Deal } from "../deals/api";
import { useBoardDrag } from "./Board";

const DEALS = [
  makeDeal({ id: 10, name: "Shop fit-out", stage: "proposal", position: 0 }),
  makeDeal({ id: 11, name: "Logo refresh", stage: "proposal", position: 1, late: true }),
  makeDeal({
    id: 12,
    name: "Website rebuild",
    stage: "new",
    organization_name: "Globex",
    contact_name: null,
  }),
  makeDeal({ id: 13, name: "Signed deal", stage: "won", close_date: today() }),
  makeDeal({ id: 14, name: "Ancient deal", stage: "lost", close_date: "2020-01-01" }),
];

const column = (name: string) => screen.getByRole("region", { name: `${name} column` });
const location = () => screen.getByTestId("location").textContent;

describe("Pipeline page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows each stage's cards and totals, with won and lost from the last 6 months (P1, P2)", async () => {
    fakeRoutes({ "GET /deals": DEALS });
    renderApp("/pipeline");
    expect(await screen.findByTestId("board-totals")).toHaveTextContent("3 open deals, 1 late");
    expect(within(column("Proposal")).getByTestId("column-count")).toHaveTextContent("2");
    expect(within(column("Won")).getByText("Signed deal")).toBeInTheDocument();
    expect(within(column("Won")).getByTestId("column-totals")).toHaveTextContent("Last 6 months");
    expect(screen.queryByText("Ancient deal")).not.toBeInTheDocument();
    expect(screen.getByTestId("stage-bar")).toHaveTextContent("Proposal");
  });

  it("filters every column with the search box", async () => {
    fakeRoutes({ "GET /deals": DEALS });
    renderApp("/pipeline");
    await userEvent.type(await screen.findByLabelText("Search deals"), "globex");
    expect(screen.getByText("Website rebuild")).toBeInTheDocument();
    expect(screen.queryByText("Shop fit-out")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText("Shop fit-out")).toBeInTheDocument();
  });

  it("adds a deal at a column's stage, or at New", async () => {
    fakeRoutes({ "GET /deals": DEALS, "GET /organizations": [], "GET /contacts": [] });
    renderApp("/pipeline");
    await userEvent.click(await screen.findByRole("button", { name: "Add a deal at Proposal" }));
    expect(screen.getByLabelText(/Stage/)).toHaveValue("proposal");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: /New deal/ }));
    expect(screen.getByLabelText(/Stage/)).toHaveValue("new");
  });

  it("opens a deal from its card with a click", async () => {
    fakeRoutes({ "GET /deals": DEALS, "GET /deals/10": null });
    renderApp("/pipeline");
    await userEvent.click(await screen.findByRole("button", { name: /^Shop fit-out/ }));
    expect(location()).toBe("/deals/10");
  });

  it("opens a deal from its card with Enter, leaving Space to pick it up (P6)", async () => {
    fakeRoutes({ "GET /deals": DEALS, "GET /deals/11": null });
    renderApp("/pipeline");
    const card = await screen.findByRole("button", { name: /^Logo refresh/ });
    card.focus();
    fireEvent.keyDown(card, { key: "Enter", code: "Enter" });
    expect(location()).toBe("/deals/11");
  });
});

/** The drag handlers, driven directly: jsdom has no layout, so dnd-kit can't drag in it. */
describe("useBoardDrag", () => {
  afterEach(() => vi.unstubAllGlobals());

  function setup(deals: Deal[]) {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    client.setQueryData(DEALS_KEY, deals);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        {children}
        <Toaster />
      </QueryClientProvider>
    );
    const hook = renderHook(() => useBoardDrag(deals), { wrapper });
    return { client, hook };
  }

  const active = (id: number) => ({
    id: `deal-${id}`,
    rect: { current: { translated: { top: 200 } } },
  });
  const over = (id: string) => ({ id, rect: { top: 100, height: 40 } });
  const start = (id: number) => ({ active: active(id) }) as unknown as DragStartEvent;
  const overEvent = (id: number, target: string | null) =>
    ({ active: active(id), over: target && over(target) }) as unknown as DragOverEvent;
  const end = (id: number, target: string | null) =>
    ({ active: active(id), over: target && over(target) }) as unknown as DragEndEvent;

  it("moves a card into another column, then to the place of the card it's dropped on (P3)", async () => {
    const mock = fakeRoutes({ "POST /deals/12/move": {}, "GET /deals": DEALS });
    const { client, hook } = setup(DEALS);
    act(() => hook.result.current.handlers.onDragStart(start(12)));
    expect(hook.result.current.active?.name).toBe("Website rebuild");
    act(() => hook.result.current.handlers.onDragOver(overEvent(12, "deal-10")));
    expect(hook.result.current.activeStage).toBe("proposal");
    expect(hook.result.current.columns.proposal).toEqual([10, 12, 11]);
    act(() => hook.result.current.handlers.onDragEnd(end(12, "deal-10")));

    const moved = client.getQueryData<Deal[]>(DEALS_KEY)!.find((d) => d.id === 12);
    expect(moved?.stage).toBe("proposal");
    await waitFor(() => expect(writes(mock)).toHaveLength(1));
    const [url, init] = writes(mock)[0];
    expect(String(url)).toBe("/api/deals/12/move");
    expect(JSON.parse(String(init?.body))).toEqual({ stage: "proposal", index: 0 });
  });

  it("moves a card to the end of an empty column", async () => {
    const mock = fakeRoutes({ "POST /deals/12/move": {}, "GET /deals": DEALS });
    const { hook } = setup(DEALS);
    act(() => hook.result.current.handlers.onDragStart(start(12)));
    act(() => hook.result.current.handlers.onDragOver(overEvent(12, "col-negotiation")));
    act(() => hook.result.current.handlers.onDragOver(overEvent(12, "col-negotiation")));
    act(() => hook.result.current.handlers.onDragEnd(end(12, "col-negotiation")));
    await waitFor(() => expect(writes(mock)).toHaveLength(1));
    expect(JSON.parse(String(writes(mock)[0][1]?.body))).toEqual({
      stage: "negotiation",
      index: 0,
    });
  });

  it("reorders within a column", async () => {
    const mock = fakeRoutes({ "POST /deals/11/move": {}, "GET /deals": DEALS });
    const { hook } = setup(DEALS);
    act(() => hook.result.current.handlers.onDragStart(start(11)));
    act(() => hook.result.current.handlers.onDragEnd(end(11, "deal-10")));
    await waitFor(() => expect(writes(mock)).toHaveLength(1));
    expect(JSON.parse(String(writes(mock)[0][1]?.body))).toEqual({
      stage: "proposal",
      index: 0,
    });
  });

  it("saves nothing when a card is dropped where it was, outside the board, or cancelled", () => {
    const mock = fakeRoutes({});
    const { hook } = setup(DEALS);
    act(() => hook.result.current.handlers.onDragStart(start(10)));
    act(() => hook.result.current.handlers.onDragOver(overEvent(10, null)));
    act(() => hook.result.current.handlers.onDragEnd(end(10, "deal-10")));
    act(() => hook.result.current.handlers.onDragStart(start(10)));
    act(() => hook.result.current.handlers.onDragEnd(end(10, null)));
    act(() => hook.result.current.handlers.onDragStart(start(10)));
    act(() => hook.result.current.handlers.onDragCancel());
    expect(hook.result.current.active).toBeUndefined();
    expect(writes(mock)).toHaveLength(0);
  });

  it("puts the board back and says so when the move fails (P4)", async () => {
    fakeRoutes({ "POST /deals/12/move": failure(500, "Database locked"), "GET /deals": DEALS });
    const { client, hook } = setup(DEALS);
    act(() => hook.result.current.handlers.onDragStart(start(12)));
    act(() => hook.result.current.handlers.onDragOver(overEvent(12, "col-qualified")));
    act(() => hook.result.current.handlers.onDragEnd(end(12, "col-qualified")));
    expect(await screen.findByText("Couldn't move the deal. Try again.")).toBeInTheDocument();
    const back = client.getQueryData<Deal[]>(DEALS_KEY)!.find((d) => d.id === 12);
    expect(back?.stage).toBe("new");
  });
});
