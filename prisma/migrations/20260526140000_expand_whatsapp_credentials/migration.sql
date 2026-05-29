ALTER TABLE "WebhookCredential"
ADD COLUMN "phoneNumberId" TEXT,
ADD COLUMN "accessToken" TEXT,
ALTER COLUMN "appSecret" DROP NOT NULL;
