// Admin-only — the main site never looks this up, it only ever renders the
// package name/mock count already denormalized onto a student's User doc at
// assignment time. Names copied verbatim from project101's Courses.js
// PROGRAMS[].title so this list and the marketing copy can't drift apart.
export const PACKAGES = [
  { id: "master-blueprint", name: "The Master Blueprint", defaultMocks: 10 },
  { id: "structural-audit", name: "The Structural Audit Pack", defaultMocks: 10 },
  { id: "strategy-retainer", name: "The Strategy Retainer", defaultMocks: 0 },
  { id: "mock-schematics", name: "The 10-Mock Schematics", defaultMocks: 10 },
  { id: "tactical-expansion", name: "The Tactical Expansion", defaultMocks: 5 },
];
