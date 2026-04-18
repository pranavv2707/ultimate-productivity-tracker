import { describe, expect, it } from "vitest";
import { calculateProjectCompletion } from "./_core/projectProgress";

describe("calculateProjectCompletion", () => {
  it("returns 0 when project has no items", () => {
    expect(calculateProjectCompletion([], [], [])).toBe(0);
  });

  it("counts tasks, subtasks, and milestones together", () => {
    const result = calculateProjectCompletion(
      [{ completed: true }, { completed: false }],
      [{ completed: true }, { completed: false }],
      [{ completed: true }, { completed: false }]
    );

    expect(result).toBe(50);
  });

  it("rounds percentage to nearest integer", () => {
    const result = calculateProjectCompletion(
      [{ completed: true }, { completed: true }, { completed: false }],
      [],
      []
    );

    expect(result).toBe(67);
  });
});
