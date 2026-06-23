import { describe, expect, it } from "vitest";
import {
  AuthenticationError,
  InvalidCurrencyError,
  InvalidRequestError,
  ProRequiredError,
  RateLimitError,
  UniRateClient,
  UniRateError,
} from "../src/client.js";
import { makeFetch } from "./mock-fetch.js";

describe("UniRateClient", () => {
  it("throws when constructed without an apiKey", () => {
    expect(() => new UniRateClient({ apiKey: "", fetch: makeFetch({}).fetch })).toThrow(
      UniRateError,
    );
  });

  it("getRate(from, to) returns a single number", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rate: "0.925" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getRate("USD", "EUR")).toBe(0.925);
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
    expect(calls[0]).toMatch(/api_key=k/);
  });

  it("getRate(from) without to returns all rates map", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { body: { rates: { EUR: "0.92", GBP: "0.80" } } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getRate("USD")).toEqual({ EUR: 0.92, GBP: 0.8 });
  });

  it("getRate uppercases currency codes", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rate: "0.92" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await c.getRate("usd", "eur");
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
  });

  it("getRate sends Accept: application/json", async () => {
    const { fetch, mock } = makeFetch({
      "/api/rates": { body: { rate: "1.0" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await c.getRate("USD", "GBP");
    expect(mock.mock.calls[0][1]?.headers?.Accept).toBe("application/json");
  });

  it("getRate sends User-Agent header", async () => {
    const { fetch, mock } = makeFetch({
      "/api/rates": { body: { rate: "1.0" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await c.getRate("USD", "GBP");
    expect(mock.mock.calls[0][1]?.headers?.["User-Agent"]).toMatch(
      /medusa-plugin-unirate/,
    );
  });

  it("convert returns a number", async () => {
    const { fetch, calls } = makeFetch({
      "/api/convert": { body: { result: "92.50" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.convert("EUR", 100, "USD")).toBe(92.5);
    expect(calls[0]).toMatch(/amount=100/);
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
  });

  it("listCurrencies returns string array", async () => {
    const { fetch } = makeFetch({
      "/api/currencies": { body: { currencies: ["USD", "EUR", "GBP"] } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.listCurrencies()).toEqual(["USD", "EUR", "GBP"]);
  });

  it("getHistoricalRate with to and amount=1 uses .rate field", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { body: { rate: "0.90" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getHistoricalRate("2024-01-01", 1, "USD", "EUR")).toBe(0.9);
  });

  it("getHistoricalRate with amount>1 uses .result field", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { body: { result: "450.00" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getHistoricalRate("2024-01-01", 500, "USD", "EUR")).toBe(450);
  });

  it("getHistoricalRate without to returns rates map", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { body: { rates: { EUR: "0.88", GBP: "0.77" } } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getHistoricalRate("2024-01-01", 1, "USD")).toEqual({
      EUR: 0.88,
      GBP: 0.77,
    });
  });

  it("getVatRates() without country returns all rates", async () => {
    const body = {
      total_countries: 2,
      date: "2026-01-01",
      vat_rates: {
        DE: { country_code: "DE", country_name: "Germany", vat_rate: 19 },
        FR: { country_code: "FR", country_name: "France", vat_rate: 20 },
      },
    };
    const { fetch } = makeFetch({ "/api/vat/rates": { body } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getVatRates()).toEqual(body);
  });

  it("getVatRates(country) returns single country data", async () => {
    const body = {
      country: "DE",
      vat_data: { country_code: "DE", country_name: "Germany", vat_rate: 19 },
    };
    const { fetch, calls } = makeFetch({ "/api/vat/rates": { body } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getVatRates("de")).toEqual(body);
    expect(calls[0]).toMatch(/country=DE/);
  });

  it("getTimeSeries returns data map", async () => {
    const data = {
      "2024-01-01": { EUR: 0.92 },
      "2024-01-02": { EUR: 0.91 },
    };
    const { fetch, calls } = makeFetch({
      "/api/historical/timeseries": { body: { data } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(
      await c.getTimeSeries("2024-01-01", "2024-01-02", 1, "USD", ["EUR"]),
    ).toEqual(data);
    expect(calls[0]).toMatch(/currencies=EUR/);
  });

  it("getHistoricalLimits returns full response", async () => {
    const body = {
      total_currencies: 170,
      data_source: "ECB",
      currencies: { USD: { earliest_date: "1999-01-01", latest_date: "2026-01-01", total_days: 9000, description: "" } },
    };
    const { fetch } = makeFetch({ "/api/historical/limits": { body } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getHistoricalLimits()).toEqual(body);
  });

  it("HTTP 401 throws AuthenticationError", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 401, body: { error: "Unauthorized" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(AuthenticationError);
  });

  it("HTTP 403 throws ProRequiredError", async () => {
    const { fetch } = makeFetch({
      "/api/historical/rates": { status: 403, body: { error: "Pro required" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getHistoricalRate("2024-01-01", 1, "USD", "EUR")).rejects.toBeInstanceOf(
      ProRequiredError,
    );
  });

  it("HTTP 404 throws InvalidCurrencyError", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 404, body: { error: "Not found" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "XYZ")).rejects.toBeInstanceOf(InvalidCurrencyError);
  });

  it("HTTP 400 throws InvalidRequestError", async () => {
    const { fetch } = makeFetch({
      "/api/convert": { status: 400, body: { error: "Bad request" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.convert("EUR", 100, "USD")).rejects.toBeInstanceOf(InvalidRequestError);
  });

  it("HTTP 429 throws RateLimitError", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 429, body: { error: "Too many requests" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("network error wraps in UniRateError", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { error: new TypeError("fetch failed") },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    const err = await c.getRate("USD", "EUR").catch((e) => e);
    expect(err).toBeInstanceOf(UniRateError);
    expect(err.message).toMatch(/fetch failed/);
  });

  it("non-JSON response body throws UniRateError", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { rawText: "<html>error</html>", status: 500 },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(UniRateError);
  });

  it("strips trailing slash from baseUrl", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rate: "0.9" } },
    });
    const c = new UniRateClient({ apiKey: "k", baseUrl: "https://example.com/", fetch });
    await c.getRate("USD", "EUR");
    expect(calls[0]).toMatch(/^https:\/\/example\.com\/api\/rates/);
  });
});
