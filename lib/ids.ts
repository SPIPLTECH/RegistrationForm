import crypto from "crypto";
const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
/** MUST match backend/app/core.py participant_id_for(): same person => same ID in both systems. */
export const participantIdFor = (name: string, center: string) =>
  "P-" + crypto.createHash("sha256").update(`${norm(name)}|${center.trim().toUpperCase()}`).digest("hex").slice(0, 10).toUpperCase();
