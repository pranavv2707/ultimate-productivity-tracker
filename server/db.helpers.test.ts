import { beforeEach, describe, expect, it } from "vitest";
import {
  getDb,
  getOrCreateStreak,
  getStudySessions,
  getUserByOpenId,
  getUserMeals,
  getUserProjects,
  getUserSubjects,
  upsertUser,
} from "./db";

describe("db helpers", () => {
  beforeEach(() => {
    delete process.env.DATABASE_URL;
  });

  it("returns null db instance when DATABASE_URL is missing", async () => {
    await expect(getDb()).resolves.toBeNull();
  });

  it("guards user upsert when openId is missing", async () => {
    await expect(
      upsertUser({
        openId: "",
      })
    ).rejects.toThrow("User openId is required for upsert");
  });

  it("returns safe defaults for read helpers when db unavailable", async () => {
    await expect(getUserByOpenId("u1")).resolves.toBeUndefined();
    await expect(getUserSubjects(1)).resolves.toEqual([]);
    await expect(getStudySessions(1)).resolves.toEqual([]);
    await expect(getUserMeals(1)).resolves.toEqual([]);
    await expect(getUserProjects(1)).resolves.toEqual([]);
    await expect(getOrCreateStreak(1, "academics")).resolves.toBeNull();
  });
});
