-- AlterTable
ALTER TABLE "attempts" ADD COLUMN     "mode" TEXT NOT NULL DEFAULT 'EXAM';

-- CreateTable
CREATE TABLE "test_packages" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "targetBand" TEXT NOT NULL,
    "listeningTestId" TEXT NOT NULL,
    "readingTestId" TEXT NOT NULL,
    "writing" JSONB NOT NULL,
    "speaking" JSONB NOT NULL,
    "reviewStatus" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "package_attempts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "skill" "SkillArea" NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "data" JSONB NOT NULL DEFAULT '{}',
    "selfCriteria" JSONB,
    "selfBand" DOUBLE PRECISION,

    CONSTRAINT "package_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "test_packages_code_key" ON "test_packages"("code");

-- CreateIndex
CREATE UNIQUE INDEX "test_packages_listeningTestId_key" ON "test_packages"("listeningTestId");

-- CreateIndex
CREATE UNIQUE INDEX "test_packages_readingTestId_key" ON "test_packages"("readingTestId");

-- CreateIndex
CREATE INDEX "test_packages_reviewStatus_order_idx" ON "test_packages"("reviewStatus", "order");

-- CreateIndex
CREATE INDEX "package_attempts_userId_packageId_skill_idx" ON "package_attempts"("userId", "packageId", "skill");

-- AddForeignKey
ALTER TABLE "test_packages" ADD CONSTRAINT "test_packages_listeningTestId_fkey" FOREIGN KEY ("listeningTestId") REFERENCES "mock_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_packages" ADD CONSTRAINT "test_packages_readingTestId_fkey" FOREIGN KEY ("readingTestId") REFERENCES "mock_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_attempts" ADD CONSTRAINT "package_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_attempts" ADD CONSTRAINT "package_attempts_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "test_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
