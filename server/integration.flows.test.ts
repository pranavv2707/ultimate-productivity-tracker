import { describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", () => ({
  getUserProjects: vi.fn(async () => []),
  getProjectTasks: vi.fn(async () => []),
}));

function createUnauthedContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 99,
      openId: "u99",
      email: "u99@example.com",
      name: "U99",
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

describe("integration-style user flows", () => {
  it("blocks protected procedures for unauthenticated users", async () => {
    const caller = appRouter.createCaller(createUnauthedContext());

    await expect(caller.academics.getSubjects()).rejects.toMatchObject<Partial<TRPCError>>({
      code: "UNAUTHORIZED",
    });
  });

  it("prevents reading tasks from projects user does not own", async () => {
    const caller = appRouter.createCaller(createAuthContext());

    await expect(caller.projects.getTasks({ projectId: 1 })).rejects.toMatchObject<
      Partial<TRPCError>
    >({
      code: "FORBIDDEN",
    });
  });
});
