const UserModel = require("../models/User");
const CloudinaryCleanup = require("../models/CloudinaryCleanup");
const bcrypt = require("bcryptjs");

const {
  uploadProfileImageToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");

// Helper: Return safe user profile data
const getSafeProfile = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  profileImage: user.profileImage,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// GET USER PROFILE
const getProfile = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully",
      success: true,
      profile: getSafeProfile(user),
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
};

// UPDATE USER PROFILE

// UPDATE USER PROFILE
const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    // Prevent email changes through direct API requests
    if (Object.prototype.hasOwnProperty.call(req.body, "email")) {
      return res.status(403).json({
        message: "Email address cannot be changed",
        success: false,
      });
    }

    if (name === undefined && phone === undefined) {
      return res.status(400).json({
        message: "No profile information provided",
        success: false,
      });
    }

    const updates = {};

    // Validate name
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 3 ||
        name.trim().length > 100
      ) {
        return res.status(400).json({
          message: "Name must be between 3 and 100 characters",
          success: false,
        });
      }

      updates.name = name.trim();
    }

    // Validate phone
    if (phone !== undefined) {
      if (
        typeof phone !== "string" ||
        (phone.trim() !== "" && !/^[0-9+\-\s()]{7,20}$/.test(phone.trim()))
      ) {
        return res.status(400).json({
          message: "Please provide a valid phone number",
          success: false,
        });
      }

      updates.phone = phone.trim();
    }

    const user = await UserModel.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      success: true,
      profile: getSafeProfile(user),
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
};

// CHANGE PASSWORD
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
        success: false,
      });
    }

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword.length > 100
    ) {
      return res.status(400).json({
        message: "New password must be between 8 and 100 characters",
        success: false,
      });
    }

    const user = await UserModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isPasswordCorrect) {
      return res.status(400).json({
        message: "Current password is incorrect",
        success: false,
      });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);

    if (isSamePassword) {
      return res.status(400).json({
        message: "New password must be different from current password",
        success: false,
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    // Invalidate password reset tokens
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    return res.status(200).json({
      message: "Password changed successfully. Please log in again.",
      success: true,
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
};

// QUEUE OLD PROFILE IMAGE FOR CLEANUP
const queueOldProfileImageCleanup = async (publicId, imageUrl) => {
  if (!publicId || !imageUrl) return;

  try {
    await CloudinaryCleanup.updateOne(
      { publicId },
      {
        $setOnInsert: {
          publicId,
          imageUrl,
          propertyId: null,
          attempts: 0,
          status: "pending",
          nextAttemptAt: new Date(),
        },
      },
      { upsert: true },
    );
  } catch (error) {
    console.error("Failed to queue old profile image:", error.message);
  }
};

// UPLOAD / REPLACE PROFILE PHOTO
const uploadProfilePhoto = async (req, res) => {
  let uploadedImage = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a profile image",
        success: false,
      });
    }

    const user = await UserModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    uploadedImage = await uploadProfileImageToCloudinary(req.file.buffer);

    const oldImage = {
      publicId: user.profileImagePublicId,
      imageUrl: user.profileImage,
    };

    user.profileImage = uploadedImage.imageUrl;
    user.profileImagePublicId = uploadedImage.publicId;

    await user.save();

    // Delete old image only after successful database update
    if (oldImage.publicId) {
      try {
        await deleteFromCloudinary(oldImage.publicId);
      } catch (error) {
        await queueOldProfileImageCleanup(oldImage.publicId, oldImage.imageUrl);
      }
    }

    return res.status(200).json({
      message: "Profile photo updated successfully",
      success: true,
      profile: getSafeProfile(user),
    });
  } catch (error) {
    console.error("Upload profile photo error:", error);

    // If upload succeeded but database update failed,
    // attempt to clean up the newly uploaded image
    if (uploadedImage?.publicId) {
      try {
        await deleteFromCloudinary(uploadedImage.publicId);
      } catch (cleanupError) {
        await queueOldProfileImageCleanup(
          uploadedImage.publicId,
          uploadedImage.imageUrl,
        );
      }
    }

    return res.status(500).json({
      message: "Profile photo upload failed",
      success: false,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfilePhoto,
};
