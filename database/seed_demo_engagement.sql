-- Local/coursework simulation only. Original play_count, favorites, listeners and history remain untouched.
USE melody_koel_db;
ALTER TABLE songs ADD COLUMN IF NOT EXISTS demo_play_count BIGINT UNSIGNED NOT NULL DEFAULT 0;
ALTER TABLE songs ADD COLUMN IF NOT EXISTS demo_like_count BIGINT UNSIGNED NOT NULL DEFAULT 0;
START TRANSACTION;
-- Stable, uneven engagement for seeded Creative Commons tracks; don't modify user-uploaded tracks.
UPDATE songs s JOIN users u ON u.id=s.uploader_id
SET s.demo_play_count=ROUND(220+POW(MOD(CRC32(CONCAT('melody-demo-plays-v1:',s.id,':',s.title)),10000)/10000.0,3)*25000)
WHERE s.is_active=1 AND s.review_status='APPROVED' AND s.demo_play_count=0 AND s.demo_like_count=0
AND ((u.email='artisttest1@melody.local' AND s.artist='Josh Woodward') OR
     (u.email='artisttest3@melody.local' AND s.artist='Amarent') OR
     (u.email='artisttest5@melody.local' AND s.artist='Quantum Jazz') OR
     (u.email='artisttest6@melody.local' AND s.artist='Jahzzar'));
UPDATE songs s JOIN users u ON u.id=s.uploader_id
SET s.demo_like_count=ROUND(s.demo_play_count*(0.035+MOD(CRC32(CONCAT('melody-demo-likes-v1:',s.id,':',s.title)),65)/1000.0))
WHERE s.demo_play_count>0 AND s.demo_like_count=0
AND ((u.email='artisttest1@melody.local' AND s.artist='Josh Woodward') OR
     (u.email='artisttest3@melody.local' AND s.artist='Amarent') OR
     (u.email='artisttest5@melody.local' AND s.artist='Quantum Jazz') OR
     (u.email='artisttest6@melody.local' AND s.artist='Jahzzar'));
COMMIT;
SELECT COUNT(*) AS seeded_tracks FROM songs WHERE demo_play_count>0;
SELECT id,title,play_count,demo_play_count,demo_like_count FROM songs WHERE is_active=1 AND review_status='APPROVED' ORDER BY (play_count+demo_play_count) DESC,id DESC LIMIT 30;
