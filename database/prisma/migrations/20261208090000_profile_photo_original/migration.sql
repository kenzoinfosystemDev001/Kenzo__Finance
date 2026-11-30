-- Keep the uploaded original of each profile photo in document storage.
-- The 512x512 WEBP copy stays in user_profile_photos.data; these columns point
-- at the original (Document storage key), so existing rows remain valid as NULL.

-- AlterTable
ALTER TABLE "user_profile_photos"
    ADD COLUMN "originalStorageKey" VARCHAR(255),
    ADD COLUMN "originalFilename" VARCHAR(255),
    ADD COLUMN "originalMimeType" VARCHAR(120),
    ADD COLUMN "originalSizeBytes" INTEGER;
