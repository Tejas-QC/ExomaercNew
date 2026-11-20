ALTER TABLE `customers` ADD COLUMN `session_version` INTEGER NOT NULL DEFAULT 0;
CREATE INDEX `customer_otps_type_otp_idx` ON `customer_otps`(`type`, `otp`);
