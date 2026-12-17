// Firestore rules tests. Run: npm run test:rules (starts the local emulator; no Firebase project needed).
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-qaalib",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const seed = (path, data) =>
  env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), path), data));
const post = (authorId, extra = {}) => ({
  authorId,
  authorName: "Amina",
  text: "Kept Fajr today",
  createdAt: serverTimestamp(),
  likes: 0,
  comments: 0,
  ...extra,
});

test("user data is private to its owner", async () => {
  await assertSucceeds(setDoc(doc(as("amina"), "users/amina/days/2026-12-17"), { done: [] }));
  await assertFails(getDoc(doc(as("bilal"), "users/amina/days/2026-12-17")));
  await assertFails(getDoc(doc(anon(), "users/amina")));
});

test("posts: own author, zero counts, no client updates", async () => {
  await assertSucceeds(setDoc(doc(as("amina"), "posts/p1"), post("amina")));
  await assertFails(setDoc(doc(as("amina"), "posts/p2"), post("bilal")));
  await assertFails(setDoc(doc(as("amina"), "posts/p3"), post("amina", { likes: 99 })));
  await assertFails(setDoc(doc(as("amina"), "posts/p4"), post("amina", { text: "" })));
  await assertFails(setDoc(doc(anon(), "posts/p5"), post("amina")));
  await assertFails(updateDoc(doc(as("amina"), "posts/p1"), { likes: 5 }));
  await assertFails(getDoc(doc(anon(), "posts/p1")));
  await assertSucceeds(getDoc(doc(as("bilal"), "posts/p1")));
});

test("posts: author or admin deletes", async () => {
  await seed("posts/p1", { ...post("amina"), createdAt: new Date() });
  await assertFails(deleteDoc(doc(as("bilal"), "posts/p1")));
  await assertSucceeds(deleteDoc(doc(as("mod", { admin: true }), "posts/p1")));
});

test("likes: only your own", async () => {
  await assertSucceeds(setDoc(doc(as("bilal"), "posts/p1/likes/bilal"), {}));
  await assertFails(setDoc(doc(as("bilal"), "posts/p1/likes/amina"), {}));
  await assertFails(deleteDoc(doc(as("amina"), "posts/p1/likes/bilal")));
});

test("comments: own author, bounded text, existing post", async () => {
  await seed("posts/p1", { ...post("amina"), createdAt: new Date() });
  const comment = (authorId, text = "MashaAllah") => ({
    authorId,
    authorName: "Bilal",
    text,
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(setDoc(doc(as("bilal"), "posts/p1/comments/c1"), comment("bilal")));
  await assertFails(setDoc(doc(as("bilal"), "posts/p1/comments/c2"), comment("amina")));
  await assertFails(
    setDoc(doc(as("bilal"), "posts/p1/comments/c3"), comment("bilal", "x".repeat(501))),
  );
  await assertFails(deleteDoc(doc(as("amina"), "posts/p1/comments/c1")));
  await assertFails(setDoc(doc(as("bilal"), "posts/gone/comments/c4"), comment("bilal")));
});

test("challenges: admin writes; members keep the restore one-way", async () => {
  await assertFails(setDoc(doc(as("amina"), "challenges/h40"), { joinedCount: 1000 }));
  await assertSucceeds(setDoc(doc(as("mod", { admin: true }), "challenges/h40"), { days: 40 }));
  const member = doc(as("amina"), "challenges/h40/members/amina");
  await assertFails(setDoc(member, { start: "2026-12-17", done: [], restoreUsed: true }));
  await assertSucceeds(setDoc(member, { start: "2026-12-17", done: [], restoreUsed: false }));
  await assertSucceeds(updateDoc(member, { done: ["2026-12-16"], restoreUsed: true }));
  await assertFails(updateDoc(member, { restoreUsed: false }));
  await assertFails(updateDoc(member, { start: "2026-12-01" }));
  // Starting again: a new start with nothing done, which also gives the restore back.
  await assertSucceeds(updateDoc(member, { start: "2027-01-20", done: [], restoreUsed: false }));
  await assertFails(getDoc(doc(as("bilal"), "challenges/h40/members/amina")));
});

test("reports and suggestions: anyone files, only admins read", async () => {
  await seed("posts/p1", { ...post("amina"), text: "Buy my mats", createdAt: new Date() });
  const report = {
    reporterId: "bilal",
    reporterName: "Bilal",
    postId: "p1",
    postText: "Buy my mats",
    createdAt: serverTimestamp(),
    status: "pending",
  };
  await assertSucceeds(setDoc(doc(as("bilal"), "reports/r1"), report));
  await assertFails(setDoc(doc(as("bilal"), "reports/r2"), { ...report, reporterId: "amina" }));
  await assertFails(getDoc(doc(as("bilal"), "reports/r1")));
  await assertSucceeds(getDoc(doc(as("mod", { admin: true }), "reports/r1")));
  await assertFails(setDoc(doc(as("bilal"), "reports/r3"), { ...report, status: "resolved" }));
  // A report must quote the post as it is.
  await assertFails(
    setDoc(doc(as("bilal"), "reports/r4"), { ...report, postText: "Something ugly" }),
  );
  await assertFails(updateDoc(doc(as("bilal"), "reports/r1"), { status: "dismissed" }));
  const mod = as("mod", { admin: true });
  await assertFails(updateDoc(doc(mod, "reports/r1"), { postText: "edited" }));
  await assertSucceeds(updateDoc(doc(mod, "reports/r1"), { status: "dismissed" }));

  const suggestion = {
    authorId: "bilal",
    title: "Kahf on Fridays",
    description: "",
    type: "quran",
    days: 30,
    createdAt: serverTimestamp(),
    status: "pending",
  };
  await assertSucceeds(setDoc(doc(as("bilal"), "suggestions/s1"), suggestion));
  await assertFails(updateDoc(doc(as("bilal"), "suggestions/s1"), { status: "approved" }));
  await assertSucceeds(updateDoc(doc(mod, "suggestions/s1"), { status: "approved" }));
  await assertFails(setDoc(doc(as("bilal"), "suggestions/s2"), { ...suggestion, days: 365 }));
  await assertFails(setDoc(doc(as("bilal"), "suggestions/s3"), { ...suggestion, type: "x" }));
});

test("Ask usage counters are server-only", async () => {
  await assertFails(getDoc(doc(as("amina"), "usage/amina")));
  await assertFails(setDoc(doc(as("amina"), "usage/amina"), { day: "2026-12-17", count: 0 }));
});

test("stats are read-only for clients", async () => {
  await assertSucceeds(getDoc(doc(as("amina"), "stats/2026-12-17")));
  await assertFails(setDoc(doc(as("amina"), "stats/2026-12-17"), { fajr: 1 }));
});
