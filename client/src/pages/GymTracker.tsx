import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Dumbbell, TrendingUp, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { LogSessionModal } from "@/components/LogSessionModal";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function GymTracker() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [showAddWorkout, setShowAddWorkout] = useState(false);
  const [workoutTitle, setWorkoutTitle] = useState("");
  const [showLogSession, setShowLogSession] = useState(false);

  const workoutsQuery = trpc.gym.getWorkouts.useQuery(
    { startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );
  const workouts = workoutsQuery.data ?? [];

  const personalRecordsQuery = trpc.gym.getPersonalRecords.useQuery(undefined, {
    enabled: !!user,
  });
  const personalRecords = personalRecordsQuery.data ?? [];

  const createWorkoutMutation = trpc.gym.createWorkout.useMutation({
    onSuccess: async () => {
      setWorkoutTitle("");
      setShowAddWorkout(false);
      await utils.gym.getWorkouts.invalidate();
      toast.success("Workout logged");
    },
    onError: (error) => toast.error(error.message),
  });

  const createSessionMutation = trpc.gym.addExercise.useMutation({
    onSuccess: async () => {
      setShowLogSession(false);
      await utils.gym.getWorkouts.invalidate();
      toast.success("Exercise added");
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAddWorkout = () => {
    if (workoutTitle.trim()) {
      createWorkoutMutation.mutate({
        title: workoutTitle,
        workoutDate: new Date(),
      });
    }
  };

  const handleLogSession = (data: { durationMinutes: number; notes?: string }) => {
    if (workouts.length > 0) {
      const latestWorkout = workouts[0];
      createSessionMutation.mutate({
        workoutId: latestWorkout.id,
        name: data.notes || "Exercise",
        notes: `${data.durationMinutes} minutes`,
      });
    }
  };

  const totalWorkouts = workouts.length;
  const totalDuration = workouts.reduce((acc, w) => acc + (w.durationMinutes || 0), 0);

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
            <Dumbbell size={32} />
            Gym & Fitness
          </h1>
          <Button
            onClick={() => setShowAddWorkout(!showAddWorkout)}
            size="sm"
            className="gap-2"
          >
            <Plus size={16} />
            Log
          </Button>
        </div>
      </motion.div>

      {/* Add Workout Form */}
      {showAddWorkout && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-6 p-4 bg-card/50 backdrop-blur border border-border rounded-lg"
        >
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Workout name..."
              value={workoutTitle}
              onChange={(e) => setWorkoutTitle(e.target.value)}
              className="flex-1 px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={handleAddWorkout}
              disabled={createWorkoutMutation.isPending}
            >
              {createWorkoutMutation.isPending ? "Logging..." : "Log"}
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
                <p className="text-xs text-muted-foreground mb-1">Weekly Workouts</p>
                <p className="text-2xl font-bold">{totalWorkouts}</p>
              </div>
              <Dumbbell size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total Time</p>
                <p className="text-2xl font-bold">{(totalDuration / 60).toFixed(1)}h</p>
              </div>
              <TrendingUp size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Personal Records */}
      {personalRecords.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <h2 className="text-xl font-semibold mb-4">Personal Records</h2>
          <div className="space-y-2">
            {personalRecords.slice(0, 5).map((pr) => (
              <motion.div
                key={pr.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <Card className="bg-card/50 backdrop-blur border-border">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{pr.exerciseName}</span>
                      <span className="text-accent font-bold">
                        {pr.weight}
                        {pr.reps && ` × ${pr.reps}`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Recent Workouts */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-xl font-semibold mb-4">Recent Workouts</h2>
        {workoutsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : workouts.length === 0 ? (
          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-8 text-center">
              <Dumbbell size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No workouts logged yet. Get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {workouts.map((workout) => (
              <motion.div
                key={workout.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.02 }}
              >
                <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{workout.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar size={12} />
                          {new Date(workout.workoutDate).toLocaleDateString()}
                        </p>
                      </div>
                      {workout.durationMinutes && (
                        <span className="text-sm text-accent font-medium">
                          {workout.durationMinutes}min
                        </span>
                      )}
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
        title="Log Exercise"
      />
    </div>
  );
}
