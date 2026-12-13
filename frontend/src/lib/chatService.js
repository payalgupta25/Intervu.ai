import { supabase } from "../lib/supabaseClient";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function getUserId() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  return session.user.id;
}

async function getAuthHeaders(extra = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("User not authenticated");
  return { ...extra, Authorization: `Bearer ${session.access_token}` };
}

export async function getWidgetChatStorageKey() {
  return `widget_chat_id:${await getUserId()}`;
}

export async function createChat() {
  const user_id = await getUserId();

  const response = await fetch(`${API}/chat/new`, {
    method: "POST",
    headers: await getAuthHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({
      user_id,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to create chat");
  }

  return response.json();
}

export async function getChats() {
  const user_id = await getUserId();

  const response = await fetch(`${API}/chat/${user_id}`, {
    headers: await getAuthHeaders(),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to fetch chats");
  }

  return response.json();
}

export async function getMessages(chatId) {
  const user_id = await getUserId();

  const response = await fetch(
    `${API}/chat/messages/${chatId}?user_id=${encodeURIComponent(user_id)}`,
    { headers: await getAuthHeaders() }
  );

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to fetch messages");
  }

  return response.json();
}

export async function sendMessage(chatId, content) {
  const user_id = await getUserId();

  const response = await fetch(
    `${API}/chat/${chatId}/message`,
    {
      method: "POST",
      headers: await getAuthHeaders({
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({
        user_id,
        content,
      }),
    }
  );

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to send message");
  }

  return response.json();
}

export async function streamMessage(chatId, content, onEvent, signal) {
  const user_id = await getUserId();
  const response = await fetch(`${API}/chat/${chatId}/message/stream`, {
    method: "POST",
    headers: await getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ user_id, content }),
    signal,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to send message");
  }
  if (!response.body) throw new Error("Streaming is not available in this browser.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";
    for (const rawEvent of events) {
      const line = rawEvent.split("\n").find((part) => part.startsWith("data: "));
      if (!line) continue;
      const event = JSON.parse(line.slice(6));
      onEvent(event);
      if (event.type === "error") throw new Error(event.message || "The assistant could not complete this message.");
      if (event.type === "complete") completed = true;
    }
    if (done) break;
  }
  if (!completed) throw new Error("The response ended before the assistant finished.");
}

export async function deleteChat(chatId) {
  const user_id = await getUserId();

  const response = await fetch(
    `${API}/chat/${chatId}?user_id=${encodeURIComponent(user_id)}`,
    {
      method: "DELETE",
      headers: await getAuthHeaders(),
    }
  );

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to delete chat");
  }

  return response.json();
}
