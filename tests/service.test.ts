import { describe, expect, it } from "vitest";
import { UniRateCurrencyModuleService } from "../src/service.js";
import { ProRequiredError } from "../src/client.js";
import { makeFetch } from "./mock-fetch.js";

const CONTAINER = {} as Record<string, unknown>;

describe("UniRateCurrencyModuleService", () => {
  it("baseCurrency defaults to USD", () => {
    const svc = new UniRateCurrencyModuleService(CONTAINER, {
      apiKey: "k",
      fetch: makeFetch({}).fetch,
    });
    expect(svc.baseCurrency).toBe("USD");
  });

  it("baseCurrency is uppercased", () => {
    const svc = new UniRateCurrencyModuleService(CONTAINER, {
      apiKey: "k",
      baseCurrency: "eur",
      fetch: makeFetch({}).fetch,
    });
    expect(svc.baseCurrency).toBe("EUR");
  });

  it("getRate delegates to client and returns a number", async () => {
    const { fetch } = makeFetch({ "/api/rates": { body: { rate: "0.85" } } });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getRate("USD", "EUR")).toBe(0.85);
  });

  it("getRates uses baseCurrency when no base arg given", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rates: { GBP: "0.79" } } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, {
      apiKey: "k",
      baseCurrency: "EUR",
      fetch,
    });
    await svc.getRates();
    expect(calls[0]).toMatch(/from=EUR/);
  });

  it("getRates with explicit base overrides baseCurrency", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rates: { EUR: "0.92" } } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, {
      apiKey: "k",
      baseCurrency: "GBP",
      fetch,
    });
    await svc.getRates("USD");
    expect(calls[0]).toMatch(/from=USD/);
  });

  it("convert delegates to client and multiplies correctly", async () => {
    const { fetch } = makeFetch({
      "/api/convert": { body: { result: "1850.00" } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.convert(2000, "USD", "JPY")).toBe(1850);
  });

  it("convert passes from/to/amount correctly", async () => {
    const { fetch, calls } = makeFetch({
      "/api/convert": { body: { result: "92.00" } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    await svc.convert(100, "USD", "EUR");
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
    expect(calls[0]).toMatch(/amount=100/);
  });

  it("listCurrencies returns string array", async () => {
    const { fetch } = makeFetch({
      "/api/currencies": { body: { currencies: ["USD", "EUR", "GBP", "JPY"] } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.listCurrencies()).toHaveLength(4);
  });

  it("getHistoricalRate (Pro) returns number", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { body: { rate: "0.88" } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getHistoricalRate("2024-01-15", "USD", "EUR")).toBe(0.88);
  });

  it("getHistoricalRate (Pro) throws ProRequiredError on free tier", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { status: 403, body: { error: "Pro required" } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    await expect(svc.getHistoricalRate("2024-01-15", "USD", "EUR")).rejects.toBeInstanceOf(
      ProRequiredError,
    );
  });

  it("getHistoricalRates uses baseCurrency as default", async () => {
    const { fetch, calls } = makeFetch({
      "/api/historical/rates": { body: { rates: { EUR: "0.88" } } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, {
      apiKey: "k",
      baseCurrency: "GBP",
      fetch,
    });
    await svc.getHistoricalRates("2024-01-15");
    expect(calls[0]).toMatch(/from=GBP/);
  });

  it("convertHistorical passes date and amount", async () => {
    const { fetch, calls } = makeFetch({
      "/api/historical/rates": { body: { result: "450.00" } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.convertHistorical(500, "USD", "EUR", "2024-03-01")).toBe(450);
    expect(calls[0]).toMatch(/date=2024-03-01/);
    expect(calls[0]).toMatch(/amount=500/);
  });

  it("getTimeSeries returns nested date map", async () => {
    const data = { "2024-01-01": { EUR: 0.92 }, "2024-01-02": { EUR: 0.91 } };
    const { fetch } = makeFetch({
      "/api/historical/timeseries": { body: { data } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getTimeSeries("2024-01-01", "2024-01-02")).toEqual(data);
  });

  it("getTimeSeries filters by currencies", async () => {
    const { fetch, calls } = makeFetch({
      "/api/historical/timeseries": { body: { data: {} } },
    });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    await svc.getTimeSeries("2024-01-01", "2024-01-07", undefined, ["EUR", "GBP"]);
    expect(calls[0]).toMatch(/currencies=EUR%2CGBP|currencies=EUR,GBP/);
  });

  it("getVatRates() returns all countries", async () => {
    const body = {
      total_countries: 1,
      date: "2026-01-01",
      vat_rates: { DE: { country_code: "DE", country_name: "Germany", vat_rate: 19 } },
    };
    const { fetch } = makeFetch({ "/api/vat/rates": { body } });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getVatRates()).toEqual(body);
  });

  it("getVatRates(country) returns single country", async () => {
    const body = {
      country: "FR",
      vat_data: { country_code: "FR", country_name: "France", vat_rate: 20 },
    };
    const { fetch } = makeFetch({ "/api/vat/rates": { body } });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getVatRates("FR")).toEqual(body);
  });

  it("getHistoricalLimits returns limits object", async () => {
    const body = {
      total_currencies: 170,
      data_source: "ECB",
      currencies: {},
    };
    const { fetch } = makeFetch({ "/api/historical/limits": { body } });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { apiKey: "k", fetch });
    expect(await svc.getHistoricalLimits()).toEqual(body);
  });

  it("reads UNIRATE_API_KEY env var when apiKey not in options", async () => {
    process.env.UNIRATE_API_KEY = "env-key";
    const { fetch, calls } = makeFetch({ "/api/rates": { body: { rate: "1.0" } } });
    const svc = new UniRateCurrencyModuleService(CONTAINER, { fetch });
    await svc.getRate("USD", "EUR");
    expect(calls[0]).toMatch(/api_key=env-key/);
    delete process.env.UNIRATE_API_KEY;
  });
});
