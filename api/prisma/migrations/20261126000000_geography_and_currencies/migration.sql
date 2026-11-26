-- CreateTable
CREATE TABLE `geography_countries` (
    `code` CHAR(2) NOT NULL,
    `name` VARCHAR(160) NOT NULL,

    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `geography_regions` (
    `country_code` CHAR(2) NOT NULL,
    `code` VARCHAR(80) NOT NULL,
    `name` VARCHAR(200) NOT NULL,

    PRIMARY KEY (`country_code`, `code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pricing_currencies` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` CHAR(3) NOT NULL,
    `rate` DECIMAL(20, 8) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pricing_currencies_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `geography_regions` ADD CONSTRAINT `geography_regions_country_code_fkey` FOREIGN KEY (`country_code`) REFERENCES `geography_countries`(`code`) ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO `pricing_currencies` (`code`, `rate`, `is_active`, `updated_at`)
SELECT `currency`, 1, true, CURRENT_TIMESTAMP(3) FROM `pricing_settings` WHERE `id` = 1;
