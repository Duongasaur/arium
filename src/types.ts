  /**
   * Our interface for factories
   */
  interface IServiceFactory<TService, TKey extends PropertyKey> {
    factory: (...args: any[]) => TService;
    dependencies: TKey[];
  }
  
  type Factories<T> = Partial<Record<keyof T, IServiceFactory<T[keyof T], keyof T>>>;
  