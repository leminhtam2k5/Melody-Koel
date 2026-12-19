-- Preserve all existing history. Qualified play counts begin at zero.
USE melody_koel_db;
ALTER TABLE songs ADD COLUMN IF NOT EXISTS play_count BIGINT UNSIGNED NOT NULL DEFAULT 0;
SHOW COLUMNS FROM songs LIKE 'play_count';
