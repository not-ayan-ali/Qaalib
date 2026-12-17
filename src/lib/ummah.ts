import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";

import { syncStorage, useStore } from "./store";

export type Post = {
  id: string;
  authorId: string;
  /** Empty for a guest with no name; shown as "Guest". */
  authorName: string;
  text: string;
  createdAt: number;
  likes: number;
  /** Whether the current user liked it. */
  liked: boolean;
  comments: number;
};
export type Comment = {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
};

export type ChallengeType = "quran" | "hadith" | "dhikr" | "custom";
export type Challenge = {
  id: string;
  type: ChallengeType;
  days: number;
  /** Empty for the built-in challenges, whose text comes from translations. */
  title: string;
  description: string;
  /** People who joined, or null when this backend cannot count them (local only). */
  joined: number | null;
};
/** The current user's progress in a challenge they joined. */
export type Membership = {
  /** Day key of day 1. */
  start: string;
  /** Day keys marked done, including a restored one. */
  done: string[];
  /** The one-time "Restore yesterday's streak" was used. */
  restoreUsed: boolean;
};
export type Suggestion = Pick<Challenge, "type" | "days" | "title" | "description">;

/** What the Ummah screens need from the backend; one implementation per backend. */
export type UmmahRepo = {
  /** Newest first. */
  useFeed: () => Post[];
  usePost: (id: string) => Post | undefined;
  /** Oldest first. */
  useComments: (postId: string) => Comment[];
  /** Id of the signed-in user, to mark their own posts and comments. */
  me: () => string;
  createPost: (text: string) => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  addComment: (postId: string, text: string) => Promise<void>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  /** Sends the post to the moderation queue. */
  reportPost: (postId: string) => Promise<void>;
  useChallenges: () => Challenge[];
  useChallenge: (id: string) => Challenge | undefined;
  useMembership: (challengeId: string) => Membership | undefined;
  join: (challengeId: string, today: string) => Promise<void>;
  /** Marks a day done, or undoes it. */
  toggleDay: (challengeId: string, day: string) => Promise<void>;
  /** Marks a missed day done with the one-time restore. */
  restoreDay: (challengeId: string, day: string) => Promise<void>;
  suggestChallenge: (suggestion: Suggestion) => Promise<void>;
};

const GUEST_ID = "local";
const NO_COMMENTS: Comment[] = [];

// shortcut: the three challenges from the design, built in; Firestore will serve approved ones instead.
const BUILT_IN: Challenge[] = [
  { id: "juz-amma", type: "quran", days: 30, title: "", description: "", joined: null },
  { id: "hadith-40", type: "hadith", days: 40, title: "", description: "", joined: null },
  { id: "adhkar", type: "dhikr", days: 14, title: "", description: "", joined: null },
];

type Local = {
  posts: Post[];
  comments: Record<string, Comment[]>;
  memberships: Record<string, Membership>;
  reports: string[];
  suggestions: Suggestion[];
};
const EMPTY: Local = { posts: [], comments: {}, memberships: {}, reports: [], suggestions: [] };
const useLocal = create<Local>()(
  persist<Local>(() => EMPTY, {
    name: "qaalib-ummah",
    storage: createJSONStorage(() => syncStorage),
  }),
);

const author = () => ({ authorId: GUEST_ID, authorName: useStore.getState().name });
const updatePost = (id: string, change: (p: Post) => Partial<Post>) =>
  useLocal.setState((s) => ({
    posts: s.posts.map((p) => (p.id === id ? { ...p, ...change(p) } : p)),
  }));

/**
 * shortcut: posts, challenge progress, reports and suggestions live only on this phone until Firebase exists; then add a Firestore UmmahRepo
 * (posts and comments collections, counters from Cloud Functions) and point `ummah` at it.
 */
const localRepo: UmmahRepo = {
  // Posts you reported disappear from your feed.
  useFeed: () => useLocal(useShallow((s) => s.posts.filter((p) => !s.reports.includes(p.id)))),
  usePost: (id) => useLocal((s) => s.posts.find((p) => p.id === id)),
  useComments: (postId) => useLocal((s) => s.comments[postId] ?? NO_COMMENTS),
  me: () => GUEST_ID,
  createPost: async (text) => {
    const post = {
      id: `post-${Date.now()}`,
      ...author(),
      text,
      createdAt: Date.now(),
      likes: 0,
      liked: false,
      comments: 0,
    };
    useLocal.setState((s) => ({ posts: [post, ...s.posts] }));
  },
  toggleLike: async (postId) => {
    updatePost(postId, (p) => ({ liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) }));
  },
  addComment: async (postId, text) => {
    const comment = { id: `comment-${Date.now()}`, ...author(), text, createdAt: Date.now() };
    useLocal.setState((s) => ({
      comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), comment] },
    }));
    updatePost(postId, (p) => ({ comments: p.comments + 1 }));
  },
  deleteComment: async (postId, commentId) => {
    useLocal.setState((s) => ({
      comments: {
        ...s.comments,
        [postId]: (s.comments[postId] ?? []).filter((c) => c.id !== commentId),
      },
    }));
    updatePost(postId, (p) => ({ comments: Math.max(0, p.comments - 1) }));
  },
  deletePost: async (postId) => {
    useLocal.setState((s) => {
      const { [postId]: _, ...comments } = s.comments;
      return { posts: s.posts.filter((p) => p.id !== postId), comments };
    });
  },
  reportPost: async (postId) => {
    useLocal.setState((s) => ({ reports: [...s.reports, postId] }));
  },
  useChallenges: () => BUILT_IN,
  useChallenge: (id) => BUILT_IN.find((c) => c.id === id),
  useMembership: (challengeId) => useLocal((s) => s.memberships[challengeId]),
  join: async (challengeId, today) => {
    useLocal.setState((s) => ({
      memberships: {
        ...s.memberships,
        [challengeId]: s.memberships[challengeId] ?? { start: today, done: [], restoreUsed: false },
      },
    }));
  },
  toggleDay: async (challengeId, day) =>
    updateMembership(challengeId, (m) => ({
      done: m.done.includes(day) ? m.done.filter((d) => d !== day) : [...m.done, day],
    })),
  restoreDay: async (challengeId, day) =>
    updateMembership(challengeId, (m) =>
      m.restoreUsed || m.done.includes(day) ? {} : { done: [...m.done, day], restoreUsed: true },
    ),
  suggestChallenge: async (suggestion) => {
    useLocal.setState((s) => ({ suggestions: [...s.suggestions, suggestion] }));
  },
};

function updateMembership(id: string, change: (m: Membership) => Partial<Membership>) {
  useLocal.setState((s) => {
    const m = s.memberships[id];
    return m ? { memberships: { ...s.memberships, [id]: { ...m, ...change(m) } } } : {};
  });
}

export const ummah = localRepo;

/** Erases this phone's posts, challenges and reports (guest sign out). */
export const clearLocalUmmah = () => useLocal.setState(EMPTY);
