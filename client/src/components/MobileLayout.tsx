import type { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MobileLayoutProps {
  children: ReactNode;
  activeTab: string;
}

export function MobileLayout({ children, activeTab }: MobileLayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground pb-20 px-[max(env(safe-area-inset-left),0px)] pr-[max(env(safe-area-inset-right),0px)]">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="w-full max-w-3xl mx-auto"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
