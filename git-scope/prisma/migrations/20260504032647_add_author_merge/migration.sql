-- CreateTable
CREATE TABLE "AuthorMerge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "repositoryId" TEXT NOT NULL,
    "aliasKey" TEXT NOT NULL,
    "canonicalLogin" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "AuthorMerge_repositoryId_idx" ON "AuthorMerge"("repositoryId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorMerge_repositoryId_aliasKey_key" ON "AuthorMerge"("repositoryId", "aliasKey");
