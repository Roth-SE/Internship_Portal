-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "duration" TEXT;

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "requestedById" INTEGER,
ADD COLUMN     "status" "CompanyStatus" NOT NULL DEFAULT 'APPROVED',
ALTER COLUMN "websiteUrl" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
