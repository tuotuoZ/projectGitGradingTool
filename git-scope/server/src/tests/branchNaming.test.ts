import { describe, it, expect } from "vitest";
import { classifyBranch, isBranchNamingValid } from "../domain/validators.js";

describe("classifyBranch", () => {
  it("classifies stable branches", () => {
    expect(classifyBranch("main")).toBe("main");
    expect(classifyBranch("dev")).toBe("dev");
  });

  it("classifies task branches", () => {
    expect(classifyBranch("task/add-workout-form")).toBe("task");
    expect(classifyBranch("task/prisma-entry-schema")).toBe("task");
  });

  it("classifies fix branches", () => {
    expect(classifyBranch("fix/search-crash-empty-query")).toBe("fix");
  });

  it("classifies invalid branches as other", () => {
    expect(classifyBranch("johns-branch")).toBe("other");
    expect(classifyBranch("Task/Add-Workout")).toBe("other");
    expect(classifyBranch("task/add workout form")).toBe("other");
    expect(classifyBranch("test")).toBe("other");
    expect(classifyBranch("wip")).toBe("other");
  });
});

describe("isBranchNamingValid", () => {
  it("accepts valid names", () => {
    expect(isBranchNamingValid("main")).toBe(true);
    expect(isBranchNamingValid("dev")).toBe(true);
    expect(isBranchNamingValid("task/add-workout-form")).toBe(true);
    expect(isBranchNamingValid("fix/null-pointer-auth")).toBe(true);
  });

  it("rejects invalid names", () => {
    expect(isBranchNamingValid("johns-branch")).toBe(false);
    expect(isBranchNamingValid("task/my stuff")).toBe(false);
    expect(isBranchNamingValid("Task/Add-Workout")).toBe(false);
    expect(isBranchNamingValid("final")).toBe(false);
  });
});
