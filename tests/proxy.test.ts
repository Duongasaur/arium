import { ServiceBottle } from "../src";

describe("ServiceBottle proxy", () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("does not log an error when accessing container methods", () => {
    const bottle = ServiceBottle.create<{ count: { value: number } }>();

    bottle.register("count", () => ({ value: 1 }));

    expect(typeof bottle.register).toBe("function");
    expect(typeof bottle.getService).toBe("function");
    expect(bottle.hasService("count")).toBe(true);
    expect(bottle.hasService("missing")).toBe(false);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("resolves registered services through property access", () => {
    const bottle = ServiceBottle.create<{ count: { value: number } }>();

    bottle.register("count", () => ({ value: 42 }));

    expect(bottle.count.value).toBe(42);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("returns undefined for unknown properties without logging", () => {
    const bottle = ServiceBottle.create<{ count: { value: number } }>();

    expect((bottle as unknown as Record<string, unknown>).nope).toBeUndefined();
    // `then` must stay undefined so the bottle is not mistaken
    // for a thenable when awaited or returned from async code.
    expect((bottle as unknown as Record<string, unknown>).then).toBeUndefined();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("surfaces factory startup errors instead of swallowing them", () => {
    const bottle = ServiceBottle.create<{ broken: object }>();

    bottle.register("broken", () => {
      throw new Error("factory exploded");
    });

    expect(() => bottle.broken).toThrow("factory exploded");
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("still throws for unregistered services via getService", () => {
    const bottle = ServiceBottle.create<{ count: { value: number } }>();

    expect(() => bottle.getService("count")).toThrow(
      'Service "count" not registered.'
    );
  });
});
