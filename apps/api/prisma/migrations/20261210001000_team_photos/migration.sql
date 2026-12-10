-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "city" TEXT,
ADD COLUMN     "department" TEXT,
ADD COLUMN     "photoUrl" TEXT,
ALTER COLUMN "logoUrl" DROP NOT NULL;

