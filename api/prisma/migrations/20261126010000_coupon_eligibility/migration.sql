-- CreateTable
CREATE TABLE `coupon_variants` (
    `coupon_id` INTEGER NOT NULL,
    `variant_id` INTEGER NOT NULL,

    INDEX `coupon_variants_variant_id_idx`(`variant_id`),
    PRIMARY KEY (`coupon_id`, `variant_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupon_customers` (
    `coupon_id` INTEGER NOT NULL,
    `customer_id` INTEGER NOT NULL,

    INDEX `coupon_customers_customer_id_idx`(`customer_id`),
    PRIMARY KEY (`coupon_id`, `customer_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `coupon_variants` ADD CONSTRAINT `coupon_variants_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_variants` ADD CONSTRAINT `coupon_variants_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_customers` ADD CONSTRAINT `coupon_customers_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_customers` ADD CONSTRAINT `coupon_customers_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
