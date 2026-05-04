import { describe, it, expect } from "vitest";
import { computeHygieneScore } from "../domain/scoring.js";
import type { HygieneFinding } from "@prisma/client";

function makeFinding(
  category: string,
  severity: string
): HygieneFinding {
  return {
    id: "test",
    repositoryId: "repo1",
    sprintId: null,
    severity,
    category,
    title: "test",
    detail: "test",
    evidenceJson: "{}",
    createdAt: new Date(),
  };
}

describe("computeHygieneScore", () => {
  it("returns 100 with no findings", () => {
    const score = computeHygieneScore([]);
    expect(score.total).toBe(100);
    expect(score.branch).toBe(25);
    expect(score.workflow).toBe(30);
    expect(score.commitMessages).toBe(25);
    expect(score.cleanCode).toBe(20);
  });

  it("deducts points for critical findings", () => {
    const score = computeHygieneScore([
      makeFinding("direct-push", "critical"),
      makeFinding("branch", "critical"),
    ]);
    expect(score.workflow).toBe(25); // 30 - 5
    expect(score.branch).toBe(20);   // 25 - 5
  });

  it("deducts 2 points for warnings", () => {
    const score = computeHygieneScore([
      makeFinding("commit-message", "warning"),
      makeFinding("commit-message", "warning"),
    ]);
    expect(score.commitMessages).toBe(21); // 25 - 2 - 2
  });

  it("does not go below 0", () => {
    const findings = Array.from({ length: 10 }, () =>
      makeFinding("branch", "critical")
    );
    const score = computeHygieneScore(findings);
    expect(score.branch).toBe(0);
    expect(score.total).toBeGreaterThanOrEqual(0);
  });
});
