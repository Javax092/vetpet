-- AlterEnum
ALTER TYPE "ReminderType" ADD VALUE IF NOT EXISTS 'H2';

-- CreateEnum
CREATE TYPE "ReminderStatus" AS ENUM ('PENDING', 'SCHEDULED', 'SENT', 'SKIPPED', 'FAILED', 'DISABLED');

-- AlterTable
ALTER TABLE "Reminder"
ADD COLUMN "status" "ReminderStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "errorMessage" TEXT,
ADD COLUMN "externalId" TEXT,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "ReminderSettings" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "automationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "reminder24hEnabled" BOOLEAN NOT NULL DEFAULT true,
    "reminder2hEnabled" BOOLEAN NOT NULL DEFAULT true,
    "template24h" TEXT NOT NULL,
    "template2h" TEXT NOT NULL,
    "minimumSendTime" TEXT NOT NULL DEFAULT '08:00',
    "lastWorkerHeartbeatAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReminderSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Reminder_appointmentId_type_key" ON "Reminder"("appointmentId", "type");

-- CreateIndex
CREATE INDEX "Reminder_businessId_status_scheduledFor_idx" ON "Reminder"("businessId", "status", "scheduledFor");

-- CreateIndex
CREATE UNIQUE INDEX "ReminderSettings_businessId_key" ON "ReminderSettings"("businessId");

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReminderSettings" ADD CONSTRAINT "ReminderSettings_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
