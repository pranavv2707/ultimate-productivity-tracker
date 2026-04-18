import React from "react";
import { BarChart3, BookOpen, Dumbbell, Apple, FolderOpen, Home, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

interface TabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}

interface BottomTabNavigationProps {
  activeTab: string;
  onTabChange: (tabId: string) => void;
}

export const BottomTabNavigation: React.FC<BottomTabNavigationProps> = ({
  activeTab,
  onTabChange,
}) => {
  const tabs: TabItem[] = [
    {
      id: "home",
      label: "Home",
      icon: <Home size={24} />,
      color: "from-purple-500 to-purple-600",
    },
    {
      id: "academics",
      label: "Academics",
      icon: <BookOpen size={24} />,
      color: "from-blue-500 to-blue-600",
    },
    {
      id: "music",
      label: "Music",
      icon: <BarChart3 size={24} />,
      color: "from-pink-500 to-pink-600",
    },
    {
      id: "gym",
      label: "Gym",
      icon: <Dumbbell size={24} />,
      color: "from-orange-500 to-orange-600",
    },
    {
      id: "food",
      label: "Food",
      icon: <Apple size={24} />,
      color: "from-green-500 to-green-600",
    },
    {
      id: "projects",
      label: "Projects",
      icon: <FolderOpen size={24} />,
      color: "from-indigo-500 to-indigo-600",
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: <TrendingUp size={24} />,
      color: "from-cyan-500 to-cyan-600",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 py-2 safe-area-inset-bottom overflow-x-auto">
      <div className="flex justify-around items-center min-w-max md:min-w-0">
        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg transition-all duration-300 tap-scale flex-shrink-0 ${
              activeTab === tab.id
                ? "text-accent bg-accent/10"
                : "text-muted-foreground hover:text-foreground"
            }`}
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.05 }}
          >
            <motion.div
              initial={false}
              animate={{
                scale: activeTab === tab.id ? 1.1 : 1,
              }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              {tab.icon}
            </motion.div>
            <span className="text-xs font-medium whitespace-nowrap">{tab.label}</span>
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeIndicator"
                className="h-1 w-6 bg-accent rounded-full"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
          </motion.button>
        ))}
      </div>
    </nav>
  );
};
