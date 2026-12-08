import { useEffect, useRef, useState } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";

type ChatMessage = {
  id: number;
  conversationId: number;
  senderId: string;
  content: string;
  createdAt: string;
};

type Conversation = { id: number };
type SendAck = { ok: true; message: ChatMessage };

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));

  for (const message of incoming) {
    byId.set(message.id, message);
  }

  return [...byId.values()].sort((a, b) => a.id - b.id);
}

export function useFriendChat(friendId: string, open: boolean) {
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [isConnected, setIsConnected] = useState(() => getSocket().connected);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const sendInFlight = useRef(false);

  useEffect(() => {
    if (!open) return;

    const socket = getSocket();
    let activeConversationId: number | null = null;
    let historyRequest: AbortController | undefined;

    async function loadHistory() {
      historyRequest?.abort();

      const controller = new AbortController();
      historyRequest = controller;
      const { signal } = controller;

      setIsLoading(true);
      setHistoryError("");

      try {
        const conversationResponse = await fetch(
          `/api/chat/with/${encodeURIComponent(friendId)}`,
          { method: "POST", credentials: "include", signal },
        );

        if (!conversationResponse.ok) {
          throw new Error(
            await readApiErrorMessage(
              conversationResponse,
              "Could not open this conversation.",
            ),
          );
        }

        const conversation: Conversation = await conversationResponse.json();
        if (signal.aborted) return;

        activeConversationId = conversation.id;
        setConversationId(conversation.id);

        const historyResponse = await fetch(
          `/api/chat/${conversation.id}/messages`,
          { credentials: "include", signal },
        );

        if (!historyResponse.ok) {
          throw new Error(
            await readApiErrorMessage(historyResponse, "Could not load messages."),
          );
        }

        const history: ChatMessage[] = await historyResponse.json();

        if (!signal.aborted) {
          setMessages((current) => mergeMessages(current, history));
        }
      } catch (error) {
        if (!signal.aborted) {
          setHistoryError(
            error instanceof Error ? error.message : "Could not load chat.",
          );
        }
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }

    function onMessage(message: ChatMessage) {
      if (message.conversationId === activeConversationId) {
        setMessages((current) => mergeMessages(current, [message]));
      }
    }

    function onConnect() {
      setIsConnected(true);
      void loadHistory();
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    socket.on("chat:message", onMessage);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    setIsConnected(socket.connected);
    void loadHistory();

    return () => {
      historyRequest?.abort();
      socket.off("chat:message", onMessage);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [friendId, open]);

  async function sendMessage(draft: string): Promise<boolean> {
    const content = draft.trim();

    if (sendInFlight.current || !content) return false;

    if (content.length > 2_000) {
      setSendError("Messages can be up to 2,000 characters.");
      return false;
    }

    const socket = getSocket();

    if (conversationId === null || !socket.connected) {
      setSendError("Chat is unavailable. Your draft is still here.");
      return false;
    }

    sendInFlight.current = true;
    setIsSending(true);
    setSendError("");

    try {
      const ack: SendAck = await socket.timeout(5_000).emitWithAck("chat:send", {
        conversationId,
        content,
      });

      if (ack?.ok !== true) {
        setSendError("The server could not confirm this message.");
        return false;
      }

      setMessages((current) => mergeMessages(current, [ack.message]));
      return true;
    } catch {
      setSendError("Delivery could not be confirmed. Check the chat before retrying.");
      return false;
    } finally {
      sendInFlight.current = false;
      setIsSending(false);
    }
  }

  return {
    conversationId,
    messages,
    isLoading,
    historyError,
    isConnected,
    isSending,
    sendError,
    sendMessage,
  };
}