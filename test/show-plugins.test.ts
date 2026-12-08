// Jest 29 caches @jest/globals from jest.setup.ts, which would resolve mock paths from there.
import type { jest as JestGlobal } from "@jest/globals";
const jest = import.meta.jest as unknown as typeof JestGlobal;
// app/utils pulls in the whole store/UI graph; only showPlugins is under test.
jest.unstable_mockModule("../app/store", () => ({ useAccessStore: { getState: () => ({}) } }));
jest.unstable_mockModule("../app/components/ui-lib", () => ({ showToast: jest.fn() }));
jest.unstable_mockModule("../app/locales", () => ({ __esModule: true, default: {} }));
jest.unstable_mockModule("../app/utils/stream", () => ({ fetch: jest.fn() }));

const { ServiceProvider } = await import("../app/constant");
const { showPlugins } = await import("../app/utils");

describe("showPlugins", () => {
  test("shows the tool button for a custom model's own provider name", () => {
    expect(showPlugins("gpt-6.1-sol" as any, "gpt-6.1-sol")).toBe(true);
    expect(showPlugins("claude-sonnet-5-5" as any, "claude-sonnet-5-5")).toBe(
      true,
    );
  });

  test("keeps the existing rules for named providers", () => {
    expect(showPlugins(ServiceProvider.OpenAI, "gpt-4o")).toBe(true);
    expect(showPlugins(ServiceProvider.Anthropic, "claude-3-5-sonnet")).toBe(
      true,
    );
    expect(showPlugins(ServiceProvider.Anthropic, "claude-2")).toBe(false);
    expect(showPlugins(ServiceProvider.Google, "gemini-pro-vision")).toBe(
      false,
    );
    expect(showPlugins(ServiceProvider.Baidu, "ernie-4.0")).toBe(false);
  });
});
