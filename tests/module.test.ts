import { describe, expect, it } from "vitest";
import UniRateModule, {
  UNIRATE_MODULE,
  createUniRateModule,
} from "../src/module.js";
import { UniRateCurrencyModuleService } from "../src/service.js";
import { makeFetch } from "./mock-fetch.js";

describe("UNIRATE_MODULE", () => {
  it("equals 'unirate'", () => {
    expect(UNIRATE_MODULE).toBe("unirate");
  });

  it("is a string", () => {
    expect(typeof UNIRATE_MODULE).toBe("string");
  });
});

describe("UniRateModule default export", () => {
  it("has a service property", () => {
    expect(UniRateModule).toHaveProperty("service");
  });

  it("service is the UniRateCurrencyModuleService class", () => {
    expect(UniRateModule.service).toBe(UniRateCurrencyModuleService);
  });

  it("service can be instantiated with a fetch mock", () => {
    const { fetch } = makeFetch({});
    const svc = new UniRateModule.service({}, { apiKey: "k", fetch });
    expect(svc).toBeInstanceOf(UniRateCurrencyModuleService);
  });

  it("module has exactly one key (service)", () => {
    expect(Object.keys(UniRateModule)).toEqual(["service"]);
  });
});

describe("createUniRateModule", () => {
  it("returns resolve: 'medusa-plugin-unirate'", () => {
    expect(createUniRateModule().resolve).toBe("medusa-plugin-unirate");
  });

  it("returns empty options object when called with no args", () => {
    expect(createUniRateModule().options).toEqual({});
  });

  it("passes apiKey in options", () => {
    expect(createUniRateModule({ apiKey: "mykey" }).options).toEqual({
      apiKey: "mykey",
    });
  });

  it("passes baseCurrency in options", () => {
    expect(createUniRateModule({ baseCurrency: "EUR" }).options).toMatchObject({
      baseCurrency: "EUR",
    });
  });

  it("passes multiple options", () => {
    const result = createUniRateModule({ apiKey: "k", baseCurrency: "GBP", baseUrl: "https://x" });
    expect(result.options).toEqual({ apiKey: "k", baseCurrency: "GBP", baseUrl: "https://x" });
  });
});

describe("re-exports from index", () => {
  it("default export matches module default", async () => {
    const { default: def } = await import("../src/index.js");
    expect(def).toBe(UniRateModule);
  });

  it("UNIRATE_MODULE is re-exported from index", async () => {
    const { UNIRATE_MODULE: M } = await import("../src/index.js");
    expect(M).toBe(UNIRATE_MODULE);
  });

  it("createUniRateModule is re-exported from index", async () => {
    const { createUniRateModule: fn } = await import("../src/index.js");
    expect(typeof fn).toBe("function");
  });

  it("UniRateClient is re-exported from index", async () => {
    const { UniRateClient } = await import("../src/index.js");
    expect(typeof UniRateClient).toBe("function");
  });
});
