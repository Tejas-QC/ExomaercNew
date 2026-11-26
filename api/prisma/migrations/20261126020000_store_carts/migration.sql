CREATE TABLE `store_carts` (
    `owner` VARCHAR(64) NOT NULL,
    `items` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`owner`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
