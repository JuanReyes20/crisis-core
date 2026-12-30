import { useEffect, useRef } from "react";
import type { LogEntry, Speaker } from "@/game/engine";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const SPEAKERS: Record<Speaker, { name: string; className: string }> = {
  sistema: { name: "Sistema", className: "text-muted-foreground" },
  medico: { name: "Tú", className: "text-tactical-blue" },
  paciente: { name: "Carlos", className: "text-tactical-green" },
  alerta: { name: "Alerta", className: "text-tactical-red" },
};

export const MissionLog = ({ entries }: { entries: LogEntry[] }) => {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [entries.length]);

  return (
    <div
      ref={box}
      role="log"
      aria-label="Registro de la misión"
      tabIndex={0}
      className="h-44 min-h-0 overflow-y-auto rounded-lg border bg-card p-4 md:h-auto md:flex-1"
    >
      <ol className="space-y-3">
        {entries.map(({ id, time, speaker, text }) => (
          <li key={id} className="grid grid-cols-[3rem_4.5rem_1fr] gap-2">
            <span className="font-mono text-sm tabular-nums text-muted-foreground">{formatTime(time)}</span>
            <span className={cn("text-sm font-bold", SPEAKERS[speaker].className)}>{SPEAKERS[speaker].name}</span>
            <span className={cn(speaker === "alerta" && "font-bold text-tactical-red")}>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};