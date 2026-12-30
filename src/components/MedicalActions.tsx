import { HeartPulse, Syringe, Wind, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionId } from "@/game/engine";

const ACTIONS: { id: ActionId; label: string; icon: LucideIcon; color: string }[] = [
  { id: "morphine", label: "Administrar morfina", icon: Syringe, color: "text-tactical-green" },
  { id: "oxygen", label: "Aplicar O₂", icon: Wind, color: "text-tactical-blue" },
  { id: "defibrillate", label: "Desfibrilar", icon: Zap, color: "text-tactical-amber" },
  { id: "cpr", label: "RCP", icon: HeartPulse, color: "text-tactical-red" },
];

export const MedicalActions = ({ onAction }: { onAction: (action: ActionId) => void }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Acciones rápidas">
    {ACTIONS.map(({ id, label, icon: Icon, color }) => (
      <Button key={id} variant="outline" className="h-auto flex-col gap-2 py-3" onClick={() => onAction(id)}>
        <Icon className={`h-6 w-6 ${color}`} aria-hidden />
        {label}
      </Button>
    ))}
  </div>
);