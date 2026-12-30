import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MedicalRecord } from "@/components/MedicalRecord";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface HeaderProps {
  secondsLeft: number;
  playing: boolean;
  onAbort: () => void;
}

export const Header = ({ secondsLeft, playing, onAbort }: HeaderProps) => (
  <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-3 lg:px-6">
    <h1 className="text-xl font-bold tracking-wider">CRISIS CORE</h1>

    {playing && (
      <div className="flex items-center gap-2 rounded border bg-background px-4 py-2">
        <Timer className="h-4 w-4" aria-hidden />
        <span className="sr-only">Tiempo hasta la evacuación</span>
        <span className={cn("font-mono text-lg font-bold tabular-nums", secondsLeft <= 30 && "text-tactical-amber")}>
          {formatTime(secondsLeft)}
        </span>
      </div>
    )}

    <div className="flex items-center gap-3">
      <MedicalRecord />
      {playing && (
        <Button variant="destructive" onClick={onAbort}>
          Abandonar
        </Button>
      )}
    </div>
  </header>
);