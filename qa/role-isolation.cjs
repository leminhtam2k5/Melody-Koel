const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const base='http://127.0.0.1:8080/MelodyKoel';
let cookie='';
const pw=process.env.MELODY_DEMO_QA_PASSWORD;
const roles=[['user','CLIENTTEST','/user'],['artist','ARTISTTEST','/artist'],['admin','ADMINTEST','/admin']];
async function request(path,body){
 const options={redirect:'manual',headers:{cookie}};
 if(body){options.method='POST';options.body=new URLSearchParams(body);}
 const r=await fetch(base+path,options);
 const sc=r.headers.get('set-cookie');if(sc){const m=sc.match(/JSESSIONID=([^;,\s]+)/);if(m)cookie='JSESSIONID='+m[1];}
 return {status:r.status,location:r.headers.get('location')||'',html:await r.text()};
}
async function login(role,name){let r=await request('/'+role+'/login',{email:name,password:pw});assert.ok([302,303].includes(r.status),role+' login '+r.status);assert.ok(r.location.endsWith('/'+role),role+' redirect '+r.location);console.log('PASS login '+role);}
async function page(path,marker){let r=await request(path);assert.equal(r.status,200,path);assert.ok(r.html.includes(marker),path+' missing '+marker);return r;}
function sql(s){let r=spawnSync('C:\\xampp\\mysql\\bin\\mysql.exe',['-u','root','-N','-B','melody_koel_db'],{input:s,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error('QA SQL failed '+(r.stderr||r.error));return r.stdout.trim();}
(async()=>{
 if(!pw)throw Error('missing test password');
 for(const [role,name] of roles)await login(role,name);
 for(let i=0;i<3;i++)for(const [role,name,path] of roles)await page(path,name);
 await page('/library/profile','CLIENTTEST');await page('/admin/reviews','ADMINTEST');
 console.log('PASS all three portals with one cookie, repeated GET/refresh and protected pages');
 const tag='QA-delete-'+randomUUID();
 let own,foreign;
 try{
  const ids=sql("INSERT INTO songs(title,artist,album,genre,duration_seconds,audio_url,is_active,review_status,uploader_id) SELECT '"+tag+"','QA fixture','','',0,'/MelodyKoel/media/00000000-0000-0000-0000-000000000000.mp3',0,'PENDING',id FROM users WHERE email='artist@melody.local' AND role='ARTIST'; SELECT LAST_INSERT_ID(); INSERT INTO songs(title,artist,album,genre,duration_seconds,audio_url,is_active,review_status,uploader_id) VALUES ('"+tag+"-foreign','QA fixture','','',0,'/MelodyKoel/media/00000000-0000-0000-0000-000000000001.mp3',0,'PENDING',NULL); SELECT LAST_INSERT_ID();").split(/\s+/);
  [own,foreign]=ids;assert.match(own,/^[1-9]\d*$/);assert.match(foreign,/^[1-9]\d*$/);
  const artist=await page('/artist','Delete track');assert.ok(artist.html.includes(tag));
  const csrf=artist.html.match(/name="csrf" value="([^"]+)"/)?.[1];assert.ok(csrf);
  let r=await request('/artist',{action:'delete',id:own});assert.equal(r.status,403);
  r=await request('/artist',{action:'delete',id:foreign,csrf});assert.equal(r.status,404);
  assert.equal(sql("SELECT COUNT(*) FROM songs WHERE title='"+tag+"-foreign';"),'1');
  r=await request('/artist',{action:'delete',id:own,csrf});assert.ok([302,303].includes(r.status));assert.ok(r.location.includes('deleted=1'));
  assert.equal(sql("SELECT COUNT(*) FROM songs WHERE title='"+tag+"';"),'0');
  let p=await page('/artist?deleted=1','Track deleted successfully.');assert.ok(!p.html.includes(tag));
  console.log('PASS delete own test track; reject missing CSRF and non-owned track');
 }finally{sql("DELETE FROM songs WHERE artist='QA fixture' AND title IN ('"+tag+"','"+tag+"-foreign');");}
 let r=await request('/artist/logout');assert.ok([302,303].includes(r.status));assert.ok(r.location.endsWith('/artist/login'));
 await page('/user','CLIENTTEST');await page('/admin','ADMINTEST');
 r=await request('/artist');assert.ok([302,303].includes(r.status));assert.ok(r.location.endsWith('/artist/login'));
 console.log('PASS logout Artist leaves Client/Admin signed in');
 await login('artist','ARTISTTEST');
 r=await request('/admin/logout');assert.ok([302,303].includes(r.status));
 await page('/artist','ARTISTTEST');await page('/user','CLIENTTEST');
 r=await request('/admin');assert.ok([302,303].includes(r.status));
 console.log('PASS logout Admin leaves Client/Artist signed in');
 console.log('ROLE_QA_PASS');
})().catch(e=>{console.error('ROLE_QA_FAIL',e.message);process.exitCode=1;});