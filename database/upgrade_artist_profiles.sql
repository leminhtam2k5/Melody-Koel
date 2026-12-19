-- Local demonstration artist profiles. Run after upgrade_follow_artist.sql and catalog-expansion.sql.
-- Preserve song IDs, likes, playlists, track credits, existing credentials and legacy account IDs.
USE melody_koel_db;
START TRANSACTION;

UPDATE songs s JOIN users old ON old.id=s.uploader_id
JOIN users owner ON owner.email='artisttest1@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
SET s.uploader_id=owner.id
WHERE s.artist='Josh Woodward' AND old.role='ARTIST' AND old.email IN ('artisttest1@melody.local','artisttest2@melody.local','artisttest8@melody.local','artisttest9@melody.local','artisttest15@melody.local','artisttest16@melody.local','artisttest22@melody.local','artisttest23@melody.local','artisttest29@melody.local','artisttest30@melody.local','artisttest34@melody.local') AND old.is_enabled=1
  AND (old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) OR old.username='Josh Woodward');
UPDATE users SET username='Josh Woodward' WHERE email='artisttest1@melody.local' AND role='ARTIST' AND username=UPPER(SUBSTRING_INDEX(email,'@',1));
INSERT IGNORE INTO artist_follows(user_id,artist_id,followed_at)
SELECT f.user_id,owner.id,f.followed_at FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest1@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest1@melody.local','artisttest2@melody.local','artisttest8@melody.local','artisttest9@melody.local','artisttest15@melody.local','artisttest16@melody.local','artisttest22@melody.local','artisttest23@melody.local','artisttest29@melody.local','artisttest30@melody.local','artisttest34@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);
DELETE f FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest1@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest1@melody.local','artisttest2@melody.local','artisttest8@melody.local','artisttest9@melody.local','artisttest15@melody.local','artisttest16@melody.local','artisttest22@melody.local','artisttest23@melody.local','artisttest29@melody.local','artisttest30@melody.local','artisttest34@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);

UPDATE songs s JOIN users old ON old.id=s.uploader_id
JOIN users owner ON owner.email='artisttest3@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
SET s.uploader_id=owner.id
WHERE s.artist='Amarent' AND old.role='ARTIST' AND old.email IN ('artisttest3@melody.local','artisttest4@melody.local','artisttest10@melody.local','artisttest11@melody.local','artisttest17@melody.local','artisttest18@melody.local','artisttest24@melody.local','artisttest25@melody.local','artisttest31@melody.local','artisttest32@melody.local','artisttest35@melody.local','artisttest36@melody.local') AND old.is_enabled=1
  AND (old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) OR old.username='Amarent');
UPDATE users SET username='Amarent' WHERE email='artisttest3@melody.local' AND role='ARTIST' AND username=UPPER(SUBSTRING_INDEX(email,'@',1));
INSERT IGNORE INTO artist_follows(user_id,artist_id,followed_at)
SELECT f.user_id,owner.id,f.followed_at FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest3@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest3@melody.local','artisttest4@melody.local','artisttest10@melody.local','artisttest11@melody.local','artisttest17@melody.local','artisttest18@melody.local','artisttest24@melody.local','artisttest25@melody.local','artisttest31@melody.local','artisttest32@melody.local','artisttest35@melody.local','artisttest36@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);
DELETE f FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest3@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest3@melody.local','artisttest4@melody.local','artisttest10@melody.local','artisttest11@melody.local','artisttest17@melody.local','artisttest18@melody.local','artisttest24@melody.local','artisttest25@melody.local','artisttest31@melody.local','artisttest32@melody.local','artisttest35@melody.local','artisttest36@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);

UPDATE songs s JOIN users old ON old.id=s.uploader_id
JOIN users owner ON owner.email='artisttest5@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
SET s.uploader_id=owner.id
WHERE s.artist='Quantum Jazz' AND old.role='ARTIST' AND old.email IN ('artisttest5@melody.local','artisttest12@melody.local','artisttest19@melody.local','artisttest26@melody.local') AND old.is_enabled=1
  AND (old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) OR old.username='Quantum Jazz');
UPDATE users SET username='Quantum Jazz' WHERE email='artisttest5@melody.local' AND role='ARTIST' AND username=UPPER(SUBSTRING_INDEX(email,'@',1));
INSERT IGNORE INTO artist_follows(user_id,artist_id,followed_at)
SELECT f.user_id,owner.id,f.followed_at FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest5@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest5@melody.local','artisttest12@melody.local','artisttest19@melody.local','artisttest26@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);
DELETE f FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest5@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest5@melody.local','artisttest12@melody.local','artisttest19@melody.local','artisttest26@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);

UPDATE songs s JOIN users old ON old.id=s.uploader_id
JOIN users owner ON owner.email='artisttest6@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
SET s.uploader_id=owner.id
WHERE s.artist='Jahzzar' AND old.role='ARTIST' AND old.email IN ('artisttest6@melody.local','artisttest7@melody.local','artisttest13@melody.local','artisttest14@melody.local','artisttest20@melody.local','artisttest21@melody.local','artisttest27@melody.local','artisttest28@melody.local','artisttest33@melody.local') AND old.is_enabled=1
  AND (old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) OR old.username='Jahzzar');
UPDATE users SET username='Jahzzar' WHERE email='artisttest6@melody.local' AND role='ARTIST' AND username=UPPER(SUBSTRING_INDEX(email,'@',1));
INSERT IGNORE INTO artist_follows(user_id,artist_id,followed_at)
SELECT f.user_id,owner.id,f.followed_at FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest6@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest6@melody.local','artisttest7@melody.local','artisttest13@melody.local','artisttest14@melody.local','artisttest20@melody.local','artisttest21@melody.local','artisttest27@melody.local','artisttest28@melody.local','artisttest33@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);
DELETE f FROM artist_follows f JOIN users old ON old.id=f.artist_id
JOIN users owner ON owner.email='artisttest6@melody.local' AND owner.role='ARTIST' AND owner.is_enabled=1
WHERE old.email IN ('artisttest6@melody.local','artisttest7@melody.local','artisttest13@melody.local','artisttest14@melody.local','artisttest20@melody.local','artisttest21@melody.local','artisttest27@melody.local','artisttest28@melody.local','artisttest33@melody.local') AND old.id<>owner.id AND old.role='ARTIST' AND old.is_enabled=1
AND old.username=UPPER(SUBSTRING_INDEX(old.email,'@',1)) AND NOT EXISTS (SELECT 1 FROM songs s WHERE s.uploader_id=old.id);

-- Legacy demo M83 metadata, not an official artist profile or original song recording.
INSERT IGNORE INTO users(username,email,password_hash,password_salt,role)
SELECT 'M83 (Demo)','artisttest37@melody.local','31a009dcc8291b04dbfd0e5b14212fdbeea366c1ccc8afea4c835232f9db0e7c','3ed8b3880714a93223596ade4d02c67d','ARTIST'
FROM songs WHERE artist='M83' AND uploader_id IS NULL AND is_active=1 AND review_status='APPROVED' LIMIT 1;
UPDATE songs s JOIN users u ON u.email='artisttest37@melody.local' AND u.role='ARTIST' AND u.username='M83 (Demo)'
SET s.uploader_id=u.id WHERE s.artist='M83' AND s.uploader_id IS NULL AND s.is_active=1 AND s.review_status='APPROVED';
COMMIT;
SELECT s.artist,u.username,u.email,COUNT(*) AS tracks,COUNT(DISTINCT s.album) AS albums FROM songs s JOIN users u ON u.id=s.uploader_id WHERE s.is_active=1 AND s.review_status='APPROVED' GROUP BY s.artist,u.id,u.username,u.email ORDER BY s.artist;
