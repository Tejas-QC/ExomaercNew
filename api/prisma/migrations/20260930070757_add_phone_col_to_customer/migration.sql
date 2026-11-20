/*
  Warnings:

  - Added the required column `phone` to the `customers` table without a default value. This is not possible if the table is not empty.
  - Added the required column `phone_code` to the `customers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `customers` ADD COLUMN `phone` TEXT NOT NULL,
    ADD COLUMN `phone_code` VARCHAR(10) NOT NULL;
