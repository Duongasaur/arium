import { ServiceBottle } from "../src";

interface CountingService {
  getCount: () => number;
  add: () => void;
}

const countingService = (startingCount = 0) => {
  let count = startingCount;

  return {
    getCount: () => count,
    add: () => {
      count++;
    },
  };
};

describe("Service Bottle", () => {
  describe("registering", () => {
    it("should register factory functions", () => {
      const bottle = ServiceBottle.create<{ count: CountingService }>();

      // Act
      bottle.register("count", () => countingService());

      expect(bottle.count).toHaveProperty("add");
    });

    // it('should not reregister existing factory functions', () => {

    // })
  });

  // describe('starting', () => {

  //     it('should lazy start services in order of dependency')
  // })
});
