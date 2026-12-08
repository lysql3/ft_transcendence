import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

export type ChatMessage = {
  id: number;
  conversationId: number;
  senderId: string;
  content: string;
  createdAt: string;
};

type Conversation = { id: number };

export async function openConversation(
  friendId: string,
  signal: AbortSignal,
): Promise<Conversation> {
  const response = await fetch(`/api/chat/with/${encodeURIComponent(friendId)}`, {
    method: "POST",
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(
      await readApiErrorMessage(response, "Could not open this conversation."),
    );
  }

  return response.json();
}

export async function loadConversationMessages(
  conversationId: number,
  signal: AbortSignal,
): Promise<ChatMessage[]> {
  const response = await fetch(`/api/chat/${conversationId}/messages`, {
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, "Could not load messages."));
  }

  return response.json();
}
