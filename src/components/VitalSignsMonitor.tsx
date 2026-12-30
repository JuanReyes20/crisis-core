import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getSeverity, type GameState, type Severity } from "@/game/engine";
import { cn } from "@/lib/utils";

const STATUS: Record<Severity, { label: string; className: string }> = {
  normal: { label: "Estable", className: "border-tactical-green text-tactical-green" },
  warning: { label: "Atención", className: "border-tactical-amber text-tactical-amber" },
  critical: { label: "Crítico", className: "border-tactical-red text-tactical-red" },
};

// Cada tramo mide 100 unidades y se repite, así el desplazamiento no tiene saltos
const SINUS = [[0, 20], [30, 20], [36, 16], [42, 20], [47, 23], [51, 3], [55, 35], [59, 20], [72, 14], [82, 20]];
const FIBRILLATION = [[0, 20], [9, 7], [17, 30], [27, 12], [36, 34], [45, 9], [55, 26], [64, 5], [75, 32], [87, 13]];
const trace = (points: number[][]) =>
  [0, 1, 2, 3, 4].flatMap((n) => points.map(([x, y]) => `${x + n * 100},${y}`)).join(" ");

const Ecg = ({ state }: { state: GameState }) => {
  const arrest = state.rhythm === "fibrilacion";
  return (
    <svg
      viewBox="0 0 300 40"
      preserveAspectRatio="none"
      className={cn("h-10 w-full md:h-16", arrest ? "text-tactical-red" : "text-tactical-green")}
      role="img"
      aria-label={arrest ? "Electrocardiograma: fibrilación ventricular" : "Electrocardiograma: ritmo con pulso"}
    >
      <polyline
        points={trace(arrest ? FIBRILLATION : SINUS)}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        className="ecg-scroll"
        // Se redondea para que la animación no se reinicie con cada pequeño cambio de pulso
        style={{ animationDuration: `${arrest ? 0.5 : 60 / Math.max(40, Math.round(state.heartRate / 20) * 20)}s` }}
      />
    </svg>
  );
};

interface VitalProps {
  label: string;
  value: string;
  unit?: string;
  alert: boolean;
}

const Vital = ({ label, value, unit, alert }: VitalProps) => (
  <div className="flex items-baseline justify-between gap-2">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className={cn("whitespace-nowrap font-mono text-base font-bold tabular-nums md:text-2xl", alert && "text-tactical-red")}>
      {value}
      {unit && <span className="ml-1 text-xs font-normal md:text-sm text-muted-foreground">{unit}</span>}
    </dd>
  </div>
);

export const VitalSignsMonitor = ({ state }: { state: GameState }) => {
  const status = STATUS[getSeverity(state)];
  const condition = Math.round(state.perfusion);

  return (
    <Card className="order-first space-y-3 self-start p-4 md:order-none md:space-y-5 md:p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Signos vitales</h2>
        <Badge variant="outline" className={status.className}>
          {status.label}
        </Badge>
      </div>

      <Ecg state={state} />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-1 md:gap-y-3">
        <Vital label="Pulso" value={`${Math.round(state.heartRate)}`} unit="lpm"
          alert={state.heartRate < 50 || state.heartRate > 130} />
        <Vital label="Tensión" value={`${Math.round(state.systolic)}/${Math.round(state.diastolic)}`} unit="mmHg"
          alert={state.systolic < 85} />
        <Vital label="Saturación" value={`${Math.round(state.spo2)}`} unit="%" alert={state.spo2 < 85} />
        <Vital label="Dolor" value={state.rhythm === "fibrilacion" ? "-" : `${Math.round(state.pain)}`} unit="/10"
          alert={false} />
      </dl>

      <div>
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Estado general</span>
          <span className="font-mono tabular-nums">{condition}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Estado general"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={condition}
          className="h-2 overflow-hidden rounded bg-muted"
        >
          <div
            className={cn(
              "h-full transition-[width] duration-700",
              condition > 60 ? "bg-tactical-green" : condition > 30 ? "bg-tactical-amber" : "bg-tactical-red",
            )}
            style={{ width: `${condition}%` }}
          />
        </div>
      </div>
    </Card>
  );
};