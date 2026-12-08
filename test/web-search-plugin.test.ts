// Jest 29 caches @jest/globals from jest.setup.ts, which would resolve mock paths from there.
import type { jest as JestGlobal } from "@jest/globals";
const jest = import.meta.jest as unknown as typeof JestGlobal;
// app/utils and the access store pull in the whole store/UI graph; the plugin store needs little of it.
jest.unstable_mockModule("../app/utils", () => ({
  adapter: jest.fn(),
  getOperationId: (o: { operationId?: string }) => o.operationId,
  safeLocalStorage: () => window.localStorage,
}));
jest.unstable_mockModule("../app/store/access", () => ({
  useAccessStore: { getState: () => ({}) },
}));
// the deployed web build, not the desktop app
jest.unstable_mockModule("../app/config/client", () => ({
  getClientConfig: () => ({ isApp: false }),
}));
jest.unstable_mockModule("nanoid", () => ({ nanoid: () => "test-id" }));

const { WEB_SEARCH_PLUGIN_ID } = await import("../app/utils/web-search-tool");
const { FunctionToolService, usePluginStore } = await import("../app/store/plugin");

describe("built-in web search plugin", () => {
  beforeAll(async () => {
    await usePluginStore.persist.rehydrate();
  });

  test("is created on load and marked built-in", () => {
    const plugin = usePluginStore.getState().get(WEB_SEARCH_PLUGIN_ID);
    expect(plugin?.builtin).toBe(true);
    expect(plugin?.title).toBe("Web Search");
  });

  test("becomes search_web (takes a query) and fetch_url (takes a url)", () => {
    const [tools, funcs] = usePluginStore
      .getState()
      .getAsTools([WEB_SEARCH_PLUGIN_ID]) as [any[], Record<string, Function>];
    const byName = Object.fromEntries(
      tools.map((t) => [t.function.name, t.function.parameters.required]),
    );
    expect(byName).toEqual({ search_web: ["query"], fetch_url: ["url"] });
    expect(Object.keys(funcs).sort()).toEqual(["fetch_url", "search_web"]);
  });

  test("calls this app's /api/search directly, not through /api/proxy", () => {
    const { api } = FunctionToolService.tools[WEB_SEARCH_PLUGIN_ID];
    expect(api.axiosConfigDefaults.baseURL).toBe("/api");
    expect(
      (api.axiosConfigDefaults.headers as Record<string, unknown>)[
        "X-Base-URL"
      ],
    ).toBeUndefined();
  });

  test("other plugins still go through /api/proxy", () => {
    const tool = FunctionToolService.add(
      {
        id: "remote",
        createdAt: 0,
        title: "remote",
        version: "1",
        builtin: false,
        content: JSON.stringify({
          openapi: "3.0.1",
          info: { title: "r", version: "1" },
          servers: [{ url: "https://plugin.example.com" }],
          paths: {
            "/x": {
              get: {
                operationId: "x",
                responses: { "200": { description: "ok" } },
              },
            },
          },
        }),
      },
      true,
    );
    expect(tool.api.axiosConfigDefaults.baseURL).toBe("/api/proxy");
    expect(
      (tool.api.axiosConfigDefaults.headers as Record<string, unknown>)[
        "X-Base-URL"
      ],
    ).toBe("https://plugin.example.com");
  });
});
