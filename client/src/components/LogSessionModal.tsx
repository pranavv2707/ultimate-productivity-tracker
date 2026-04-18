import { useState } from "react";
import { motion } from "framer-motion";
import { X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface LogSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { durationMinutes: number; notes?: string }) => void;
  isLoading?: boolean;
  title?: string;
}

export function LogSessionModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  title = "Log Session",
}: LogSessionModalProps) {
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [notes, setNotes] = useState("");

  const handleSubmit = () => {
    if (durationMinutes > 0) {
      onSubmit({ durationMinutes, notes });
      setDurationMinutes(30);
      setNotes("");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl p-6 safe-area-inset-bottom"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Duration Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDurationMinutes(Math.max(5, durationMinutes - 5))}
                className="px-3 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
              >
                −
              </button>
              <div className="flex-1 px-4 py-2 bg-input border border-border rounded-lg text-center font-semibold">
                {durationMinutes}
              </div>
              <button
                onClick={() => setDurationMinutes(durationMinutes + 5)}
                className="px-3 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
              >
                +
              </button>
            </div>
            <div className="flex gap-2 mt-2">
              {[15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setDurationMinutes(mins)}
                  className={`flex-1 py-2 px-2 rounded-lg text-sm font-medium transition-all ${
                    durationMinutes === mins
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted hover:bg-muted/80"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Notes Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you work on?"
              className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              rows={3}
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={isLoading || durationMinutes <= 0}
            >
              {isLoading ? "Logging..." : "Log Session"}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
