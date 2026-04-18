import { useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Flame, TrendingUp, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedDate] = useState(new Date());
  const { scrollY } = useScroll();
  const headerY = useTransform(scrollY, [0, 240], [0, -20]);
  const haloY = useTransform(scrollY, [0, 400], [0, -80]);

  const { data: streaks = [] } = trpc.streaks.getStreaks.useQuery(undefined, {
    enabled: !!user,
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring" as const, stiffness: 100, damping: 15 },
    },
  } as const;

  const streakCategories = ["academics", "music", "gym", "food", "projects"];

  const categoryIcons: Record<string, React.ReactNode> = {
    academics: "📚",
    music: "🎵",
    gym: "💪",
    food: "🍎",
    projects: "📋",
  };

  return (
    <div className="w-full px-4 py-6 max-w-2xl mx-auto relative overflow-hidden">
      <motion.div
        aria-hidden="true"
        style={{ y: haloY }}
        className="pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-accent/15 blur-3xl"
      />
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ y: headerY }}
        transition={{ duration: 0.4 }}
        className="mb-8 relative"
      >
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.name?.split(" ")[0] || "Friend"}!
        </h1>
        <p className="text-muted-foreground flex items-center gap-2">
          <Calendar size={16} />
          {selectedDate.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </motion.div>

      {/* Streaks Overview */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="mb-8"
      >
        <h2 className="text-xl font-semibold mb-4">Your Streaks</h2>
        <div className="grid grid-cols-2 gap-3">
          {streakCategories.map((category) => {
            const streak = streaks.find((s) => s.category === category);
            const current = streak?.currentStreak || 0;

            return (
              <motion.div
                key={category}
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl">{categoryIcons[category]}</span>
                      <div className="flex items-center gap-1 text-accent streak-glow">
                        <Flame size={16} />
                        <span className="font-bold">{current}</span>
                      </div>
                    </div>
                    <p className="text-sm font-medium capitalize text-foreground">
                      {category}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {current > 0 ? `${current} day streak` : "Start today!"}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="mb-8"
      >
        <h2 className="text-xl font-semibold mb-4">Quick Add</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Study Session", icon: "📚", color: "from-blue-500 to-blue-600" },
            { label: "Practice", icon: "🎵", color: "from-pink-500 to-pink-600" },
            { label: "Workout", icon: "💪", color: "from-orange-500 to-orange-600" },
            { label: "Log Meal", icon: "🍎", color: "from-green-500 to-green-600" },
          ].map((action) => (
            <motion.div key={action.label} variants={itemVariants}>
              <Button
                variant="outline"
                className="w-full h-20 flex flex-col items-center justify-center gap-2 border-border hover:border-accent/50 hover:bg-accent/5 transition-all tap-scale"
              >
                <span className="text-2xl">{action.icon}</span>
                <span className="text-xs font-medium">{action.label}</span>
              </Button>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Today's Summary */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <h2 className="text-xl font-semibold mb-4">Today's Summary</h2>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp size={20} />
              Activity Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Study Hours</span>
                <span className="font-semibold">0h</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Practice Time</span>
                <span className="font-semibold">0h</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Workouts</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Meals Logged</span>
                <span className="font-semibold">0</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
