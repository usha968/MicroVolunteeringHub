/*
  Warnings:

  - You are about to drop the column `rating` on the `Task` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Task" DROP COLUMN "rating";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "badges" TEXT[];
