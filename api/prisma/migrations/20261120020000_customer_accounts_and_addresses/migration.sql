ALTER TABLE `customers`
    MODIFY `email` VARCHAR(254) NOT NULL,
    MODIFY `phone_code` VARCHAR(10) NULL,
    MODIFY `phone` TEXT NULL,
    ADD UNIQUE INDEX `customers_email_key` (`email`);

CREATE TABLE `customer_addresses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customer_id` INTEGER NOT NULL,
    `address_name` VARCHAR(80) NOT NULL,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `company_name` VARCHAR(120) NULL,
    `address_line_1` VARCHAR(200) NOT NULL,
    `address_line_2` VARCHAR(200) NULL,
    `city` VARCHAR(100) NOT NULL,
    `state` VARCHAR(100) NULL,
    `postal_code` VARCHAR(24) NULL,
    `country_code` CHAR(2) NOT NULL,
    `phone_code` VARCHAR(10) NULL,
    `phone` VARCHAR(32) NULL,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `customer_addresses_customer_id_id_idx` (`customer_id`, `id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `customer_addresses_customer_id_fkey` FOREIGN KEY (`customer_id`)
        REFERENCES `customers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
