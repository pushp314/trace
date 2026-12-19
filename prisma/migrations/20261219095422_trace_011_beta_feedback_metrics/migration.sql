-- CreateTable
CREATE TABLE "FeedbackSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "isGuest" BOOLEAN NOT NULL DEFAULT true,
    "rating" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "career" TEXT,
    "contactEmail" TEXT,
    "diagnosticsJson" JSONB,
    "consentDiagnostics" BOOLEAN NOT NULL DEFAULT false,
    "appVersion" TEXT NOT NULL DEFAULT '1.0.0-beta.1',
    "status" TEXT NOT NULL DEFAULT 'new',
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeedbackSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MvpMetricEvent" (
    "id" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "career" TEXT,
    "mapId" TEXT,
    "sessionTag" TEXT,
    "appVersion" TEXT NOT NULL DEFAULT '1.0.0-beta.1',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MvpMetricEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FeedbackSubmission_status_category_createdAt_idx" ON "FeedbackSubmission"("status", "category", "createdAt");

-- CreateIndex
CREATE INDEX "FeedbackSubmission_createdAt_idx" ON "FeedbackSubmission"("createdAt");

-- CreateIndex
CREATE INDEX "MvpMetricEvent_eventName_createdAt_idx" ON "MvpMetricEvent"("eventName", "createdAt");

-- CreateIndex
CREATE INDEX "MvpMetricEvent_createdAt_idx" ON "MvpMetricEvent"("createdAt");
