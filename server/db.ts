import { eq, and, desc, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  subjects,
  studySessions,
  assignments,
  instruments,
  practiceSessions,
  workouts,
  exercises,
  personalRecords,
  meals,
  waterIntake,
  nutritionGoals,
  projects,
  tasks,
  subtasks,
  milestones,
  streaks,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ ACADEMICS HELPERS ============

export async function getUserSubjects(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subjects).where(eq(subjects.userId, userId));
}

export async function getStudySessions(userId: number, startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(studySessions.userId, userId)];
  if (startDate) conditions.push(gte(studySessions.sessionDate, startDate));
  if (endDate) conditions.push(lte(studySessions.sessionDate, endDate));
  
  return db.select().from(studySessions).where(and(...conditions));
}

export async function getUserAssignments(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(assignments)
    .where(eq(assignments.userId, userId))
    .orderBy(desc(assignments.dueDate));
}

// ============ MUSIC HELPERS ============

export async function getUserInstruments(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(instruments).where(eq(instruments.userId, userId));
}

export async function getPracticeSessions(userId: number, startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(practiceSessions.userId, userId)];
  if (startDate) conditions.push(gte(practiceSessions.sessionDate, startDate));
  if (endDate) conditions.push(lte(practiceSessions.sessionDate, endDate));
  
  return db.select().from(practiceSessions).where(and(...conditions));
}

// ============ GYM HELPERS ============

export async function getUserWorkouts(userId: number, startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(workouts.userId, userId)];
  if (startDate) conditions.push(gte(workouts.workoutDate, startDate));
  if (endDate) conditions.push(lte(workouts.workoutDate, endDate));
  
  return db
    .select()
    .from(workouts)
    .where(and(...conditions))
    .orderBy(desc(workouts.workoutDate));
}

export async function getWorkoutExercises(workoutId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(exercises).where(eq(exercises.workoutId, workoutId));
}

export async function getUserPersonalRecords(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(personalRecords)
    .where(eq(personalRecords.userId, userId))
    .orderBy(desc(personalRecords.recordDate));
}

// ============ FOOD HELPERS ============

export async function getUserMeals(userId: number, mealDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(meals.userId, userId)];
  if (mealDate) conditions.push(eq(meals.mealDate, mealDate));
  
  return db.select().from(meals).where(and(...conditions));
}

export async function getUserWaterIntake(userId: number, intakeDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const conditions = [eq(waterIntake.userId, userId)];
  if (intakeDate) conditions.push(eq(waterIntake.intakeDate, intakeDate));
  
  return db.select().from(waterIntake).where(and(...conditions));
}

export async function getUserNutritionGoals(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(nutritionGoals)
    .where(eq(nutritionGoals.userId, userId))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

// ============ PROJECTS HELPERS ============

export async function getUserProjects(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.createdAt));
}

export async function getProjectTasks(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(tasks).where(eq(tasks.projectId, projectId));
}

export async function getTaskSubtasks(taskId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subtasks).where(eq(subtasks.taskId, taskId));
}

export async function getProjectMilestones(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(milestones)
    .where(eq(milestones.projectId, projectId))
    .orderBy(desc(milestones.dueDate));
}

// ============ STREAKS HELPERS ============

export async function getUserStreaks(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(streaks).where(eq(streaks.userId, userId));
}

export async function getOrCreateStreak(userId: number, category: "academics" | "music" | "gym" | "food" | "projects") {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(streaks)
    .where(and(eq(streaks.userId, userId), eq(streaks.category, category)))
    .limit(1);
  
  if (result.length > 0) {
    return result[0];
  }
  
  // Create new streak
  await db.insert(streaks).values({
    userId,
    category,
    currentStreak: 0,
    longestStreak: 0,
  });
  
  const newResult = await db
    .select()
    .from(streaks)
    .where(and(eq(streaks.userId, userId), eq(streaks.category, category)))
    .limit(1);
  
  return newResult.length > 0 ? newResult[0] : null;
}
