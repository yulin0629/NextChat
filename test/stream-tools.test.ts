// Jest 29 caches @jest/globals from jest.setup.ts, which would resolve mock paths from there.
import type { jest as JestGlobal } from "@jest/globals";
const jest = import.meta.jest as unknown as typeof JestGlobal;
jest.unstable_mockModule("../app/utils", () => ({ getTimeoutMSByModel: () => 60000 }));
jest.unstable_mockModule("../app/locales", () => ({ __esModule: true, default: {} }));
jest.unstable_mockModule("../app/utils/stream", () => ({ fetch: jest.fn() }));
jest.unstable_mockModule("@fortaine/fetch-event-source", () => ({
  EventStreamContentType: "text/event-stream",
  fetchEventSource: jest.fn(),
}));

const { fetchEventSource } = await import("@fortaine/fetch-event-source");
const { stream, streamWithThink } = await import("../app/utils/chat");

const tools = [{ type: "function", function: { name: "search_web" } }];

function sentTools(fn: typeof stream | typeof streamWithThink, options: any) {
  (fetchEventSource as jest.Mock).mockClear();
  fn(
    "/api/openai/v1/chat/completions",
    { model: "gpt-6-luna", messages: [] },
    {},
    tools,
    {},
    new AbortController(),
    (() => undefined) as any,
    () => {},
    options,
  );
  const init = (fetchEventSource as jest.Mock).mock.calls[0][1];
  return JSON.parse(init.body).tools;
}

describe.each([
  ["stream", stream],
  ["streamWithThink", streamWithThink],
])("%s tools", (_, fn) => {
  test("sends tools for a user turn", () => {
    expect(sentTools(fn, { onBeforeTool: () => {} })).toEqual(tools);
  });

  test("omits tools for a memory summary request", () => {
    expect(sentTools(fn, { onUpdate: () => {} })).toBeUndefined();
  });
});
