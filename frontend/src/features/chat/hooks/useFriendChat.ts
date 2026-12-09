import { useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socket";
import { loadConversationMessages, openConversation, type ChatMessage } from "../lib/chatApi";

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
        const conversation = await openConversation(friendId, signal);
        if (signal.aborted) return;

        activeConversationId = conversation.id;
        setConversationId(conversation.id);

        const history = await loadConversationMessages(conversation.id, signal);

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
