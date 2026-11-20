/*
  Warnings:

  - You are about to drop the column `salt` on the `admins` table. All the data in the column will be lost.
  - You are about to drop the column `salt` on the `customers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `admins` DROP COLUMN `salt`;

-- AlterTable
ALTER TABLE `customers` DROP COLUMN `salt`;
