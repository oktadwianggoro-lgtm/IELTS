import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RichText, parseBlocks } from "@/components/content/rich-text";

describe("parseBlocks", () => {
  it("groups paragraphs, bullets, lettered and numbered lists", () => {
    const blocks = parseBlocks(
      "Intro line.\n\n- one\n- two\n\na. ETS (www.ets.org),\nb. IELTS (www.ielts.org)\n\n1. first\n2. second",
    );
    expect(blocks.map((b) => b.kind)).toEqual(["p", "ul", "ol-alpha", "ol-num"]);
    expect(blocks[2]).toMatchObject({
      kind: "ol-alpha",
      start: 1,
      items: ["ETS (www.ets.org),", "IELTS (www.ielts.org)"],
    });
  });

  it("keeps the starting letter of a lettered list", () => {
    const [b] = parseBlocks("c. third\nd. fourth");
    expect(b).toMatchObject({ kind: "ol-alpha", start: 3 });
  });

  it("does not treat a capital 'I.' sentence as a list item", () => {
    expect(parseBlocks("I. am not a list")[0].kind).toBe("p");
  });
});

describe("RichText", () => {
  it("links bare domains in orange without swallowing trailing punctuation", () => {
    render(
      <RichText
        text={
          "a. ETS (www.ets.org),\nd. TOEP (plti.co.id)\ne. Duolingo (englishtest.duolingo.com), atau"
        }
      />,
    );
    const ets = screen.getByRole("link", { name: "www.ets.org" });
    expect(ets).toHaveAttribute("href", "https://www.ets.org");
    expect(ets.className).toContain("text-link-accent");
    expect(screen.getByRole("link", { name: "englishtest.duolingo.com" })).toHaveAttribute(
      "href",
      "https://englishtest.duolingo.com",
    );
    expect(screen.getByRole("link", { name: "plti.co.id" })).toHaveAttribute(
      "href",
      "https://plti.co.id",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("renders **bold** and never parses HTML", () => {
    const { container } = render(<RichText text={"**Penting:** <b>x</b>"} />);
    expect(container.querySelector("strong")?.textContent).toBe("Penting:");
    expect(container.querySelector("b")).toBeNull();
  });
});
