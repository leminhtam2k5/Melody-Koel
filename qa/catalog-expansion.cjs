// Expand verified Creative Commons catalog, without modifying existing tracks or playlists.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn,spawnSync}=require('node:child_process');
const stage=path.join(__dirname,'catalog-stage'),root=path.resolve(__dirname,'..'),media=path.join(root,'catalog-media');
const destMedia=process.env.MELODY_MEDIA_DIR||path.join(process.env.USERPROFILE,'MelodyKoel-media');
const backup="D:\\Downloads\\Melody-Koel-pre-catalog-polish-2026-12-17";
const candidates=[
  {
    "id": 107521,
    "title": "Faded War",
    "artistName": "Josh Woodward",
    "albumTitle": "The Beautiful Machine",
    "url": "https://freemusicarchive.org/music/Josh_Woodward/The_Beautiful_Machine/JoshWoodward-TBM-03-FadedWar/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/blocSonic/Josh_Woodward/The_Beautiful_Machine/Josh_Woodward_-_05_-_Faded_War.mp3",
    "genre": "Indie Pop",
    "group": "woodward",
    "coverFile": "6d656c6f-6479-4300-9000-000000000001.png",
    "coverSource": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
    "owner": 1
  },
  {
    "id": 107522,
    "title": "She Lost Her Wings",
    "artistName": "Josh Woodward",
    "albumTitle": "The Beautiful Machine",
    "url": "https://freemusicarchive.org/music/Josh_Woodward/The_Beautiful_Machine/JoshWoodward-TBM-04-SheLostHerWings/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/blocSonic/Josh_Woodward/The_Beautiful_Machine/Josh_Woodward_-_07_-_She_Lost_Her_Wings.mp3",
    "genre": "Indie Pop",
    "group": "woodward",
    "coverFile": "6d656c6f-6479-4300-9000-000000000001.png",
    "coverSource": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
    "owner": 1
  },
  {
    "id": 88868,
    "title": "But It Did",
    "artistName": "Josh Woodward",
    "albumTitle": "Dirty Wings",
    "url": "https://freemusicarchive.org/music/Josh_Woodward/Dirty_Wings/JoshWoodward-DW-06-ButItDid/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Josh_Woodward/Dirty_Wings/Josh_Woodward_-_06_-_But_It_Did.mp3",
    "genre": "Indie Rock",
    "group": "dirty",
    "coverFile": "6d656c6f-6479-4300-9000-000000000002.png",
    "coverSource": "https://images.unsplash.com/photo-1519608487953-e999c86e7455",
    "owner": 2
  },
  {
    "id": 88861,
    "title": "Cien Volando",
    "artistName": "Josh Woodward",
    "albumTitle": "Dirty Wings",
    "url": "https://freemusicarchive.org/music/Josh_Woodward/Dirty_Wings/JoshWoodward-DW-08-CienVolando/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Josh_Woodward/Dirty_Wings/Josh_Woodward_-_08_-_Cien_Volando.mp3",
    "genre": "Indie Rock",
    "group": "dirty",
    "coverFile": "6d656c6f-6479-4300-9000-000000000002.png",
    "coverSource": "https://images.unsplash.com/photo-1519608487953-e999c86e7455",
    "owner": 2
  },
  {
    "id": 88867,
    "title": "Omaha",
    "artistName": "Josh Woodward",
    "albumTitle": "Dirty Wings",
    "url": "https://freemusicarchive.org/music/Josh_Woodward/Dirty_Wings/JoshWoodward-DW-09-Omaha/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Josh_Woodward/Dirty_Wings/Josh_Woodward_-_09_-_Omaha.mp3",
    "genre": "Indie Rock",
    "group": "dirty",
    "coverFile": "6d656c6f-6479-4300-9000-000000000002.png",
    "coverSource": "https://images.unsplash.com/photo-1519608487953-e999c86e7455",
    "owner": 2
  },
  {
    "id": 245786,
    "title": "Strijp",
    "artistName": "Amarent",
    "albumTitle": "Free Soft Pop",
    "url": "https://freemusicarchive.org/music/amarent/free-soft-pop/strijp/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/xnSMssuVojSHTpgtA4o9Zflrgi3ISgw2rlwJy9jM.mp3",
    "genre": "Pop",
    "group": "softpop",
    "coverFile": "6d656c6f-6479-4300-9000-000000000003.png",
    "coverSource": "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
    "owner": 3
  },
  {
    "id": 275860,
    "title": "Memories Fade, History Repeats",
    "artistName": "Amarent",
    "albumTitle": "Free Soft Pop",
    "url": "https://freemusicarchive.org/music/amarent/free-soft-pop/memories-fade-history-repeats/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/zVXfQ7PHoXWRTaaqW8KhmOawlQSNfZt7mEyPFepC.mp3",
    "genre": "Pop",
    "group": "softpop",
    "coverFile": "6d656c6f-6479-4300-9000-000000000003.png",
    "coverSource": "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
    "owner": 3
  },
  {
    "id": 245611,
    "title": "Memories of the 70s",
    "artistName": "Amarent",
    "albumTitle": "Free Soft Pop",
    "url": "https://freemusicarchive.org/music/amarent/free-soft-pop/memories-of-the-70s/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/hiEo5ZX8GM8sI7r5d0AOEnG9By332lekZ7aSo5ZF.mp3",
    "genre": "Pop",
    "group": "softpop",
    "coverFile": "6d656c6f-6479-4300-9000-000000000003.png",
    "coverSource": "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8",
    "owner": 3
  },
  {
    "id": 245385,
    "title": "Still Wondering",
    "artistName": "Amarent",
    "albumTitle": "Free Electronic Music",
    "url": "https://freemusicarchive.org/music/amarent/free-electronic-music/still-wondering-1/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/wmPulGLTyRxK7c6szdBFFtkLua6FvlGeb6AmFb84.mp3",
    "genre": "Electronic",
    "group": "electronic",
    "coverFile": "6d656c6f-6479-4300-9000-000000000004.png",
    "coverSource": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    "owner": 4
  },
  {
    "id": 246637,
    "title": "Sweet Love (Original)",
    "artistName": "Amarent",
    "albumTitle": "Free Electronic Music",
    "url": "https://freemusicarchive.org/music/amarent/free-electronic-music/sweet-love-original/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/jQEdYyJJUBl5WhIVHnh3kpd4oPYitVx1WGHGUJob.mp3",
    "genre": "Electronic",
    "group": "electronic",
    "coverFile": "6d656c6f-6479-4300-9000-000000000004.png",
    "coverSource": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    "owner": 4
  },
  {
    "id": 245040,
    "title": "Just Wondering",
    "artistName": "Amarent",
    "albumTitle": "Free Electronic Music",
    "url": "https://freemusicarchive.org/music/amarent/free-electronic-music/just-wondering/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/o7wWG6OknokU21EELmZ5llcL9ITr2yXiyrVv99Mv.mp3",
    "genre": "Electronic",
    "group": "electronic",
    "coverFile": "6d656c6f-6479-4300-9000-000000000004.png",
    "coverSource": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    "owner": 4
  },
  {
    "id": 64571,
    "title": "All About The Sun",
    "artistName": "Quantum Jazz",
    "albumTitle": "End of Line",
    "url": "https://freemusicarchive.org/music/Quantum_Jazz/End_of_Line/04_-_Quantum_Jazz_-_All_About_The_Sun/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Quantum_Jazz/End_of_Line/Quantum_Jazz_-_04_-_All_About_The_Sun.mp3",
    "genre": "Jazz",
    "group": "jazz",
    "coverFile": "6d656c6f-6479-4300-9000-000000000005.png",
    "coverSource": "https://images.unsplash.com/photo-1511379938547-c1f69419868d",
    "owner": 5
  },
  {
    "id": 64572,
    "title": "Passing Fields",
    "artistName": "Quantum Jazz",
    "albumTitle": "End of Line",
    "url": "https://freemusicarchive.org/music/Quantum_Jazz/End_of_Line/05_-_Quantum_Jazz_-_Passing_Fields/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Quantum_Jazz/End_of_Line/Quantum_Jazz_-_05_-_Passing_Fields.mp3",
    "genre": "Jazz",
    "group": "jazz",
    "coverFile": "6d656c6f-6479-4300-9000-000000000005.png",
    "coverSource": "https://images.unsplash.com/photo-1511379938547-c1f69419868d",
    "owner": 5
  },
  {
    "id": 64574,
    "title": "Orbiting A Distant Planet",
    "artistName": "Quantum Jazz",
    "albumTitle": "End of Line",
    "url": "https://freemusicarchive.org/music/Quantum_Jazz/End_of_Line/07_-_Quantum_Jazz_-_Orbiting_A_Distant_Planet/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Quantum_Jazz/End_of_Line/Quantum_Jazz_-_07_-_Orbiting_A_Distant_Planet.mp3",
    "genre": "Jazz",
    "group": "jazz",
    "coverFile": "6d656c6f-6479-4300-9000-000000000005.png",
    "coverSource": "https://images.unsplash.com/photo-1511379938547-c1f69419868d",
    "owner": 5
  },
  {
    "id": 110948,
    "title": "L&H",
    "artistName": "Jahzzar",
    "albumTitle": "Kuddelmuddel",
    "url": "https://freemusicarchive.org/music/Jahzzar/Kuddelmuddel/LH_master_2/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/Music_for_Video/Jahzzar/Kuddelmuddel/Jahzzar_-_04_-_LH.mp3",
    "genre": "Synth Pop",
    "group": "kuddel",
    "coverFile": "6d656c6f-6479-4300-9000-000000000006.png",
    "coverSource": "https://images.unsplash.com/photo-1518837695005-2083093ee35b",
    "owner": 6
  },
  {
    "id": 110950,
    "title": "Not Today, Once Again",
    "artistName": "Jahzzar",
    "albumTitle": "Kuddelmuddel",
    "url": "https://freemusicarchive.org/music/Jahzzar/Kuddelmuddel/Not_Today_Once_again_2/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/Music_for_Video/Jahzzar/Kuddelmuddel/Jahzzar_-_07_-_Not_Today_Once_Again.mp3",
    "genre": "Synth Pop",
    "group": "kuddel",
    "coverFile": "6d656c6f-6479-4300-9000-000000000006.png",
    "coverSource": "https://images.unsplash.com/photo-1518837695005-2083093ee35b",
    "owner": 6
  },
  {
    "id": 164540,
    "title": "Word Up",
    "artistName": "Jahzzar",
    "albumTitle": "Super",
    "url": "https://freemusicarchive.org/music/Jahzzar/Super_1222/04_Word_Up/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/Oddio_Overplay/Jahzzar/Super/Jahzzar_-_04_-_Word_Up.mp3",
    "genre": "Synth Pop",
    "group": "super",
    "coverFile": "6d656c6f-6479-4300-9000-000000000007.png",
    "coverSource": "https://images.unsplash.com/photo-1506157786151-b8491531f063",
    "owner": 7
  },
  {
    "id": 164541,
    "title": "Comedie",
    "artistName": "Jahzzar",
    "albumTitle": "Super",
    "url": "https://freemusicarchive.org/music/Jahzzar/Super_1222/05_Comedie/",
    "fileUrl": "https://files.freemusicarchive.org/storage-freemusicarchive-org/music/Oddio_Overplay/Jahzzar/Super/Jahzzar_-_05_-_Comedie.mp3",
    "genre": "Synth Pop",
    "group": "super",
    "coverFile": "6d656c6f-6479-4300-9000-000000000007.png",
    "coverSource": "https://images.unsplash.com/photo-1506157786151-b8491531f063",
    "owner": 7
  }
];
const mysql='C:\\xampp\\mysql\\bin\\mysql.exe',dump='C:\\xampp\\mysql\\bin\\mysqldump.exe';
fs.mkdirSync(stage,{recursive:true});fs.mkdirSync(media,{recursive:true});fs.mkdirSync(destMedia,{recursive:true});
function curl(url,file,seconds=50){return new Promise((ok,fail)=>{
 const p=spawn('curl.exe',['--fail','--location','--silent','--show-error','--max-time',String(seconds),'--retry','1','--max-filesize','28000000','-o',file,url],{windowsHide:true});
 let err='';p.stderr.on('data',x=>err+=x);p.on('error',fail);p.on('exit',code=>code===0?ok():fail(Error('curl '+code+' '+err.trim().slice(0,140))));
 });}
function text(t){return t.replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"');}
function getTracks(html){let tracks=[];for(const m of html.matchAll(/data-track-info='(.*?)'/gs)){try{tracks.push(JSON.parse(m[1]));}catch{}}return tracks;}
function duration(buf){
 let pos=0;
 if(buf.toString('ascii',0,3)==='ID3'&&buf.length>10){pos=10+((buf[6]&127)<<21)+((buf[7]&127)<<14)+((buf[8]&127)<<7)+(buf[9]&127);if(buf[5]&16)pos+=10;}
 function header(i){if(i+4>buf.length||buf[i]!==255||(buf[i+1]&224)!==224)return null;const v=(buf[i+1]>>3)&3,l=(buf[i+1]>>1)&3,b=(buf[i+2]>>4)&15,s=(buf[i+2]>>2)&3;
 if(v===1||l!==1||b===0||b===15||s===3)return null;
 const br=(v===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[b];
 const sr=[44100,48000,32000][s]/(v===3?1:v===2?2:4);
 return {size:Math.floor((v===3?144:72)*br*1000/sr)+((buf[i+2]>>1)&1),time:(v===3?1152:576)/sr};}
 let found=false;for(let i=pos;i<Math.min(pos+65536,buf.length-4);i++){let h=header(i);if(h&&header(i+h.size)){pos=i;found=true;break;}}if(!found)throw Error('no continuous MP3 frames');
 let secs=0,count=0;for(let h;(h=header(pos))&&pos+h.size<=buf.length;){secs+=h.time;count++;pos+=h.size;}
 if(count<100||secs<30)throw Error('MP3 too short or truncated');if(buf.length-pos>8192)throw Error('unparsed trailing audio bytes '+(buf.length-pos));return Math.round(secs);
}
function uuid(id){return '6d656c6f-6479-4200-9000-'+String(id).padStart(12,'0');}

function q(s){return "'"+String(s).replaceAll("'","''")+"'";}
function sql(input){const r=spawnSync(mysql,['-u','root','--default-character-set=utf8mb4','-N','-B','melody_koel_db'],{input,encoding:'utf8',windowsHide:true, maxBuffer:4*1024*1024});if(r.status!==0)throw Error('MySQL '+r.stderr);return r.stdout.trim();}
function hash(b){return crypto.createHash('sha256').update(b).digest('hex');}
function escape(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');}
function licenseName(s){return 'CC '+(s.includes('/by-sa/')?'BY-SA':'BY')+' '+(s.match(/\/([0-9.]+)(?:\/|$)/)||[])[1];}
async function main(){
 const results=[];
 let cursor=0;
 async function worker(){for(;;){const t=candidates[cursor++];if(!t)return;const title=text(t.title),file=uuid(t.id)+'.mp3',dest=path.join(media,file);
 try{
 const webpage=path.join(stage,'track-'+t.id+'.html');if(!fs.existsSync(webpage))await curl(t.url,webpage,30);
 const html=fs.readFileSync(webpage,'utf8');const links=[...html.matchAll(/href=["'](https?:\/\/creativecommons\.org\/licenses\/(?:by|by-sa)\/[0-9.]+\/?(?:[a-z]{2}\/)?)(?:["'])/gi)];
 const license=links[0]?.[1]?.replace(/^http:/,'https:');if(!license)throw Error('No acceptable CC BY/BY-SA license');
 if(!fs.existsSync(dest)){const tmp=dest+'.part';await curl(t.fileUrl,tmp,75);duration(fs.readFileSync(tmp));fs.renameSync(tmp,dest);}
 const bytes=fs.readFileSync(dest),seconds=duration(bytes);const cover=path.join(media,t.coverFile);if(!fs.existsSync(cover))throw Error('Missing cover');
 results.push({id:t.id,title,artist:text(t.artistName),album:text(t.albumTitle),genre:t.genre,group:t.group,seconds,audioFile:file,bytes:bytes.length,sha256:hash(bytes),source:t.url,download:t.fileUrl,license,coverFile:t.coverFile,coverSource:t.coverSource,owner:t.owner});
 console.log('VERIFIED '+title+' '+seconds+'s '+license);
 }catch(e){console.log('SKIP '+title+' '+e.message);}}}
 await Promise.all(Array.from({length:5},worker));if(!results.length)throw Error('No licensed tracks downloaded; database unchanged');
 results.sort((a,b)=>a.id-b.id);
 const baseline=sql("SELECT COUNT(*) FROM songs WHERE is_active=1 AND review_status='APPROVED'");console.log('BEFORE '+baseline);
 const dumpPath=path.join(backup,'database-before-expansion.sql');if(!fs.existsSync(dumpPath)){
 const fd=fs.openSync(dumpPath,'wx');const r=spawnSync(dump,['-u','root','--single-transaction','--quick','--default-character-set=utf8mb4','--databases','melody_koel_db'],{stdio:['ignore',fd,'pipe'],windowsHide:true});fs.closeSync(fd);if(r.status!==0||fs.statSync(dumpPath).size<1000)throw Error('DB backup failed');
 }else if(fs.statSync(dumpPath).size<1000)throw Error('Existing dump invalid');
 for(const t of results){const from=path.join(media,t.audioFile),to=path.join(destMedia,t.audioFile);if(fs.existsSync(to)){if(hash(fs.readFileSync(to))!==t.sha256)throw Error('Media collision '+t.audioFile);}else fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);const fromCover=path.join(media,t.coverFile),toCover=path.join(destMedia,t.coverFile);if(!fs.existsSync(toCover))fs.copyFileSync(fromCover,toCover,fs.constants.COPYFILE_EXCL);}
 const statements=results.map(t=>"INSERT IGNORE INTO songs(uploader_id,title,artist,album,genre,duration_seconds,cover_url,audio_url,is_active,review_status) VALUES((SELECT id FROM users WHERE email="+q('artisttest'+t.owner+'@melody.local')+" AND role='ARTIST'),"+[t.title,t.artist,t.album,t.genre].map(q).join(',')+","+t.seconds+","+q('/MelodyKoel/media/'+t.coverFile)+","+q('/MelodyKoel/media/'+t.audioFile)+",1,'APPROVED');");
 const migration="-- Additional verified CC catalog; run after upgrade_follow_artist.sql.\nUSE melody_koel_db;\nSTART TRANSACTION;\n"+statements.join('\n')+"\nCOMMIT;\n";
 fs.writeFileSync(path.join(root,'catalog-expansion-manifest.json'),JSON.stringify(results,null,2));
 fs.writeFileSync(path.join(root,'database','catalog-expansion.sql'),migration);
 const mdPath=path.join(root,'AUDIO-CREDITS.md'),htmlPath=path.join(root,'src','main','webapp','assets','catalog','credits.html');
 for(const f of [mdPath,htmlPath]){const out=path.join(backup,path.basename(f));if(!fs.existsSync(out))fs.copyFileSync(f,out,fs.constants.COPYFILE_EXCL);}
 let md=fs.readFileSync(mdPath,'utf8');let h=fs.readFileSync(htmlPath,'utf8');
 const newRows=results.filter(t=>!h.includes(t.source));
 if(newRows.length){md=md.replace('## Editorial cover photographs',newRows.map(t=>'| '+t.title+' | '+t.artist+' | '+t.album+' | ['+licenseName(t.license)+']('+t.license+') | [Original track]('+t.source+') |').join('\n')+'\n\n## Editorial cover photographs');h=h.replace('</tbody>',newRows.map(t=>'<tr><td>'+escape(t.title)+'</td><td>'+escape(t.artist)+' · '+escape(t.album)+'</td><td><a href="'+escape(t.license)+'" target="_blank" rel="noopener noreferrer">'+escape(licenseName(t.license))+'</a></td><td><a href="'+escape(t.source)+'" target="_blank" rel="noopener noreferrer">Original track</a></td></tr>').join('')+'</tbody>');fs.writeFileSync(mdPath,md);fs.writeFileSync(htmlPath,h);}
 sql(migration);const after=sql("SELECT COUNT(*) FROM songs WHERE is_active=1 AND review_status='APPROVED'");
 const installed=sql("SELECT COUNT(*) FROM songs WHERE is_active=1 AND review_status='APPROVED' AND audio_url IN ("+results.map(t=>q('/MelodyKoel/media/'+t.audioFile)).join(',')+")");
 console.log('AFTER '+after+'; VERIFIED_ADDITIONS '+installed+' / '+results.length+'; NEW_ROWS '+(Number(after)-Number(baseline)));console.log('ALBUMS '+sql("SELECT album,artist,COUNT(*) FROM songs WHERE is_active=1 AND review_status='APPROVED' AND album IS NOT NULL AND album<>'' GROUP BY album,artist ORDER BY COUNT(*) DESC"));
 if(Number(installed)!==results.length)throw Error('Some verified rows not published, check conflicts');
 console.log('CATALOG_EXPANSION_PASS');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
