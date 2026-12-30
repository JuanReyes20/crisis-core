/**
 * Motor de Crisis Core.
 * Funciones puras: reciben un estado y devuelven otro. No usan React, relojes ni azar,
 * así que la misma partida siempre da el mismo resultado y se puede probar sin interfaz.
 *
 * Es un juego: los valores están simplificados y no sirven como guía médica.
 */

export const MISSION_SECONDS = 268; // 4:28
export const FIRST_ARREST_AT = 70;
export const SECOND_ARREST_AT = 180;
const CPR_SECONDS = 6;

export type Phase = "briefing" | "playing" | "won" | "lost" | "aborted";
export type Rhythm = "sinusal" | "fibrilacion";
export type ActionId =
  | "morphine"
  | "oxygen"
  | "defibrillate"
  | "cpr"
  | "aspirin"
  | "nitroglycerin"
  | "adrenaline"
  | "penicillin";
export type Speaker = "sistema" | "medico" | "paciente" | "alerta";

export interface LogEntry {
  id: number;
  time: number; // segundos transcurridos
  speaker: Speaker;
  text: string;
}

export interface GameState {
  phase: Phase;
  elapsed: number;
  rhythm: Rhythm;
  heartRate: number;
  systolic: number;
  diastolic: number;
  spo2: number;
  pain: number; // 0-10
  perfusion: number; // 0-100: si llega a 0, el paciente muere
  arrestSeconds: number;
  cprLeft: number;
  secondsSinceCpr: number;
  nextArrestAt: number | null;
  arrests: number;
  oxygen: boolean;
  aspirin: boolean;
  morphineDoses: number;
  morphineCooldown: number;
  nitroDoses: number;
  adrenalineLeft: number;
  adrenalineInArrest: boolean;
  anaphylaxis: boolean;
  errors: string[];
  outcome: string;
  log: LogEntry[];
  nextLogId: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

export const createGame = (): GameState => ({
  phase: "briefing",
  elapsed: 0,
  rhythm: "sinusal",
  heartRate: 110,
  systolic: 145,
  diastolic: 90,
  spo2: 96,
  pain: 8,
  perfusion: 100,
  arrestSeconds: 0,
  cprLeft: 0,
  secondsSinceCpr: 999,
  nextArrestAt: FIRST_ARREST_AT,
  arrests: 0,
  oxygen: false,
  aspirin: false,
  morphineDoses: 0,
  morphineCooldown: 0,
  nitroDoses: 0,
  adrenalineLeft: 0,
  adrenalineInArrest: false,
  anaphylaxis: false,
  errors: [],
  outcome: "",
  log: [],
  nextLogId: 1,
});

export const addLog = (state: GameState, speaker: Speaker, text: string): GameState => ({
  ...state,
  log: [...state.log, { id: state.nextLogId, time: state.elapsed, speaker, text }],
  nextLogId: state.nextLogId + 1,
});

const addError = (state: GameState, error: string): GameState => ({
  ...state,
  errors: state.errors.includes(error) ? state.errors : [...state.errors, error],
});

export const startGame = (): GameState => {
  let state: GameState = { ...createGame(), phase: "playing" };
  state = addLog(state, "sistema", "Conexión establecida. La evacuación llega en 4:28.");
  return addLog(state, "paciente", "Doctor... me aprieta el pecho... y me duele el brazo izquierdo.");
};

export const abortGame = (state: GameState): GameState =>
  state.phase === "playing"
    ? { ...state, phase: "aborted", outcome: "Abandonaste la misión antes de que llegara la evacuación." }
    : state;

/** Con estas tres medidas el corazón se estabiliza y se evita la segunda parada. */
export const isStabilized = (state: GameState) => state.aspirin && state.oxygen && state.pain <= 5;

const startArrest = (state: GameState): GameState =>
  addLog(
    {
      ...state,
      rhythm: "fibrilacion",
      arrestSeconds: 0,
      arrests: state.arrests + 1,
      adrenalineInArrest: false,
      secondsSinceCpr: 999,
      cprLeft: 0,
      nextArrestAt:
        state.elapsed < SECOND_ARREST_AT - 15 ? SECOND_ARREST_AT : null,
    },
    "alerta",
    "¡PARADA CARDÍACA! Fibrilación ventricular. El paciente no responde.",
  );

/** Avanza la partida un segundo. */
export const tick = (previous: GameState): GameState => {
  if (previous.phase !== "playing") return previous;

  let s: GameState = {
    ...previous,
    elapsed: previous.elapsed + 1,
    morphineCooldown: Math.max(0, previous.morphineCooldown - 1),
    adrenalineLeft: Math.max(0, previous.adrenalineLeft - 1),
    cprLeft: Math.max(0, previous.cprLeft - 1),
    secondsSinceCpr: previous.cprLeft > 0 ? 0 : previous.secondsSinceCpr + 1,
  };

  if (s.rhythm === "sinusal" && s.nextArrestAt !== null && s.elapsed >= s.nextArrestAt) {
    if (s.arrests > 0 && isStabilized(s)) {
      s = addLog({ ...s, nextArrestAt: null }, "sistema", "El ritmo se mantiene estable gracias al tratamiento.");
    } else {
      s = startArrest(s);
    }
  }

  if (s.rhythm === "fibrilacion") {
    const compressing = s.cprLeft > 0;
    s = {
      ...s,
      arrestSeconds: s.arrestSeconds + 1,
      heartRate: 0,
      systolic: approach(s.systolic, compressing ? 70 : 0, 25),
      diastolic: approach(s.diastolic, compressing ? 30 : 0, 20),
      spo2: clamp(s.spo2 + (compressing ? 0.3 : -0.8), 50, 100),
      perfusion: s.perfusion - (compressing ? 0.4 : 3),
    };
  } else {
    // Sin aspirina y oxígeno el infarto avanza y el dolor va a más
    const pain = clamp(s.pain + (s.aspirin && s.oxygen ? 0 : 0.02), 0, 10);
    const overdose = Math.max(0, s.morphineDoses - 2);

    let spo2Target = s.oxygen ? 98 : 96 - s.elapsed * 0.06;
    spo2Target -= overdose * 14;
    if (s.anaphylaxis) spo2Target = 68;

    let systolicTarget = 125 + pain * 2.5 - s.morphineDoses * 6 - s.nitroDoses * 14;
    if (s.adrenalineLeft > 0) systolicTarget += 25;
    if (s.anaphylaxis) systolicTarget = 62;

    const spo2 = approach(s.spo2, clamp(spo2Target, 50, 100), 0.5);
    let heartRateTarget = 80 + pain * 3.7 + Math.max(0, 94 - spo2) * 1.5;
    if (s.adrenalineLeft > 0) heartRateTarget += 35;
    if (s.anaphylaxis) heartRateTarget = 142;

    const systolic = approach(s.systolic, clamp(systolicTarget, 50, 210), 4);
    let perfusionChange = 0.15; // se recupera despacio
    if (spo2 < 85) perfusionChange -= 0.9;
    if (systolic < 85) perfusionChange -= 1.1;

    s = {
      ...s,
      pain,
      spo2,
      systolic,
      diastolic: approach(s.diastolic, systolic * 0.62, 3),
      heartRate: approach(s.heartRate, clamp(heartRateTarget, 40, 180), s.heartRate === 0 ? 60 : 4),
      perfusion: s.perfusion + perfusionChange,
    };
  }

  s = { ...s, perfusion: clamp(s.perfusion, 0, 100) };

  if (s.perfusion <= 0) {
    return addLog(
      {
        ...s,
        phase: "lost",
        outcome:
          s.anaphylaxis
            ? "La reacción alérgica a la penicilina no se trató a tiempo."
            : s.rhythm === "fibrilacion"
              ? "El corazón de Carlos estuvo demasiado tiempo parado sin RCP ni descarga eficaz."
              : "Los órganos de Carlos no recibieron suficiente oxígeno.",
      },
      "alerta",
      "Paciente fallecido.",
    );
  }

  if (s.elapsed >= MISSION_SECONDS) {
    return s.rhythm === "fibrilacion"
      ? { ...s, phase: "lost", outcome: "La evacuación llegó con Carlos en parada cardíaca y no pudo reanimarlo." }
      : addLog(
          { ...s, phase: "won", outcome: "Carlos llegó con vida a la evacuación." },
          "sistema",
          "El equipo de evacuación toma el relevo.",
        );
  }
  return s;
};

export const ACTION_LABELS: Record<ActionId, string> = {
  morphine: "Administrar morfina",
  oxygen: "Aplicar O₂",
  defibrillate: "Desfibrilar",
  cpr: "RCP",
  aspirin: "Administrar aspirina",
  nitroglycerin: "Administrar nitroglicerina",
  adrenaline: "Administrar adrenalina",
  penicillin: "Administrar penicilina",
};

/** Aplica una orden del médico. */
export const applyAction = (previous: GameState, action: ActionId): GameState => {
  if (previous.phase !== "playing") return previous;

  const inArrest = previous.rhythm === "fibrilacion";
  const s = addLog(previous, "medico", ACTION_LABELS[action]);

  switch (action) {
    case "oxygen":
      if (s.oxygen) return addLog(s, "sistema", "El oxígeno ya está puesto.");
      return addLog(
        { ...s, oxygen: true },
        "sistema",
        inArrest ? "Oxígeno conectado, pero el corazón sigue parado." : "Mascarilla de oxígeno colocada. La saturación empieza a subir.",
      );

    case "aspirin":
      if (inArrest) return addLog(s, "sistema", "No puede tragar: está inconsciente.");
      if (s.aspirin) return addLog(s, "sistema", "Ya tomó aspirina. Otra dosis no ayuda.");
      return addLog({ ...s, aspirin: true }, "sistema", "Aspirina masticada. Ayuda a frenar el coágulo.");

    case "morphine": {
      if (inArrest) return addLog(s, "sistema", "La morfina no sirve durante una parada.");
      if (s.morphineCooldown > 0) {
        return addLog(s, "sistema", `La dosis anterior aún está actuando. Espera ${s.morphineCooldown} s.`);
      }
      const doses = s.morphineDoses + 1;
      const next = { ...s, morphineDoses: doses, morphineCooldown: 20, pain: clamp(s.pain - 3.5, 0, 10) };
      if (doses > 2) {
        return addLog(
          addError(next, "Demasiada morfina: deprimió la respiración."),
          "alerta",
          "Sobredosis de morfina: la respiración se vuelve muy lenta.",
        );
      }
      return addLog(next, "paciente", doses === 1 ? "Uf... ya aprieta menos. Gracias." : "Estoy algo mareado... pero casi no duele.");
    }

    case "nitroglycerin": {
      if (inArrest) return addLog(s, "sistema", "La nitroglicerina no sirve durante una parada.");
      const next = { ...s, nitroDoses: s.nitroDoses + 1, pain: clamp(s.pain - 1.5, 0, 10) };
      if (s.systolic < 110 || s.nitroDoses >= 2) {
        return addLog(
          addError(next, "Nitroglicerina con la tensión baja o en exceso: la hizo caer."),
          "alerta",
          "La tensión arterial se desploma.",
        );
      }
      return addLog(next, "sistema", "Nitroglicerina bajo la lengua. Baja la tensión y alivia algo el dolor.");
    }

    case "adrenaline":
      if (inArrest) {
        if (s.adrenalineInArrest) return addLog(s, "sistema", "Ya recibió adrenalina en esta parada.");
        return addLog(
          { ...s, adrenalineInArrest: true, perfusion: clamp(s.perfusion + 10, 0, 100) },
          "sistema",
          "Adrenalina administrada. Ganas unos segundos, pero hace falta una descarga.",
        );
      }
      if (s.anaphylaxis) {
        return addLog(
          { ...s, anaphylaxis: false, adrenalineLeft: 15 },
          "sistema",
          "La adrenalina frena la reacción alérgica. Vuelve a respirar mejor.",
        );
      }
      return addLog(
        addError(
          { ...s, adrenalineLeft: 20, nextArrestAt: Math.min(s.nextArrestAt ?? Infinity, s.elapsed + 10) },
          "Adrenalina sin parada ni alergia: forzó un corazón ya dañado.",
        ),
        "alerta",
        "El corazón se acelera peligrosamente.",
      );

    case "penicillin":
      if (s.anaphylaxis) return addLog(s, "sistema", "Ya está sufriendo una reacción a la penicilina.");
      return addLog(
        addError({ ...s, anaphylaxis: true }, "Penicilina a un paciente alérgico. Estaba en el expediente."),
        "alerta",
        "¡REACCIÓN ALÉRGICA GRAVE! El paciente no puede respirar.",
      );

    case "cpr":
      if (!inArrest) {
        return addLog(
          addError({ ...s, pain: clamp(s.pain + 1.5, 0, 10) }, "RCP a un paciente con pulso."),
          "paciente",
          "¡Ay! ¡¿Qué hace?! ¡Estoy despierto!",
        );
      }
      return addLog(
        { ...s, cprLeft: CPR_SECONDS, secondsSinceCpr: 0 },
        "sistema",
        "Compresiones en marcha. Repite cada 6 segundos hasta la descarga.",
      );

    case "defibrillate": {
      if (!inArrest) {
        const shocked = addError(s, "Descarga a un paciente con pulso: provocó una parada.");
        return startArrest(shocked);
      }
      const effective = s.arrestSeconds <= 10 || s.secondsSinceCpr <= 8;
      if (!effective) {
        return addLog(s, "alerta", "Descarga sin efecto. El corazón necesita RCP antes de otro intento.");
      }
      const recovered = addLog(
        { ...s, rhythm: "sinusal", arrestSeconds: 0, cprLeft: 0, heartRate: 60, systolic: 90, diastolic: 56 },
        "sistema",
        "Descarga eficaz. Recupera el pulso.",
      );
      return addLog(recovered, "paciente", "¿Qué... qué ha pasado?");
    }
  }
};

export interface Report {
  score: number;
  rank: "A" | "B" | "C" | "D";
  checklist: { label: string; done: boolean }[];
}

/** Informe final. Solo se puntúa alto si el paciente sobrevive. */
export const getReport = (s: GameState): Report => {
  const checklist = [
    { label: "Oxígeno aplicado", done: s.oxygen },
    { label: "Aspirina administrada", done: s.aspirin },
    { label: "Dolor controlado", done: s.pain <= 5 },
    { label: "Sin una segunda parada", done: s.arrests <= 1 },
    { label: "Sin errores graves", done: s.errors.length === 0 },
  ];
  const raw =
    s.perfusion * 0.5 + checklist.filter((item) => item.done).length * 10 - s.errors.length * 10;
  const limit = s.phase === "won" ? 100 : 30;
  const score = Math.round(clamp(raw, 0, limit));
  const rank = score >= 90 ? "A" : score >= 70 ? "B" : score >= 45 ? "C" : "D";
  return { score, rank, checklist };
};

export type Severity = "normal" | "warning" | "critical";

export const getSeverity = (s: GameState): Severity => {
  if (s.rhythm === "fibrilacion" || s.anaphylaxis || s.spo2 < 85 || s.systolic < 85) return "critical";
  if (s.spo2 < 94 || s.heartRate > 100 || s.systolic > 140 || s.systolic < 100 || s.pain > 5) return "warning";
  return "normal";
};
