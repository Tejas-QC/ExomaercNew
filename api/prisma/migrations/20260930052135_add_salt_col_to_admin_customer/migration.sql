/*
  Warnings:

  - Added the required column `salt` to the `admins` table without a default value. This is not possible if the table is not empty.
  - Added the required column `salt` to the `customers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `admins` ADD COLUMN `salt` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `customers` ADD COLUMN `salt` VARCHAR(191) NOT NULL;
