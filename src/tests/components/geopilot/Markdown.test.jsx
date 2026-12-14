import React from "react";
import { mount } from "enzyme";
import Markdown, { safeUrl } from "../../../components/geopilot/Markdown";

describe("Markdown", () => {
  it("does not render raw HTML", () => {
    const w = mount(<Markdown text={'<img src=x onerror="alert(1)"><script>x</script>'} />);
    expect(w.getDOMNode().querySelector("img")).toBeNull();
    expect(w.getDOMNode().querySelector("script")).toBeNull();
    expect(w.text()).toContain("<img");
  });
  it("blocks javascript: links but allows https", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    const w = mount(<Markdown text="[bad](javascript:alert(1)) [ok](https://who.int)" />);
    const links = w.find("a");
    expect(links).toHaveLength(1);
    expect(links.prop("rel")).toBe("noopener noreferrer");
    expect(links.prop("href")).toBe("https://who.int/");
  });
  it("renders bold and lists", () => {
    const w = mount(<Markdown text={"**Hi**\n- a\n- b"} />);
    expect(w.find("strong").text()).toBe("Hi");
    expect(w.find("li")).toHaveLength(2);
  });
});
