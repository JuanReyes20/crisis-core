/**
 * Interpreta lo que escribe el médico, sin IA: busca palabras clave.
 * Para conectar un modelo de lenguaje más adelante, basta con sustituir `interpret`
 * por una función que devuelva el mismo tipo `Intent`.
 */
import { addLog, applyAction, type ActionId, type GameState } from "./engine";

export type Topic = "dolor" | "alergias" | "antecedentes" | "medicacion" | "nombre" | "estado" | "calma";
export type Intent =
  | { type: "action"; action: ActionId }
  | { type: "question"; topic: Topic }
  | { type: "cancelled" }
  | { type: "unknown" };

const normalize = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const ACTIONS: [RegExp, ActionId][] = [
  [/\b(morfina|morphine)\b/, "morphine"],
  [/\b(oxigeno|o2|mascarilla)\b/, "oxygen"],
  [/\b(desfibril\w*|descarga|choque)\b/, "defibrillate"],
  [/\b(rcp|cpr|compresion\w*|reanima\w*)\b/, "cpr"],
  [/\b(aspirina|acido acetilsalicilico)\b/, "aspirin"],
  [/\b(nitroglicerina|nitro)\b/, "nitroglycerin"],
  [/\b(adrenalina|epinefrina)\b/, "adrenaline"],
  [/\b(penicilina|amoxicilina|antibiotico\w*)\b/, "penicillin"],
];

const TOPICS: [RegExp, Topic][] = [
  [/alergi/, "alergias"],
  [/\b(antecedente\w*|enfermedad\w*|hipertens\w*|padece\w*)\b/, "antecedentes"],
  [/\b(medicacion|medicamento\w*|pastilla\w*|que toma\w*|tomas algo)\b/, "medicacion"],
  [/\b(duele|dolor)\b/, "dolor"],
  [/\b(como te llamas|como se llama|nombre)\b/, "nombre"],
  [/\b(tranquil\w*|calma\w*|respira hondo|aguanta|vas a estar bien)\b/, "calma"],
  [/\b(como (estas|esta|te sientes|se siente|vas|va)|que (te|le) pasa|que paso|respiras?|me oyes?|hola)\b/, "estado"],
];

export const interpret = (raw: string): Intent => {
  const text = normalize(raw);
  const topic = TOPICS.find(([pattern]) => pattern.test(text))?.[1];
  const action = ACTIONS.find(([pattern]) => pattern.test(text))?.[1];
  const isQuestion = /[?¿]/.test(raw);

  // "¿Eres alérgico a la penicilina?" es una pregunta, no una orden
  if (topic && (isQuestion || !action || topic === "alergias")) return { type: "question", topic };
  if (action && isQuestion) return { type: "unknown" };
  // "No le den penicilina"
  if (action && /\b(no|nunca|sin|cancela\w*|evita\w*)\b/.test(text)) return { type: "cancelled" };
  if (action) return { type: "action", action };
  return { type: "unknown" };
};

const reply = (state: GameState, topic: Topic): string => {
  if (state.anaphylaxis) return "No... puedo... respirar... la garganta...";
  switch (topic) {
    case "dolor":
      return state.pain > 6
        ? "Muchísimo. Como si tuviera un camión en el pecho."
        : state.pain > 3
          ? "Todavía duele, pero se aguanta."
          : "Casi nada ya, doctor.";
    case "alergias":
      return "Sí, a la penicilina. De niño casi no lo cuento.";
    case "antecedentes":
      return "Tengo la tensión alta desde hace años.";
    case "medicacion":
      return "Losartán, una pastilla cada mañana.";
    case "nombre":
      return "Carlos... Carlos Méndez.";
    case "calma":
      return "Vale... intento respirar despacio. No se vaya.";
    case "estado":
      return state.spo2 < 90
        ? "Me falta... el aire..."
        : state.pain > 5
          ? "Mal, doctor. Me aprieta el pecho."
          : "Mejor que antes. Cansado.";
  }
};

/** Procesa un mensaje del chat y devuelve el nuevo estado. */
export const sendMessage = (state: GameState, raw: string): GameState => {
  const message = raw.trim();
  if (state.phase !== "playing" || !message) return state;

  const intent = interpret(message);
  if (intent.type === "action") return applyAction(state, intent.action);

  const s = addLog(state, "medico", message);
  if (intent.type === "cancelled") return addLog(s, "sistema", "Entendido, no se administra.");
  if (intent.type === "unknown") {
    return addLog(
      s,
      "sistema",
      "Orden no reconocida. Pregunta al paciente o pide: aspirina, nitroglicerina, adrenalina, morfina, oxígeno, RCP o descarga.",
    );
  }
  if (s.rhythm === "fibrilacion") return addLog(s, "sistema", "El paciente no responde.");
  return addLog(s, "paciente", reply(s, intent.topic));
};
