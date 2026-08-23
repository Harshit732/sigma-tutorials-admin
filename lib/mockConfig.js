// Shared between the student site and the admin console. Keep both copies
// identical, the same way lib/errorCodes.js is mirrored.

export const MOCK_DURATION_MINUTES = 180; // 3 hours, matching the real exam

/** Bubble options on the physical OMR sheet, in column order. */
export const OPTIONS = ["A", "B", "C", "D"];

/**
 * pending      - booklet not opened; the seal is still intact
 * in_progress  - seal scanned, timer running
 * uploaded     - OMR photographed and scored against the answer key
 * analyzed     - error codes assigned to the wrong questions; mock is locked
 */
export const MOCK_STATUSES = ["pending", "in_progress", "uploaded", "analyzed"];

export const STATUS_LABEL = {
  pending: "Sealed",
  in_progress: "In progress",
  uploaded: "Awaiting analysis",
  analyzed: "Analyzed",
};

/**
 * Seal codes are printed on the booklet as a QR payload. Scoping them to the
 * mock number means a student who scans mock 4's seal while opening mock 3
 * gets told which booklet they actually picked up, instead of a generic error.
 */
export function parseSealCode(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  // Accepted payload: CLAT-M<number>-<token>, e.g. CLAT-M3-7F2A9C
  const m = trimmed.match(/^CLAT-M(\d{1,3})-([A-Z0-9]{4,16})$/);
  if (!m) return null;
  return { mockNumber: Number(m[1]), token: m[2], raw: trimmed };
}

export function buildSealCode(mockNumber, token) {
  return `CLAT-M${mockNumber}-${String(token).trim().toUpperCase()}`;
}

/** Milliseconds left on a running mock, floored at zero. */
export function remainingMs(startedAt, durationMinutes = MOCK_DURATION_MINUTES) {
  if (!startedAt) return 0;
  const end = new Date(startedAt).getTime() + durationMinutes * 60_000;
  return Math.max(0, end - Date.now());
}

export function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}
