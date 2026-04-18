import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, FolderOpen, CheckCircle2, Calendar, Flag, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectsTracker() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [showAddProject, setShowAddProject] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectDueDate, setProjectDueDate] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<"low" | "medium" | "high">("medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [subtaskTitles, setSubtaskTitles] = useState<Record<number, string>>({});
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDueDate, setMilestoneDueDate] = useState("");

  const projectsQuery = trpc.projects.getProjects.useQuery(undefined, {
    enabled: !!user,
  });
  const projects = projectsQuery.data ?? [];

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const tasksQuery = trpc.projects.getTasks.useQuery(
    { projectId: selectedProjectId ?? -1 },
    { enabled: !!user && selectedProjectId !== null }
  );
  const tasks = tasksQuery.data ?? [];

  const milestonesQuery = trpc.projects.getMilestones.useQuery(
    { projectId: selectedProjectId ?? -1 },
    { enabled: !!user && selectedProjectId !== null }
  );
  const milestones = milestonesQuery.data ?? [];

  const subtaskQueries = trpc.projects.getSubtasks.useQueries((queryBuilder) =>
    tasks.map((task) =>
      queryBuilder(
        { taskId: task.id },
        {
          enabled: !!user && selectedProjectId !== null,
        }
      )
    )
  );

  const subtasksByTaskId = useMemo(() => {
    const map: Record<number, Array<{ id: number; title: string; completed: boolean }>> = {};
    tasks.forEach((task, index) => {
      map[task.id] = (subtaskQueries[index]?.data as Array<{ id: number; title: string; completed: boolean }>) ?? [];
    });
    return map;
  }, [tasks, subtaskQueries]);

  const createProjectMutation = trpc.projects.createProject.useMutation({
    onSuccess: async () => {
      setProjectTitle("");
      setProjectDescription("");
      setProjectDueDate("");
      setShowAddProject(false);
      await utils.projects.getProjects.invalidate();
      toast.success("Project created");
    },
    onError: (error) => toast.error(error.message),
  });

  const createTaskMutation = trpc.projects.createTask.useMutation({
    onSuccess: async () => {
      setTaskTitle("");
      setTaskDueDate("");
      setTaskPriority("medium");
      if (selectedProjectId) await utils.projects.getTasks.invalidate({ projectId: selectedProjectId });
      await utils.projects.getProjects.invalidate();
      toast.success("Task created");
    },
    onError: (error) => toast.error(error.message),
  });

  const toggleTaskMutation = trpc.projects.toggleTaskCompletion.useMutation({
    onSuccess: async () => {
      if (selectedProjectId) await utils.projects.getTasks.invalidate({ projectId: selectedProjectId });
      await utils.projects.getProjects.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const createSubtaskMutation = trpc.projects.createSubtask.useMutation({
    onSuccess: async (_data, variables) => {
      setSubtaskTitles((prev) => ({ ...prev, [variables.taskId]: "" }));
      await utils.projects.getSubtasks.invalidate({ taskId: variables.taskId });
      toast.success("Subtask added");
    },
    onError: (error) => toast.error(error.message),
  });

  const toggleSubtaskMutation = trpc.projects.toggleSubtaskCompletion.useMutation({
    onSuccess: async () => {
      if (selectedProjectId) {
        await Promise.all(
          tasks.map((task) => utils.projects.getSubtasks.invalidate({ taskId: task.id }))
        );
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const createMilestoneMutation = trpc.projects.createMilestone.useMutation({
    onSuccess: async () => {
      setMilestoneTitle("");
      setMilestoneDueDate("");
      if (selectedProjectId) await utils.projects.getMilestones.invalidate({ projectId: selectedProjectId });
      toast.success("Milestone created");
    },
    onError: (error) => toast.error(error.message),
  });

  const toggleMilestoneMutation = trpc.projects.toggleMilestoneCompletion.useMutation({
    onSuccess: async () => {
      await utils.projects.getMilestones.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAddProject = () => {
    if (projectTitle.trim()) {
      createProjectMutation.mutate({
        title: projectTitle,
        description: projectDescription,
        dueDate: projectDueDate ? new Date(projectDueDate) : undefined,
      });
    }
  };

  const handleCreateTask = () => {
    if (!selectedProjectId || !taskTitle.trim()) return;
    createTaskMutation.mutate({
      projectId: selectedProjectId,
      title: taskTitle,
      dueDate: taskDueDate ? new Date(taskDueDate) : undefined,
      priority: taskPriority,
    });
  };

  const handleCreateSubtask = (taskId: number) => {
    const title = subtaskTitles[taskId]?.trim();
    if (!title) return;
    createSubtaskMutation.mutate({ taskId, title });
  };

  const handleCreateMilestone = () => {
    if (!selectedProjectId || !milestoneTitle.trim() || !milestoneDueDate) return;
    createMilestoneMutation.mutate({
      projectId: selectedProjectId,
      title: milestoneTitle,
      dueDate: new Date(milestoneDueDate),
    });
  };

  const completedProjects = projects.filter((p) => p.completionPercentage === 100).length;
  const activeProjects = projects.length - completedProjects;

  return (
    <div className="w-full px-4 py-6 max-w-2xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FolderOpen size={32} />
            Projects
          </h1>
          <Button
            onClick={() => setShowAddProject(!showAddProject)}
            size="sm"
            className="gap-2"
          >
            <Plus size={16} />
            New
          </Button>
        </div>
      </motion.div>

      {/* Add Project Form */}
      {showAddProject && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-6 p-4 bg-card/50 backdrop-blur border border-border rounded-lg"
        >
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Project name..."
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <textarea
              placeholder="Description (optional)..."
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              rows={3}
            />
            <input
              type="date"
              value={projectDueDate}
              onChange={(e) => setProjectDueDate(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={handleAddProject}
              disabled={createProjectMutation.isPending}
              className="w-full"
            >
              {createProjectMutation.isPending ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-8 grid grid-cols-2 gap-3"
      >
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Active</p>
                <p className="text-2xl font-bold">{activeProjects}</p>
              </div>
              <FolderOpen size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Completed</p>
                <p className="text-2xl font-bold">{completedProjects}</p>
              </div>
              <CheckCircle2 size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Projects List */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold mb-4">Your Projects</h2>
        {projectsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : projects.length === 0 ? (
          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-8 text-center">
              <FolderOpen size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No projects yet. Create one to get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all cursor-pointer">
                  <CardContent className="p-4">
                    <div className="mb-3">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">{project.title}</p>
                          {project.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {project.description}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedProjectId(project.id)}
                        >
                          <Plus size={16} />
                        </Button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">Progress</span>
                        <span className="text-xs font-medium text-accent">
                          {project.completionPercentage}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <motion.div
                          className="h-full bg-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${project.completionPercentage}%` }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                        />
                      </div>
                    </div>

                    {/* Due Date */}
                    {project.dueDate && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar size={12} />
                        {new Date(project.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {selectedProject && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 space-y-4"
        >
          <h2 className="text-xl font-semibold">{selectedProject.title} Details</h2>

          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-4 space-y-3">
              <p className="text-sm font-medium">Add Task</p>
              <input
                type="text"
                placeholder="Task title..."
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as "low" | "medium" | "high")}
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="low">Low priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="high">High priority</option>
                </select>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <Button
                onClick={handleCreateTask}
                disabled={createTaskMutation.isPending || !taskTitle.trim()}
                className="w-full"
              >
                {createTaskMutation.isPending ? "Creating..." : "Create Task"}
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ListTodo size={16} />
                <p className="text-sm font-medium">Tasks & Subtasks</p>
              </div>
              {tasks.length === 0 ? (
                tasksQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : (
                <p className="text-sm text-muted-foreground">No tasks yet.</p>
                )
              ) : (
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <div key={task.id} className="p-3 border border-border rounded-lg space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={Boolean(task.completed)}
                            onChange={(e) =>
                              toggleTaskMutation.mutate({
                                taskId: task.id,
                                completed: e.target.checked,
                              })
                            }
                          />
                          <span className={task.completed ? "line-through text-muted-foreground" : ""}>
                            {task.title}
                          </span>
                        </label>
                        <span className="text-xs text-muted-foreground">{task.priority ?? "medium"}</span>
                      </div>
                      <div className="space-y-2">
                        {subtasksByTaskId[task.id]?.map((subtask) => (
                          <label key={subtask.id} className="flex items-center gap-2 text-xs pl-2">
                            <input
                              type="checkbox"
                              checked={Boolean(subtask.completed)}
                              onChange={(e) =>
                                toggleSubtaskMutation.mutate({
                                  subtaskId: subtask.id,
                                  completed: e.target.checked,
                                })
                              }
                            />
                            <span
                              className={
                                subtask.completed ? "line-through text-muted-foreground" : "text-muted-foreground"
                              }
                            >
                              {subtask.title}
                            </span>
                          </label>
                        ))}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Add subtask..."
                            value={subtaskTitles[task.id] ?? ""}
                            onChange={(e) =>
                              setSubtaskTitles((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                            className="flex-1 px-2 py-1 bg-input border border-border rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                          />
                          <Button size="sm" variant="secondary" onClick={() => handleCreateSubtask(task.id)}>
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Flag size={16} />
                <p className="text-sm font-medium">Milestones</p>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <input
                  type="text"
                  placeholder="Milestone title..."
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <input
                  type="date"
                  value={milestoneDueDate}
                  onChange={(e) => setMilestoneDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <Button onClick={handleCreateMilestone} disabled={createMilestoneMutation.isPending}>
                  {createMilestoneMutation.isPending ? "Creating..." : "Add Milestone"}
                </Button>
              </div>
              <div className="space-y-2">
                {milestonesQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : milestones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No milestones yet.</p>
                ) : (
                  milestones.map((milestone) => (
                    <label key={milestone.id} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(milestone.completed)}
                          onChange={(e) =>
                            toggleMilestoneMutation.mutate({
                              milestoneId: milestone.id,
                              completed: e.target.checked,
                            })
                          }
                        />
                        <span className={milestone.completed ? "line-through text-muted-foreground" : ""}>
                          {milestone.title}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(milestone.dueDate).toLocaleDateString()}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
