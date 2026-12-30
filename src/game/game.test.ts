import { describe, expect, it } from "vitest";
import {
  applyAction, FIRST_ARREST_AT, getReport, MISSION_SECONDS, SECOND_ARREST_AT, startGame, tick,
  type ActionId, type GameState,
} from "./engine";
import { interpret, sendMessage } from "./commands";

const run = (state: GameState, seconds: number) => {
  for (let i = 0; i < seconds; i++) state = tick(state);
  return state;
};
const act = (state: GameState, ...actions: ActionId[]) => actions.reduce(applyAction, state);

describe("partida", () => {
  it("sin hacer nada, el paciente muere tras la primera parada", () => {
    const s = run(startGame(), MISSION_SECONDS);
    expect(s.phase).toBe("lost");
    expect(s.elapsed).toBeGreaterThan(FIRST_ARREST_AT);
    expect(getReport(s).rank).toBe("D");
  });

  it("con buen tratamiento gana con rango A y evita la segunda parada", () => {
    let s = act(startGame(), "oxygen", "aspirin", "morphine");
    s = run(s, FIRST_ARREST_AT + 3);
    expect(s.rhythm).toBe("fibrilacion");
    s = run(act(s, "defibrillate"), MISSION_SECONDS);
    expect(s.phase).toBe("won");
    expect(s.arrests).toBe(1);
    expect(getReport(s).rank).toBe("A");
  });

  it("sin tratamiento previo hay una segunda parada", () => {
    let s = act(run(startGame(), FIRST_ARREST_AT + 2), "defibrillate");
    s = run(s, SECOND_ARREST_AT - s.elapsed + 1);
    expect(s.rhythm).toBe("fibrilacion");
    expect(s.arrests).toBe(2);
  });

  it("una descarga tardía solo funciona después de RCP", () => {
    let s = run(startGame(), FIRST_ARREST_AT + 15);
    expect(act(s, "defibrillate").rhythm).toBe("fibrilacion");
    s = run(act(s, "cpr"), 3);
    expect(act(s, "defibrillate").rhythm).toBe("sinusal");
  });

  it("la RCP gana tiempo durante la parada", () => {
    const arrest = run(startGame(), FIRST_ARREST_AT + 1);
    expect(run(act(arrest, "cpr"), 5).perfusion).toBeGreaterThan(run(arrest, 5).perfusion);
  });

  it("la penicilina provoca una reacción mortal que la adrenalina revierte", () => {
    const s = act(startGame(), "oxygen", "penicillin");
    expect(run(s, 69).perfusion).toBeLessThan(40);
    expect(run(s, MISSION_SECONDS).outcome).toContain("alérgica");
    expect(act(run(s, 10), "adrenaline").anaphylaxis).toBe(false);
  });

  it("desfibrilar a un paciente con pulso causa una parada", () => {
    const s = act(startGame(), "defibrillate");
    expect(s.rhythm).toBe("fibrilacion");
    expect(s.errors).toHaveLength(1);
  });

  it("la tercera dosis de morfina baja la saturación", () => {
    let s = act(startGame(), "oxygen", "morphine");
    s = act(run(s, 21), "morphine");
    s = run(act(run(s, 21), "morphine"), 25);
    expect(s.spo2).toBeLessThan(90);
    expect(s.errors).toHaveLength(1);
  });

  it("no cambia nada cuando la partida ha terminado", () => {
    const s = run(startGame(), MISSION_SECONDS);
    expect(tick(s)).toBe(s);
    expect(applyAction(s, "cpr")).toBe(s);
    expect(sendMessage(s, "hola")).toBe(s);
  });
});

describe("órdenes escritas", () => {
  it.each([
    ["Administrar MORFINA ya", "morphine"],
    ["ponle oxígeno", "oxygen"],
    ["¡Descarga!", "defibrillate"],
    ["inicia compresiones", "cpr"],
    ["dale una aspirina para el dolor", "aspirin"],
    ["dale penicilina", "penicillin"],
  ])("«%s» es una orden", (text, action) => {
    expect(interpret(text)).toEqual({ type: "action", action });
  });

  it.each([
    ["¿Eres alérgico a la penicilina?", { type: "question", topic: "alergias" }],
    ["¿Te duele mucho?", { type: "question", topic: "dolor" }],
    ["¿Cómo estás?", { type: "question", topic: "estado" }],
    ["No le den penicilina", { type: "cancelled" }],
    ["¿Le damos morfina?", { type: "unknown" }],
    ["asdf", { type: "unknown" }],
  ])("«%s» no administra nada", (text, intent) => {
    expect(interpret(text)).toEqual(intent);
  });

  it("el paciente no contesta durante la parada", () => {
    const s = sendMessage(run(startGame(), FIRST_ARREST_AT + 1), "¿Cómo estás?");
    expect(s.log.at(-1)?.speaker).toBe("sistema");
  });
});
