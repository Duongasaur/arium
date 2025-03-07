/**
 * A small manager to guard against cyclical dependencies.
 */
export class DependencyStack<K extends PropertyKey> {
  private stack = new Set<K>();

  public run<T>(key: K, callback: () => T): T {
    if (this.stack.has(key)) {
      throw new Error(`Cycle detected while starting "${String(key)}"`);
    }

    this.stack.add(key);
    try {
      return callback();
    } finally {
      // Always remove the key, even if callback throws an error
      this.stack.delete(key);
    }
  }
}
