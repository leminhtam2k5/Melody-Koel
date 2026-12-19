const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const root='http://localhost:8080/MelodyKoel';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'melody-featured-qa-'));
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
if(!mysql)throw Error('XAMPP mysql client not found');
const sql="SELECT s.id,COUNT(DISTINCT h.user_id),COUNT(DISTINCT f.user_id) FROM songs s LEFT JOIN listening_history h ON h.song_id=s.id LEFT JOIN favorites f ON f.song_id=s.id WHERE s.is_active=1 AND s.review_status='APPROVED' GROUP BY s.id,s.created_at ORDER BY COUNT(DISTINCT h.user_id)+COUNT(DISTINCT f.user_id) DESC,s.created_at DESC,s.id DESC LIMIT 1";
const expected=require('node:child_process').execFileSync(mysql,['-u','root','--batch','--skip-column-names','melody_koel_db','-e',sql],{encoding:'utf8'}).trim().split(/\s+/);
assert.equal(expected.length,3);
await until(async()=>{let r=await fetch(root+'/home');return r.ok&&(await r.text()).includes('data-featured-track')},'updated Home deployment');
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await nav(root+'/home');
const hero=()=>ev('(()=>{const h=document.querySelector("[data-featured-track]");return {id:h.dataset.songId,title:h.dataset.title,stats:[...h.querySelectorAll(".hero-stats b")].map(b=>b.textContent),label:h.querySelector(".hero-play-label").textContent,spin:getComputedStyle(h.querySelector(".vinyl")).animationPlayState}})()');
let a=await hero();
assert.equal(a.id,expected[0]);assert.deepEqual(a.stats,expected.slice(1));assert.equal(a.spin,'paused');assert.equal(a.label,'Play now');
console.log('PASS Featured SQL winner and counts: '+a.title+' | listeners '+a.stats[0]+' | likes '+a.stats[1]);
await ev('document.querySelector("[data-featured-play]").click()');
await wait('document.querySelector("#audio").currentTime>0.1 && !document.querySelector("#audio").paused && document.querySelector(".hero-featured").classList.contains("record-playing")','featured audio plays');
assert.equal(await ev('document.querySelector("#player-like").dataset.songId'),expected[0]);
assert.equal((await hero()).spin,'running');assert.equal((await hero()).label,'Pause');
await ev('document.querySelector("#queue-toggle").click()');
let list=await ev('[...document.querySelectorAll("#queue-list .queue-copy b")].map(b=>b.textContent)');
assert.equal(list[0],a.title);assert.equal(list.filter(t=>t===a.title).length,1);
assert.match(await ev('document.querySelector("#queue-source").textContent'),/Featured track/);
console.log('PASS Featured queue starts at the winner and avoids duplicating it');
await ev('document.querySelector("[data-featured-play]").click()');
assert.equal(await ev('document.querySelector("#audio").paused'),true);assert.equal((await hero()).spin,'paused');assert.equal((await hero()).label,'Play now');
await ev('document.querySelector("[data-featured-play]").click()');
await wait('!document.querySelector("#audio").paused && document.querySelector(".hero-featured").classList.contains("record-playing")','featured resumes');
await ev('document.querySelector("#next").click()');
await wait('document.querySelector("#player-like").dataset.songId!=='+JSON.stringify(expected[0])+' && !document.querySelector("#audio").paused','next track');
assert.equal((await hero()).spin,'paused');assert.equal((await hero()).label,'Play now');
console.log('PASS record spins only while the featured song plays, pauses or stops when changed');
await ev('document.querySelector("[data-featured-play]").click()');
await wait('document.querySelector(".hero-featured").classList.contains("record-playing")','switch back to featured');
await ev('document.documentElement.dataset.reduceMotion="true"');
assert.equal(await ev('getComputedStyle(document.querySelector(".hero-featured .vinyl")).animationName'),'none');
await ev('document.documentElement.dataset.reduceMotion="false"');
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
assert.equal(await ev('getComputedStyle(document.querySelector(".hero-featured .vinyl")).animationName'),'none');
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await ev('document.querySelector("#play-toggle").click()');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await wait('document.documentElement.scrollWidth<=window.innerWidth','mobile page width');
assert.ok(await ev('document.querySelector("[data-featured-play]").getBoundingClientRect().right<=window.innerWidth'));
console.log('PASS reduced motion and mobile layout');
await send('Emulation.clearDeviceMetricsOverride');
await ev('window.scrollTo(0,0)');
const img=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,'featured-home.png'),Buffer.from(img.data,'base64'));
console.log('FEATURED_HERO_QA_PASS');
}
run().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{try{ws?.close()}catch{}child.kill();await delay(200);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}});
