import { expectedRevenue, formatDollars, formatMoney, shortMoney } from "./money";

describe("money (Decision 9)", () => {
  it("shows full amounts with USD", () => {
    expect(formatMoney(48500)).toBe("$48,500 USD");
    expect(formatMoney(1234567)).toBe("$1,234,567 USD");
    expect(formatDollars(48500)).toBe("$48,500");
  });

  it("shortens large figures", () => {
    expect(shortMoney(1_200_000, { currency: true })).toBe("$1.2M USD");
    expect(shortMoney(40_000)).toBe("$40K");
    expect(shortMoney(47_500)).toBe("$47.5K");
    expect(shortMoney(752_500)).toBe("$752.5K");
    expect(shortMoney(2_000_000)).toBe("$2M");
    expect(shortMoney(950)).toBe("$950");
  });

  it("shows zero", () => {
    expect(formatMoney(0)).toBe("$0 USD");
    expect(shortMoney(0)).toBe("$0");
    expect(shortMoney(0, { currency: true })).toBe("$0 USD");
  });

  it("uses whole dollars", () => {
    expect(formatMoney(99.6)).toBe("$100 USD");
    expect(formatMoney(1000.4)).toBe("$1,000 USD");
    expect(expectedRevenue(999, 50)).toBe(500);
    expect(expectedRevenue(27500, 25)).toBe(6875);
  });
});
