
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");
const crypto = require("crypto");
const path = require("path");

// Allowed document formats
const ALLOWED_DOCUMENT_FORMATS = ["jpg", "jpeg", "png", "webp", "pdf"];

// Generate a safe, unique Cloudinary public ID for documents
const generateDocumentPublicId = (originalName, fallbackName) => {
  const extension = path
    .extname(originalName || "")
    .replace(".", "")
    .toLowerCase();

  if (!ALLOWED_DOCUMENT_FORMATS.includes(extension)) {
    throw new Error("Unsupported document file format");
  }

  const originalBaseName = path.parse(originalName || "").name;

  const safeBaseName =
    originalBaseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) ||
    fallbackName;

  return `${safeBaseName}-${crypto.randomUUID()}.${extension}`;
};

// Upload property images
const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      return reject(new Error("Invalid image buffer"));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "PrimeEstate/properties",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result || !result.secure_url || !result.public_id) {
          return reject(new Error("Cloudinary upload failed"));
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    const readableStream = Readable.from([fileBuffer]);

    readableStream.on("error", (error) => {
      uploadStream.destroy(error);
      reject(error);
    });

    uploadStream.on("error", reject);
    readableStream.pipe(uploadStream);
  });
};

// Upload user profile images
const uploadProfileImageToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      return reject(new Error("Invalid profile image buffer"));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "PrimeEstate/profiles",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result || !result.secure_url || !result.public_id) {
          return reject(new Error("Profile image upload failed"));
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    const readableStream = Readable.from([fileBuffer]);

    readableStream.on("error", (error) => {
      uploadStream.destroy(error);
      reject(error);
    });

    uploadStream.on("error", reject);
    readableStream.pipe(uploadStream);
  });
};

// Upload Lalpurja documents
const uploadDocumentToCloudinary = (fileBuffer, originalName) => {
  return new Promise((resolve, reject) => {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      return reject(new Error("Invalid document buffer"));
    }

    let publicId;

    try {
      publicId = generateDocumentPublicId(originalName, "lalpurja");
    } catch (error) {
      return reject(error);
    }

    const extension = path
      .extname(originalName || "")
      .replace(".", "")
      .toLowerCase();

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "PrimeEstate/lalpurja",
        public_id: publicId,
        resource_type: "raw",
        type: "private",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result || !result.public_id || !result.secure_url) {
          return reject(new Error("Document upload failed"));
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
          format: extension,
        });
      },
    );

    const readableStream = Readable.from([fileBuffer]);

    readableStream.on("error", (error) => {
      uploadStream.destroy(error);
      reject(error);
    });

    uploadStream.on("error", reject);
    readableStream.pipe(uploadStream);
  });
};

// Upload private seller verification documents
const uploadSellerVerificationToCloudinary = (
  fileBuffer,
  originalName,
) => {
  return new Promise((resolve, reject) => {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      return reject(new Error("Invalid verification document buffer"));
    }

    let publicId;

    try {
      publicId = generateDocumentPublicId(originalName, "verification");
    } catch (error) {
      return reject(error);
    }

    const extension = path
      .extname(originalName || "")
      .replace(".", "")
      .toLowerCase();

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "PrimeEstate/seller-verification",
        public_id: publicId,
        resource_type: "raw",
        type: "private",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result || !result.public_id || !result.secure_url) {
          return reject(
            new Error("Seller verification document upload failed"),
          );
        }

        const format = (result.format || extension).toLowerCase();

        if (!ALLOWED_DOCUMENT_FORMATS.includes(format)) {
          return reject(
            new Error("Unsupported verification document format"),
          );
        }

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
          format,
        });
      },
    );

    const readableStream = Readable.from([fileBuffer]);

    readableStream.on("error", (error) => {
      uploadStream.destroy(error);
      reject(error);
    });

    uploadStream.on("error", reject);
    readableStream.pipe(uploadStream);
  });
};

// Generate a temporary signed URL for private documents
const generatePrivateDocumentUrl = (publicId) => {
  if (!publicId || typeof publicId !== "string") {
    throw new Error("Invalid document public ID");
  }

  const extension = path.extname(publicId).replace(".", "").toLowerCase();

  if (!ALLOWED_DOCUMENT_FORMATS.includes(extension)) {
    throw new Error("Unsupported document format");
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 300;

  return cloudinary.utils.private_download_url(publicId, extension, {
    resource_type: "raw",
    type: "private",
    expires_at: expiresAt,
  });
};

// Delete Cloudinary assets
const deleteFromCloudinary = async (publicId, resourceType = "image") => {
  if (!publicId || typeof publicId !== "string") {
    throw new Error("Cloudinary publicId is missing or invalid");
  }

  if (!["image", "raw"].includes(resourceType)) {
    throw new Error(`Unsupported Cloudinary resource type: ${resourceType}`);
  }

  if (
    process.env.SIMULATE_CLOUDINARY_DELETE_FAILURE === "true" &&
    publicId === "PrimeEstate/properties/jlhyc5bzphde9ogh4w1u"
  ) {
    throw new Error("Simulated Cloudinary deletion failure");
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: resourceType === "raw" ? "private" : "upload",
    });

    if (result.result === "ok" || result.result === "not found") {
      return {
        success: true,
        message:
          result.result === "ok"
            ? "Cloudinary asset deleted successfully"
            : "Asset was already deleted or not found",
      };
    }

    throw new Error(`Cloudinary deletion failed: ${result.result}`);
  } catch (error) {
    console.error(
      `Cloudinary ${resourceType} deletion error:`,
      error.message,
    );

    throw error;
  }
};

module.exports = {
  uploadToCloudinary,
  uploadProfileImageToCloudinary,
  uploadDocumentToCloudinary,
  uploadSellerVerificationToCloudinary,
  deleteFromCloudinary,
  generatePrivateDocumentUrl,
};
