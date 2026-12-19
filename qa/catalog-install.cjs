// One-time safe local catalog update. Validate files, backup DB, then insert and hide legacy only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'catalog-manifest.json'),'utf8')),src=path.join(root,'catalog-media');
const mysql='C:\\xampp\\mysql\\bin\\mysql.exe',dump='C:\\xampp\\mysql\\bin\\mysqldump.exe';
const media=process.env.MELODY_MEDIA_DIR||path.join(process.env.USERPROFILE,'MelodyKoel-media');
function q(s){return "'"+String(s).replaceAll("'","''")+"'";}function exec(sql){const r=spawnSync(mysql,['-u','root','--default-character-set=utf8mb4','-N','-B','melody_koel_db'],{input:sql,encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024});if(r.status!==0)throw Error('MySQL: '+r.stderr);return r.stdout.trim();}
function sum(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function stats(){return exec("SELECT (SELECT COUNT(*) FROM users),(SELECT COUNT(*) FROM songs WHERE uploader_id IS NOT NULL),(SELECT COUNT(*) FROM playlists),(SELECT COUNT(*) FROM playlist_songs),(SELECT COUNT(*) FROM favorites),(SELECT COUNT(*) FROM listening_history);");}
if(manifest.length!==36)throw Error('Expected 36 verified tracks; got '+manifest.length);
const unique=new Set();for(const t of manifest){const audio=path.join(src,t.audioFile);if(fs.statSync(audio).size!==t.bytes||sum(audio)!==t.sha256)throw Error('Checksum mismatch '+t.title);
 const c=path.join(src,t.coverFile);if(fs.readFileSync(c).subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid cover '+t.coverFile);unique.add(t.audioFile);unique.add(t.coverFile);}
console.log('Verified '+manifest.length+' original audio files and '+(unique.size-manifest.length)+' covers');
const incoming=new Map(manifest.map(t=>[t.title+'\t'+t.artist,'/MelodyKoel/media/'+t.audioFile]));
const conflicts=exec("SELECT title,artist,audio_url FROM songs WHERE "+manifest.map(t=>"(title="+q(t.title)+" AND artist="+q(t.artist)+")").join(' OR ')+";");
if(conflicts)for(const row of conflicts.split(/\r?\n/)){const [title,artist,url]=row.split('\t');if(incoming.get(title+'\t'+artist)!==url)throw Error('Existing conflicting song: '+title+' / '+artist+'; no changes made');}
const stamp=new Date().toISOString().replace(/[:.]/g,'-');const backup='D:\\Downloads\\Melody-Koel-db-pre-catalog-'+stamp+'.sql';
const fd=fs.openSync(backup,'wx');const dr=spawnSync(dump,['-u','root','--single-transaction','--quick','--default-character-set=utf8mb4','--databases','melody_koel_db'],{stdio:['ignore',fd,'pipe'],windowsHide:true});fs.closeSync(fd);
if(dr.status!==0||fs.statSync(backup).size<1000)throw Error('Database backup failed: '+String(dr.stderr));
console.log('BACKUP '+backup+' '+fs.statSync(backup).size+' bytes');
const before=stats();console.log('USER_DATA_BEFORE '+before);
fs.mkdirSync(media,{recursive:true});
for(const file of unique){const a=path.join(src,file),b=path.join(media,file);if(fs.existsSync(b)){if(sum(a)!==sum(b))throw Error('Media filename collision: '+file);}else fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);}
console.log('MEDIA_INSTALLED '+unique.size+' files');
const sql=fs.readFileSync(path.join(root,'database','real-music-catalog.sql'),'utf8');exec(sql);
const urls=manifest.map(t=>q('/MelodyKoel/media/'+t.audioFile)).join(',');
const available=exec("SELECT COUNT(*) FROM songs WHERE audio_url IN ("+urls+") AND is_active=1 AND review_status='APPROVED';");
const legacy=exec("SELECT COUNT(*) FROM songs WHERE uploader_id IS NULL AND is_active=1 AND (audio_url LIKE 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-%' OR audio_url LIKE '/MelodyKoel/media/4d656c6f-6479-4000-8000-0000000000%.mp3');");
const after=stats();console.log('USER_DATA_AFTER  '+after);console.log('PUBLISHED_CATALOG '+available+'; ACTIVE_LEGACY '+legacy);
if(available!=='36'||legacy!=='0'||before!==after)throw Error('Catalog verification failed; check '+backup);
console.log('CATALOG_INSTALL_PASS (User data preserved)');
