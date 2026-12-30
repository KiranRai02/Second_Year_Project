const mongoose = require("mongoose");

const SellerApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
    },

    // Personal photograph
    personalPhoto: {
      imageUrl: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        required: true,
      },
      format: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
      },
    },

    // Citizenship front side
    citizenshipFront: {
      imageUrl: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        required: true,
      },
      format: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
      },
    },

    // Citizenship back side
    citizenshipBack: {
      imageUrl: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        required: true,
      },
      format: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
      },
    },

    // Agreement acceptance
    agreementAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (value) => value === true,
        message: "Seller agreement must be accepted.",
      },
    },

    agreementVersion: {
      type: String,
      required: true,
    },

    agreementAcceptedAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

const SellerModel = mongoose.model("seller", SellerApplicationSchema);

module.exports = SellerModel;
