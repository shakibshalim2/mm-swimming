-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InquiryStatus" ADD VALUE 'QUOTED';
ALTER TYPE "InquiryStatus" ADD VALUE 'WON';

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "company" TEXT,
ADD COLUMN     "quoteAmount" INTEGER,
ADD COLUMN     "quoteLink" TEXT,
ADD COLUMN     "quoteValidUntil" TIMESTAMP(3),
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'WEBSITE';

-- CreateTable
CREATE TABLE "CheckoutDraft" (
    "id" SERIAL NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL DEFAULT '',
    "items" JSONB NOT NULL,
    "total" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "note" TEXT,
    "orderNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CheckoutDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoSms" (
    "id" SERIAL NOT NULL,
    "message" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "couponCode" TEXT,
    "total" INTEGER NOT NULL DEFAULT 0,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoSms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CheckoutDraft_phone_key" ON "CheckoutDraft"("phone");

-- CreateIndex
CREATE INDEX "CheckoutDraft_status_updatedAt_idx" ON "CheckoutDraft"("status", "updatedAt");
