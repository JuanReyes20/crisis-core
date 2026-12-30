import { ChatInput } from "@/components/ChatInput";
import { Briefing, FinalReport } from "@/components/MissionScreens";
import { Header } from "@/components/Header";
import { MedicalActions } from "@/components/MedicalActions";
import { MissionLog } from "@/components/MissionLog";
import { VitalSignsMonitor } from "@/components/VitalSignsMonitor";
import { MISSION_SECONDS } from "@/game/engine";
import { useGame } from "@/hooks/use-game";

const App = () => {
  const { state, dispatch } = useGame();
  const playing = state.phase === "playing";
  const start = () => dispatch({ type: "start" });

  return (
    <div className="flex min-h-screen flex-col md:h-screen">
      <Header
        secondsLeft={MISSION_SECONDS - state.elapsed}
        playing={playing}
        onAbort={() => dispatch({ type: "abort" })}
      />

      {state.phase === "briefing" && <Briefing onStart={start} />}
      {state.phase !== "briefing" && !playing && <FinalReport state={state} onRestart={start} />}

      {playing && (
        <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-[1fr_280px] lg:grid-cols-[1fr_360px] lg:p-6">
          <div className="flex min-h-0 flex-col gap-4">
            <MissionLog entries={state.log} />
            <MedicalActions onAction={(action) => dispatch({ type: "action", action })} />
            <ChatInput onSendMessage={(text) => dispatch({ type: "message", text })} />
          </div>
          <VitalSignsMonitor state={state} />
        </main>
      )}
    </div>
  );
};

export default App;