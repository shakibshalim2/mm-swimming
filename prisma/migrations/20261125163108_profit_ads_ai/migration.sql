-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "unitCost" INTEGER;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "costPrice" INTEGER;

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "costPrice" INTEGER;

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "codFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 1,
ADD COLUMN     "gatewayFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "AdSpend" (
    "id" SERIAL NOT NULL,
    "day" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "metaDay" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdSpend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiReport" (
    "id" SERIAL NOT NULL,
    "day" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdSpend_metaDay_key" ON "AdSpend"("metaDay");

-- CreateIndex
CREATE INDEX "AdSpend_day_idx" ON "AdSpend"("day");

-- CreateIndex
CREATE UNIQUE INDEX "AiReport_day_kind_key" ON "AiReport"("day", "kind");
