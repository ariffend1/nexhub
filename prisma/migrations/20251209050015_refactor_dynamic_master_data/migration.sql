/*
  Warnings:

  - You are about to drop the `MasterBrand` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MasterLocation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MasterType` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "MasterBrand";

-- DropTable
DROP TABLE "MasterLocation";

-- DropTable
DROP TABLE "MasterType";

-- CreateTable
CREATE TABLE "MasterData" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MasterData_category_idx" ON "MasterData"("category");

-- CreateIndex
CREATE UNIQUE INDEX "MasterData_category_name_key" ON "MasterData"("category", "name");
