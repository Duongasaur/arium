import { ServiceBottle } from "../src";

/**
 * Co-dependent services: two services that need to call each other.
 *
 * Arium (correctly) rejects a true construction cycle:
 *   A depends on B, and B depends on A  ->  "Cycle detected..."
 * because neither instance exists yet while the other is being built.
 *
 * The supported pattern is to make ONE direction eager (a declared
 * dependency, injected at startup) and the other direction lazy
 * (resolved through the bottle at call time, after both services
 * have started). The lazy side must not touch the other service
 * during its own factory run — only inside its methods.
 */

interface UserService {
  getDisplayName: (userId: string) => string;
  register: (userId: string, displayName: string) => void;
}

interface NotificationService {
  welcome: (userId: string) => string;
  sent: () => string[];
}

interface Services {
  users: UserService;
  notifications: NotificationService;
}

const createBottle = (startupOrder: string[] = []) => {
  const bottle = ServiceBottle.create<Services>();

  // Lazy direction: notifications needs users, but only when a
  // notification is actually sent — so it resolves `bottle.users`
  // inside the method instead of declaring it as a dependency.
  bottle.register("notifications", () => {
    startupOrder.push("notifications");
    const outbox: string[] = [];

    return {
      welcome: (userId) => {
        const message = `Welcome, ${bottle.users.getDisplayName(userId)}!`;
        outbox.push(message);
        return message;
      },
      sent: () => [...outbox],
    };
  });

  // Eager direction: users declares notifications as a dependency,
  // so Arium starts notifications first and injects the instance.
  bottle.register(
    "users",
    (notifications: NotificationService) => {
      startupOrder.push("users");
      const names = new Map<string, string>();

      return {
        getDisplayName: (userId) => names.get(userId) ?? "stranger",
        register: (userId, displayName) => {
          names.set(userId, displayName);
          notifications.welcome(userId);
        },
      };
    },
    ["notifications"]
  );

  return bottle;
};

describe("co-dependent services", () => {
  it("starts up in dependency order, whichever service is touched first", () => {
    const startupOrder: string[] = [];
    const bottle = createBottle(startupOrder);

    // Touching `users` pulls in its declared dependency first.
    expect(bottle.users).toBeDefined();
    expect(startupOrder).toEqual(["notifications", "users"]);
  });

  it("lets the services call each other after startup", () => {
    const bottle = createBottle();

    // users -> notifications (eager, injected)
    // notifications -> users (lazy, resolved at call time)
    bottle.users.register("u1", "Daniel");

    expect(bottle.notifications.sent()).toEqual(["Welcome, Daniel!"]);
  });

  it("shares one singleton instance in both directions", () => {
    const bottle = createBottle();

    bottle.users.register("u1", "Daniel");

    // The instance notifications resolved lazily is the same
    // instance the bottle hands out, so state is shared.
    expect(bottle.users.getDisplayName("u1")).toBe("Daniel");
    expect(bottle.notifications.welcome("u1")).toBe("Welcome, Daniel!");
    expect(bottle.users).toBe(bottle.users);
    expect(bottle.notifications).toBe(bottle.notifications);
  });

  it("stays lazy: nothing starts until first access", () => {
    const startupOrder: string[] = [];
    const bottle = createBottle(startupOrder);

    expect(startupOrder).toEqual([]);

    void bottle.notifications;
    expect(startupOrder).toEqual(["notifications"]);
  });

  it("rejects a true construction cycle in both directions", () => {
    interface A {
      ping: () => string;
    }
    interface B {
      pong: () => string;
    }

    const bottle = ServiceBottle.create<{ a: A; b: B }>();

    bottle.register("a", (b: B) => ({ ping: () => b.pong() }), ["b"]);
    bottle.register("b", (a: A) => ({ pong: () => a.ping() }), ["a"]);

    expect(() => bottle.getService("a")).toThrow(
      'Cycle detected while starting "a"'
    );
  });
});
