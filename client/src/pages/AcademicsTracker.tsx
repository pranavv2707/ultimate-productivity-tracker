import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, BookOpen, Clock, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { LogSessionModal } from "@/components/LogSessionModal";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function AcademicsTracker() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [showLogSession, setShowLogSession] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentDueDate, setAssignmentDueDate] = useState("");
  const [assignmentSubjectId, setAssignmentSubjectId] = useState<number | null>(null);

  const subjectsQuery = trpc.academics.getSubjects.useQuery(undefined, {
    enabled: !!user,
  });
  const subjects = subjectsQuery.data ?? [];

  const sessionsQuery = trpc.academics.getStudySessions.useQuery(
    { startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );
  const sessions = sessionsQuery.data ?? [];
  const assignmentsQuery = trpc.academics.getAssignments.useQuery(undefined, {
    enabled: !!user,
  });
  const assignments = assignmentsQuery.data ?? [];

  const createSubjectMutation = trpc.academics.createSubject.useMutation({
    onSuccess: async () => {
      setSubjectName("");
      setShowAddSubject(false);
      await utils.academics.getSubjects.invalidate();
      toast.success("Subject added");
    },
    onError: (error) => toast.error(error.message),
  });

  const createSessionMutation = trpc.academics.logStudySession.useMutation({
    onSuccess: async () => {
      setShowLogSession(false);
      setSelectedSubjectId(null);
      await utils.academics.getStudySessions.invalidate();
      toast.success("Study session logged");
    },
    onError: (error) => toast.error(error.message),
  });

  const createAssignmentMutation = trpc.academics.createAssignment.useMutation({
    onSuccess: async () => {
      setAssignmentTitle("");
      setAssignmentDescription("");
      setAssignmentDueDate("");
      await utils.academics.getAssignments.invalidate();
      toast.success("Assignment added");
    },
    onError: (error) => toast.error(error.message),
  });

  const toggleAssignmentMutation = trpc.academics.toggleAssignmentCompletion.useMutation({
    onSuccess: async () => {
      await utils.academics.getAssignments.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAddSubject = () => {
    if (subjectName.trim()) {
      createSubjectMutation.mutate({ name: subjectName });
    }
  };

  const handleLogSession = (data: { durationMinutes: number; notes?: string }) => {
    if (selectedSubjectId) {
      createSessionMutation.mutate({
        subjectId: selectedSubjectId,
        durationMinutes: data.durationMinutes,
        notes: data.notes,
        sessionDate: new Date(),
      });
    }
  };

  const handleCreateAssignment = () => {
    if (!assignmentSubjectId || !assignmentTitle.trim() || !assignmentDueDate) return;
    createAssignmentMutation.mutate({
      subjectId: assignmentSubjectId,
      title: assignmentTitle,
      description: assignmentDescription || undefined,
      dueDate: new Date(assignmentDueDate),
    });
  };

  const totalStudyHours = sessions.reduce((acc, session) => acc + session.durationMinutes, 0) / 60;
  const now = new Date();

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
            <BookOpen size={32} />
            Academics
          </h1>
          <Button
            onClick={() => setShowAddSubject(!showAddSubject)}
            size="sm"
            className="gap-2"
          >
            <Plus size={16} />
            Add Subject
          </Button>
        </div>
      </motion.div>

      {/* Add Subject Form */}
      {showAddSubject && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-6 p-4 bg-card/50 backdrop-blur border border-border rounded-lg"
        >
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Subject name..."
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="flex-1 px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={handleAddSubject}
              disabled={createSubjectMutation.isPending}
            >
              {createSubjectMutation.isPending ? "Adding..." : "Add"}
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
                <p className="text-xs text-muted-foreground mb-1">Weekly Study</p>
                <p className="text-2xl font-bold">{totalStudyHours.toFixed(1)}h</p>
              </div>
              <Clock size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Subjects</p>
                <p className="text-2xl font-bold">{subjects.length}</p>
              </div>
              <BookOpen size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Subjects List */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold mb-4">Your Subjects</h2>
        {subjects.length === 0 ? (
          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-8 text-center">
              <BookOpen size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No subjects yet. Add one to get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {subjects.map((subject) => (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: subject.color || "#6366f1" }}
                        />
                        <div>
                          <p className="font-medium">{subject.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {sessions.filter((s) => s.subjectId === subject.id).length} sessions
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedSubjectId(subject.id);
                          setShowLogSession(true);
                        }}
                      >
                        <Plus size={16} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Log Session Modal */}
      <LogSessionModal
        isOpen={showLogSession}
        onClose={() => setShowLogSession(false)}
        onSubmit={handleLogSession}
        isLoading={createSessionMutation.isPending}
        title="Log Study Session"
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-8 space-y-4"
      >
        <h2 className="text-xl font-semibold">Assignment Tracker</h2>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4 space-y-3">
            <select
              value={assignmentSubjectId ?? ""}
              onChange={(e) => setAssignmentSubjectId(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">Select subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Assignment title..."
              value={assignmentTitle}
              onChange={(e) => setAssignmentTitle(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <textarea
              placeholder="Notes (optional)..."
              value={assignmentDescription}
              onChange={(e) => setAssignmentDescription(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              rows={2}
            />
            <input
              type="date"
              value={assignmentDueDate}
              onChange={(e) => setAssignmentDueDate(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button onClick={handleCreateAssignment} disabled={createAssignmentMutation.isPending}>
              {createAssignmentMutation.isPending ? "Adding..." : "Add Assignment"}
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4 space-y-2">
            {assignmentsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignments yet.</p>
            ) : (
              assignments.map((assignment) => (
                <div key={assignment.id} className="p-3 border border-border rounded-lg">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <label className="text-sm font-medium flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(assignment.completed)}
                          onChange={(e) =>
                            toggleAssignmentMutation.mutate({
                              assignmentId: assignment.id,
                              completed: e.target.checked,
                            })
                          }
                        />
                        <span className={assignment.completed ? "line-through text-muted-foreground" : ""}>
                          {assignment.title}
                        </span>
                      </label>
                      {assignment.description && (
                        <p className="text-xs text-muted-foreground mt-1">{assignment.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock size={12} />
                      {new Date(assignment.dueDate).toLocaleDateString()}
                      {!assignment.completed && new Date(assignment.dueDate) < now && (
                        <span className="ml-2 text-red-400">Overdue</span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
