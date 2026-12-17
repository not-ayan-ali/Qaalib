import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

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
};

const GUEST_ID = "local";
const NO_COMMENTS: Comment[] = [];

type Local = { posts: Post[]; comments: Record<string, Comment[]> };
const useLocal = create<Local>()(
  persist<Local>(() => ({ posts: [], comments: {} }), {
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
 * shortcut: posts live only on this phone until Firebase exists; then add a Firestore UmmahRepo
 * (posts and comments collections, counters from Cloud Functions) and point `ummah` at it.
 */
const localRepo: UmmahRepo = {
  useFeed: () => useLocal((s) => s.posts),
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
};

export const ummah = localRepo;

/** Erases this phone's posts (guest sign out). */
export const clearLocalUmmah = () => useLocal.setState({ posts: [], comments: {} });
