
const cron = require("node-cron");
const Property = require("../models/Property");
const CloudinaryCleanup = require("../models/CloudinaryCleanup");
const { deleteFromCloudinary } = require("../utils/cloudinaryUpload");

let isRunning = false;

// Determine the correct Cloudinary resource type
const getResourceType = (publicId) => {
  const rawFolders = [
    "PrimeEstate/lalpurja/",
    "PrimeEstate/seller-verification/",
  ];

  return rawFolders.some((folder) => publicId?.startsWith(folder))
    ? "raw"
    : "image";
};

// Check whether another property still uses this asset
const isAssetUsedByAnotherProperty = async (publicId, propertyId) => {
  const query = {
    $or: [
      { "images.publicId": publicId },
      { "lalpurja.publicId": publicId },
    ],
  };

  // Ignore the property that originally queued this cleanup.
  // Its assets may legitimately be deleted during permanent deletion.
  if (propertyId) {
    query._id = { $ne: propertyId };
  }

  return Boolean(await Property.exists(query));
};

const startCloudinaryCleanupCron = () => {
  cron.schedule("* * * * *", async () => {
    if (isRunning) return;

    isRunning = true;

    try {
      console.log("Starting Cloudinary cleanup...");

      // STEP 1: Migrate legacy property cleanup assets
      const propertiesWithLegacyImages = await Property.find({
        "cleanupImages.0": { $exists: true },
        deletionState: { $nin: ["updating", "deleting"] },
      });

      for (const property of propertiesWithLegacyImages) {
        const migratedIds = [];

        for (const asset of property.cleanupImages) {
          try {
            await CloudinaryCleanup.updateOne(
              { publicId: asset.publicId },
              {
                $setOnInsert: {
                  publicId: asset.publicId,
                  imageUrl: asset.imageUrl,
                  resourceType: getResourceType(asset.publicId),
                },
                $set: {
                  propertyId: property._id,
                },
              },
              { upsert: true },
            );

            migratedIds.push(asset.publicId);
          } catch (error) {
            console.error(
              `Failed to migrate cleanup asset ${asset.publicId}:`,
              error.message,
            );
          }
        }

        // Remove only successfully migrated assets
        if (migratedIds.length > 0) {
          await Property.updateOne(
            {
              _id: property._id,
              deletionState: { $nin: ["updating", "deleting"] },
              cleanupImages: {
                $elemMatch: {
                  publicId: { $in: migratedIds },
                },
              },
            },
            {
              $pull: {
                cleanupImages: {
                  publicId: { $in: migratedIds },
                },
              },
            },
          );
        }
      }

      // STEP 2: Correct legacy Lalpurja cleanup records
      const legacyLalpurjaResult = await CloudinaryCleanup.updateMany(
        {
          publicId: /^PrimeEstate\/lalpurja\//,
          resourceType: { $ne: "raw" },
        },
        {
          $set: {
            resourceType: "raw",
          },
        },
      );

      if (legacyLalpurjaResult.modifiedCount > 0) {
        console.log(
          `Corrected ${legacyLalpurjaResult.modifiedCount} Lalpurja cleanup records.`,
        );
      }

      // STEP 2B: Correct legacy seller verification cleanup records
      const legacyVerificationResult = await CloudinaryCleanup.updateMany(
        {
          publicId: /^PrimeEstate\/seller-verification\//,
          resourceType: { $ne: "raw" },
        },
        {
          $set: {
            resourceType: "raw",
          },
        },
      );

      if (legacyVerificationResult.modifiedCount > 0) {
        console.log(
          `Corrected ${legacyVerificationResult.modifiedCount} seller verification cleanup records.`,
        );
      }

      // STEP 3: Recover stale processing records
      const staleProcessingTime = new Date(
        Date.now() - 15 * 60 * 1000,
      );

      const recoveryResult = await CloudinaryCleanup.updateMany(
        {
          status: "processing",
          updatedAt: { $lte: staleProcessingTime },
        },
        {
          $set: {
            status: "pending",
            nextAttemptAt: new Date(),
            lastError:
              "Recovered stale processing record after server interruption.",
          },
        },
      );

      if (recoveryResult.modifiedCount > 0) {
        console.log(
          `Recovered ${recoveryResult.modifiedCount} stale Cloudinary cleanup records.`,
        );
      }

      // STEP 4: Find cleanup records ready for retry
      const cleanupRecords = await CloudinaryCleanup.find({
        status: "pending",
        nextAttemptAt: { $lte: new Date() },
      });

      for (const record of cleanupRecords) {
        // Claim the record before processing
        const claimedRecord = await CloudinaryCleanup.findOneAndUpdate(
          {
            _id: record._id,
            status: "pending",
            nextAttemptAt: { $lte: new Date() },
          },
          {
            $set: {
              status: "processing",
            },
          },
          {
            returnDocument: "after",
          },
        );

        if (!claimedRecord) continue;

        try {
          // Determine the correct Cloudinary resource type
          const resourceType =
            claimedRecord.resourceType ||
            getResourceType(claimedRecord.publicId);

          // STEP 4A: Protect assets still used by another property
          const assetStillInUse = await isAssetUsedByAnotherProperty(
            claimedRecord.publicId,
            claimedRecord.propertyId,
          );

          if (assetStillInUse) {
            await CloudinaryCleanup.deleteOne({
              _id: claimedRecord._id,
              status: "processing",
            });

            console.warn(
              `Skipped Cloudinary deletion because another property still uses: ${claimedRecord.publicId}`,
            );

            continue;
          }

          // STEP 4B: Delete the Cloudinary asset
          await deleteFromCloudinary(
            claimedRecord.publicId,
            resourceType,
          );

          await CloudinaryCleanup.deleteOne({
            _id: claimedRecord._id,
            status: "processing",
          });

          console.log(
            `Successfully cleaned up Cloudinary ${resourceType}: ${claimedRecord.publicId}`,
          );
        } catch (error) {
          const attempts = (claimedRecord.attempts || 0) + 1;

          if (attempts >= 10) {
            await CloudinaryCleanup.updateOne(
              {
                _id: claimedRecord._id,
                status: "processing",
              },
              {
                $set: {
                  attempts,
                  lastError: error.message,
                  status: "manual_review",
                },
              },
            );

            console.error(
              `Cloudinary cleanup reached 10 failed attempts. Manual review required for ${claimedRecord.publicId}.`,
            );
          } else {
            const retryDelay = Math.min(
              2 ** (attempts - 1),
              60,
            );

            await CloudinaryCleanup.updateOne(
              {
                _id: claimedRecord._id,
                status: "processing",
              },
              {
                $set: {
                  attempts,
                  lastError: error.message,
                  status: "pending",
                  nextAttemptAt: new Date(
                    Date.now() + retryDelay * 60 * 1000,
                  ),
                },
              },
            );

            console.error(
              `Cloudinary cleanup failed for ${claimedRecord.publicId}. Retry scheduled in ${retryDelay} minutes.`,
            );
          }
        }
      }

      // STEP 5: Find properties waiting for deletion
      const propertiesPendingDeletion = await Property.find({
        deletionPending: true,
        $or: [
          { deletionState: "cleanup_pending" },
          { deletionState: { $exists: false } },
        ],
      });

      for (const property of propertiesPendingDeletion) {
        // Never delete a property with remaining legacy cleanup assets
        if (property.cleanupImages?.length > 0) {
          continue;
        }

        // Check whether any cleanup records still exist
        const remainingCleanup = await CloudinaryCleanup.exists({
          propertyId: property._id,
        });

        // Includes pending and manual_review records
        if (remainingCleanup) {
          continue;
        }

        // STEP 6: Permanently delete the property
        const deletionResult = await Property.deleteOne({
          _id: property._id,
          deletionPending: true,
          $and: [
            {
              $or: [
                { cleanupImages: { $exists: false } },
                { cleanupImages: { $size: 0 } },
              ],
            },
            {
              $or: [
                { deletionState: "cleanup_pending" },
                { deletionState: { $exists: false } },
              ],
            },
          ],
        });

        if (deletionResult.deletedCount === 1) {
          console.log(
            `Property ${property._id} permanently deleted after asset cleanup.`,
          );
        } else {
          console.log(
            `Property ${property._id} was not deleted because its conditions no longer matched.`,
          );
        }
      }

      console.log("Cloudinary cleanup completed.");
    } catch (error) {
      console.error("Cloudinary cleanup cron error:", error);
    } finally {
      isRunning = false;
    }
  });

  console.log("Cloudinary cleanup cron started.");
};

module.exports = startCloudinaryCleanupCron;
