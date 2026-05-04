import { describe, it, expect } from "vitest";
import { isSemanticCommit, isVagueCommit, isMergeCommit } from "../domain/validators.js";

describe("isSemanticCommit", () => {
  it("accepts valid prefixes", () => {
    expect(isSemanticCommit("feat: add login page")).toBe(true);
    expect(isSemanticCommit("fix: correct null pointer in auth")).toBe(true);
    expect(isSemanticCommit("docs: update readme with setup steps")).toBe(true);
    expect(isSemanticCommit("chore: update dependencies to latest")).toBe(true);
    expect(isSemanticCommit("refactor: extract validation helper")).toBe(true);
    expect(isSemanticCommit("test: add unit tests for auth service")).toBe(true);
    expect(isSemanticCommit("style: format with prettier settings")).toBe(true);
  });

  it("rejects missing prefix", () => {
    expect(isSemanticCommit("add login page")).toBe(false);
    expect(isSemanticCommit("updated readme")).toBe(false);
  });

  it("rejects too short description", () => {
    expect(isSemanticCommit("feat: ok")).toBe(false);
  });

  it("accepts uppercase prefix (case-insensitive per spec)", () => {
    expect(isSemanticCommit("FEAT: add something useful here")).toBe(true);
  });
});

describe("isVagueCommit", () => {
  it("flags vague messages", () => {
    expect(isVagueCommit("update")).toBe(true);
    expect(isVagueCommit("fix")).toBe(true);
    expect(isVagueCommit("wip")).toBe(true);
    expect(isVagueCommit("final version")).toBe(true);
    expect(isVagueCommit("chore: update")).toBe(true);
  });

  it("allows descriptive messages", () => {
    expect(isVagueCommit("feat: add user auth flow with JWT tokens")).toBe(false);
    expect(isVagueCommit("fix: resolve null check in user service layer")).toBe(false);
  });
});

describe("isMergeCommit", () => {
  it("detects merge commits", () => {
    expect(isMergeCommit("Merge pull request #42 from task/add-auth")).toBe(true);
    expect(isMergeCommit("Merge branch 'dev' into main")).toBe(true);
  });

  it("does not flag regular commits", () => {
    expect(isMergeCommit("feat: add auth")).toBe(false);
  });
});
