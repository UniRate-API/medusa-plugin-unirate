export {
  UniRateClient,
  UniRateError,
  AuthenticationError,
  RateLimitError,
  InvalidCurrencyError,
  InvalidRequestError,
  ProRequiredError,
  type UniRateClientOptions,
  type VATEntry,
  type VATRatesAll,
  type VATRateOne,
  type HistoricalLimitsResponse,
} from "./client.js";

export {
  UniRateCurrencyModuleService,
  type UniRateModuleOptions,
} from "./service.js";

export { UNIRATE_MODULE, createUniRateModule } from "./module.js";

export { default } from "./module.js";
