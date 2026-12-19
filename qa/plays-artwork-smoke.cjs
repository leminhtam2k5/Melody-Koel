const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const root='http://localhost:8080/MelodyKoel';
const pw=fs.readFileSync(path.join(__dirname,'..','Test-Dashboard.bat'),'utf8').match(/set "MELODY_DEMO_QA_PASSWORD=([^"\r\n]+)"/i)?.[1];
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'melody-plays-cover-qa-'));
const chrome=['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].find(fs.existsSync);
if(!chrome)throw Error('Chrome not found');
const child=spawn(chrome,['--headless=new','--mute-audio','--autoplay-policy=no-user-gesture-required','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1300,850','about:blank'],{stdio:'ignore'});
let ws;
async function until(fn,label){let last;for(let i=0;i<70;i++){try{let a=await fn();if(a)return a;}catch(e){last=e.message;}await delay(150)}throw Error(label+': '+(last||'timed out'))}
async function run(){
const port=await until(()=>fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').trim().split(/\r?\n/)[0],'CDP port');
const tab=await until(async()=>(await(await fetch('http://localhost:'+port+'/json/list')).json()).find(t=>t.type==='page'),'tab');
ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
let id=0;const pending=new Map();ws.onmessage=e=>{let m=JSON.parse(e.data);const f=pending.get(m.id);if(f){pending.delete(m.id);m.error?f[1](Error(m.error.message)):f[0](m.result)}};
function send(method,params={}){return new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error('timeout: '+method))},7000).unref()})}
async function ev(expression){const res=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);return res.result.value}
const wait=(expression,label)=>until(()=>ev(expression),label);
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setBlockedURLs',{urls:['https://fonts.googleapis.com/*','https://fonts.gstatic.com/*']});
const nav=async url=>{await send('Page.navigate',{url});await wait('document.readyState==="complete" && location.href.startsWith('+JSON.stringify(url)+')','navigation '+url)};

const mysql=['C:\\xampp\\mysql\\bin\\mysql.exe','D:\\xampp\\mysql\\bin\\mysql.exe'].find(fs.existsSync);
if(!mysql)throw Error('MySQL client missing');
const sql=q=>require('node:child_process').execFileSync(mysql,['-u','root','--batch','--skip-column-names','melody_koel_db','-e',q],{encoding:'utf8'}).trim();
const winner=()=>sql("SELECT s.id,s.play_count,COUNT(f.user_id) FROM songs s LEFT JOIN favorites f ON f.song_id=s.id WHERE s.is_active=1 AND s.review_status='APPROVED' GROUP BY s.id,s.play_count,s.created_at ORDER BY s.play_count+COUNT(f.user_id) DESC,s.created_at DESC,s.id DESC LIMIT 1").split(/\s+/);
await until(async()=>{let r=await fetch(root+'/home');return r.ok&&(await r.text()).includes('data-play-count')},'updated Home');
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await nav(root+'/home');
const expected=winner();
const h=await ev('(()=>{const h=document.querySelector("[data-featured-track]");return {id:h.dataset.songId,stats:[...h.querySelectorAll(".hero-stats b")].map(b=>b.textContent),cover:h.dataset.cover,art:h.querySelector(".hero-album-cover").getAttribute("src"),backdrop:h.querySelector(".hero-backdrop").getAttribute("src"),spin:getComputedStyle(h.querySelector(".vinyl")).animationPlayState}})()');
assert.equal(h.id,expected[0]);assert.deepEqual(h.stats,expected.slice(1));assert.equal(h.art,h.cover);assert.equal(h.backdrop,h.cover);assert.equal(h.spin,'paused');
await wait('document.querySelector(".hero-album-cover").naturalWidth>0','hero actual cover loads');
await ev('document.querySelector("[data-featured-play]").click()');
await wait('!document.querySelector("#audio").paused && document.querySelector(".hero-featured").classList.contains("record-playing")','featured plays');
await ev('document.querySelector("[data-featured-play]").click()');
assert.equal(await ev('getComputedStyle(document.querySelector(".hero-featured .vinyl")).animationPlayState'),'paused');
console.log('PASS real featured art, ranking, playback and animation');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await wait('document.documentElement.scrollWidth<=window.innerWidth','mobile hero width');
assert.ok(await ev('document.querySelector(".hero-album-cover").getBoundingClientRect().right<=innerWidth'));
await send('Emulation.clearDeviceMetricsOverride');
const img=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,'plays-featured-home.png'),Buffer.from(img.data,'base64'));
await nav(root+'/user/login');
await wait('!!document.querySelector("input[name=email]")','login page');
await ev('document.querySelector("input[name=email]").value="CLIENTTEST";document.querySelector("input[name=password]").value='+JSON.stringify(pw)+';document.querySelector("input[name=password]").form.requestSubmit()');
await wait('!!document.querySelector(".profile-mini") && !!document.querySelector("[data-featured-play]")','listener logged in');
const track=await ev('(()=>{const c=[...document.querySelectorAll(".track-card")].find(c=>c.dataset.songId!==document.querySelector("[data-featured-track]").dataset.songId&&c.dataset.cover);return {...c.dataset}})()');
const songId=Number(track.songId);assert.ok(Number.isInteger(songId)&&songId>0);
const uid=Number(sql("SELECT id FROM users WHERE username='CLIENTTEST' LIMIT 1"));assert.ok(uid>0);
const historyBefore=sql('SELECT DATE_FORMAT(played_at,"%Y-%m-%d %H:%i:%s") FROM listening_history WHERE user_id='+uid+' AND song_id='+songId);
const count=()=>Number(sql('SELECT play_count FROM songs WHERE id='+songId));
const before=count();
let tempId=null, tempName='Artwork QA '+Date.now();let countedByQA=0;
const post=(route,fields)=>ev('fetch('+JSON.stringify(root+route)+',{method:"POST",body:new URLSearchParams('+JSON.stringify(fields)+')}).then(r=>({status:r.status,ok:r.ok}))');
const readPlaylists=()=>ev('fetch('+JSON.stringify(root+'/library/playlists?format=json')+',{cache:"no-store"}).then(r=>r.json())');
const playlistMarkup=(route)=>ev('fetch('+JSON.stringify(root+route)+',{cache:"no-store"}).then(r=>r.text()).then(t=>{const d=new DOMParser().parseFromString(t,"text/html");const a=[...d.querySelectorAll(".playlist-card")].find(a=>a.getAttribute("href").endsWith("id='+tempId+'"));return a&&{initial:a.querySelector(".playlist-monogram")?.textContent,cover:a.querySelector("[data-playlist-cover]")?.getAttribute("src")||null}})');
try{
  assert.ok((await post('/library/create',{name:tempName})).ok);
  tempId=String((await readPlaylists()).find(p=>p.name===tempName).id);
  assert.deepEqual(await playlistMarkup('/home'),{initial:'A',cover:null});
  assert.deepEqual(await playlistMarkup('/library/playlists'),{initial:'A',cover:null});
  assert.ok((await post('/library/add?format=json',{playlistId:tempId,songId:String(songId)})).ok);
  assert.deepEqual(await playlistMarkup('/home'),{initial:'A',cover:track.cover});
  assert.deepEqual(await playlistMarkup('/library/playlists'),{initial:'A',cover:track.cover});
  assert.ok((await post('/library/remove',{playlistId:tempId,songId:String(songId)})).ok);
  assert.deepEqual(await playlistMarkup('/home'),{initial:'A',cover:null});
  console.log('PASS playlist automatically uses its track cover and returns to a monogram when empty');
  await ev('window.qaPlayResults=[];(()=>{const original=window.fetch;window.fetch=async(...args)=>{let r=await original(...args);if(String(args[0]).endsWith("/library/played")&&args[1]?.body?.get("countPlay")==="true"&&r.status===204)window.qaPlayResults.push(args[1].body.get("songId"));return r}})()');
  await ev('document.querySelector(".track-card[data-song-id=\\"'+songId+'\\"] .play-track").click()');
  await wait('!document.querySelector("#audio").paused && document.querySelector("#audio").currentTime>.2','track plays');
  assert.ok(sql('SELECT COUNT(*) FROM listening_history WHERE user_id='+uid+' AND song_id='+songId)==='1');
  await ev('document.querySelector("#audio").currentTime=75');
  await wait('document.querySelector("#audio").currentTime>75.2','seek ahead');
  await ev('document.querySelector("#play-toggle").click()');
  assert.equal(count(),before);
  console.log('PASS seeking past 30s and pausing did not increment play count; history exists');
  await ev('document.querySelector("#audio").playbackRate=4;document.querySelector("#play-toggle").click()');
  await wait('document.querySelector("#audio").currentTime>82','partial listen');
  await ev('document.querySelector("#play-toggle").click()');
  assert.equal(count(),before);
  await ev('document.querySelector("#play-toggle").click()');
  await wait('window.qaPlayResults.length===1','qualified play recorded');
  countedByQA=1;assert.equal(count(),before+1);
  await ev('document.querySelector("#play-toggle").click()');
  await ev('document.querySelector("#play-toggle").click()');await delay(500);
  assert.equal(count(),before+1);
  console.log('PASS one qualified play after 30 seconds of real media, no duplicates on pause/resume');
  await ev('document.querySelector("#repeat").click();document.querySelector("#repeat").click();document.querySelector("#audio").currentTime=document.querySelector("#audio").duration-.25');
  await wait('document.querySelector("#audio").currentTime<4 && !document.querySelector("#audio").paused && document.querySelector("#repeat").dataset.repeatMode==="one"','repeat one restarts');
  await ev('document.querySelector("#audio").playbackRate=4');
  await wait('window.qaPlayResults.length===2','second qualified play on repeat');
  countedByQA=2;assert.equal(count(),before+2);
  await ev('document.querySelector("#play-toggle").click()');
  console.log('PASS repeat one records a second qualified listen without new servlet');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await wait('document.documentElement.scrollWidth<=innerWidth','mobile width');
} finally {
  try{const played=await ev('window.qaPlayResults||[]');countedByQA=played.filter(s=>Number(s)===songId).length;await ev('document.querySelector("#audio").pause()');}catch{}
  if(countedByQA)sql('UPDATE songs SET play_count=GREATEST(CAST(play_count AS SIGNED)-'+countedByQA+',0) WHERE id='+songId);
  if(historyBefore){assert.match(historyBefore,/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);sql("UPDATE listening_history SET played_at='"+historyBefore+"' WHERE song_id="+songId+" AND user_id="+uid)}
  else sql('DELETE FROM listening_history WHERE song_id='+songId+' AND user_id='+uid);
  if(tempId)assert.ok((await post('/library/delete',{playlistId:tempId})).ok);
  console.log('PASS QA-only play counts, history and temporary playlist cleaned up');
}
console.log('PLAYS_AND_ARTWORK_QA_PASS');
}
run().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{try{ws?.close()}catch{}child.kill();await delay(200);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}});
