const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
    },

    originalText: {
      type: String,
      required: true,
    },

    summary: {
      type: String,
      required: true,
    },

    // ✅ track where this note came from
    sourceType: {
      type: String,
      default: "text", // text | pdf | video
    },

    sourceMeta: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Note", noteSchema);
