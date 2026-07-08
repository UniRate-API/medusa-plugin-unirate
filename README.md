# medusa-plugin-unirate

[![npm](https://img.shields.io/npm/v/medusa-plugin-unirate)](https://www.npmjs.com/package/medusa-plugin-unirate)
[![ci](https://github.com/UniRate-API/medusa-plugin-unirate/actions/workflows/ci.yml/badge.svg)](https://github.com/UniRate-API/medusa-plugin-unirate/actions)

[UniRate API](https://unirateapi.com) exchange-rate integration for [Medusa v2](https://medusajs.com) — register a currency service module in your Medusa app to get real-time FX rates, currency conversion, historical rates (Pro), and VAT rates, with zero runtime dependencies.

---

## Install

```bash
npm install medusa-plugin-unirate
```

Get a free API key at [unirateapi.com](https://unirateapi.com).

---

## Quick start

### 1. Register the module in `medusa-config.ts`

```typescript
import { defineConfig } from "@medusajs/framework/utils"

export default defineConfig({
  // ... your existing config
  modules: [
    {
      resolve: "medusa-plugin-unirate",
      options: {
        apiKey: process.env.UNIRATE_API_KEY,
        baseCurrency: "USD",   // default base for getRates() calls
      },
    },
  ],
})
```

Or use the typed helper:

```typescript
import { createUniRateModule } from "medusa-plugin-unirate"

export default defineConfig({
  modules: [
    createUniRateModule({ apiKey: process.env.UNIRATE_API_KEY }),
  ],
})
```

### 2. Use the service in a workflow or API route

```typescript
import { UNIRATE_MODULE } from "medusa-plugin-unirate"
import type { UniRateCurrencyModuleService } from "medusa-plugin-unirate"

// In a Medusa workflow step:
export const convertCurrencyStep = createStep(
  "convert-currency",
  async (input: { amount: number; from: string; to: string }, { container }) => {
    const unirate = container.resolve<UniRateCurrencyModuleService>(UNIRATE_MODULE)
    const converted = await unirate.convert(input.amount, input.from, input.to)
    return new StepResponse({ converted })
  },
)

// In a custom API route:
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const unirate = req.scope.resolve<UniRateCurrencyModuleService>(UNIRATE_MODULE)
  const rates = await unirate.getRates("USD")
  res.json({ base: "USD", rates })
}
```

---

## API reference

All methods are on `UniRateCurrencyModuleService`, resolved from Medusa's container via `UNIRATE_MODULE`.

### Exchange rates

```typescript
// All rates relative to a base currency (defaults to module's baseCurrency)
const rates: Record<string, number> = await unirate.getRates()
const rates: Record<string, number> = await unirate.getRates("EUR")

// Single currency pair
const rate: number = await unirate.getRate("USD", "EUR")  // e.g. 0.92
```

### Conversion

```typescript
// Convert an amount between two currencies
const result: number = await unirate.convert(100, "USD", "EUR")  // e.g. 92.00
```

### Currencies

```typescript
// List all supported currency codes
const currencies: string[] = await unirate.listCurrencies()
// ["USD", "EUR", "GBP", "JPY", ...]
```

### Historical rates (Pro)

Historical endpoints require a [UniRate Pro](https://unirateapi.com) subscription.

```typescript
// Single historical rate
const rate: number = await unirate.getHistoricalRate("2024-01-15", "USD", "EUR")

// All historical rates for a date
const rates: Record<string, number> = await unirate.getHistoricalRates("2024-01-15", "USD")

// Historical conversion
const result: number = await unirate.convertHistorical(500, "USD", "EUR", "2024-01-15")

// Date range series
const series: Record<string, Record<string, number>> = await unirate.getTimeSeries(
  "2024-01-01",
  "2024-01-07",
  "USD",          // base (optional, defaults to module's baseCurrency)
  ["EUR", "GBP"], // filter currencies (optional)
)

// Per-currency data availability
const limits = await unirate.getHistoricalLimits()
```

### VAT rates

```typescript
// All countries
const all = await unirate.getVatRates()
// { total_countries: 50, date: "...", vat_rates: { DE: { vat_rate: 19, ... }, ... } }

// Single country (ISO 3166-1 alpha-2)
const de = await unirate.getVatRates("DE")
// { country: "DE", vat_data: { country_code: "DE", country_name: "Germany", vat_rate: 19 } }
```

---

## Configuration

| Option | Type | Default | Description |
|---|---|---|---|
| `apiKey` | `string` | `UNIRATE_API_KEY` env var | UniRate API key |
| `baseCurrency` | `string` | `"USD"` | Default base for `getRates()` and time-series calls |
| `baseUrl` | `string` | `https://api.unirateapi.com` | Override the API base URL |
| `timeoutMs` | `number` | `30000` | Request timeout in milliseconds |

---

## Error handling

All errors extend `UniRateError`. Specific subtypes:

| Class | HTTP status | When |
|---|---|---|
| `AuthenticationError` | 401 | Missing or invalid API key |
| `ProRequiredError` | 403 | Endpoint requires a Pro subscription |
| `InvalidCurrencyError` | 404 | Currency not found or no data |
| `InvalidRequestError` | 400 | Invalid request parameters |
| `RateLimitError` | 429 | Rate limit exceeded |
| `UniRateError` | — | Network error or unexpected response |

```typescript
import { ProRequiredError, UniRateError } from "medusa-plugin-unirate"

try {
  const rate = await unirate.getHistoricalRate("2024-01-01", "USD", "EUR")
} catch (err) {
  if (err instanceof ProRequiredError) {
    // endpoint needs Pro subscription
  } else if (err instanceof UniRateError) {
    console.error(err.status, err.message)
  }
}
```

---

## Related UniRate packages

<!-- unirate-ecosystem-start -->
**UniRate client libraries:** [Python](https://github.com/UniRate-API/unirate-api-python) · [Node.js](https://github.com/UniRate-API/unirate-api-nodejs) · [Go](https://github.com/UniRate-API/unirate-api-go) · [Rust](https://github.com/UniRate-API/unirate-api-rust) · [Ruby](https://github.com/UniRate-API/unirate-api-ruby) · [PHP](https://github.com/UniRate-API/unirate-api-php) · [Java](https://github.com/UniRate-API/unirate-api-java) · [Swift](https://github.com/UniRate-API/unirate-api-swift) · [.NET](https://github.com/UniRate-API/unirate-api-dotnet)

**Framework integrations:** [Next.js](https://github.com/UniRate-API/next-unirate) · [NestJS](https://github.com/UniRate-API/nestjs-unirate) · [SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) · [Nuxt](https://github.com/UniRate-API/nuxt-unirate) · [Vue](https://github.com/UniRate-API/vue-unirate) · [React](https://github.com/UniRate-API/react-unirate) · [Astro](https://github.com/UniRate-API/astro-unirate) · [Eleventy](https://github.com/UniRate-API/eleventy-unirate) · [Hugo](https://github.com/UniRate-API/hugo-unirate) · [Jekyll](https://github.com/UniRate-API/jekyll-unirate)

**Backend / data integrations:** [Django](https://github.com/UniRate-API/djangorestframework-unirate) · [FastAPI](https://github.com/UniRate-API/fastapi-unirate) · [Flask](https://github.com/UniRate-API/flask-unirate) · [Wagtail](https://github.com/UniRate-API/wagtail-unirate) · [LangChain](https://github.com/UniRate-API/langchain-unirate) · [Airflow](https://github.com/UniRate-API/airflow-provider-unirate) · [dbt](https://github.com/UniRate-API/dbt-unirate) · [Directus](https://github.com/UniRate-API/directus-extension-unirate) · [Laravel](https://github.com/UniRate-API/laravel-money-unirate)

**Money library adapters:** [Ruby Money gem](https://github.com/UniRate-API/money-unirate-api)

**Tools:** [CLI](https://github.com/UniRate-API/unirate-cli) · [MCP server](https://github.com/UniRate-API/unirate-mcp) · [VS Code](https://github.com/UniRate-API/vscode-unirate) · [Obsidian](https://github.com/UniRate-API/obsidian-currency) · [n8n](https://github.com/UniRate-API/n8n-nodes-unirate)
<!-- unirate-ecosystem-end -->

---

<!-- unirate-ecosystem-footer:start -->
## UniRate ecosystem

UniRate ships official integrations for 40+ ecosystems, all maintained under the
[UniRate-API](https://github.com/UniRate-API) org.

**Core clients (9 languages)**
[Python](https://github.com/UniRate-API/unirate-api-python) ·
[Node.js / TypeScript](https://github.com/UniRate-API/unirate-api-nodejs) ·
[Go](https://github.com/UniRate-API/unirate-api-go) ·
[Rust](https://github.com/UniRate-API/unirate-api-rust) ·
[Java](https://github.com/UniRate-API/unirate-api-java) ·
[Ruby](https://github.com/UniRate-API/unirate-api-ruby) ·
[PHP](https://github.com/UniRate-API/unirate-api-php) ·
[.NET](https://github.com/UniRate-API/unirate-api-dotnet) ·
[Swift](https://github.com/UniRate-API/unirate-api-swift)

**JavaScript / TypeScript**
[React](https://github.com/UniRate-API/react-unirate) ·
[Next.js](https://github.com/UniRate-API/next-unirate) ·
[Remix](https://github.com/UniRate-API/remix-unirate) ·
[SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) ·
[Vue](https://github.com/UniRate-API/vue-unirate) ·
[Angular](https://github.com/UniRate-API/angular-unirate) ·
[Nuxt](https://github.com/UniRate-API/nuxt-unirate) ·
[NestJS](https://github.com/UniRate-API/nestjs-unirate) ·
[tRPC](https://github.com/UniRate-API/trpc-unirate)

**Static-site generators**
[Astro](https://github.com/UniRate-API/astro-unirate) ·
[Eleventy](https://github.com/UniRate-API/eleventy-unirate) ·
[Hugo](https://github.com/UniRate-API/hugo-unirate) ·
[Jekyll](https://github.com/UniRate-API/jekyll-unirate)

**CMS & e-commerce**
[Wagtail](https://github.com/UniRate-API/wagtail-unirate) ·
[WordPress](https://github.com/UniRate-API/unirate-currency-converter) ·
[WooCommerce](https://github.com/UniRate-API/unirate-woocs) ·
[Drupal](https://github.com/UniRate-API/drupal-unirate) ·
[Strapi](https://github.com/UniRate-API/strapi-plugin-unirate) ·
[Medusa](https://github.com/UniRate-API/medusa-plugin-unirate) ·
[Symfony](https://github.com/UniRate-API/unirate-bundle) ·
[Laravel](https://github.com/UniRate-API/laravel-money-unirate) ·
[Directus](https://github.com/UniRate-API/directus-extension-unirate)

**Data, AI & backend**
[LangChain (Python)](https://github.com/UniRate-API/langchain-unirate) ·
[LangChain.js](https://github.com/UniRate-API/langchain-js-unirate) ·
[FastAPI](https://github.com/UniRate-API/fastapi-unirate) ·
[Flask](https://github.com/UniRate-API/flask-unirate) ·
[Django REST Framework](https://github.com/UniRate-API/djangorestframework-unirate) ·
[Apache Airflow](https://github.com/UniRate-API/airflow-provider-unirate) ·
[dbt](https://github.com/UniRate-API/dbt-unirate)

**Platform & tools**
[MCP server](https://github.com/UniRate-API/unirate-mcp) ·
[CLI](https://github.com/UniRate-API/unirate-cli) ·
[Cloudflare Workers](https://github.com/UniRate-API/cloudflare-workers-unirate) ·
[Home Assistant](https://github.com/UniRate-API/unirate-home-assistant) ·
[n8n](https://github.com/UniRate-API/n8n-nodes-unirate) ·
[Google Sheets](https://github.com/UniRate-API/unirate-sheets) ·
[VS Code](https://github.com/UniRate-API/vscode-unirate) ·
[Obsidian](https://github.com/UniRate-API/obsidian-currency)

**Money library bridges**
[money gem (Ruby)](https://github.com/UniRate-API/money-unirate-api) ·
[NodaMoney (.NET)](https://github.com/UniRate-API/UniRateApi.NodaMoney)

Get a free API key at [unirateapi.com](https://unirateapi.com).
<!-- unirate-ecosystem-footer:end -->

## License

MIT — see [LICENSE](LICENSE).