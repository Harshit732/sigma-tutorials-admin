import mongoose from "mongoose";

// Mirrors the schema in the main student-facing app (sigma-tutorials) — both
// apps read/write the same MongoDB "project101" database and "users"
// collection, so the shape must stay in sync between the two repos.
const UserSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    // Not required: Google accounts with a single custom display name (e.g.
    // a business account) don't have a separate family_name claim, so this
    // can legitimately arrive blank from Google sign-up on the main site.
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
    // Optional, not required: Google-only accounts (see project101's
    // register-google flow) have no password. This drifted from the main
    // repo's schema until now — keep it in sync going forward.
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
    mocks: {
      type: [
        {
          number: { type: Number, required: true },
          status: { type: String, enum: ["pending", "uploaded", "analyzed"], default: "pending" },
          omrImage: { type: String, default: "" },
          uploadedAt: { type: Date, default: null },
          analyzedAt: { type: Date, default: null },
          answers: {
            type: [
              {
                q: { type: Number, required: true },
                right: { type: Boolean, default: false },
                code: { type: String, enum: ["V", "B", "K", "E", "F", "S", "T", ""], default: "" },
                _id: false,
              },
            ],
            default: [],
          },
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
