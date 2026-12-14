import React from "react";
import { mount } from "enzyme";
import { act } from "react-dom/test-utils";
import { AllProviders } from "../../../testUtils";

jest.mock("../../../api/geopilot", () => ({
  GEOPILOT_URL: "http://agent.test",
  pingGeoPilot: jest.fn(),
  streamChat: jest.fn(async ({ onEvent }) => {
    onEvent({ type: "session", session_id: "s1" });
    onEvent({ type: "delta", text: "Hello **there**" });
    onEvent({ type: "final", text: "Hello **there**" });
  }),
}));
import { streamChat } from "../../../api/geopilot";
import GeoPilotWidget from "../../../components/geopilot/GeoPilotWidget";

const flush = () => act(async () => { await Promise.resolve(); });

describe("GeoPilotWidget", () => {
  it("opens, sends a message with context and shows the streamed answer", async () => {
    const w = mount(<AllProviders><GeoPilotWidget /></AllProviders>);
    w.find("button[aria-label='Open GeoPilot assistant']").simulate("click");
    expect(w.find("section[role='dialog']").exists()).toBe(true);
    w.find("input").simulate("change", { target: { value: "Plan a trip" } });
    await act(async () => { w.find("form").simulate("submit"); });
    await flush();
    w.update();
    expect(streamChat).toHaveBeenCalledWith(expect.objectContaining({ message: "Plan a trip", mode: "auto", context: expect.objectContaining({ page: "/" }) }));
    expect(w.text()).toContain("Hello");
    expect(w.find("strong").text()).toBe("there");
    w.unmount();
  });
});
