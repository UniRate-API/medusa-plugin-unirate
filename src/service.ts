import {
  UniRateClient,
  type UniRateClientOptions,
  type VATEntry,
  type VATRatesAll,
  type VATRateOne,
  type HistoricalLimitsResponse,
} from "./client.js";

export interface UniRateModuleOptions {
  apiKey?: string;
  baseCurrency?: string;
  baseUrl?: string;
  timeoutMs?: number;
  /** Injected fetch — used in tests to avoid real network calls */
  fetch?: typeof fetch;
}

export class UniRateCurrencyModuleService {
  readonly #client: UniRateClient;
  readonly #baseCurrency: string;

  /**
   * Medusa v2 instantiates the service as:
   *   new UniRateCurrencyModuleService(container, moduleOptions)
   * We ignore the container (no Medusa DI deps needed) and use moduleOptions directly.
   */
  constructor(
    _container: Record<string, unknown>,
    options: UniRateModuleOptions = {},
  ) {
    const clientOpts: UniRateClientOptions = {
      apiKey: options.apiKey ?? process.env.UNIRATE_API_KEY ?? "",
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs,
      userAgent: "medusa-plugin-unirate/0.1.0",
    };
    if (options.fetch) clientOpts.fetch = options.fetch;
    this.#client = new UniRateClient(clientOpts);
    this.#baseCurrency = (options.baseCurrency ?? "USD").toUpperCase();
  }

  /** Exchange rate for a currency pair. */
  async getRate(from: string, to: string): Promise<number> {
    return this.#client.getRate(from, to) as Promise<number>;
  }

  /** All rates relative to a base currency (defaults to the module's baseCurrency). */
  async getRates(base?: string): Promise<Record<string, number>> {
    return this.#client.getRate(
      base ?? this.#baseCurrency,
    ) as Promise<Record<string, number>>;
  }

  /** Convert an amount between two currencies. */
  async convert(amount: number, from: string, to: string): Promise<number> {
    return this.#client.convert(to, amount, from);
  }

  /** List all supported currency codes. */
  async listCurrencies(): Promise<string[]> {
    return this.#client.listCurrencies();
  }

  /** Historical exchange rate for a currency pair on a specific date (Pro). */
  async getHistoricalRate(date: string, from: string, to: string): Promise<number> {
    return this.#client.getHistoricalRate(date, 1, from, to) as Promise<number>;
  }

  /** Historical rates for all currencies relative to a base on a specific date (Pro). */
  async getHistoricalRates(
    date: string,
    base?: string,
  ): Promise<Record<string, number>> {
    return this.#client.getHistoricalRate(
      date,
      1,
      base ?? this.#baseCurrency,
    ) as Promise<Record<string, number>>;
  }

  /** Historical conversion of an amount between two currencies (Pro). */
  async convertHistorical(
    amount: number,
    from: string,
    to: string,
    date: string,
  ): Promise<number> {
    return this.#client.getHistoricalRate(date, amount, from, to) as Promise<number>;
  }

  /** Exchange rates for a date range (Pro). */
  async getTimeSeries(
    startDate: string,
    endDate: string,
    base?: string,
    currencies?: string[],
  ): Promise<Record<string, Record<string, number>>> {
    return this.#client.getTimeSeries(
      startDate,
      endDate,
      1,
      base ?? this.#baseCurrency,
      currencies,
    );
  }

  /** VAT rates for all countries. */
  async getVatRates(): Promise<VATRatesAll>;
  /** VAT rate for a specific country. */
  async getVatRates(country: string): Promise<VATRateOne>;
  async getVatRates(country?: string): Promise<VATRatesAll | VATRateOne> {
    if (country) return this.#client.getVatRates(country);
    return this.#client.getVatRates();
  }

  /** Available historical data range per currency (Pro). */
  async getHistoricalLimits(): Promise<HistoricalLimitsResponse> {
    return this.#client.getHistoricalLimits();
  }

  /** The configured base currency for this module instance. */
  get baseCurrency(): string {
    return this.#baseCurrency;
  }
}

export type { VATEntry, VATRatesAll, VATRateOne, HistoricalLimitsResponse };
