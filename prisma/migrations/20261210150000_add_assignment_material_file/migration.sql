-- AlterTable
ALTER TABLE "Assignment" ADD COLUMN     "materialFileName" TEXT,
ADD COLUMN     "materialFilePath" TEXT,
ADD COLUMN     "materialFileSize" INTEGER,
ADD COLUMN     "materialMimeType" TEXT;
