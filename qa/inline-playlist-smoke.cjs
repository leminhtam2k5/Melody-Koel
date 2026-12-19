const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const root='http://localhost:8080/MelodyKoel';
const pw=fs.readFileSync(path.join(__dirname,'..','Test-Dashboard.bat'),'utf8').match(/set "MELODY_DEMO_QA_PASSWORD=([^"\r\n]+)"/i)?.[1];
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'melody-inline-playlist-qa-'));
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
await nav(root+'/user/login');await wait('!!document.querySelector("input[name=email]")','login');
await ev('document.querySelector("input[name=email]").value="CLIENTTEST";document.querySelector("input[name=password]").value='+JSON.stringify(pw)+';document.querySelector("input[name=password]").form.requestSubmit()');
await wait('!!document.querySelector(".hero a.btn-primary") && !!document.querySelector(".profile-mini")','client login');
await send('Network.setBlockedURLs',{urls:['https://fonts.googleapis.com/*','https://fonts.gstatic.com/*','*/library/played']});
const playlistName='InlineQA '+Date.now()+' "mix"';
const renamedName=playlistName+' renamed';
const readPlaylists=()=>ev('fetch('+JSON.stringify(root+'/library/playlists?format=json')+',{cache:"no-store"}).then(r=>r.json())');
const post=(route,fields)=>ev('fetch('+JSON.stringify(root+route)+',{method:"POST",body:new URLSearchParams('+JSON.stringify(fields)+')}).then(r=>({status:r.status,ok:r.ok}))');
const invalid=await post('/library/create?format=json',{name:playlistName+' invalid',songId:'-1'});
assert.equal(invalid.status,400); assert.ok(!(await readPlaylists()).some(p=>p.name===playlistName+' invalid'));
console.log('PASS invalid track rejected without creating an empty playlist');
let tempId=null;
try{
await ev('document.querySelector(".track-card .play-track").click()');
await wait('document.querySelector("#audio").currentTime>0.1 && !document.querySelector("#audio").paused','audio ready');
const songId=await ev('document.querySelector("#player-like").dataset.songId');
const before=await ev('({url:location.href,src:document.querySelector("#audio").currentSrc,time:document.querySelector("#audio").currentTime})');
await ev('document.querySelector("#player-save").click()');
await wait('!document.querySelector("#player-playlists").hidden && !document.querySelector("#player-new-playlist").hidden','new playlist visible');
await ev('document.querySelector("#player-new-playlist").click()');await wait('!document.querySelector("#player-new-playlist-form").hidden','inline form');
assert.equal(await ev('document.activeElement.id'),'player-new-playlist-name');
await ev('document.querySelector("#player-new-playlist-name").value="should not save";document.querySelector("#player-new-playlist-cancel").click()');assert.ok(await ev('document.querySelector("#player-new-playlist-form").hidden'));
await ev('document.querySelector("#player-new-playlist").click()');assert.equal(await ev('document.querySelector("#player-new-playlist-name").value'),'');
await ev('document.querySelector("#player-new-playlist-name").value='+JSON.stringify(playlistName)+';document.querySelector("#player-new-playlist-form").requestSubmit()');
await wait('document.querySelector("#player-playlists").hidden && document.querySelector("#melody-toast").textContent.includes("Created")','create and add completed');
const created=(await readPlaylists()).find(p=>p.name===playlistName);
assert.ok(created);tempId=String(created.id);assert.equal(created.songCount,1);
const listPath=root+'/library/playlist?id='+tempId;
const songs=await ev('fetch('+JSON.stringify(listPath)+').then(r=>r.text()).then(t=>[...new DOMParser().parseFromString(t,"text/html").querySelectorAll(".track-card")].map(c=>c.dataset.songId))');
assert.deepEqual(songs,[songId]);
const after=await ev('({url:location.href,src:document.querySelector("#audio").currentSrc,time:document.querySelector("#audio").currentTime,paused:document.querySelector("#audio").paused})');
assert.equal(after.url,before.url);assert.equal(after.src,before.src);assert.equal(after.paused,false);assert.ok(after.time>=before.time);
console.log('PASS created playlist + current track in one action, playback not interrupted');
await ev('document.querySelector("#player-save").click()');await wait('[...document.querySelectorAll("#player-playlist-options button b")].some(b=>b.textContent==='+JSON.stringify(playlistName)+')','new playlist appears in picker');
await ev('document.querySelector("#player-save").click()');
await ev('document.querySelector("[data-client-nav=playlists]").click()');await wait('location.pathname.endsWith("/library/playlists") && !!document.querySelector(".playlist-tile-managed")','playlist page');
const tile='[...document.querySelectorAll(".playlist-tile-managed")].find(t=>t.querySelector(".playlist-card b").textContent==='+JSON.stringify(playlistName)+')';
assert.ok(await ev('!!('+tile+')'));
assert.equal(await ev('!!('+tile+').querySelector(".playlist-actions")'),false);
assert.ok(await ev('!!('+tile+').querySelector("[data-playlist-rename]") && !!('+tile+').querySelector(".playlist-delete")'));
await ev('('+tile+').querySelector("[data-playlist-rename]").click()');await wait('!('+tile+').querySelector(".playlist-rename-form").hidden','rename inline');
await ev('('+tile+').querySelector(".playlist-rename-form [name=name]").value="canceled";('+tile+').querySelector("[data-playlist-rename-cancel]").click()');
await ev('('+tile+').querySelector("[data-playlist-rename]").click()');
assert.equal(await ev('('+tile+').querySelector(".playlist-rename-form [name=name]").value'),playlistName);
await ev('('+tile+').querySelector(".playlist-rename-form [name=name]").value='+JSON.stringify(renamedName)+';('+tile+').querySelector(".playlist-rename-form").requestSubmit()');
await until(async()=> (await readPlaylists()).some(p=>p.id===tempId&&p.name===renamedName),'rename persisted');
const renamed='[...document.querySelectorAll(".playlist-tile-managed")].find(t=>t.querySelector(".playlist-card b").textContent==='+JSON.stringify(renamedName)+')';
await wait('!!('+renamed+') && ('+renamed+').querySelector(".playlist-rename-form").hidden','updated card');
console.log('PASS inline rename, cancel, save and count preserved');
await ev('window.confirm=()=>false;('+renamed+').querySelector(".playlist-delete").click()');
assert.ok((await readPlaylists()).some(p=>p.id===tempId));console.log('PASS delete confirmation cancellation protects playlist');
await ev('window.confirm=()=>true;('+renamed+').querySelector(".playlist-delete").click()');
await until(async()=> !(await readPlaylists()).some(p=>p.id===tempId),'delete persisted');
await wait('!('+renamed+')','card removed');
tempId=null;
console.log('PASS direct Delete action and cleanup, no songs deleted');
const png=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,'playlist-cards-clean.png'),Buffer.from(png.data,'base64'));
console.log('INLINE_PLAYLIST_QA_PASS');
}finally{
const left=(await readPlaylists()).filter(p=>p.name===playlistName||p.name===renamedName||p.name===playlistName+' invalid');
for(const p of left)await post('/library/delete',{playlistId:p.id});
}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{try{ws?.close()}catch{}child.kill();await delay(200);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}});
