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
export type ReviewStatus = "pending" | "resolved" | "dismissed";
export type Report = {
  id: string;
  reporterId: string;
  reporterName: string;
  postId: string;
  /** Copied when reported, so the queue still shows it after the post is deleted. */
  postText: string;
  createdAt: number;
  status: ReviewStatus;
};
export type SuggestionItem = Suggestion & {
  id: string;
  authorId: string;
  createdAt: number;
  status: "pending" | "approved" | "rejected";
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
  deletePost: (postId: string) => Promise<void>;
  /** Sends the post to the moderation queue. */
  reportPost: (postId: string) => Promise<void>;
  useChallenges: () => Challenge[];
  useChallenge: (id: string) => Challenge | undefined;
  useMembership: (challengeId: string) => Membership | undefined;
  /** Starts the challenge from `today`, or starts it again, dropping earlier progress. */
  join: (challengeId: string, today: string) => Promise<void>;
  /** Marks a day done, or undoes it. */
  toggleDay: (challengeId: string, day: string) => Promise<void>;
  /** Marks a missed day done with the one-time restore. */
  restoreDay: (challengeId: string, day: string) => Promise<void>;
  suggestChallenge: (suggestion: Suggestion) => Promise<void>;
  /** Whether the user may moderate (the `admin` claim on their account). */
  useIsAdmin: () => boolean;
  /** Newest first. Admins only. */
  useReports: () => Report[];
  /** Newest first. Admins only. */
  useSuggestions: () => SuggestionItem[];
  /** Dismiss keeps the post; delete removes it and resolves the report. */
  resolveReport: (reportId: string, action: "dismiss" | "delete") => Promise<void>;
  /** Approving publishes it as a challenge everyone can join. */
  reviewSuggestion: (suggestionId: string, approve: boolean) => Promise<void>;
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
  reports: Report[];
  suggestions: SuggestionItem[];
  /** Suggestions approved on this phone. */
  challenges: Challenge[];
};
const EMPTY: Local = {
  posts: [],
  comments: {},
  memberships: {},
  reports: [],
  suggestions: [],
  challenges: [],
};
const useLocal = create<Local>()(
  persist<Local>(() => EMPTY, {
    name: "qaalib-ummah",
    storage: createJSONStorage(() => syncStorage),
    // Version 1 turned reports and suggestions into records; earlier test data is dropped.
    version: 1,
    migrate: (s) => ({ ...EMPTY, ...(s as Local), reports: [], suggestions: [], challenges: [] }),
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
  useFeed: () =>
    useLocal(
      useShallow((s) =>
        s.posts.filter(
          (p) => !s.reports.some((r) => r.postId === p.id && r.reporterId === GUEST_ID),
        ),
      ),
    ),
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
    useLocal.setState((s) => {
      const post = s.posts.find((p) => p.id === postId);
      if (!post) return {};
      const report: Report = {
        id: `report-${Date.now()}`,
        reporterId: GUEST_ID,
        reporterName: author().authorName,
        postId,
        postText: post.text,
        createdAt: Date.now(),
        status: "pending",
      };
      return { reports: [report, ...s.reports] };
    });
  },
  useChallenges: () => useLocal(useShallow((s) => [...BUILT_IN, ...s.challenges])),
  useChallenge: (id) =>
    useLocal((s) => BUILT_IN.find((c) => c.id === id) ?? s.challenges.find((c) => c.id === id)),
  useMembership: (challengeId) => useLocal((s) => s.memberships[challengeId]),
  join: async (challengeId, today) => {
    useLocal.setState((s) => ({
      memberships: {
        ...s.memberships,
        [challengeId]: { start: today, done: [], restoreUsed: false },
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
    const item: SuggestionItem = {
      ...suggestion,
      id: `suggestion-${Date.now()}`,
      authorId: GUEST_ID,
      createdAt: Date.now(),
      status: "pending",
    };
    useLocal.setState((s) => ({ suggestions: [item, ...s.suggestions] }));
  },
  // shortcut: with no accounts yet, development builds act as admin so Moderation can be tried; read
  // the `admin` claim from the Firebase ID token once sign-in exists.
  useIsAdmin: () => __DEV__,
  useReports: () => useLocal((s) => s.reports),
  useSuggestions: () => useLocal((s) => s.suggestions),
  resolveReport: async (reportId, action) => {
    const report = useLocal.getState().reports.find((r) => r.id === reportId);
    if (!report) return;
    if (action === "delete") await localRepo.deletePost(report.postId);
    // Deleting a post settles every report about it.
    useLocal.setState((s) => ({
      reports: s.reports.map((r) =>
        r.id === reportId
          ? { ...r, status: action === "delete" ? "resolved" : "dismissed" }
          : action === "delete" && r.postId === report.postId
            ? { ...r, status: "resolved" }
            : r,
      ),
    }));
  },
  reviewSuggestion: async (suggestionId, approve) => {
    useLocal.setState((s) => {
      const item = s.suggestions.find((x) => x.id === suggestionId);
      if (!item || item.status !== "pending") return {};
      const { type, days, title, description } = item;
      return {
        suggestions: s.suggestions.map((x) =>
          x.id === suggestionId ? { ...x, status: approve ? "approved" : "rejected" } : x,
        ),
        challenges: approve
          ? [...s.challenges, { id: item.id, type, days, title, description, joined: null }]
          : s.challenges,
      };
    });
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
