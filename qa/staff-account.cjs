const assert=require('node:assert/strict');
const base='http://127.0.0.1:8080/MelodyKoel';
let cookie='';
async function req(path,body){
 const r=await fetch(base+path,{redirect:'manual',headers:{cookie},...(body?{method:'POST',body:new URLSearchParams(body)}:{})});
 const m=r.headers.get('set-cookie')?.match(/JSESSIONID=([^;,\s]+)/);if(m)cookie='JSESSIONID='+m[1];
 return {status:r.status,location:r.headers.get('location')||'',html:await r.text()};
}
(async()=>{
 const pw=process.env.MELODY_DEMO_QA_PASSWORD;
 for(const [role,name] of [['user','CLIENTTEST'],['artist','ARTISTTEST'],['admin','ADMINTEST']]){
  const r=await req('/'+role+'/login',{email:name,password:pw});
  assert.equal(r.status,302,role+' login');assert.ok(r.location.endsWith('/'+role),role+' redirect');console.log('PASS login '+role);
 }
 for(const [path,markers] of [['/artist',['ARTISTTEST','staff-profile-menu','Release Statistics']],['/admin',['ADMINTEST','staff-profile-menu','System Overview']],['/artist/profile',['ARTISTTEST','name="csrf"','Change password']],['/admin/profile',['ADMINTEST','name="csrf"','Change password']],['/artist/stats',['Release','Pending review','account-metric']],['/admin/overview',['System','Total accounts','Locked accounts']],['/library/profile',['CLIENTTEST','Change password']]]){
 const r=await req(path);assert.equal(r.status,200,path+' '+r.html.slice(0,300));for(const m of markers)assert.ok(r.html.includes(m),path+' missing '+m);console.log('PASS '+path);
 }
 for(const role of ['artist','admin']){
  const profile=await req('/'+role+'/profile');
  const token=profile.html.match(/name="csrf" value="([^"]+)"/)?.[1];assert.ok(token);
  let r=await req('/'+role+'/profile',{username:role.toUpperCase()+'TEST',currentPassword:'incorrect-qa',newPassword:'123123',confirmPassword:'123123',csrf:token});assert.equal(r.status,200);assert.ok(r.html.includes('Current password is incorrect'));console.log('PASS incorrect password rejected '+role);
  r=await req('/'+role+'/profile',{username:'QA'});assert.equal(r.status,403);console.log('PASS missing CSRF rejected '+role);
 }
 console.log('STAFF_QA_PASS');
})().catch(e=>{console.error('STAFF_QA_FAIL',e.message);process.exitCode=1;});