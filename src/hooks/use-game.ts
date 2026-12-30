import { useEffect, useReducer } from "react";
import { abortGame, applyAction, createGame, startGame, tick, type ActionId, type GameState } from "@/game/engine";
import { sendMessage } from "@/game/commands";

type Event =
  | { type: "start" }
  | { type: "tick" }
  | { type: "abort" }
  | { type: "action"; action: ActionId }
  | { type: "message"; text: string };

const reducer = (state: GameState, event: Event): GameState => {
  switch (event.type) {
    case "start":
      return startGame();
    case "tick":
      return tick(state);
    case "abort":
      return abortGame(state);
    case "action":
      return applyAction(state, event.action);
    case "message":
      return sendMessage(state, event.text);
  }
};

export const useGame = () => {
  const [state, dispatch] = useReducer(reducer, undefined, createGame);

  useEffect(() => {
    if (state.phase !== "playing") return;
    const timer = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(timer);
  }, [state.phase]);

  return { state, dispatch };
};