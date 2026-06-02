ALTER TABLE "Business"
ADD COLUMN "address" TEXT,
ADD COLUMN "logoUrl" TEXT;

CREATE TABLE "OnboardingProgress" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "clinicCompleted" BOOLEAN NOT NULL DEFAULT false,
    "professionalsCompleted" BOOLEAN NOT NULL DEFAULT false,
    "servicesCompleted" BOOLEAN NOT NULL DEFAULT false,
    "whatsappCompleted" BOOLEAN NOT NULL DEFAULT false,
    "firstAppointmentCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnboardingProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OnboardingProgress_businessId_key" ON "OnboardingProgress"("businessId");

ALTER TABLE "OnboardingProgress"
ADD CONSTRAINT "OnboardingProgress_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
