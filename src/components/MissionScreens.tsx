import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getReport, type GameState } from "@/game/engine";
import { formatTime } from "@/lib/format";

export const Briefing = ({ onStart }: { onStart: () => void }) => (
  <main className="flex flex-1 items-center justify-center p-4">
    <Card className="max-w-xl space-y-5 p-6 sm:p-8">
      <h2 className="text-2xl font-bold">Carlos está sufriendo un infarto</h2>
      <p>
        Tiene 50 años y un dolor fuerte en el pecho. La evacuación tarda 4:28. Eres quien da las órdenes: mantenlo
        con vida hasta que llegue.
      </p>
      <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
        <li>Usa los botones para morfina, oxígeno, descarga y RCP.</li>
        <li>Escribe para hablar con él o pedir aspirina, nitroglicerina, adrenalina o penicilina.</li>
        <li>Lee el expediente antes de medicarlo. No todo lo disponible le conviene.</li>
      </ul>
      <Button size="lg" onClick={onStart} autoFocus>
        Empezar
      </Button>
      <p className="text-sm text-muted-foreground">
        Es un juego con medicina simplificada. No sirve como formación ni como consejo médico.
      </p>
    </Card>
  </main>
);

const TITLES = { won: "Carlos sobrevivió", lost: "Carlos ha muerto", aborted: "Misión abandonada" };

export const FinalReport = ({ state, onRestart }: { state: GameState; onRestart: () => void }) => {
  const { score, rank, checklist } = getReport(state);
  const title = TITLES[state.phase as keyof typeof TITLES];

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-xl space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">{title}</h2>
          <p className="text-muted-foreground">{state.outcome}</p>
        </div>

        <dl className="grid grid-cols-3 gap-4 border-y py-4">
          {[["Rango", rank], ["Puntos", `${score}/100`], ["Tiempo", formatTime(state.elapsed)]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-mono text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>

        <ul className="space-y-2">
          {checklist.map(({ label, done }) => (
            <li key={label} className="flex items-center gap-2">
              {done ? (
                <Check className="h-4 w-4 text-tactical-green" aria-label="Conseguido" />
              ) : (
                <X className="h-4 w-4 text-tactical-red" aria-label="No conseguido" />
              )}
              {label}
            </li>
          ))}
        </ul>

        {state.errors.length > 0 && (
          <div>
            <h3 className="mb-2 font-bold">Errores</h3>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {state.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <Button size="lg" onClick={onRestart} autoFocus>
          Volver a intentarlo
        </Button>
      </Card>
    </main>
  );
};