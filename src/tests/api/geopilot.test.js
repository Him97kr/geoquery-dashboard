import { parseSSE } from "../../api/geopilot";

describe("parseSSE", () => {
  it("parses complete events and keeps the incomplete tail", () => {
    const buf = 'event: delta\ndata: {"type":"delta","text":"Hi"}\n\nevent: final\ndata: {"type":"fi';
    const { events, rest } = parseSSE(buf);
    expect(events).toEqual([{ type: "delta", text: "Hi" }]);
    expect(rest).toContain("event: final");
  });
  it("handles CRLF and ignores malformed data", () => {
    const { events } = parseSSE('event: status\r\ndata: {"label":"x"}\r\n\r\ndata: not-json\n\n');
    expect(events).toEqual([{ label: "x", type: "status" }]);
  });
});
