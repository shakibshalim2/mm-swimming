-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "deepseekApiKeyEnc" TEXT;
