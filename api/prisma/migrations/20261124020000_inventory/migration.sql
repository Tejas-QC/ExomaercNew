-- CreateTable
CREATE TABLE `stock_locations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `stock_locations_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_balances` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `product_variant_id` INTEGER NOT NULL,
    `stock_location_id` INTEGER NOT NULL,
    `on_hand_quantity` INTEGER NOT NULL DEFAULT 0,
    `reserved_quantity` INTEGER NOT NULL DEFAULT 0,
    `low_stock_threshold` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `inventory_balances_stock_location_id_product_variant_id_idx`(`stock_location_id`, `product_variant_id`),
    UNIQUE INDEX `inventory_balances_product_variant_id_stock_location_id_key`(`product_variant_id`, `stock_location_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_movements` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `inventory_balance_id` INTEGER NOT NULL,
    `movement_type` ENUM('OPENING', 'RECEIPT', 'ADJUSTMENT', 'TRANSFER_OUT', 'TRANSFER_IN', 'RESERVE', 'RELEASE', 'EXPIRE', 'COMMIT') NOT NULL,
    `on_hand_delta` INTEGER NOT NULL,
    `reserved_delta` INTEGER NOT NULL,
    `on_hand_after` INTEGER NOT NULL,
    `reserved_after` INTEGER NOT NULL,
    `reason` VARCHAR(255) NULL,
    `reference` VARCHAR(100) NULL,
    `stock_reservation_item_id` INTEGER NULL,
    `performed_by_admin_id` INTEGER NULL,
    `operation_key` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `inventory_movements_operation_key_key`(`operation_key`),
    INDEX `inventory_movements_inventory_balance_id_id_idx`(`inventory_balance_id`, `id`),
    INDEX `inventory_movements_movement_type_id_idx`(`movement_type`, `id`),
    INDEX `inventory_movements_created_at_idx`(`created_at`),
    INDEX `inventory_movements_stock_reservation_item_id_idx`(`stock_reservation_item_id`),
    INDEX `inventory_movements_performed_by_admin_id_idx`(`performed_by_admin_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_reservations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `reservation_key` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'COMMITTED', 'RELEASED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
    `expires_at` DATETIME(3) NOT NULL,
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `stock_reservations_reservation_key_key`(`reservation_key`),
    INDEX `stock_reservations_status_expires_at_idx`(`status`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_reservation_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stock_reservation_id` INTEGER NOT NULL,
    `inventory_balance_id` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_reservation_items_inventory_balance_id_idx`(`inventory_balance_id`),
    UNIQUE INDEX `stock_reservation_items_stock_reservation_id_inventory_balan_key`(`stock_reservation_id`, `inventory_balance_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `inventory_balances` ADD CONSTRAINT `inventory_balances_product_variant_id_fkey` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_balances` ADD CONSTRAINT `inventory_balances_stock_location_id_fkey` FOREIGN KEY (`stock_location_id`) REFERENCES `stock_locations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_movements` ADD CONSTRAINT `inventory_movements_inventory_balance_id_fkey` FOREIGN KEY (`inventory_balance_id`) REFERENCES `inventory_balances`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_movements` ADD CONSTRAINT `inventory_movements_stock_reservation_item_id_fkey` FOREIGN KEY (`stock_reservation_item_id`) REFERENCES `stock_reservation_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_movements` ADD CONSTRAINT `inventory_movements_performed_by_admin_id_fkey` FOREIGN KEY (`performed_by_admin_id`) REFERENCES `admins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_reservation_items` ADD CONSTRAINT `stock_reservation_items_stock_reservation_id_fkey` FOREIGN KEY (`stock_reservation_id`) REFERENCES `stock_reservations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_reservation_items` ADD CONSTRAINT `stock_reservation_items_inventory_balance_id_fkey` FOREIGN KEY (`inventory_balance_id`) REFERENCES `inventory_balances`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `inventory_balances` ADD CONSTRAINT `inventory_balance_quantities_check`
  CHECK (`on_hand_quantity` >= 0 AND `reserved_quantity` >= 0
    AND `reserved_quantity` <= `on_hand_quantity`
    AND (`low_stock_threshold` IS NULL OR `low_stock_threshold` >= 0));

ALTER TABLE `stock_reservation_items` ADD CONSTRAINT `stock_reservation_quantity_check`
  CHECK (`quantity` > 0);
