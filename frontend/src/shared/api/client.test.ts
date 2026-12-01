import { failure, fakeApi } from "../../test/render";
import { ApiError, ServerDownError, api, errorMessage } from "./client";

describe("api client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends JSON and reads JSON back", async () => {
    const mock = fakeApi(() => ({ id: 1 }));
    await expect(api.post("/organizations", { name: "Acme" })).resolves.toEqual({ id: 1 });
    const [url, init] = mock.mock.calls[0];
    expect(url).toBe("/api/organizations");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("reads nothing from a 204", async () => {
    fakeApi(() => new Response(null, { status: 204 }));
    await expect(api.delete("/organizations/1")).resolves.toBeUndefined();
  });

  it("turns field errors into an ApiError naming each field", async () => {
    fakeApi(() =>
      failure(422, [
        { loc: ["body", "email"], msg: "Value error, Enter a valid email" },
        { msg: "Something else" },
      ]),
    );
    const error = await api.patch("/contacts/1", {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe("Enter a valid email");
    expect((error as ApiError).fieldErrors).toEqual([
      { field: "email", message: "Enter a valid email" },
      { field: "", message: "Something else" },
    ]);
  });

  it("uses a general message when the error has no detail", async () => {
    fakeApi(() => new Response("{}", { status: 400 }));
    await expect(api.get("/x")).rejects.toThrow("Something went wrong");
    fakeApi(() => failure(422, []));
    await expect(api.get("/x")).rejects.toThrow("Something went wrong");
  });

  it("treats an error that isn't JSON as the server being down", async () => {
    fakeApi(() => new Response("<html>", { status: 500 }));
    await expect(api.get("/x")).rejects.toBeInstanceOf(ServerDownError);
  });

  it("accepts a success with no JSON body", async () => {
    fakeApi(() => new Response("", { status: 200 }));
    await expect(api.get("/x")).resolves.toBeUndefined();
  });
});

describe("errorMessage", () => {
  it("has a message for every kind of error", () => {
    expect(errorMessage(new ServerDownError())).toBe("Can't reach Accountable's server.");
    expect(errorMessage(new ApiError(404, "Deal not found"))).toBe("Deal not found");
    expect(errorMessage(new Error("boom"))).toBe("Something went wrong. Try again.");
  });
});
