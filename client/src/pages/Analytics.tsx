import { useMemo } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { TrendingUp, Flame, Target } from "lucide-react";

export default function Analytics() {
  const { user } = useAuth();

  const { data: streaks = [] } = trpc.streaks.getStreaks.useQuery(undefined, {
    enabled: !!user,
  });

  const { data: studySessions = [] } = trpc.academics.getStudySessions.useQuery(
    { startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );

  const { data: practiceSessions = [] } = trpc.music.getPracticeSessions.useQuery(
    { startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );

  const { data: workouts = [] } = trpc.gym.getWorkouts.useQuery(
    { startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );

  // Calculate weekly data
  const weeklyData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString("en-US", { weekday: "short" });

      const dayStudy = studySessions
        .filter((s) => new Date(s.sessionDate).toDateString() === date.toDateString())
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      const dayPractice = practiceSessions
        .filter((s) => new Date(s.sessionDate).toDateString() === date.toDateString())
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      const dayWorkouts = workouts.filter(
        (w) => new Date(w.workoutDate).toDateString() === date.toDateString()
      ).length;

      data.push({
        day: dateStr,
        study: Math.round(dayStudy / 60 * 10) / 10,
        practice: Math.round(dayPractice / 60 * 10) / 10,
        workouts: dayWorkouts,
      });
    }
    return data;
  }, [studySessions, practiceSessions, workouts]);

  const streakStats = useMemo(() => {
    return [
      {
        category: "Academics",
        current: streaks.find((s) => s.category === "academics")?.currentStreak || 0,
        longest: streaks.find((s) => s.category === "academics")?.longestStreak || 0,
        icon: "📚",
      },
      {
        category: "Music",
        current: streaks.find((s) => s.category === "music")?.currentStreak || 0,
        longest: streaks.find((s) => s.category === "music")?.longestStreak || 0,
        icon: "🎵",
      },
      {
        category: "Gym",
        current: streaks.find((s) => s.category === "gym")?.currentStreak || 0,
        longest: streaks.find((s) => s.category === "gym")?.longestStreak || 0,
        icon: "💪",
      },
      {
        category: "Food",
        current: streaks.find((s) => s.category === "food")?.currentStreak || 0,
        longest: streaks.find((s) => s.category === "food")?.longestStreak || 0,
        icon: "🍎",
      },
    ];
  }, [streaks]);

  const totalStudyHours = studySessions.reduce((acc, s) => acc + s.durationMinutes, 0) / 60;
  const totalPracticeHours = practiceSessions.reduce((acc, s) => acc + s.durationMinutes, 0) / 60;
  const totalWorkouts = workouts.length;

  return (
    <div className="w-full px-4 py-6 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <TrendingUp size={32} />
          Analytics & Insights
        </h1>
        <p className="text-muted-foreground mt-2">Last 30 days overview</p>
      </motion.div>

      {/* Key Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-8 grid grid-cols-3 gap-3"
      >
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-accent">{totalStudyHours.toFixed(1)}h</p>
              <p className="text-xs text-muted-foreground mt-1">Study Hours</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-accent">{totalPracticeHours.toFixed(1)}h</p>
              <p className="text-xs text-muted-foreground mt-1">Practice Hours</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-accent">{totalWorkouts}</p>
              <p className="text-xs text-muted-foreground mt-1">Workouts</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly Activity Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-8"
      >
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader>
            <CardTitle>Weekly Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.5)" />
                <YAxis stroke="rgba(255,255,255,0.5)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0,0,0,0.8)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="study" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="practice" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Streak Statistics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-8"
      >
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Flame size={24} className="text-accent" />
          Streak Statistics
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {streakStats.map((stat) => (
            <motion.div
              key={stat.category}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.02 }}
            >
              <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-2xl">{stat.icon}</span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {stat.category}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Current</p>
                      <p className="text-xl font-bold text-accent streak-glow">
                        {stat.current}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Longest</p>
                      <p className="text-sm font-semibold">{stat.longest}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Consistency Heatmap */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Target size={24} />
          Consistency Heatmap
        </h2>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-6">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 28 }).map((_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - (27 - i));
                const dayData = weeklyData.find(
                  (d) =>
                    d.day ===
                    date.toLocaleDateString("en-US", { weekday: "short" })
                );
                const intensity =
                  (dayData?.study || 0) + (dayData?.practice || 0) + (dayData?.workouts || 0) * 2;
                const opacity = Math.min(intensity / 10, 1);

                return (
                  <motion.div
                    key={i}
                    className="aspect-square rounded-lg bg-accent transition-all hover:scale-110"
                    style={{
                      opacity: Math.max(0.1, opacity),
                    }}
                    whileHover={{ scale: 1.2 }}
                    title={date.toLocaleDateString()}
                  />
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center">
              Darker squares = more activity
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
