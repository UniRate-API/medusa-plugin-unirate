import { UniRateCurrencyModuleService, type UniRateModuleOptions } from "./service.js";

/** Module identifier for Medusa's DI container. */
export const UNIRATE_MODULE = "unirate";

/**
 * Medusa v2 module definition.
 *
 * Add to medusa-config.ts:
 *
 *   import UniRateModule, { UNIRATE_MODULE } from "medusa-plugin-unirate"
 *   export default defineConfig({
 *     modules: [{
 *       resolve: "medusa-plugin-unirate",
 *       options: { apiKey: process.env.UNIRATE_API_KEY, baseCurrency: "USD" },
 *     }],
 *   })
 *
 * Then resolve the service anywhere in your Medusa app:
 *
 *   const unirate = req.scope.resolve<UniRateCurrencyModuleService>(UNIRATE_MODULE)
 *   const rate = await unirate.getRate("USD", "EUR")
 */
const UniRateModule = {
  service: UniRateCurrencyModuleService,
};

export default UniRateModule;

/**
 * Typed helper that returns the `{ resolve, options }` object
 * for medusa-config.ts modules array.
 */
export function createUniRateModule(options?: UniRateModuleOptions) {
  return {
    resolve: "medusa-plugin-unirate",
    options: options ?? {},
  };
}
