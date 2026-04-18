import { describe, expect, it, vi, beforeEach } from "vitest";
import type { TrpcContext } from "./_core/context";
import type { Project, Task } from "../drizzle/schema";

vi.mock("./db", () => ({
  getDb: vi.fn(),
  getUserSubjects: vi.fn(),
  getStudySessions: vi.fn(),
  getUserAssignments: vi.fn(),
  getUserInstruments: vi.fn(),
  getPracticeSessions: vi.fn(),
  getUserWorkouts: vi.fn(),
  getUserPersonalRecords: vi.fn(),
  getUserMeals: vi.fn(),
  getUserWaterIntake: vi.fn(),
  getUserNutritionGoals: vi.fn(),
  getUserProjects: vi.fn(),
  getProjectTasks: vi.fn(),
  getTaskSubtasks: vi.fn(),
  getProjectMilestones: vi.fn(),
  getUserStreaks: vi.fn(),
  getOrCreateStreak: vi.fn(),
}));

import * as db from "./db";
import { appRouter } from "./routers";

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "u1",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("router procedures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches academics data through db helpers", async () => {
    vi.mocked(db.getUserSubjects).mockResolvedValue([]);
    vi.mocked(db.getStudySessions).mockResolvedValue([]);
    vi.mocked(db.getUserAssignments).mockResolvedValue([]);
    const caller = appRouter.createCaller(createAuthContext());

    await caller.academics.getSubjects();
    await caller.academics.getStudySessions({});
    await caller.academics.getAssignments();

    expect(db.getUserSubjects).toHaveBeenCalledWith(1);
    expect(db.getStudySessions).toHaveBeenCalledWith(1, undefined, undefined);
    expect(db.getUserAssignments).toHaveBeenCalledWith(1);
  });

  it("fetches music and gym data through db helpers", async () => {
    vi.mocked(db.getUserInstruments).mockResolvedValue([]);
    vi.mocked(db.getPracticeSessions).mockResolvedValue([]);
    vi.mocked(db.getUserWorkouts).mockResolvedValue([]);
    vi.mocked(db.getUserPersonalRecords).mockResolvedValue([]);
    const caller = appRouter.createCaller(createAuthContext());

    await caller.music.getInstruments();
    await caller.music.getPracticeSessions({});
    await caller.gym.getWorkouts({});
    await caller.gym.getPersonalRecords();

    expect(db.getUserInstruments).toHaveBeenCalledWith(1);
    expect(db.getPracticeSessions).toHaveBeenCalledWith(1, undefined, undefined);
    expect(db.getUserWorkouts).toHaveBeenCalledWith(1, undefined, undefined);
    expect(db.getUserPersonalRecords).toHaveBeenCalledWith(1);
  });

  it("fetches food and streak data through db helpers", async () => {
    vi.mocked(db.getUserMeals).mockResolvedValue([]);
    vi.mocked(db.getUserWaterIntake).mockResolvedValue([]);
    vi.mocked(db.getUserNutritionGoals).mockResolvedValue(null);
    vi.mocked(db.getUserStreaks).mockResolvedValue([]);
    vi.mocked(db.getOrCreateStreak).mockResolvedValue({
      id: 1,
      userId: 1,
      category: "academics",
      currentStreak: 0,
      longestStreak: 0,
      lastActivityDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const caller = appRouter.createCaller(createAuthContext());

    await caller.food.getMeals({});
    await caller.food.getWaterIntake({});
    await caller.food.getNutritionGoals();
    await caller.streaks.getStreaks();
    await caller.streaks.getOrCreateStreak({ category: "academics" });

    expect(db.getUserMeals).toHaveBeenCalledWith(1, undefined);
    expect(db.getUserWaterIntake).toHaveBeenCalledWith(1, undefined);
    expect(db.getUserNutritionGoals).toHaveBeenCalledWith(1);
    expect(db.getUserStreaks).toHaveBeenCalledWith(1);
    expect(db.getOrCreateStreak).toHaveBeenCalledWith(1, "academics");
  });

  it("fetches project-level entities only for owned projects", async () => {
    const now = new Date();
    const ownedProject: Project = {
      id: 44,
      userId: 1,
      title: "Project",
      description: null,
      color: null,
      dueDate: null,
      completionPercentage: 0,
      createdAt: now,
      updatedAt: now,
    };
    const ownedTask: Task = {
      id: 100,
      userId: 1,
      projectId: 44,
      title: "Task",
      description: null,
      completed: false,
      dueDate: null,
      priority: "medium",
      createdAt: now,
      updatedAt: now,
    };

    vi.mocked(db.getUserProjects).mockResolvedValue([ownedProject]);
    vi.mocked(db.getProjectTasks).mockResolvedValue([ownedTask]);
    vi.mocked(db.getTaskSubtasks).mockResolvedValue([]);
    vi.mocked(db.getProjectMilestones).mockResolvedValue([]);
    const caller = appRouter.createCaller(createAuthContext());

    await caller.projects.getTasks({ projectId: 44 });
    await caller.projects.getSubtasks({ taskId: 100 });
    await caller.projects.getMilestones({ projectId: 44 });

    expect(db.getUserProjects).toHaveBeenCalledWith(1);
    expect(db.getProjectTasks).toHaveBeenCalledWith(44);
    expect(db.getTaskSubtasks).toHaveBeenCalledWith(100);
    expect(db.getProjectMilestones).toHaveBeenCalledWith(44);
  });
});
