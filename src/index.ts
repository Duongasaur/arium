import { DependencyStack } from "./internal";

type Factory<T> = {
  factory: (...args: any[]) => T[keyof T];
  dependencies: (keyof T)[];
};

type Factories<T extends object> = {
  [K in keyof T]?: Factory<T>;
};

export class ServiceBottle<T extends object> {
  private cache = new Map<keyof T, any>();
  private factories: Factories<T> = {};
  private dependencyStack = new DependencyStack<keyof T>();
  private constructor() {}

  /**
   * Central spot to retrieve a factory—throws if not found.
   */
  private getFactory<K extends keyof T>(name: K) {
    const svcFactory = this.factories[name];
    if (!svcFactory) {
      throw new Error(`Service "${String(name)}" not registered.`);
    }
    return svcFactory;
  }

  /**
   * Adds factory functions to the container
   */
  public register<K extends keyof T>(
    name: K,
    factory: (...args: any[]) => T[K],
    dependencies: (keyof T)[] = []
  ) {
    this.factories[name] = { factory, dependencies };
  }

  /**
   * Starts the service using the registered factory
   * @param name 
   * @returns The service
   */
  private startService<K extends keyof T>(name: K): T[K] {
    const { factory, dependencies } = this.getFactory(name);

    return this.dependencyStack.run(name, () => {
      const instance = factory(
        ...dependencies.map((dep) => this.getService(dep))
      );
      return instance as T[K];
    });
  }

  /**
   * Getter that checks cache for existing service on the bottle
   */
  public getService<K extends keyof T>(name: K): T[K] {
    if (!this.cache.has(name)) {
      this.cache.set(name, this.startService(name));
    }

    return this.cache.get(name);
  }

  public dumpServices() {
    return this.cache;
  }

  /**
   * Whether a factory is registered under this name.
   */
  public hasService(name: PropertyKey): boolean {
    return Object.prototype.hasOwnProperty.call(this.factories, name);
  }

  /**
   * Initiate a blank container
   */
  public static create<T extends object>(): ServiceBottle<T> & T {
    const bottle = new ServiceBottle<T>();

    const handler: ProxyHandler<ServiceBottle<T>> = {
      get(target, prop, receiver) {
        // Container members (register, getService, ...) always win,
        // so accessing them never triggers a service lookup.
        if (prop in target) {
          return Reflect.get(target, prop, receiver);
        }

        // Only registered service names resolve through the bottle.
        // Unknown properties behave like ordinary missing properties,
        // and a factory that throws surfaces its real error instead
        // of being logged and swallowed.
        if (typeof prop === "string" && target.hasService(prop)) {
          return target.getService(prop as keyof T);
        }

        return Reflect.get(target, prop, receiver);
      },
    };

    // Return a proxy that merges the container + services into a single object
    return new Proxy(bottle, handler) as ServiceBottle<T> & T;
  }
}
