import { describe, expect, it } from "vitest";
import { compareQuestionCodes, sortQuestionsByCode } from "@/lib/content/sort-questions";

describe("sortQuestionsByCode", () => {
  it("orders by the trailing question number, not as text", () => {
    const codes = ["R-AC-002-Q10", "R-AC-002-Q2", "R-AC-002-Q1", "R-AC-002-Q13", "R-AC-002-Q9"];
    expect(sortQuestionsByCode(codes.map((code) => ({ code }))).map((q) => q.code)).toEqual([
      "R-AC-002-Q1",
      "R-AC-002-Q2",
      "R-AC-002-Q9",
      "R-AC-002-Q10",
      "R-AC-002-Q13",
    ]);
  });

  it("groups by passage prefix first and does not mutate the input", () => {
    const input = [{ code: "B-Q1" }, { code: "A-Q10" }, { code: "A-Q2" }];
    expect(sortQuestionsByCode(input).map((q) => q.code)).toEqual(["A-Q2", "A-Q10", "B-Q1"]);
    expect(input[0].code).toBe("B-Q1");
  });

  it("falls back to text order for codes without a -Q number", () => {
    expect(compareQuestionCodes("X-1", "X-2")).toBeLessThan(0);
  });
});
