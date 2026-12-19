// Read-only smoke test of the newly packaged WAR. No deployment to the live Tomcat.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), baseDir=path.join(root,'target','defense-qa-tomcat');
const home='C:\\Users\\ADMIN\\Downloads\\apache-tomcat-10.1.57-windows-x64\\apache-tomcat-10.1.57';
const java='C:\\Users\\ADMIN\\Downloads\\jdk17\\jdk-17.0.21.1+2\\bin\\java.exe';
const port=18089,origin='http://127.0.0.1:'+port,base=origin+'/MelodyKoel';
const pw=process.env.MELODY_DEMO_QA_PASSWORD || fs.readFileSync(path.join(root,'Test-Dashboard.bat'),'utf8').match(/set "MELODY_DEMO_QA_PASSWORD=([^"\r\n]+)"/i)?.[1];
let child, cookie='', log;
function inUse(){return new Promise(resolve=>{const s=net.connect(port,'127.0.0.1');s.once('connect',()=>{s.destroy();resolve(true)});s.once('error',()=>resolve(false));});}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function request(route,body){const r=await fetch(base+route,{redirect:'manual',headers:{cookie},...(body?{method:'POST',body:new URLSearchParams(body)}:{})});
const m=r.headers.get('set-cookie')?.match(/JSESSIONID=([^;,\s]+)/);if(m)cookie='JSESSIONID='+m[1];return {status:r.status,location:r.headers.get('location')||'',html:await r.text()};}
async function page(route,has=[],absent=[]){const r=await request(route);assert.equal(r.status,200,route+' HTTP');for(const marker of has)assert.ok(r.html.includes(marker),route+' missing '+marker);for(const marker of absent)assert.ok(!r.html.includes(marker),route+' unexpected '+marker);console.log('PASS '+route);return r.html;}
async function status(route,code){const r=await request(route);assert.equal(r.status,code,route+' status');console.log('PASS '+route+' => '+code);return r;}
async function login(role,alias){const r=await request('/'+role+'/login',{email:alias,password:pw});assert.equal(r.status,302,role+' login (verify MySQL and existing demo accounts)');assert.ok(r.location.endsWith('/'+role));console.log('PASS login '+role);}
(async()=>{
 if(!pw)throw Error('Existing QA credential unavailable');
 if(await inUse())throw Error('Port '+port+' already in use; no process changed');
 for(const d of ['conf','webapps','logs','temp','work'])fs.mkdirSync(path.join(baseDir,d),{recursive:true});
 fs.cpSync(path.join(home,'conf'),path.join(baseDir,'conf'),{recursive:true,force:true});
 fs.writeFileSync(path.join(baseDir,'conf','server.xml'),`<Server port="-1"><Service name="Catalina"><Connector address="127.0.0.1" port="${port}" protocol="HTTP/1.1" connectionTimeout="20000"/><Engine name="Catalina" defaultHost="localhost"><Host name="localhost" appBase="webapps" unpackWARs="true" autoDeploy="false" deployOnStartup="true"/></Engine></Service></Server>`);
 fs.copyFileSync(path.join(root,'target','MelodyKoel.war'),path.join(baseDir,'webapps','MelodyKoel.war'));
 log=fs.openSync(path.join(baseDir,'logs','console.log'),'w');
 child=spawn(java,['-Dcatalina.home='+home,'-Dcatalina.base='+baseDir,'-Djava.io.tmpdir='+path.join(baseDir,'temp'),'-cp',path.join(home,'bin','bootstrap.jar')+';'+path.join(home,'bin','tomcat-juli.jar'),'org.apache.catalina.startup.Bootstrap','start'],{stdio:['ignore',log,log],windowsHide:true});
 let up=false;for(let i=0;i<40;i++){try{const r=await request('/user/login');if(r.status===200){up=true;break;}}catch{}if(child.exitCode!==null)break;await sleep(500);}if(!up)throw Error('Isolated Tomcat did not start; inspect target/defense-qa-tomcat/logs/console.log');
 await page('/user/login');await page('/artist/login');await page('/admin/login');
 const guest=await status('/artist',302);assert.ok(guest.location.includes('/artist/login'));
 const guestAdmin=await status('/admin',302);assert.ok(guestAdmin.location.includes('/admin/login'));
 await page('/home'); const browse=await page('/browse',['Genres']);
 await page('/search?q=Pop');await page('/search?genre=Pop');
 const manifestPath=path.join(root,'catalog-manifest.json');
 if(fs.existsSync(manifestPath)){
   const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
   const all=await page('/search',['Music credits'],['SoundHelix Song','Audio: SoundHelix']);
   for(const t of manifest)assert.ok(all.includes('/MelodyKoel/media/'+t.audioFile),'Missing catalog track '+t.title);
   console.log('PASS all '+manifest.length+' catalog tracks listed');
   const covers=new Set();
   for(const t of manifest){
     const media=await fetch(base+'/media/'+t.audioFile,{headers:{Range:'bytes=0-1023'}});
     assert.equal(media.status,206,t.title+' media HTTP');assert.equal(media.headers.get('content-type'),'audio/mpeg');
     const bytes=Buffer.from(await media.arrayBuffer());
     const expected=fs.readFileSync(path.join(root,'catalog-media',t.audioFile)).subarray(0,1024);
     assert.ok(bytes.equals(expected),t.title+' media mismatch');
     if(!covers.has(t.coverFile)){const c=await fetch(base+'/media/'+t.coverFile);assert.equal(c.status,200);assert.equal(c.headers.get('content-type'),'image/png');assert.equal(Buffer.from(await c.arrayBuffer()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');covers.add(t.coverFile);}
   }
   console.log('PASS '+manifest.length+' audio range responses and '+covers.size+' PNG covers');
   await page('/assets/catalog/credits.html',['Creative Commons','Original track']);
   for(const genre of new Set(manifest.map(t=>t.genre)))await page('/search?genre='+encodeURIComponent(genre),[genre]);
 }
 const album=browse.match(/href="([^"]*\/search\?album=[^"]+)"/);if(album){const route=album[1].replace(/^.*?\/MelodyKoel/,'').replaceAll('&amp;','&');await page(route);}else console.log('SKIP actual album link: empty catalog');
 await login('user','CLIENTTEST');
 await page('/user',['CLIENTTEST']);await page('/library/favorites',['Liked Songs']);
 const playlists=await page('/library/playlists',['Your Playlists']);
 const pl=playlists.match(/href="[^"]*\/library\/playlist\?id=(\d+)"/);
 if(pl)await page('/library/playlist?id='+pl[1]);else console.log('SKIP existing playlist detail: no playlist');
 await status('/library/playlist?id=999999999',404);
 await page('/library/history',['Recently Played']);await page('/library/profile');await page('/library/stats');await page('/library/settings');
 await login('artist','ARTISTTEST');
 await page('/artist',['ARTISTTEST','id="releases"','id="upload"','id="albums"']);
 const releases=await page('/artist?tab=releases',['id="releases"'],['id="upload"','id="albums"']);
 await page('/artist?tab=upload',['id="upload"'],['id="releases"','id="albums"']);
 await page('/artist?tab=albums',['id="albums"'],['id="releases"','id="upload"']);
 await status('/artist?tab=bogus',400);await status('/artist?tab=releases&edit=999999999',404);await status('/artist?tab=releases&edit=abc',400);
 const ed=releases.match(/tab=releases&amp;edit=(\d+)/);if(ed)await page('/artist?tab=releases&edit='+ed[1],['<details open>']);else console.log('SKIP owned artist edit: no releases');
 await page('/artist/profile',['ARTISTTEST']);
 await login('admin','ADMINTEST');const catalog=await page('/admin',['ADMINTEST','All tracks']);
 const song=catalog.match(/\/admin\?edit=(\d+)/);if(song)await page('/admin?edit='+song[1],['value="update"']);else console.log('SKIP admin edit: no tracks');
 await status('/admin?edit=999999999',404);
 await page('/admin/reviews');await page('/admin/genres');await page('/admin/accounts');await page('/admin/profile');
 await status('/WEB-INF/views/client/ClientHome.jsp',404);
 // Session separation: earlier sessions still work after other portal logins.
 await page('/user',['CLIENTTEST']);await page('/artist?tab=releases',['ARTISTTEST']);
 console.log('DEFENSE_ROUTE_QA_PASS (read-only, isolated WAR)');
})().catch(e=>{console.error('DEFENSE_ROUTE_QA_FAIL',e.message);process.exitCode=1;}).finally(()=>{if(child&&child.exitCode===null)child.kill();if(log!==undefined)fs.closeSync(log);});
