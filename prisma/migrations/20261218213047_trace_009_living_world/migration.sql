-- CreateTable
CREATE TABLE "CitizenAgentState" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "stateJson" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CitizenAgentState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CitizenMemory" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "memoryId" TEXT NOT NULL,
    "memoryType" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 5,
    "worldMinute" INTEGER NOT NULL DEFAULT 0,
    "relatedEntityId" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CitizenMemory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CitizenAgentState_characterId_idx" ON "CitizenAgentState"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "CitizenAgentState_characterId_agentId_key" ON "CitizenAgentState"("characterId", "agentId");

-- CreateIndex
CREATE INDEX "CitizenMemory_characterId_agentId_archived_importance_idx" ON "CitizenMemory"("characterId", "agentId", "archived", "importance");

-- CreateIndex
CREATE INDEX "CitizenMemory_characterId_agentId_worldMinute_idx" ON "CitizenMemory"("characterId", "agentId", "worldMinute");

-- CreateIndex
CREATE UNIQUE INDEX "CitizenMemory_characterId_agentId_memoryId_key" ON "CitizenMemory"("characterId", "agentId", "memoryId");

-- AddForeignKey
ALTER TABLE "CitizenAgentState" ADD CONSTRAINT "CitizenAgentState_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitizenMemory" ADD CONSTRAINT "CitizenMemory_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
