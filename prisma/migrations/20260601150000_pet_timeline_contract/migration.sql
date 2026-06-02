ALTER TYPE "PetTimelineEventType" ADD VALUE IF NOT EXISTS 'RETENTION';
ALTER TYPE "PetTimelineEventType" ADD VALUE IF NOT EXISTS 'OTHER';

ALTER TABLE "PetTimelineEvent"
ADD COLUMN "customerId" TEXT,
ADD COLUMN "appointmentId" TEXT,
ADD COLUMN "createdByUserId" TEXT;

UPDATE "PetTimelineEvent" pte
SET "customerId" = p."customerId"
FROM "Pet" p
WHERE pte."petId" = p."id"
AND pte."customerId" IS NULL;

CREATE INDEX "PetTimelineEvent_businessId_appointmentId_idx" ON "PetTimelineEvent"("businessId", "appointmentId");

ALTER TABLE "PetTimelineEvent"
ADD CONSTRAINT "PetTimelineEvent_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PetTimelineEvent"
ADD CONSTRAINT "PetTimelineEvent_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PetTimelineEvent"
ADD CONSTRAINT "PetTimelineEvent_createdByUserId_fkey"
FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
