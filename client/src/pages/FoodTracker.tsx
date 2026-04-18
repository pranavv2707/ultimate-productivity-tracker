import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Apple, Droplet, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function FoodTracker() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [mealDescription, setMealDescription] = useState("");
  const [mealType, setMealType] = useState<"breakfast" | "lunch" | "dinner" | "snack">("breakfast");
  const [customWaterMl, setCustomWaterMl] = useState("250");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mealsQuery = trpc.food.getMeals.useQuery(
    { mealDate: today },
    { enabled: !!user }
  );
  const meals = mealsQuery.data ?? [];

  const waterQuery = trpc.food.getWaterIntake.useQuery(
    { intakeDate: today },
    { enabled: !!user }
  );
  const waterIntake = waterQuery.data ?? [];

  const { data: goals } = trpc.food.getNutritionGoals.useQuery(undefined, {
    enabled: !!user,
  });

  const createMealMutation = trpc.food.logMeal.useMutation({
    onSuccess: async () => {
      setMealDescription("");
      setShowAddMeal(false);
      await utils.food.getMeals.invalidate({ mealDate: today });
      toast.success("Meal logged");
    },
    onError: (error) => toast.error(error.message),
  });

  const logWaterMutation = trpc.food.logWaterIntake.useMutation({
    onSuccess: async () => {
      await utils.food.getWaterIntake.invalidate({ intakeDate: today });
      toast.success("Water intake logged");
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAddMeal = () => {
    if (mealDescription.trim()) {
      createMealMutation.mutate({
        mealType,
        description: mealDescription,
        mealDate: today,
      });
    }
  };

  const totalCalories = meals.reduce((acc, meal) => acc + (meal.calories || 0), 0);
  const totalWater = waterIntake.reduce((acc, w) => acc + w.milliliters, 0);
  const waterGoal = goals?.dailyWaterMl || 2000;

  const mealIcons: Record<string, string> = {
    breakfast: "🌅",
    lunch: "🍽️",
    dinner: "🌙",
    snack: "🍿",
  };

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
            <Apple size={32} />
            Nutrition
          </h1>
          <Button
            onClick={() => setShowAddMeal(!showAddMeal)}
            size="sm"
            className="gap-2"
          >
            <Plus size={16} />
            Log Meal
          </Button>
        </div>
      </motion.div>

      {/* Add Meal Form */}
      {showAddMeal && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-6 p-4 bg-card/50 backdrop-blur border border-border rounded-lg"
        >
          <div className="space-y-3">
            <select
              value={mealType}
              onChange={(e) =>
                setMealType(e.target.value as "breakfast" | "lunch" | "dinner" | "snack")
              }
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
            <input
              type="text"
              placeholder="What did you eat?"
              value={mealDescription}
              onChange={(e) => setMealDescription(e.target.value)}
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={handleAddMeal}
              disabled={createMealMutation.isPending}
              className="w-full"
            >
              {createMealMutation.isPending ? "Logging..." : "Log Meal"}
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
                <p className="text-xs text-muted-foreground mb-1">Calories</p>
                <p className="text-2xl font-bold">{totalCalories}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Goal: {goals?.dailyCalories || 2000}
                </p>
              </div>
              <Flame size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Water Intake</p>
                <p className="text-2xl font-bold">{(totalWater / 1000).toFixed(1)}L</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Goal: {(waterGoal / 1000).toFixed(1)}L
                </p>
              </div>
              <Droplet size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Water Intake Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="mb-8"
      >
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Quick Water Add</p>
              <p className="text-xs text-muted-foreground">
                {Math.max(0, waterGoal - totalWater)} ml remaining
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[150, 250, 500].map((amount) => (
                <Button
                  key={amount}
                  variant="secondary"
                  onClick={() => logWaterMutation.mutate({ milliliters: amount, intakeDate: today })}
                  disabled={logWaterMutation.isPending}
                >
                  +{amount}ml
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={customWaterMl}
                onChange={(e) => setCustomWaterMl(e.target.value)}
                className="flex-1 px-3 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <Button
                onClick={() => {
                  const ml = Number(customWaterMl);
                  if (!Number.isFinite(ml) || ml <= 0) {
                    toast.error("Enter a valid water amount");
                    return;
                  }
                  logWaterMutation.mutate({ milliliters: ml, intakeDate: today });
                }}
                disabled={logWaterMutation.isPending}
              >
                Add Water
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Today's Meals */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold mb-4">Today's Meals</h2>
        {mealsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : meals.length === 0 ? (
          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-8 text-center">
              <Apple size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No meals logged yet. Start tracking!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {["breakfast", "lunch", "dinner", "snack"].map((type) => {
              const typeMeals = meals.filter((m) => m.mealType === type);
              if (typeMeals.length === 0) return null;

              return (
                <motion.div key={type} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="mb-3">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                      <span className="text-lg">{mealIcons[type]}</span>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </h3>
                    <div className="space-y-2">
                      {typeMeals.map((meal) => (
                        <motion.div
                          key={meal.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          whileHover={{ scale: 1.02 }}
                        >
                          <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all">
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm">{meal.description}</span>
                                {meal.calories && (
                                  <span className="text-xs text-accent font-medium">
                                    {meal.calories} cal
                                  </span>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
