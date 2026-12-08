// Jest 29 caches @jest/globals from jest.setup.ts, which would resolve mock paths from there.
import type { jest as JestGlobal } from "@jest/globals";
const jest = import.meta.jest as unknown as typeof JestGlobal;
// mask.ts pulls in the chat store and the UI locales; a new chat's default tools are all that is under test.
jest.unstable_mockModule("../app/masks", () => ({ BUILTIN_MASKS: [] }));
jest.unstable_mockModule("../app/locales", () => ({ getLang: () => "en" }));
jest.unstable_mockModule("../app/store/chat", () => ({ DEFAULT_TOPIC: "New Conversation" }));
jest.unstable_mockModule("../app/store/config", () => ({
  useAppConfig: { getState: () => ({ modelConfig: {} }) },
}));
jest.unstable_mockModule("../app/utils/store", () => ({ createPersistStore: () => ({}) }));
jest.unstable_mockModule("nanoid", () => ({ nanoid: () => "test-id" }));

const { createEmptyMask } = await import("../app/store/mask");
const { WEB_SEARCH_PLUGIN_ID } = await import("../app/utils/web-search-tool");

describe("new chat defaults", () => {
  test("starts with web search switched on", () => {
    expect(createEmptyMask().plugin).toEqual([WEB_SEARCH_PLUGIN_ID]);
  });
});
