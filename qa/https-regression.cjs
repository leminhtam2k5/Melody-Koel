const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');

const fixtures = path.join(__dirname,'../target/e2e-20261213');
const app = '/MelodyKoel';
const runtime = '127.0.0.1';
const upstreamPort = 18086;

// Exercise a same-origin HTTPS POST through a disposable local TLS/auth gateway.
// Its authorization token is held only in memory. This does not use Cloudflare.
async function main() {
  const auth = 'Basic '+randomBytes(24).toString('base64');
  const server = https.createServer({
    pfx:fs.readFileSync(path.join(fixtures,'tls-qa.p12')),
    passphrase:'isolated-test-only'
  },(request,response)=>{
    if(request.headers.authorization!==auth){
      response.writeHead(401,{'WWW-Authenticate':'Basic realm="Isolated Melody QA"'}).end();
      return;
    }
    const headers={...request.headers,'x-forwarded-proto':'https'};
    delete headers.authorization;
    const upstream=http.request({host:runtime,port:upstreamPort,path:request.url,method:request.method,headers},result=>{
      response.writeHead(result.statusCode,result.headers);
      result.pipe(response);
    });
    upstream.on('error',()=>response.writeHead(502).end());
    request.pipe(upstream);
  });
  await new Promise((resolve,reject)=>server.listen(0,runtime,resolve).on('error',reject));
  const port=server.address().port;
  const origin='https://'+runtime+':'+port;
  const ca=fs.readFileSync(path.join(fixtures,'tls-qa-cert.pem'));
  const stamp='TlsQA'+Date.now().toString(36);
  const testPassword=randomBytes(16).toString('hex');
  const mp3=fs.readFileSync(path.join(fixtures,'qa-tone.mp3'));
  class Client {
    cookie='';
    async request(route,form=null,more={},protectedRequest=true){
      const headers={...more};
      if(protectedRequest) headers.Authorization=auth;
      if(this.cookie)headers.Cookie=this.cookie;
      let body;
      if(form instanceof FormData){
        const encoded=new Request(origin,{method:'POST',body:form});
        headers['Content-Type']=encoded.headers.get('content-type');
        body=Buffer.from(await encoded.arrayBuffer());
      } else if(form) {
        headers['Content-Type']='application/x-www-form-urlencoded';
        body=Buffer.from(new URLSearchParams(form).toString());
      }
      if(body){
        headers.Origin=origin;
        headers['Content-Length']=body.length;
      }
      return new Promise((resolve,reject)=>{
        const request=https.request(origin+app+route,{ca,agent:false,method:body?'POST':'GET',headers},response=>{
          if(response.headers['set-cookie'])this.cookie=response.headers['set-cookie'][0].split(';')[0];
          const chunks=[];
          response.on('data',chunk=>chunks.push(chunk));
          response.on('end',()=>resolve({status:response.statusCode,headers:response.headers,body:Buffer.concat(chunks)}));
        });
        request.setTimeout(7000,()=>request.destroy(new Error('HTTPS test timed out')));
        request.on('error',reject);
        request.end(body);
      });
    }
  }
  const body=result=>result.body.toString('utf8');
  const redirect=(result,route)=>{
    assert.equal(result.status,302);
    assert.equal(new URL(result.headers.location,origin).href,origin+app+route);
  };
  const log=(name,evidence)=>console.log(JSON.stringify({name,result:'PASS',evidence}));
  async function databaseState(phase,id,status,active){
    const probe=process.env.MELODY_QA_DB_PROBE;
    if(!probe)return;
    const query=path.join(probe,phase+'.id'), result=path.join(probe,phase+'.tsv');
    fs.writeFileSync(query,id,{flag:'wx'});
    const deadline=Date.now()+10000;
    while(!fs.existsSync(result)&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,75));
    const row=fs.readFileSync(result,'utf8').trim().split(/\s+/);
    assert.deepEqual(row,[id,status,String(active)]);
    log('MariaDB '+phase,{id,reviewStatus:status,isActive:active});
  }
  try {
    const artist=new Client(), listener=new Client(), admin=new Client(), guest=new Client();
    assert.equal((await guest.request('/',null,{},false)).status,401);
    for(const [role,client] of [['artist',artist],['user',listener]])
      redirect(await client.request('/'+role+'/register',{username:stamp+role,email:(stamp+role).toLowerCase()+'@example.invalid',password:testPassword}),'/'+role);
    const demo={email:'admin@melody.local',password:process.env.MELODY_QA_ADMIN_PASSWORD};
    assert.ok(demo.password,'Set MELODY_QA_ADMIN_PASSWORD to the isolated demo administrator password.');
    redirect(await admin.request('/admin/login',demo),'/admin');
    assert.match(body(await admin.request('/admin')),/Manage your <em>library/);
    log('TLS gate and independent role sessions',{unauthenticated:401,adminCatalog:true,secureOrigin:origin});
    for(const [route,heading,excluded] of [
      ['reviews','Track moderation','aria-label="Accounts"'],['genres','Genre management','aria-label="Track submissions"'],
      ['accounts','Account management','aria-label="Genres"']
    ]){
      const r=await admin.request('/admin/'+route);
      assert.equal(r.status,200);
      assert.ok(body(r).includes('<h1>'+heading+'</h1>')&&!body(r).includes(excluded));
      assert.equal((await listener.request('/admin/'+route)).status,403);
    }
    assert.equal((await admin.request('/admin/reviews',{action:'lock',id:1})).status,400);
    assert.equal((await admin.request('/admin',{action:'create',title:' ',artist:stamp,duration:0,audioUrl:'https://example.invalid/audio.mp3'})).status,400);
    assert.equal((await admin.request('/admin',{action:'update',id:987654321,title:stamp,artist:stamp,duration:8,audioUrl:'https://example.invalid/audio.mp3'})).status,404);
    for(const route of ['/','/user/login','/user/register','/artist/login','/artist/register','/admin/login']){
      const r=await guest.request(route);assert.equal(r.status,200);assert.match(body(r),/rel="icon"[^>]+melody\.svg/);
    }
    assert.equal((await guest.request('/assets/images/melody.svg')).status,200);
    log('canonical staff destinations, access, catalog validation and portal favicon',{views:3,wrongRole:403,invalidAction:400,unknownTrack:404,brandedPages:6});
    const cachedDemo='/media/4d656c6f-6479-4000-8000-000000000012.mp3';
    assert.equal((await guest.request(cachedDemo)).status,404);
    const cacheTitle=stamp+' Cache fallback';
    redirect(await admin.request('/admin',{
      action:'create',title:cacheTitle,artist:stamp,duration:8,audioUrl:app+cachedDemo
    }),'/admin?notice=create');
    const cacheLookup=await guest.request(cachedDemo);
    assert.equal(cacheLookup.status,302);
    assert.equal(cacheLookup.headers.location,'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3');
    const catalog=body(await admin.request('/admin'));
    const cacheId=catalog.match(new RegExp(cacheTitle+'[\\s\\S]*?name="id" value="(\\d+)"'))?.[1];
    assert.ok(cacheId);
    redirect(await admin.request('/admin',{action:'delete',id:cacheId}),'/admin?notice=delete');
    assert.equal((await guest.request(cachedDemo)).status,404);
    log('missing demo cache respects normal media access and keeps original URL',{noAuthorizedRow:404,availableFallback:cacheLookup.status,hiddenAgain:404});
    const title=stamp+' Test Tone';
    const form=new FormData();
    form.set('title',title);
    form.set('duration','8');
    form.set('audio',new Blob([mp3],{type:'audio/mpeg'}),'qa-tone.mp3');
    redirect(await artist.request('/artist/upload',form),'/artist?uploaded=1');
    const release=body(await artist.request('/artist'));
    const id=release.match(new RegExp(title+'[\\s\\S]*?name="id" value="(\\d+)"'))?.[1];
    const media=release.match(new RegExp(title+'[\\s\\S]*?src="/MelodyKoel(/media/[^"]+\\.mp3)"'))?.[1];
    assert.ok(id&&media&&release.includes('PENDING'));
    await databaseState('pending',id,'PENDING',0);
    assert.equal((await listener.request(media)).status,404);
    assert.equal((await artist.request('/admin/reviews',{action:'approve',id})).status,403);
    redirect(await admin.request('/admin/reviews',{action:'approve',id}),'/admin/reviews?notice=approve');
    await databaseState('approved',id,'APPROVED',1);
    assert.match(body(await admin.request('/admin/reviews?notice=approve')),/Track approved and published/);
    assert.ok(body(await listener.request('/search?q='+stamp)).includes(title));
    const range=await listener.request(media,null,{Range:'bytes=0-1023'});
    assert.equal(range.status,206);assert.deepEqual(range.body,mp3.subarray(0,1024));
    assert.equal(range.headers['content-range'],'bytes 0-1023/'+mp3.length);
    log('HTTPS upload, same-origin approve and published audio',{id,approvalFields:['action','id'],wrongRole:403,pendingMedia:404,exactRange:range.headers['content-range']});
    redirect(await listener.request('/library/create',{name:stamp+' Playlist'}),'/library/playlists?notice=created');
    const list=body(await listener.request('/library/playlists'));
    const playlist=list.match(new RegExp('playlist\\?id=(\\d+)"[^>]*><span[^>]*>[^<]*</span><b>'+stamp+' Playlist'))?.[1];
    assert.ok(playlist&&list.includes('Manage playlist')&&list.includes('Delete playlist'));
    const route='/library/playlist?id='+playlist;
    assert.match(body(await listener.request(route)),/data-play-all\s+disabled/);
    redirect(await listener.request('/library/add',{playlistId:playlist,songId:id}),route+'&notice=added');
    const populated=body(await listener.request(route));
    assert.match(populated,/data-play-all\s*>/);assert.match(populated,/<p>1 song<\/p>/);
    for(const desired of [true,true,false,false]){
      const r=await listener.request('/library/favorite',{songId:id,liked:desired});
      assert.deepEqual(JSON.parse(body(r)),{success:true,liked:desired});
      assert.deepEqual(JSON.parse(body(await listener.request('/library/liked-ids'))),desired?[Number(id)]:[]);
    }
    redirect(await listener.request('/library/delete',{playlistId:playlist}),'/library/playlists?notice=deleted');
    assert.equal((await listener.request(route)).status,404);
    redirect(await admin.request('/admin/reviews',{action:'reject',id,note:'Isolated TLS regression'}),'/admin/reviews?notice=reject');
    await databaseState('rejected',id,'REJECTED',0);
    assert.equal((await guest.request(media)).status,404);
    log('playlist controls, repeat-safe favorites and moderation revoke',{emptyPlayAllDisabled:true,populatedPlayAllEnabled:true,delete404:true,favoriteStates:[true,true,false,false],rejectedMedia:404});
  } finally {
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
