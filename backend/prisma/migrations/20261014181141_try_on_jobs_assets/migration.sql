-- CreateEnum
CREATE TYPE "TryOnJobStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'TIMED_OUT', 'CANCELED');

-- CreateEnum
CREATE TYPE "TryOnGarmentCategory" AS ENUM ('TOP', 'BOTTOM', 'ONE_PIECE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TryOnFailureReason" AS ENUM ('PROVIDER_ERROR', 'PROVIDER_TIMEOUT', 'SAFETY_REJECTED', 'INVALID_INPUT', 'INTERNAL_ERROR');

-- CreateEnum
CREATE TYPE "AssetKind" AS ENUM ('TRY_ON_PERSON_INPUT', 'TRY_ON_GARMENT_INPUT', 'TRY_ON_RESULT');

-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('PENDING_UPLOAD', 'READY', 'DELETED');

-- AlterEnum
ALTER TYPE "SavedLookSource" ADD VALUE 'TRY_ON';

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "AssetKind" NOT NULL,
    "status" "AssetStatus" NOT NULL DEFAULT 'READY',
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "widthPx" INTEGER,
    "heightPx" INTEGER,
    "checksumSha256" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TryOnJob" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clientRequestId" TEXT NOT NULL,
    "status" "TryOnJobStatus" NOT NULL DEFAULT 'PENDING',
    "garmentCategory" "TryOnGarmentCategory" NOT NULL DEFAULT 'UNKNOWN',
    "garmentLabel" TEXT,
    "personAssetId" TEXT NOT NULL,
    "garmentAssetId" TEXT NOT NULL,
    "resultAssetId" TEXT,
    "failureReason" "TryOnFailureReason",
    "failureMessage" TEXT,
    "provider" TEXT,
    "providerRef" TEXT,
    "durationMs" INTEGER,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "retriedFromJobId" TEXT,
    "sessionId" TEXT,
    "recommendationId" TEXT,
    "requestId" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TryOnJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Asset_storageKey_key" ON "Asset"("storageKey");

-- CreateIndex
CREATE INDEX "Asset_userId_kind_createdAt_idx" ON "Asset"("userId", "kind", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "TryOnJob_userId_createdAt_idx" ON "TryOnJob"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "TryOnJob_userId_status_idx" ON "TryOnJob"("userId", "status");

-- CreateIndex
CREATE INDEX "TryOnJob_status_createdAt_idx" ON "TryOnJob"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TryOnJob_userId_clientRequestId_key" ON "TryOnJob"("userId", "clientRequestId");

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_personAssetId_fkey" FOREIGN KEY ("personAssetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_garmentAssetId_fkey" FOREIGN KEY ("garmentAssetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_resultAssetId_fkey" FOREIGN KEY ("resultAssetId") REFERENCES "Asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "Recommendation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
