-- CreateEnum
CREATE TYPE "ComplaintType" AS ENUM ('reclamo', 'queja');

-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "type" "ComplaintType" NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "secondLastName" TEXT,
    "documentType" TEXT NOT NULL,
    "documentNumber" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "addressReference" TEXT,
    "responseChannel" TEXT NOT NULL,
    "isMinor" BOOLEAN NOT NULL DEFAULT false,
    "guardianName" TEXT,
    "purchaseChannel" TEXT NOT NULL,
    "orderNumber" TEXT,
    "claimedAmount" DECIMAL(10,2) NOT NULL,
    "productDetail" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "subReason" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "consumerRequest" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "response" TEXT,
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Complaint_number_key" ON "Complaint"("number");

-- CreateIndex
CREATE INDEX "Complaint_answeredAt_dueAt_idx" ON "Complaint"("answeredAt", "dueAt");

