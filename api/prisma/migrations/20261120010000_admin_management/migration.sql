ALTER TABLE `admins` MODIFY `email` VARCHAR(254) NOT NULL,
    ADD UNIQUE INDEX `admins_email_key` (`email`);

CREATE TABLE `admin_activity_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `actor_id` INTEGER NOT NULL,
    `target_id` INTEGER NOT NULL,
    `action` VARCHAR(40) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `admin_activity_logs_target_id_id_idx` (`target_id`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
