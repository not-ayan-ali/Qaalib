import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { syncStorage, useStore } from "./store";

export type Source = { title: string; uri: string };
export type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: Source[];
  /** An assistant reply that could not be fetched; `text` is the reason, an "ask.errors" key. */
  failed?: boolean;
};
export type Conversation = {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
  /** Waiting for the answer to the last question. */
  thinking?: boolean;
};

/** Thrown by the backend; the message is a key under "ask.errors". */
export class AskError extends Error {}

/**
 * The server side of Ask: the `ask` Cloud Function (firebase/functions), which holds the Gemini key.
 * shortcut: no Firebase in the app yet, so every question fails with "not connected"; once it is set up,
 * call httpsCallable(functions, "ask") here with { question, history, language } and map its errors.
 */
async function answer(
  _question: string,
  _history: Message[],
  _language: string,
): Promise<{ text: string; sources: Source[] }> {
  throw new AskError("notConnected");
}

type Local = { conversations: Conversation[] };
const useLocal = create<Local>()(
  persist<Local>(() => ({ conversations: [] }), {
    name: "qaalib-ask",
    storage: createJSONStorage(() => syncStorage),
    // A reply still "thinking" when the app closed will never arrive.
    partialize: (s) => ({ conversations: s.conversations.map((c) => ({ ...c, thinking: false })) }),
  }),
);

const update = (id: string, change: (c: Conversation) => Partial<Conversation>) =>
  useLocal.setState((s) => ({
    conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...change(c) } : c)),
  }));

/** Conversation history, kept on this phone. */
export const askHistory = {
  /** Most recent first. */
  useConversations: () => useLocal((s) => s.conversations),
  useConversation: (id: string) => useLocal((s) => s.conversations.find((c) => c.id === id)),
  rename: (id: string, title: string) => update(id, () => ({ title })),
  remove: (id: string) =>
    useLocal.setState((s) => ({ conversations: s.conversations.filter((c) => c.id !== id) })),
  clear: () => useLocal.setState({ conversations: [] }),
};

/** Asks a question in a conversation (a new one when `id` is null) and returns its id at once. */
export function ask(id: string | null, question: string) {
  const convId = id ?? `conv-${Date.now()}`;
  const previous = useLocal.getState().conversations.find((c) => c.id === convId);
  const history = previous?.messages.filter((m) => !m.failed) ?? [];
  const asked: Message = { role: "user", text: question };
  useLocal.setState((s) => ({
    conversations: [
      {
        id: convId,
        title: previous?.title ?? question,
        updatedAt: Date.now(),
        messages: [...(previous?.messages ?? []), asked],
        thinking: true,
      },
      ...s.conversations.filter((c) => c.id !== convId),
    ],
  }));
  answer(question, history, useStore.getState().language)
    .then((a): Message => ({ role: "assistant", text: a.text, sources: a.sources }))
    .catch((e): Message => ({
      role: "assistant",
      text: e instanceof AskError ? e.message : "busy",
      failed: true,
    }))
    .then((reply) =>
      update(convId, (c) => ({ messages: [...c.messages, reply], thinking: false })),
    );
  return convId;
}
