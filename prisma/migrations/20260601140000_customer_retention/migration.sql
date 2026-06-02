CREATE TYPE "CustomerRetentionStatus" AS ENUM ('ACTIVE', 'ATTENTION', 'INACTIVE', 'LOST');
CREATE TYPE "ReturnCampaignLogStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED', 'RESPONDED', 'SCHEDULED');

CREATE TABLE "CustomerRetention" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "lastVisitAt" TIMESTAMP(3),
    "daysInactive" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "status" "CustomerRetentionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerRetention_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReturnCampaignLog" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "retentionId" TEXT,
    "status" "ReturnCampaignLogStatus" NOT NULL DEFAULT 'QUEUED',
    "message" TEXT NOT NULL,
    "externalId" TEXT,
    "sentAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdBy" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnCampaignLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomerRetention_businessId_customerId_petId_key" ON "CustomerRetention"("businessId", "customerId", "petId");
CREATE INDEX "CustomerRetention_businessId_status_daysInactive_idx" ON "CustomerRetention"("businessId", "status", "daysInactive");
CREATE INDEX "ReturnCampaignLog_businessId_status_createdAt_idx" ON "ReturnCampaignLog"("businessId", "status", "createdAt");
CREATE INDEX "ReturnCampaignLog_businessId_customerId_petId_idx" ON "ReturnCampaignLog"("businessId", "customerId", "petId");

ALTER TABLE "CustomerRetention"
ADD CONSTRAINT "CustomerRetention_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomerRetention"
ADD CONSTRAINT "CustomerRetention_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomerRetention"
ADD CONSTRAINT "CustomerRetention_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnCampaignLog"
ADD CONSTRAINT "ReturnCampaignLog_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnCampaignLog"
ADD CONSTRAINT "ReturnCampaignLog_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnCampaignLog"
ADD CONSTRAINT "ReturnCampaignLog_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnCampaignLog"
ADD CONSTRAINT "ReturnCampaignLog_retentionId_fkey"
FOREIGN KEY ("retentionId") REFERENCES "CustomerRetention"("id") ON DELETE SET NULL ON UPDATE CASCADE;
