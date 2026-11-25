-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "videoUrl" TEXT;

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "deliveryTimeInside" TEXT,
ADD COLUMN     "deliveryTimeOutside" TEXT;
