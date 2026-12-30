
const mongoose = require("mongoose");

const CloudinaryCleanupSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    imageUrl: {
      type: String,
      required: true,
    },

    // Cloudinary resource type
    resourceType: {
      type: String,
      enum: ["image", "raw"],
      default: "image",
    },

    // Related property, if applicable
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      default: null,
    },

    // Number of failed deletion attempts
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Last deletion error
    lastError: {
      type: String,
      default: null,
    },

    // Cleanup processing status
    status: {
      type: String,
      enum: ["pending", "manual_review", "processing"],
      default: "pending",
    },

    // Next scheduled retry
    nextAttemptAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for cleanup queries
CloudinaryCleanupSchema.index({
  status: 1,
  nextAttemptAt: 1,
});

CloudinaryCleanupSchema.index({
  propertyId: 1,
});

module.exports = mongoose.model(
  "CloudinaryCleanup",
  CloudinaryCleanupSchema,
);
