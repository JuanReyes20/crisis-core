import { AlertTriangle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

const FIELDS = [
  ["Nombre", "Carlos Méndez"],
  ["Edad", "50 años"],
  ["Género", "Masculino"],
  ["Tipo de sangre", "O+"],
  ["Antecedentes", "Hipertensión"],
  ["Medicación actual", "Losartán 50 mg"],
];

export const MedicalRecord = () => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="outline" className="gap-2">
        <FileText className="h-4 w-4" aria-hidden />
        Expediente
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-xl bg-card">
      <DialogHeader>
        <DialogTitle className="text-xl">Expediente médico</DialogTitle>
        <DialogDescription>El reloj sigue corriendo mientras lees.</DialogDescription>
      </DialogHeader>
      <div className="flex items-center gap-3 rounded-lg border border-tactical-red/50 bg-tactical-red/10 p-4">
        <AlertTriangle className="h-5 w-5 shrink-0 text-tactical-red" aria-hidden />
        <p>
          Alergia grave: <strong>penicilina</strong>
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        {FIELDS.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-mono font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </DialogContent>
  </Dialog>
);