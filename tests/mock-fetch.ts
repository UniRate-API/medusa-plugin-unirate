import { vi } from "vitest";

export type MockResponse =
  | { status?: number; body: unknown }
  | { status?: number; rawText: string }
  | { error: Error };

export interface MockFetchHandle {
  fetch: typeof fetch;
  calls: string[];
  mock: ReturnType<typeof vi.fn>;
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const raw = (text: string, status = 200): Response =>
  new Response(text, { status, headers: { "Content-Type": "text/html" } });

export const makeFetch = (
  routes: Partial<Record<string, MockResponse>>,
): MockFetchHandle => {
  const calls: string[] = [];
  const mock = vi.fn(async (input: string | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    calls.push(url);
    const pathname = new URL(url).pathname;
    const route = routes[pathname];
    if (!route) {
      return json({ error: "no mock route" }, 500);
    }
    if ("error" in route) throw route.error;
    if ("rawText" in route) return raw(route.rawText, route.status ?? 200);
    return json(route.body, route.status ?? 200);
  });
  return { fetch: mock as unknown as typeof fetch, calls, mock };
};
