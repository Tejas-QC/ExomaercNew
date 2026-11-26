-- CreateTable
CREATE TABLE `pricing_settings` (
    `id` INTEGER NOT NULL,
    `currency` CHAR(3) NOT NULL DEFAULT 'USD',
    `prices_include_tax` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tax_rates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tax_class_id` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `country` CHAR(2) NOT NULL,
    `region` VARCHAR(80) NOT NULL DEFAULT '',
    `postcode_prefix` VARCHAR(24) NOT NULL DEFAULT '',
    `percentage` DECIMAL(7, 4) NOT NULL,
    `priority` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    INDEX `tax_rates_tax_class_id_country_is_active_idx`(`tax_class_id`, `country`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_zones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `priority` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `shipping_zones_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_zone_regions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shipping_zone_id` INTEGER NOT NULL,
    `country` CHAR(2) NOT NULL,
    `region` VARCHAR(80) NOT NULL DEFAULT '',
    `postcode_prefix` VARCHAR(24) NOT NULL DEFAULT '',

    INDEX `shipping_zone_regions_country_idx`(`country`),
    UNIQUE INDEX `shipping_zone_regions_shipping_zone_id_country_region_postco_key`(`shipping_zone_id`, `country`, `region`, `postcode_prefix`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_methods` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shipping_zone_id` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `type` ENUM('FLAT', 'FREE', 'WEIGHT', 'PICKUP') NOT NULL,
    `fee` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `minimum_spend` DECIMAL(12, 2) NULL,
    `tax_class_id` INTEGER NULL,
    `pickup_stock_location_id` INTEGER NULL,
    `pickup_country` CHAR(2) NULL,
    `pickup_region` VARCHAR(80) NULL,
    `pickup_postcode` VARCHAR(24) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    INDEX `shipping_methods_shipping_zone_id_is_active_sort_order_idx`(`shipping_zone_id`, `is_active`, `sort_order`),
    INDEX `shipping_methods_tax_class_id_idx`(`tax_class_id`),
    INDEX `shipping_methods_pickup_stock_location_id_idx`(`pickup_stock_location_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_weight_tiers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shipping_method_id` INTEGER NOT NULL,
    `min_weight_g` INTEGER NOT NULL,
    `max_weight_g` INTEGER NULL,
    `fee` DECIMAL(12, 2) NOT NULL,

    UNIQUE INDEX `shipping_weight_tiers_shipping_method_id_min_weight_g_key`(`shipping_method_id`, `min_weight_g`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupons` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(40) NOT NULL,
    `type` ENUM('PERCENTAGE', 'FIXED', 'FREE_SHIPPING') NOT NULL,
    `value` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `minimum_spend` DECIMAL(12, 2) NULL,
    `starts_at` DATETIME(3) NULL,
    `ends_at` DATETIME(3) NULL,
    `usage_limit` INTEGER NULL,
    `per_customer_limit` INTEGER NULL,
    `can_combine` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `coupons_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupon_products` (
    `coupon_id` INTEGER NOT NULL,
    `product_id` INTEGER NOT NULL,

    INDEX `coupon_products_product_id_idx`(`product_id`),
    PRIMARY KEY (`coupon_id`, `product_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupon_categories` (
    `coupon_id` INTEGER NOT NULL,
    `category_id` INTEGER NOT NULL,

    INDEX `coupon_categories_category_id_idx`(`category_id`),
    PRIMARY KEY (`coupon_id`, `category_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupon_redemptions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `coupon_id` INTEGER NOT NULL,
    `customer_id` INTEGER NULL,
    `reference` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `coupon_redemptions_coupon_id_customer_id_idx`(`coupon_id`, `customer_id`),
    UNIQUE INDEX `coupon_redemptions_coupon_id_reference_key`(`coupon_id`, `reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tax_rates` ADD CONSTRAINT `tax_rates_tax_class_id_fkey` FOREIGN KEY (`tax_class_id`) REFERENCES `tax_classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipping_zone_regions` ADD CONSTRAINT `shipping_zone_regions_shipping_zone_id_fkey` FOREIGN KEY (`shipping_zone_id`) REFERENCES `shipping_zones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipping_methods` ADD CONSTRAINT `shipping_methods_shipping_zone_id_fkey` FOREIGN KEY (`shipping_zone_id`) REFERENCES `shipping_zones`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipping_methods` ADD CONSTRAINT `shipping_methods_tax_class_id_fkey` FOREIGN KEY (`tax_class_id`) REFERENCES `tax_classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipping_methods` ADD CONSTRAINT `shipping_methods_pickup_stock_location_id_fkey` FOREIGN KEY (`pickup_stock_location_id`) REFERENCES `stock_locations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipping_weight_tiers` ADD CONSTRAINT `shipping_weight_tiers_shipping_method_id_fkey` FOREIGN KEY (`shipping_method_id`) REFERENCES `shipping_methods`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_products` ADD CONSTRAINT `coupon_products_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_products` ADD CONSTRAINT `coupon_products_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_categories` ADD CONSTRAINT `coupon_categories_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_categories` ADD CONSTRAINT `coupon_categories_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_redemptions` ADD CONSTRAINT `coupon_redemptions_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_redemptions` ADD CONSTRAINT `coupon_redemptions_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO `pricing_settings` (`id`, `currency`, `prices_include_tax`, `updated_at`)
VALUES (1, 'USD', false, CURRENT_TIMESTAMP(3));
