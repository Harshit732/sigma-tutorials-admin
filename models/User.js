import mongoose from "mongoose";
import { MOCK_STATUSES, MOCK_DURATION_MINUTES } from "@/lib/mockConfig";

const UserSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    // Not required: Google accounts with a single custom display name (e.g.
    // a business account) don't have a separate family_name claim, so this
    // can legitimately arrive blank from Google sign-up.
    lastName: { type: String, default: "", trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    passwordHash: { type: String, default: "" },
    googleId: { type: String, default: "" },
    approved: { type: Boolean, default: false },
    profilePicture: { type: String, default: "" },
    feedback: { type: String, default: "" },
    package: {
      packageId: { type: String, default: "" },
      name: { type: String, default: "" },
      totalMocks: { type: Number, default: 0 },
      assignedAt: { type: Date, default: null },
    },
    // Note: any route that queries with .lean() will skip these defaults
    // entirely (lean bypasses Mongoose document hydration) — none do today.
    mocks: {
      type: [
        {
          number: { type: Number, required: true },
          status: { type: String, enum: MOCK_STATUSES, default: "pending" },

          // --- Sealed booklet and timing -------------------------------
          // Printed on the physical booklet as a QR payload and set by the
          // admin when the box ships. Empty means the mock cannot be started
          // yet, which is deliberate: no seal, no timer.
          sealCode: { type: String, default: "" },
          startedAt: { type: Date, default: null },
          durationMinutes: { type: Number, default: MOCK_DURATION_MINUTES },
          submittedAt: { type: Date, default: null },
          // Recorded when the countdown hit zero rather than the student
          // finishing early — the mentor reads these differently.
          timedOut: { type: Boolean, default: false },

          // --- Answer key (admin) --------------------------------------
          answerKey: {
            type: [
              {
                q: { type: Number, required: true },
                correct: { type: String, enum: ["A", "B", "C", "D"], required: true },
                _id: false,
              },
            ],
            default: [],
          },

          // --- Student submission --------------------------------------
          omrImage: { type: String, default: "" },
          uploadedAt: { type: Date, default: null },
          analyzedAt: { type: Date, default: null },

          answers: {
            type: [
              {
                q: { type: Number, required: true },
                // What the student actually bubbled. Empty string means the
                // question was left blank on the sheet.
                marked: { type: String, enum: ["A", "B", "C", "D", ""], default: "" },
                // Derived by comparing `marked` against the answer key, never
                // self-reported, so a student cannot mark their own paper.
                right: { type: Boolean, default: false },
                code: { type: String, enum: ["V", "B", "K", "E", "F", "S", "T", ""], default: "" },
                // True when the scan was confident; false when the student had
                // to correct it by hand during review. Kept so a mentor can see
                // how much of a sheet the reader actually managed.
                autoRead: { type: Boolean, default: false },
                _id: false,
              },
            ],
            default: [],
          },

          // Once analysed the mock is closed: no re-upload, no re-scan, no
          // re-answering. The diagnostic is the permanent record.
          locked: { type: Boolean, default: false },

          mentorAlert: {
            triggered: { type: Boolean, default: false },
            reason: { type: String, default: "" },
          },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
