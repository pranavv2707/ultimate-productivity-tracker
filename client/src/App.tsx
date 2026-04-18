import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { Suspense, lazy, useState } from "react";
import { BottomTabNavigation } from "./components/BottomTabNavigation";
import { MobileLayout } from "./components/MobileLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const AcademicsTracker = lazy(() => import("./pages/AcademicsTracker"));
const MusicTracker = lazy(() => import("./pages/MusicTracker"));
const GymTracker = lazy(() => import("./pages/GymTracker"));
const FoodTracker = lazy(() => import("./pages/FoodTracker"));
const ProjectsTracker = lazy(() => import("./pages/ProjectsTracker"));
const Analytics = lazy(() => import("./pages/Analytics"));

function TabLoadingFallback() {
  return (
    <div className="w-full px-4 py-6 max-w-2xl mx-auto space-y-3">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function Router() {
  const { loading, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState("home");

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-4xl animate-pulse">✨</div>
          <p className="text-muted-foreground">Loading your life tracker...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-4xl font-bold mb-4">Ultimate Productivity Tracker</h1>
          <p className="text-muted-foreground mb-8">
            Track your academics, music, gym, food, and projects all in one beautiful app.
          </p>
          <Button asChild size="lg" className="w-full">
            <a href={getLoginUrl()}>Sign In with Manus</a>
          </Button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <Dashboard />;
      case "academics":
        return <AcademicsTracker />;
      case "music":
        return <MusicTracker />;
      case "gym":
        return <GymTracker />;
      case "food":
        return <FoodTracker />;
      case "projects":
        return <ProjectsTracker />;
      case "analytics":
        return <Analytics />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <MobileLayout activeTab={activeTab}>
      <Suspense fallback={<TabLoadingFallback />}>{renderContent()}</Suspense>
      <BottomTabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
    </MobileLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
