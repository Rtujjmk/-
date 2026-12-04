CREATE TABLE `memo_reminder` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `memo_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `remind_ts` BIGINT NOT NULL,
  `delivered_ts` BIGINT DEFAULT NULL,
  `created_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `updated_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  UNIQUE (`memo_id`, `user_id`),
  CONSTRAINT `fk_memo_reminder_memo` FOREIGN KEY (`memo_id`) REFERENCES `memo`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_memo_reminder_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);

CREATE INDEX `idx_memo_reminder_due` ON `memo_reminder` (`delivered_ts`, `remind_ts`);
