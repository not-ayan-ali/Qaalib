import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated, onDocumentDeleted } from "firebase-functions/firestore";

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
