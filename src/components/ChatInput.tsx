import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const ChatInput = ({ onSendMessage }: { onSendMessage: (message: string) => void }) => {
  const [message, setMessage] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    onSendMessage(message);
    setMessage("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-3">
      <Input
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={200}
        autoFocus
        autoComplete="off"
        aria-label="Orden médica o mensaje al paciente"
        placeholder="Escribe una orden o habla con el paciente"
        className="flex-1 bg-input font-mono"
      />
      <Button type="submit" size="icon" aria-label="Enviar">
        <Send className="h-4 w-4" aria-hidden />
      </Button>
    </form>
  );
};