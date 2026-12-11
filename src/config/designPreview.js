/**
 * Design preview mode — TEMPORARY.
 *
 * Lets someone open the app without signing in, so the UI can be shared with a
 * design reviewer. It skips the login screen with a stand-in administrator so
 * every tab is visible. It does NOT open up any data: there is no real Firebase
 * session, so Firestore rules and the /api endpoints still refuse every read and
 * write. Screens show their empty or loading states, never production data.
 *
 * On only when VITE_DESIGN_PREVIEW is the string "true", and never in a Vercel
 * production build (VITE_VERCEL_ENV, exposed automatically by Vercel). Set the
 * variable for a single preview branch only, and delete it when the review ends.
 */
export const DESIGN_PREVIEW =
  import.meta.env.VITE_DESIGN_PREVIEW === "true" &&
  import.meta.env.VITE_VERCEL_ENV !== "production";

export const PREVIEW_ROLE = "administrator";

export const PREVIEW_USER = Object.freeze({
  uid: "design-preview",
  email: "design.preview@example.com",
  displayName: "Design Preview",
});
