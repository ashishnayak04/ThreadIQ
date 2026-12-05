CREATE TABLE "DecartTrialReservation" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "reservedMicros" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activeUntil" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "providerSeconds" DOUBLE PRECISION,
    CONSTRAINT "DecartTrialReservation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DecartTrialReservation_runId_activeUntil_idx" ON "DecartTrialReservation"("runId", "activeUntil");
