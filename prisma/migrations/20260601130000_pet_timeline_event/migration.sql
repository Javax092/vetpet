CREATE TYPE "PetTimelineEventType" AS ENUM (
  'CONSULTATION',
  'VACCINE',
  'BATH',
  'GROOMING',
  'EXAM',
  'SURGERY',
  'RETURN',
  'WHATSAPP_MESSAGE',
  'OBSERVATION',
  'PHOTO_UPLOAD'
);

CREATE TABLE "PetTimelineEvent" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "type" "PetTimelineEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PetTimelineEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PetTimelineEvent_businessId_petId_eventDate_idx" ON "PetTimelineEvent"("businessId", "petId", "eventDate");
CREATE INDEX "PetTimelineEvent_businessId_type_idx" ON "PetTimelineEvent"("businessId", "type");

ALTER TABLE "PetTimelineEvent"
ADD CONSTRAINT "PetTimelineEvent_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PetTimelineEvent"
ADD CONSTRAINT "PetTimelineEvent_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
