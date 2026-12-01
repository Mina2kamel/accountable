import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DataTable, type Column } from "./DataTable";

interface Row {
  id: number;
  name: string;
  city: string;
  value: number;
  close: string | null;
}

const ROWS: Row[] = [
  { id: 1, name: "banana Ltd", city: "Leeds", value: 300, close: "2026-03-01" },
  { id: 2, name: "Apple Co", city: "York", value: 1000, close: null },
  { id: 3, name: "cherry Inc", city: "Bath", value: 20, close: "2026-01-15" },
];

const COLUMNS: Column<Row>[] = [
  { id: "name", header: "Name", value: (r) => r.name },
  { id: "city", header: "City", value: (r) => r.city },
  { id: "value", header: "Value", kind: "number", value: (r) => r.value },
  { id: "close", header: "Close", kind: "date", value: (r) => r.close },
];

function setup() {
  const onOpen = vi.fn();
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(
    <DataTable
      rows={ROWS}
      columns={COLUMNS}
      noun="thing"
      label="Things"
      searchPlaceholder="Search things"
      onOpen={onOpen}
      onEdit={onEdit}
      onDelete={onDelete}
    />,
  );
  return { onOpen, onEdit, onDelete, user: userEvent.setup() };
}

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);

describe("DataTable", () => {
  it("filters as you type, ignoring case (T1)", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Search things" }), "APP");
    expect(names()).toEqual(["Apple Co"]);
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "leeds");
    expect(names()).toEqual(["banana Ltd"]);
  });

  it("sorts text A to Z then reversed, ignoring case (T2)", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(names()).toEqual(["Apple Co", "banana Ltd", "cherry Inc"]);
    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(names()).toEqual(["cherry Inc", "banana Ltd", "Apple Co"]);
  });

  it("sorts numbers low to high then reversed (T2)", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Value/ }));
    expect(names()).toEqual(["cherry Inc", "banana Ltd", "Apple Co"]);
    await user.click(screen.getByRole("button", { name: /Value/ }));
    expect(names()).toEqual(["Apple Co", "banana Ltd", "cherry Inc"]);
  });

  it("sorts dates low to high, empty dates last (T2)", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Close/ }));
    expect(names()).toEqual(["cherry Inc", "banana Ltd", "Apple Co"]);
    await user.click(screen.getByRole("button", { name: /Close/ }));
    expect(names()).toEqual(["banana Ltd", "cherry Inc", "Apple Co"]);
  });

  it('says "No matches" and offers to clear the search (T5)', async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No matches")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(3);
    expect(screen.queryByText("No matches")).not.toBeInTheDocument();
  });

  it("opens a record on a row click, but row actions don't (T3)", async () => {
    const { user, onOpen, onEdit, onDelete } = setup();
    const row = screen.getAllByRole("row")[1];
    await user.click(within(row).getByRole("button", { name: "Edit thing" }));
    await user.click(within(row).getByRole("button", { name: "Delete thing" }));
    expect(onEdit).toHaveBeenCalledWith(ROWS[0]);
    expect(onDelete).toHaveBeenCalledWith(ROWS[0]);
    expect(onOpen).not.toHaveBeenCalled();
    await user.click(within(row).getByText("Leeds"));
    expect(onOpen).toHaveBeenCalledWith(ROWS[0]);
  });
});
