-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'RETURNED';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "consignmentId" TEXT,
ADD COLUMN     "courier" TEXT,
ADD COLUMN     "courierError" TEXT,
ADD COLUMN     "courierStatus" TEXT,
ADD COLUMN     "sentToCourierAt" TIMESTAMP(3),
ADD COLUMN     "trackingCode" TEXT;

-- CreateIndex
CREATE INDEX "Order_courier_idx" ON "Order"("courier");
