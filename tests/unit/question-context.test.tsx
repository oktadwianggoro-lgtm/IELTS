import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionContext } from "@/components/content/question-input";

describe("QuestionContext", () => {
  it("shows the passage a question refers to", () => {
    render(
      <QuestionContext prompt={{ context: "Para A. Bees live in cities.\n\nPara B. Honey." }} />,
    );
    expect(screen.getByText("Teks")).toBeInTheDocument();
    expect(screen.getByText("Para A. Bees live in cities.")).toBeInTheDocument();
  });

  it("renders nothing when there is no context", () => {
    const { container } = render(<QuestionContext prompt={{}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
