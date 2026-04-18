import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";
import { calculateProjectCompletion } from "./_core/projectProgress";

async function updateProjectCompletion(database: any, projectId: number) {
  const schema = require("../drizzle/schema");
  const orm = require("drizzle-orm");

  const allTasks = await database
    .select()
    .from(schema.tasks)
    .where(orm.eq(schema.tasks.projectId, projectId));

  const taskIds = allTasks.map((task: { id: number }) => task.id);
  const allSubtasks = taskIds.length
    ? await database
        .select()
        .from(schema.subtasks)
        .where(orm.inArray(schema.subtasks.taskId, taskIds))
    : [];
  const allMilestones = await database
    .select()
    .from(schema.milestones)
    .where(orm.eq(schema.milestones.projectId, projectId));

  const completionPercentage = calculateProjectCompletion(allTasks, allSubtasks, allMilestones);

  await database
    .update(schema.projects)
    .set({ completionPercentage })
    .where(orm.eq(schema.projects.id, projectId));
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ ACADEMICS ROUTER ============
  academics: router({
    getSubjects: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserSubjects(ctx.user.id);
    }),

    createSubject: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          color: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").subjects)
          .values({
            userId: ctx.user.id,
            name: input.name,
            color: input.color,
          });

        return { success: true, id: result[0] };
      }),

    getStudySessions: protectedProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return db.getStudySessions(ctx.user.id, input.startDate, input.endDate);
      }),

    logStudySession: protectedProcedure
      .input(
        z.object({
          subjectId: z.number(),
          durationMinutes: z.number().positive(),
          notes: z.string().optional(),
          sessionDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").studySessions)
          .values({
            userId: ctx.user.id,
            subjectId: input.subjectId,
            durationMinutes: input.durationMinutes,
            notes: input.notes,
            sessionDate: input.sessionDate,
          });

        return { success: true, id: result[0] };
      }),

    getAssignments: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserAssignments(ctx.user.id);
    }),

    createAssignment: protectedProcedure
      .input(
        z.object({
          subjectId: z.number(),
          title: z.string().min(1),
          description: z.string().optional(),
          dueDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").assignments)
          .values({
            userId: ctx.user.id,
            subjectId: input.subjectId,
            title: input.title,
            description: input.description,
            dueDate: input.dueDate,
          });

        return { success: true, id: result[0] };
      }),

    toggleAssignmentCompletion: protectedProcedure
      .input(
        z.object({
          assignmentId: z.number(),
          completed: z.boolean(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const assignmentRows = await database
          .select()
          .from(schema.assignments)
          .where(
            orm.and(
              orm.eq(schema.assignments.id, input.assignmentId),
              orm.eq(schema.assignments.userId, ctx.user.id)
            )
          )
          .limit(1);

        if (assignmentRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Assignment not found" });
        }

        await database
          .update(schema.assignments)
          .set({ completed: input.completed })
          .where(orm.eq(schema.assignments.id, input.assignmentId));

        return { success: true };
      }),
  }),

  // ============ MUSIC ROUTER ============
  music: router({
    getInstruments: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserInstruments(ctx.user.id);
    }),

    createInstrument: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          color: z.string().optional(),
          dailyGoalMinutes: z.number().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").instruments)
          .values({
            userId: ctx.user.id,
            name: input.name,
            color: input.color,
            dailyGoalMinutes: input.dailyGoalMinutes,
          });

        return { success: true, id: result[0] };
      }),

    getPracticeSessions: protectedProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return db.getPracticeSessions(ctx.user.id, input.startDate, input.endDate);
      }),

    logPracticeSession: protectedProcedure
      .input(
        z.object({
          instrumentId: z.number(),
          durationMinutes: z.number().positive(),
          notes: z.string().optional(),
          sessionDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").practiceSessions)
          .values({
            userId: ctx.user.id,
            instrumentId: input.instrumentId,
            durationMinutes: input.durationMinutes,
            notes: input.notes,
            sessionDate: input.sessionDate,
          });

        return { success: true, id: result[0] };
      }),
  }),

  // ============ GYM ROUTER ============
  gym: router({
    getWorkouts: protectedProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return db.getUserWorkouts(ctx.user.id, input.startDate, input.endDate);
      }),

    createWorkout: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          workoutDate: z.date(),
          durationMinutes: z.number().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").workouts)
          .values({
            userId: ctx.user.id,
            title: input.title,
            workoutDate: input.workoutDate,
            durationMinutes: input.durationMinutes,
            notes: input.notes,
          });

        return { success: true, id: result[0] };
      }),

    addExercise: protectedProcedure
      .input(
        z.object({
          workoutId: z.number(),
          name: z.string().min(1),
          sets: z.number().optional(),
          reps: z.number().optional(),
          weight: z.number().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").exercises)
          .values({
            userId: ctx.user.id,
            workoutId: input.workoutId,
            name: input.name,
            sets: input.sets,
            reps: input.reps,
            weight: input.weight,
            notes: input.notes,
          });

        return { success: true, id: result[0] };
      }),

    getPersonalRecords: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserPersonalRecords(ctx.user.id);
    }),

    recordPR: protectedProcedure
      .input(
        z.object({
          exerciseName: z.string().min(1),
          weight: z.number().positive(),
          reps: z.number().optional(),
          recordDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").personalRecords)
          .values({
            userId: ctx.user.id,
            exerciseName: input.exerciseName,
            weight: input.weight,
            reps: input.reps,
            recordDate: input.recordDate,
          });

        return { success: true, id: result[0] };
      }),
  }),

  // ============ FOOD ROUTER ============
  food: router({
    getMeals: protectedProcedure
      .input(z.object({ mealDate: z.date().optional() }))
      .query(async ({ ctx, input }) => {
        return db.getUserMeals(ctx.user.id, input.mealDate);
      }),

    logMeal: protectedProcedure
      .input(
        z.object({
          mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
          description: z.string().min(1),
          calories: z.number().optional(),
          protein: z.number().optional(),
          carbs: z.number().optional(),
          fat: z.number().optional(),
          mealDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").meals)
          .values({
            userId: ctx.user.id,
            mealType: input.mealType,
            description: input.description,
            calories: input.calories,
            protein: input.protein,
            carbs: input.carbs,
            fat: input.fat,
            mealDate: input.mealDate,
          });

        return { success: true, id: result[0] };
      }),

    getWaterIntake: protectedProcedure
      .input(z.object({ intakeDate: z.date().optional() }))
      .query(async ({ ctx, input }) => {
        return db.getUserWaterIntake(ctx.user.id, input.intakeDate);
      }),

    logWaterIntake: protectedProcedure
      .input(
        z.object({
          milliliters: z.number().positive(),
          intakeDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").waterIntake)
          .values({
            userId: ctx.user.id,
            milliliters: input.milliliters,
            intakeDate: input.intakeDate,
          });

        return { success: true, id: result[0] };
      }),

    getNutritionGoals: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserNutritionGoals(ctx.user.id);
    }),

    setNutritionGoals: protectedProcedure
      .input(
        z.object({
          dailyCalories: z.number().optional(),
          dailyProtein: z.number().optional(),
          dailyCarbs: z.number().optional(),
          dailyFat: z.number().optional(),
          dailyWaterMl: z.number().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const existing = await db.getUserNutritionGoals(ctx.user.id);

        if (existing) {
          await database
            .update(require("../drizzle/schema").nutritionGoals)
            .set(input)
            .where(
              require("drizzle-orm").eq(
                require("../drizzle/schema").nutritionGoals.userId,
                ctx.user.id
              )
            );
        } else {
          await database
            .insert(require("../drizzle/schema").nutritionGoals)
            .values({
              userId: ctx.user.id,
              ...input,
            });
        }

        return { success: true };
      }),
  }),

  // ============ PROJECTS ROUTER ============
  projects: router({
    getProjects: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserProjects(ctx.user.id);
    }),

    createProject: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          description: z.string().optional(),
          color: z.string().optional(),
          dueDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").projects)
          .values({
            userId: ctx.user.id,
            title: input.title,
            description: input.description,
            color: input.color,
            dueDate: input.dueDate,
          });

        return { success: true, id: result[0] };
      }),

    getTasks: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const userProjects = await db.getUserProjects(ctx.user.id);
        const hasAccess = userProjects.some((project) => project.id === input.projectId);
        if (!hasAccess) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Project not found" });
        }
        return db.getProjectTasks(input.projectId);
      }),

    createTask: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          title: z.string().min(1),
          description: z.string().optional(),
          dueDate: z.date().optional(),
          priority: z.enum(["low", "medium", "high"]).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await database
          .insert(require("../drizzle/schema").tasks)
          .values({
            userId: ctx.user.id,
            projectId: input.projectId,
            title: input.title,
            description: input.description,
            dueDate: input.dueDate,
            priority: input.priority,
          });

        await updateProjectCompletion(database, input.projectId);
        return { success: true, id: result[0] };
      }),

    getSubtasks: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(async ({ ctx, input }) => {
        const userProjects = await db.getUserProjects(ctx.user.id);
        const projectIds = new Set(userProjects.map((project) => project.id));
        let taskBelongsToUser = false;

        for (const projectId of projectIds) {
          const projectTasks = await db.getProjectTasks(projectId);
          if (projectTasks.some((task) => task.id === input.taskId)) {
            taskBelongsToUser = true;
            break;
          }
        }

        if (!taskBelongsToUser) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Task not found" });
        }
        return db.getTaskSubtasks(input.taskId);
      }),

    getMilestones: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ ctx, input }) => {
        const userProjects = await db.getUserProjects(ctx.user.id);
        const hasAccess = userProjects.some((project) => project.id === input.projectId);
        if (!hasAccess) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Project not found" });
        }
        return db.getProjectMilestones(input.projectId);
      }),

    toggleTaskCompletion: protectedProcedure
      .input(
        z.object({
          taskId: z.number(),
          completed: z.boolean(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const taskRows = await database
          .select()
          .from(schema.tasks)
          .where(orm.and(orm.eq(schema.tasks.id, input.taskId), orm.eq(schema.tasks.userId, ctx.user.id)))
          .limit(1);

        if (taskRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
        }

        await database
          .update(schema.tasks)
          .set({ completed: input.completed })
          .where(orm.eq(schema.tasks.id, input.taskId));

        await updateProjectCompletion(database, taskRows[0].projectId);

        return { success: true };
      }),

    createSubtask: protectedProcedure
      .input(
        z.object({
          taskId: z.number(),
          title: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const taskRows = await database
          .select()
          .from(schema.tasks)
          .where(orm.and(orm.eq(schema.tasks.id, input.taskId), orm.eq(schema.tasks.userId, ctx.user.id)))
          .limit(1);

        if (taskRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
        }

        const result = await database.insert(schema.subtasks).values({
          userId: ctx.user.id,
          taskId: input.taskId,
          title: input.title,
        });

        await updateProjectCompletion(database, taskRows[0].projectId);
        return { success: true, id: result[0] };
      }),

    toggleSubtaskCompletion: protectedProcedure
      .input(
        z.object({
          subtaskId: z.number(),
          completed: z.boolean(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const subtaskRows = await database
          .select()
          .from(schema.subtasks)
          .where(
            orm.and(orm.eq(schema.subtasks.id, input.subtaskId), orm.eq(schema.subtasks.userId, ctx.user.id))
          )
          .limit(1);

        if (subtaskRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Subtask not found" });
        }

        await database
          .update(schema.subtasks)
          .set({ completed: input.completed })
          .where(orm.eq(schema.subtasks.id, input.subtaskId));

        const taskRows = await database
          .select()
          .from(schema.tasks)
          .where(orm.eq(schema.tasks.id, subtaskRows[0].taskId))
          .limit(1);
        if (taskRows.length > 0) {
          await updateProjectCompletion(database, taskRows[0].projectId);
        }

        return { success: true };
      }),

    createMilestone: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          title: z.string().min(1),
          dueDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const projectRows = await database
          .select()
          .from(schema.projects)
          .where(
            orm.and(orm.eq(schema.projects.id, input.projectId), orm.eq(schema.projects.userId, ctx.user.id))
          )
          .limit(1);

        if (projectRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
        }

        const result = await database.insert(schema.milestones).values({
          userId: ctx.user.id,
          projectId: input.projectId,
          title: input.title,
          dueDate: input.dueDate,
        });

        await updateProjectCompletion(database, input.projectId);
        return { success: true, id: result[0] };
      }),

    toggleMilestoneCompletion: protectedProcedure
      .input(
        z.object({
          milestoneId: z.number(),
          completed: z.boolean(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const schema = require("../drizzle/schema");
        const orm = require("drizzle-orm");

        const milestoneRows = await database
          .select()
          .from(schema.milestones)
          .where(
            orm.and(
              orm.eq(schema.milestones.id, input.milestoneId),
              orm.eq(schema.milestones.userId, ctx.user.id)
            )
          )
          .limit(1);

        if (milestoneRows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Milestone not found" });
        }

        await database
          .update(schema.milestones)
          .set({ completed: input.completed })
          .where(orm.eq(schema.milestones.id, input.milestoneId));

        await updateProjectCompletion(database, milestoneRows[0].projectId);
        return { success: true };
      }),
  }),

  // ============ STREAKS ROUTER ============
  streaks: router({
    getStreaks: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserStreaks(ctx.user.id);
    }),

    getOrCreateStreak: protectedProcedure
      .input(
        z.object({
          category: z.enum(["academics", "music", "gym", "food", "projects"]),
        })
      )
      .query(async ({ ctx, input }) => {
        return db.getOrCreateStreak(ctx.user.id, input.category);
      }),
  }),
});

export type AppRouter = typeof appRouter;
