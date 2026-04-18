import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Music, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { LogSessionModal } from "@/components/LogSessionModal";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function MusicTracker() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [showAddInstrument, setShowAddInstrument] = useState(false);
  const [instrumentName, setInstrumentName] = useState("");
  const [showLogSession, setShowLogSession] = useState(false);
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<number | null>(null);

  const instrumentsQuery = trpc.music.getInstruments.useQuery(undefined, {
    enabled: !!user,
  });
  const instruments = instrumentsQuery.data ?? [];

  const sessionsQuery = trpc.music.getPracticeSessions.useQuery(
    { startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    { enabled: !!user }
  );
  const sessions = sessionsQuery.data ?? [];

  const createInstrumentMutation = trpc.music.createInstrument.useMutation({
    onSuccess: async () => {
      setInstrumentName("");
      setShowAddInstrument(false);
      await utils.music.getInstruments.invalidate();
      toast.success("Instrument added");
    },
    onError: (error) => toast.error(error.message),
  });

  const createSessionMutation = trpc.music.logPracticeSession.useMutation({
    onSuccess: async () => {
      setShowLogSession(false);
      setSelectedInstrumentId(null);
      await utils.music.getPracticeSessions.invalidate();
      toast.success("Practice logged");
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAddInstrument = () => {
    if (instrumentName.trim()) {
      createInstrumentMutation.mutate({ name: instrumentName });
    }
  };

  const handleLogSession = (data: { durationMinutes: number; notes?: string }) => {
    if (selectedInstrumentId) {
      createSessionMutation.mutate({
        instrumentId: selectedInstrumentId,
        durationMinutes: data.durationMinutes,
        notes: data.notes,
        sessionDate: new Date(),
      });
    }
  };

  const totalPracticeHours = sessions.reduce((acc, session) => acc + session.durationMinutes, 0) / 60;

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
            <Music size={32} />
            Music Practice
          </h1>
          <Button
            onClick={() => setShowAddInstrument(!showAddInstrument)}
            size="sm"
            className="gap-2"
          >
            <Plus size={16} />
            Add
          </Button>
        </div>
      </motion.div>

      {/* Add Instrument Form */}
      {showAddInstrument && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-6 p-4 bg-card/50 backdrop-blur border border-border rounded-lg"
        >
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Instrument name..."
              value={instrumentName}
              onChange={(e) => setInstrumentName(e.target.value)}
              className="flex-1 px-3 py-2 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button
              onClick={handleAddInstrument}
              disabled={createInstrumentMutation.isPending}
            >
              {createInstrumentMutation.isPending ? "Adding..." : "Add"}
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
                <p className="text-xs text-muted-foreground mb-1">Weekly Practice</p>
                <p className="text-2xl font-bold">{totalPracticeHours.toFixed(1)}h</p>
              </div>
              <Clock size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Instruments</p>
                <p className="text-2xl font-bold">{instruments.length}</p>
              </div>
              <Music size={24} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Instruments List */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold mb-4">Your Instruments</h2>
        {instrumentsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : instruments.length === 0 ? (
          <Card className="bg-card/50 backdrop-blur border-border">
            <CardContent className="p-8 text-center">
              <Music size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No instruments yet. Add one to start tracking!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {instruments.map((instrument) => {
              const instrumentSessions = sessions.filter((s) => s.instrumentId === instrument.id);
              const totalMinutes = instrumentSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

              return (
                <motion.div
                  key={instrument.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Card className="bg-card/50 backdrop-blur border-border hover:border-accent/50 transition-all cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-medium">{instrument.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {instrumentSessions.length} sessions
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedInstrumentId(instrument.id);
                            setShowLogSession(true);
                          }}
                        >
                          <Plus size={16} />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Weekly: {(totalMinutes / 60).toFixed(1)}h</span>
                        <span className="text-muted-foreground">Goal: {instrument.dailyGoalMinutes}min/day</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Log Session Modal */}
      <LogSessionModal
        isOpen={showLogSession}
        onClose={() => setShowLogSession(false)}
        onSubmit={handleLogSession}
        isLoading={createSessionMutation.isPending}
        title="Log Practice Session"
      />
    </div>
  );
}
