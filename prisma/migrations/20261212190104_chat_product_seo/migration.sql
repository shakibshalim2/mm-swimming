-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "datasheetUrl" TEXT,
ADD COLUMN     "seoDescription" TEXT,
ADD COLUMN     "seoTitle" TEXT;

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "chatEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "chatExtraInfo" TEXT,
ADD COLUMN     "chatGreeting" TEXT,
ADD COLUMN     "chatWhatsapp" TEXT;
