import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated, onDocumentDeleted } from "firebase-functions/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { defineSecret } from "firebase-functions/params";

import { type Answer, buildRequest, MOCK, MODEL, parseResponse, validate } from "./gemini";

initializeApp();
const db = getFirestore();

/**
 * Adds `by` to a counter field. A missing parent (its post or challenge was deleted) is fine to skip.
 * shortcut: not idempotent; a retried event would count twice. Retries are off by default; add an
 * event-id ledger if they are ever turned on.
 */
async function bump(path: string, field: string, by: 1 | -1) {
  try {
    await db.doc(path).update({ [field]: FieldValue.increment(by) });
  } catch (e) {
    if ((e as { code?: number }).code !== 5) throw e; // 5 = NOT_FOUND
  }
}

export const likeAdded = onDocumentCreated("posts/{postId}/likes/{uid}", (e) =>
  bump(`posts/${e.params.postId}`, "likes", 1),
);
export const likeRemoved = onDocumentDeleted("posts/{postId}/likes/{uid}", (e) =>
  bump(`posts/${e.params.postId}`, "likes", -1),
);

export const commentAdded = onDocumentCreated("posts/{postId}/comments/{commentId}", (e) =>
  bump(`posts/${e.params.postId}`, "comments", 1),
);
export const commentRemoved = onDocumentDeleted("posts/{postId}/comments/{commentId}", (e) =>
  bump(`posts/${e.params.postId}`, "comments", -1),
);

export const memberJoined = onDocumentCreated("challenges/{challengeId}/members/{uid}", (e) =>
  bump(`challenges/${e.params.challengeId}`, "joinedCount", 1),
);
export const memberLeft = onDocumentDeleted("challenges/{challengeId}/members/{uid}", (e) =>
  bump(`challenges/${e.params.challengeId}`, "joinedCount", -1),
);

/** A deleted post takes its likes and comments with it, so nothing is left orphaned. */
export const postDeleted = onDocumentDeleted("posts/{postId}", (e) =>
  db.recursiveDelete(db.doc(`posts/${e.params.postId}`)),
);

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const DAILY_QUESTIONS = 20;
const emulator = process.env.FUNCTIONS_EMULATOR === "true";

/**
 * Ask: the app's only way to Gemini, so the key stays on the server. Needs sign-in and App Check,
 * and allows DAILY_QUESTIONS per user per UTC day. Returns the answer text and its web sources.
 */
export const ask = onCall(
  { secrets: [GEMINI_API_KEY], enforceAppCheck: !emulator, timeoutSeconds: 60 },
  async (request): Promise<Answer> => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Sign in to ask.");
    let input;
    try {
      input = validate(request.data);
    } catch {
      throw new HttpsError("invalid-argument", "Ask a question of up to 500 characters.");
    }

    // Count before calling Gemini, in a transaction, so parallel calls cannot slip past the limit.
    const day = new Date().toISOString().slice(0, 10);
    const usage = db.doc(`usage/${uid}`);
    await db.runTransaction(async (tx) => {
      const data = (await tx.get(usage)).data();
      const count = data?.day === day ? (data.count as number) : 0;
      if (count >= DAILY_QUESTIONS)
        throw new HttpsError("resource-exhausted", "Daily limit reached. Try again tomorrow.");
      tx.set(usage, { day, count: count + 1 });
    });

    const key = GEMINI_API_KEY.value();
    if (emulator && !key) return MOCK;
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(buildRequest(input.question, input.history, input.language)),
        },
      );
      if (!response.ok) {
        console.error("Gemini error", response.status, await response.text());
        throw new HttpsError("unavailable", "Ask is busy. Try again in a moment.");
      }
      const answer = parseResponse(await response.json());
      if (!answer.text) throw new HttpsError("unavailable", "No answer came back. Try rephrasing.");
      return answer;
    } catch (e) {
      // No answer, so the question does not count against the day's limit.
      await usage.update({ count: FieldValue.increment(-1) }).catch(() => {});
      throw e instanceof HttpsError
        ? e
        : new HttpsError("unavailable", "Ask is busy. Try again in a moment.");
    }
  },
);
