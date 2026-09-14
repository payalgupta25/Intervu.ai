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

export async function createChat() {
  const user_id = await getUserId();

  const response = await fetch(`${API}/chat/new`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to create chat");
  }

  return response.json();
}

export async function getChats() {
  const user_id = await getUserId();

  const response = await fetch(`${API}/chat/${user_id}`);

  if (!response.ok) {
    throw new Error("Failed to fetch chats");
  }

  return response.json();
}

export async function getMessages(chatId) {
  const response = await fetch(
    `${API}/chat/messages/${chatId}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch messages");
  }

  return response.json();
}

export async function sendMessage(chatId, content) {
  const user_id = await getUserId();

  const response = await fetch(
    `${API}/chat/${chatId}/message`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id,
        content,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to send message");
  }

  return response.json();
}

export async function deleteChat(chatId) {
  const response = await fetch(
    `${API}/chat/${chatId}`,
    {
      method: "DELETE",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to delete chat");
  }

  return response.json();
}