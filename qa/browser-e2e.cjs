const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const root = 'http://127.0.0.1:18086/MelodyKoel';
const context = '/MelodyKoel';
const fixtureDir = path.resolve('target/e2e-20261213');
const evidence = path.resolve(process.env.MELODY_QA_BROWSER_EVIDENCE || process.argv[2] || 'QA-evidence-20261213/browser-e2e');
const results = path.join(evidence,'assertions.jsonl');
const ports={guest:Number(process.env.MELODY_QA_GUEST_BROWSER_PORT||19334),user:Number(process.env.MELODY_QA_USER_BROWSER_PORT||19335),
  artist:Number(process.env.MELODY_QA_ARTIST_BROWSER_PORT||19336),admin:Number(process.env.MELODY_QA_ADMIN_BROWSER_PORT||19337)};
const headed=process.env.MELODY_QA_HEADED==='1';
const fixtureSet=JSON.parse(fs.readFileSync(path.join(fixtureDir,'playback-fixtures.json'),'utf8'));
const stamp='BrowserQA'+Date.now().toString(36)+randomBytes(3).toString('hex');
const password=randomBytes(18).toString('hex');
const q=JSON.stringify;

class Page {
  serial=0;
  pending=new Map();
  events=[];
  pausedRequests=[];
  async connect(port) {
    const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(4000)})).json();
    const target=targets.find(t=>t.type==='page');
    assert.ok(target,'Missing browser page on port '+port);
    this.ws=new WebSocket(target.webSocketDebuggerUrl);
    this.ws.onmessage=event=>{
      const message=JSON.parse(event.data);
      if(message.id){
        const callbacks=this.pending.get(message.id);
        if(!callbacks)return;
        if(message.error)callbacks.reject(new Error(message.error.message));
        else callbacks.resolve(message.result);
        return;
      }
      const {method,params}=message;
      if(method==='Network.requestWillBeSent' && params.request.url.startsWith(root)){
        const {url,method,postData}=params.request;
        const record={kind:'request',method,path:new URL(url).pathname};
        if(method==='POST' && record.path===context+'/admin/reviews'){
          const fields=new URLSearchParams(postData);
          record.action=fields.get('action');
          record.id=fields.get('id');
        }
        this.events.push(record);
      }
      if(method==='Network.responseReceived' && params.response.url.startsWith(root)){
        const headers=Object.fromEntries(Object.entries(params.response.headers).map(([k,v])=>[k.toLowerCase(),v]));
        this.events.push({kind:'response',path:new URL(params.response.url).pathname,status:params.response.status,
          range:headers['content-range']});
      }
      if(method==='Runtime.exceptionThrown')this.events.push({kind:'exception',description:params.exceptionDetails.exception?.description});
      if(method==='Fetch.requestPaused')this.pausedRequests.push(params.requestId);
      if(method==='Page.javascriptDialogOpening')void this.send('Page.handleJavaScriptDialog',{accept:this.confirm!==false});
    };
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('CDP WebSocket open timed out')),5000);
      this.ws.onopen=()=>{clearTimeout(timer);resolve();};
      this.ws.onerror=()=>{clearTimeout(timer);reject(Error('CDP WebSocket error'));};
    });
    for(const domain of ['Page','Runtime','Network'])await this.send(domain+'.enable');
    await this.send('Page.bringToFront');
    if(headed){
      const version=await this.send('Browser.getVersion');
      assert.ok(!/Headless/i.test(version.product+' '+version.userAgent),'The visible runner requires headed Chrome.');
      const {bounds}=await this.send('Browser.getWindowForTarget');
      assert.notEqual(bounds.windowState,'minimized');
    } else await this.send('Emulation.setFocusEmulationEnabled',{enabled:true});
    if(!headed&&process.env.MELODY_QA_SILENT_SINK==='1'){
      // Use Chromium's no-device Web Audio sink on the isolated QA origin only.
      // HTMLMediaElement still requests, decodes, and controls the real track.
      await this.send('Page.addScriptToEvaluateOnNewDocument',{source:`(() => {
      const attachSilentSink=()=>{
        if(location.origin!=="http://127.0.0.1:18086" || window.__melodyQaAudio)return;
        const media=document.querySelector('#audio');
        if(!media)return;
        try{
          const context=new AudioContext({sinkId:{type:'none'}});
          context.createMediaElementSource(media).connect(context.destination);
          window.__melodyQaAudio=context;
          context.resume().catch(error=>{window.__melodyQaAudioError=String(error);});
        }catch(error){window.__melodyQaAudioError=String(error);}
      };
      addEventListener('pointerdown',attachSilentSink,true);
      addEventListener('keydown',attachSilentSink,true);
      })()`});
    }
  }
  async send(method,params={}) {
    const id=++this.serial;
    const timer=setTimeout(()=>this.pending.get(id)?.reject(Error(method+' timed out')),8000);
    try {
      return await new Promise((resolve,reject)=>{
        this.pending.set(id,{resolve,reject});
        this.ws.send(JSON.stringify({id,method,params}));
      });
    } finally {clearTimeout(timer);this.pending.delete(id);}
  }
  async eval(expression) {
    const r=await this.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async wait(expression,description,ms=5500) {
    const end=Date.now()+ms;
    let last;
    do {
      try{last=await this.eval(expression);if(last)return last;}catch(error){last=error.message;}
      await delay(90);
    } while(Date.now()<end);
    throw Error(description+' timed out ('+JSON.stringify(last)+')');
  }
  async go(route,heading) {
    if(headed)await this.send('Page.bringToFront');
    const url=root+route;
    const navigation=await this.send('Page.navigate',{url});
    assert.ok(!navigation.errorText,navigation.errorText);
    await this.wait('location.href==='+q(url)+'&&document.readyState!=="loading" && !!document.querySelector("h1")','route '+route);
    if(heading)await this.hasHeading(heading);
  }
  async hasHeading(text) {
    await this.wait('document.querySelector("h1")?.innerText.replace(/\\s+/g," ").includes('+q(text)+')','heading '+text);
  }
  async click(selector,fraction=0.5) {
    const point=await this.eval(`(() => {
      const node=document.querySelector(${q(selector)});
      if (!node) throw Error('Missing click target '+${q(selector)});
      node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      const box=node.getBoundingClientRect();
      const x=box.left+box.width*${fraction},y=box.top+box.height/2;
      const hit=document.elementFromPoint(x,y);
      if(!node.contains(hit))throw Error('Click target covered: '+${q(selector)}+' by '+hit?.tagName+'.'+hit?.className);
      return {x,y};
    })()`);
    await this.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
    for (const type of ['mousePressed','mouseReleased']) {
      await this.send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point});
    }
  }
  async key(key) {
    const code={Enter:13,Escape:27,ArrowDown:40,ArrowUp:38,End:35,Tab:9,Home:36}[key];
    for(const type of ['keyDown','keyUp'])await this.send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code});
  }
  async fill(selector,value) {
    await this.click(selector);
    if(headed){
      await this.wait('document.activeElement?.matches('+q(selector)+')','input focused by the browser click');
      for(const type of ['keyDown','keyUp'])
        await this.send('Input.dispatchKeyEvent',{type,key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
      await this.send('Input.insertText',{text:value});
      await this.wait('document.querySelector('+q(selector)+').value==='+q(value),'typed fixture input');
      return;
    }
    // Seed fixture text independently of Windows headless-shell IME state.
    // The browser's clickable submit controls and form validation still handle the action.
    await this.eval(`(()=>{const input=document.querySelector(${q(selector)});input.focus();input.value=${q(value)};
      input.dispatchEvent(new InputEvent('input',{bubbles:true}));})()`);
  }
  async file(selector,file) {
    const dom=await this.send('DOM.getDocument');
    const {nodeId}=await this.send('DOM.querySelector',{nodeId:dom.root.nodeId,selector});
    assert.ok(nodeId);
    await this.send('DOM.setFileInputFiles',{nodeId,files:[path.resolve(fixtureDir,file)]});
    assert.equal(await this.eval('document.querySelector('+q(selector)+').files[0]?.name'),file);
  }
  async viewport(width) {
    await this.send('Emulation.setDeviceMetricsOverride',{width,height:860,deviceScaleFactor:1,mobile:false});
    await this.wait('innerWidth==='+width,'viewport '+width);
  }
  async screenshot(name) {
    const file=name+'.png';
    const shot=await this.send('Page.captureScreenshot',{format:'png',fromSurface:true});
    const png=Buffer.from(shot.data,'base64');
    assert.ok(png.length>2000,'Empty screenshot');
    fs.writeFileSync(path.join(evidence,file),png);
    return file;
  }
}

function check(name,result,detail){
  fs.appendFileSync(results,JSON.stringify({name,result,evidence:detail})+'\n');
  console.log(result,name,JSON.stringify(detail));
}
async function test(name,fn){
  try {check(name,'PASS',await fn());return true;}
  catch(error){check(name,'FAIL',error.message.split('\n')[0]);return false;}
}
const card=id=>'.track-card[data-song-id="'+id+'"]';
const search=text=>'/search?q='+encodeURIComponent(text);
const testSearch=search(fixtureSet.query);
const stats=`({title:document.querySelector('#player-title').textContent,
  time:audio.currentTime,duration:audio.duration,paused:audio.paused,readyState:audio.readyState,
  path:new URL(audio.currentSrc,location.href).pathname,error:audio.error?.code??null,errorMessage:audio.error?.message??null})`;
const fixture=fixtureSet.fixtures;
async function playback(page,name,minTime=.35) {
  try{
    await page.wait(`document.querySelector('#player-title').textContent===${q(name)} && !audio.paused && audio.currentTime>${minTime}`,'actual playback of '+name);
  } catch(error){
    const state=await page.eval(stats).catch(()=>null);
    const diagnostic=await page.eval(`({toast:document.querySelector("#melody-toast.visible")?.textContent,
      sinkState:window.__melodyQaAudio?.state,sinkError:window.__melodyQaAudioError})`).catch(()=>null);
    throw Error(error.message+' '+JSON.stringify({state,diagnostic,recent:page.events.slice(-3)}));
  }
  return page.eval(stats);
}
async function clickNav(page,selector,heading) {
  await page.click(selector);await page.hasHeading(heading);
}
async function signIn(page,role,register=role!=='admin'){
  await page.go('/'+role+(register?'/register':'/login'));
  if(register)await page.fill('input[name=username]',stamp+role);
  await page.fill('input[name=email]',role!=='admin'?(stamp+role).toLowerCase()+'@example.invalid':'admin@melody.local');
  await page.fill('input[name=password]',role!=='admin'?password:process.env.MELODY_QA_ADMIN_PASSWORD);
  const eventStart=page.events.length;
  const submitted=()=>page.events.slice(eventStart).some(e=>e.kind==='request'&&e.method==='POST'&&e.path===context+'/'+role+(register?'/register':'/login'));
  await page.click('form button[type=submit]');
  await delay(200);
  if(!submitted())await page.click('form button[type=submit]');
  try {
    await page.hasHeading({artist:'Artist Studio',admin:'Manage your library.',user:'Find your next favorite sound.'}[role]);
  } catch(error) {
    const diagnostic=await page.eval(`({path:location.pathname,title:document.querySelector('h1')?.innerText,valid:document.querySelector('form')?.checkValidity(),alert:document.querySelector('[role=alert]')?.textContent})`).catch(()=>null);
    throw Error(error.message+' '+JSON.stringify({posted:submitted(),diagnostic}));
  }
  assert.equal(await page.eval('location.pathname'),context+'/'+role);
  return {role,path:context+'/'+role};
}

async function playerChecks(page,phase) {
  const run=section=>!phase||phase==='playback'||phase===section;
  await page.go(testSearch,'Search Melody');
  if(run('transport'))await test('real card click, playback clock, pause, resume and pointer seek',async()=>{
    await page.click(card(fixture[0].id)+' .track-meta');
    const playing=await playback(page,fixture[0].name);
    assert.equal(playing.path,context+fixture[0].media);
    await page.click('#play-toggle');
    await page.wait('audio.paused','pause');
    const paused=(await page.eval(stats)).time;
    await delay(420);
    assert.ok(Math.abs((await page.eval(stats)).time-paused)<.12);
    await page.click('#seek',.52);
    await page.wait('audio.currentTime>3.7 && audio.currentTime<4.7','pointer seek');
    await page.click('#play-toggle');
    const resumed=await playback(page,fixture[0].name,4.35);
    return {playing,paused,resumed,screenshot:await page.screenshot('listener-real-playback')};
  });
  if(run('transport'))await test('next and previous change the actual decoded MP3',async()=>{
    await page.click(card(fixture[3].id)+' .track-meta');
    await playback(page,fixture[3].name);
    const order=await page.eval('[...document.querySelectorAll(".track-card")].map(n=>n.dataset.title)');
    const index=order.indexOf(fixture[3].name);
    await page.click('#next');const next=await playback(page,order[index+1]);
    await page.click('#previous');const previous=await playback(page,fixture[3].name);
    assert.notEqual(next.path,previous.path);
    return {next:next.title,previous:previous.title,nextTime:next.time,previousTime:previous.time};
  });
  if(run('rapid'))await test('ten rapid user clicks, current source and playhead stay on the final track',async()=>{
    const targets=[...fixture.slice(4),...fixture.slice(0,4)];
    const eventStart=page.events.length;
    const traces=[];
    const start=Date.now();
    for(const track of targets){
      try{
        await page.click(card(track.id)+' .track-meta');
        traces.push({id:track.id,elapsedMs:Date.now()-start});
        await delay(115);
      } catch(error) {
        throw Error(error.message+' after '+JSON.stringify(traces));
      }
    }
    const last=targets.at(-1);
    const playbackState=await playback(page,last.name);
    assert.equal(playbackState.path,context+last.media);
    assert.ok(!await page.eval('/Unable to play|Audio is unavailable/.test(document.querySelector("#melody-toast.visible")?.innerText||"")'));
    assert.ok(page.events.slice(eventStart).some(e=>e.path===context+last.media&&e.status===206&&e.range));
    return {clicks:10,traces,last:playbackState,exactRangeObserved:true,screenshot:await page.screenshot('rapid-final-track')};
  });
  if(run('favorites'))await test('keyboard activates focused card and favorite click leaves audio source unchanged',async()=>{
    const first=fixture[1], fav=card(first.id)+' .favorite-track';
    await page.eval('document.querySelector('+q(card(first.id))+').focus()');
    await page.key('Enter');
    const before=await playback(page,first.name);
    await page.click(fav);
    await page.wait(`document.querySelector(${q(fav)})?.getAttribute('aria-pressed')==='true'&&!document.querySelector(${q(fav)}).disabled`,'liked state');
    assert.equal((await page.eval(stats)).path,before.path);
    await clickNav(page,'a.collection-link[href$="/favorites"]','Liked Songs');
    await page.wait('!!document.querySelector('+q(card(first.id))+')','liked card');
    await page.go('/library/favorites','Liked Songs');
    await page.wait('document.querySelector('+q(fav)+')?.getAttribute("aria-pressed")==="true"','persisted liked state');
    const screen=await page.screenshot('favorite-after-reload');
    await page.click(fav);
    await page.wait('!document.querySelector('+q(card(first.id))+')','unliked card removed');
    return {songId:first.id,sourceUnchanged:true,persistedAfterReload:true,removed:true,screenshot:screen};
  });
}

async function failedOutputHistory(page){
  await test('device audio failure at zero progress does not write listening history',async()=>{
    await page.go(testSearch,'Search Melody');
    const eventStart=page.events.length;
    await page.click(card(fixture[0].id)+' .track-meta');
    await page.wait('!!audio.error','reproduce no-output device failure');
    const state=await page.eval(stats);
    assert.equal(state.time,0);
    assert.match(state.errorMessage,/AUDIO_RENDERER_ERROR/);
    await delay(250);
    assert.ok(!page.events.slice(eventStart).some(event=>event.method==='POST'&&event.path===context+'/library/played'));
    return {audioError:state.errorMessage,time:state.time,historyPost:false};
  });
}

async function playlistChecks(page,phase) {
  const label=stamp+' Playlist';
  await page.go('/library/playlists','Your Playlists');
  await page.fill('form[action$="/create"] input[name=name]',label);
  await page.click('form[action$="/create"] button');
  await page.wait('document.querySelector(".playlist-card b")?.textContent==='+q(label),'new playlist');
  const href=await page.eval('document.querySelector(".playlist-card").getAttribute("href")');
  const route=href.slice(context.length);
  const playlistId=new URL(href,root).searchParams.get('id');
  await test('playlist card, empty Play All and per-card rename',async()=>{
    await clickNav(page,'a.playlist-card',label);
    assert.equal(await page.eval('document.querySelector("[data-play-all]").disabled'),true);
    await clickNav(page,'a.side-link[href$="/library/playlists"]','Your Playlists');
    await page.click('.playlist-actions summary');
    await page.fill('.playlist-actions input[name=name]',label+' Edited');
    await page.click('.playlist-actions form[action$="/rename"] button');
    await page.wait('document.querySelector(".playlist-card b")?.textContent==='+q(label+' Edited'),'renamed playlist');
    return {emptyPlayAllDisabled:true,renamed:label+' Edited',screenshot:await page.screenshot('playlist-management')};
  });
  const add=async (track,keyboard=false)=>{
    await page.go(testSearch,'Search Melody');
    const selector=card(track.id), widget=selector+' .melody-choice-trigger';
    await page.wait('!!document.querySelector('+q(widget)+')','themed playlist picker');
    await page.click(widget);
    if(keyboard){
      await page.key('End');await page.key('Enter');
    } else await page.click(selector+' .melody-choice-list button:last-child');
    const choice=await page.eval(`(()=>{const card=document.querySelector(${q(selector)});
      return {value:card.querySelector('select').value,focus:document.activeElement?.textContent,
        expanded:card.querySelector('.melody-choice-trigger').getAttribute('aria-expanded')};})()`);
    assert.ok(choice.value===playlistId,'Playlist choice did not select the expected ID '+JSON.stringify(choice));
    assert.equal(await page.eval('audio.currentSrc'),'');
    const start=page.events.length;
    await page.click(selector+' .quick-add button[type=submit]');
    try {await page.hasHeading(label+' Edited');}
    catch(error){
      throw Error(error.message+' '+JSON.stringify({
        request:page.events.slice(start).filter(event=>event.path.includes('/library/')),
        toast:await page.eval('document.querySelector("#melody-toast")?.textContent'),
        path:await page.eval('location.pathname')
      }));
    }
  };
  await test('nested themed playlist picker, real keyboard selection, add and duplicate handling',async()=>{
    await add(fixture[0],true);await add(fixture[1]);
    await add(fixture[0]);
    const tracks=await page.eval('[...document.querySelectorAll(".track-card")].map(n=>n.dataset.songId)');
    assert.equal(tracks.length,2);assert.equal(new Set(tracks).size,2);
    assert.equal(await page.eval('document.querySelector("[data-play-all]").disabled'),false);
    return {tracks,duplicateRejected:true,nestedControlsKeptAudioIdle:true};
  });
  await test('Play All starts the first displayed track and advances to the second on ended',async()=>{
    await page.go(route,label+' Edited');
    const queue=await page.eval('[...document.querySelectorAll(".track-card")].map(n=>n.dataset.title)');
    assert.equal(queue.length,2);
    await page.click('[data-play-all]');
    const first=await playback(page,queue[0]);
    const playing=await page.screenshot('playlist-play-all-first');
    await page.click('#seek',.96);
    const second=await playback(page,queue[1]);
    assert.notEqual(second.path,first.path);
    const advanced=await page.screenshot('playlist-play-all-second');
    await page.click('#play-toggle');
    return {first,second,endedAdvanced:true,screenshots:[playing,advanced]};
  });
  if(phase==='queue')return;
  await test('remove track and delete confirmation cancel then accept',async()=>{
    await page.go(route,label+' Edited');
    await page.click('.track-card form[action$="/remove"] button');
    await page.wait('document.querySelectorAll(".track-card").length===1','one track after removal');
    await clickNav(page,'a.side-link[href$="/library/playlists"]','Your Playlists');
    await page.click('.playlist-actions summary');
    page.confirm=false;
    await page.click('.playlist-actions form[action$="/delete"] button');
    assert.equal(await page.eval('document.querySelectorAll(".playlist-card").length'),1);
    page.confirm=true;
    await page.click('.playlist-actions form[action$="/delete"] button');
    await page.wait('!document.querySelector(".playlist-card")','deleted playlist');
    return {removed:true,cancelPreserved:true,deleteConfirmed:true};
  });
}

async function navigationChecks(page){
  await test('browser back and forward preserve the playing element and queued track',async()=>{
    await page.go(testSearch,'Search Melody');
    await page.click(card(fixture[0].id)+' .track-meta');
    const before=await playback(page,fixture[0].name);
    await clickNav(page,'a.side-link[href$="/browse"]','Find your sound');
    const after=await page.eval(stats);
    assert.equal(after.path,before.path);assert.ok(!after.paused);assert.ok(after.time>=before.time);
    const nav=await page.send('Page.getNavigationHistory');
    await page.send('Page.navigateToHistoryEntry',{entryId:nav.entries[nav.currentIndex-1].id});
    await page.hasHeading('Search Melody');
    const back=await page.eval(stats);
    assert.equal(back.path,before.path);assert.ok(!back.paused);
    const forwardNav=await page.send('Page.getNavigationHistory');
    await page.send('Page.navigateToHistoryEntry',{entryId:forwardNav.entries[forwardNav.currentIndex+1].id});
    await page.hasHeading('Find your sound');
    assert.equal((await page.eval(stats)).path,before.path);
    const forward=await page.eval(stats);
    assert.ok(!forward.paused&&forward.time>=before.time);
    const screenshot=await page.screenshot('playlist-queue-during-navigation');
    await page.click('#play-toggle');
    return {before,after,back,forward,backAndForwardSameMedia:true,
      screenshot};
  });
}
async function queueModes(page){
  await test('Repeat loops the same MP3 and shuffle Next advances to another queue member',async()=>{
    await page.go(testSearch,'Search Melody');
    const track=fixture[0];
    await page.click(card(track.id)+' .track-meta');
    await playback(page,track.name);
    await page.click('#repeat');
    assert.equal(await page.eval('audio.loop'),true);
    await page.click('#seek',.96);
    await page.wait('audio.currentTime>7','near end of repeat source');
    await page.wait('audio.currentTime<1.5 && !audio.paused','repeat wraps same media');
    const looped=await page.eval(stats);
    assert.equal(looped.title,track.name);
    await page.click('#repeat');
    await page.click('#shuffle');
    assert.equal(await page.eval('document.querySelector("#shuffle").getAttribute("aria-pressed")'),'true');
    await page.click('#next');
    await page.wait(`!audio.paused && audio.currentTime>.35 && document.querySelector('#player-title').textContent!==${q(track.name)}`,'shuffle actually plays a different track');
    const shuffled=await page.eval(stats);
    assert.ok(fixture.some(track=>track.name===shuffled.title));
    const screenshot=await page.screenshot('repeat-and-shuffle');
    await page.click('#play-toggle');
    return {looped,shuffled,screenshot};
  });
}
async function interfaceChecks(pages){
  const {guest,user,artist,admin}=pages;
  await test('guest visual assets, outer search focus, cover fallback and 52-second vinyl',async()=>{
    await guest.go('/home','Find your next favorite sound.');
    await guest.viewport(400);
    await guest.click('.search-form input');
    const design=await guest.eval(`(()=>{const search=document.querySelector('.search-form'), input=search.querySelector('input'),
      vinyl=document.querySelector('.vinyl');return {active:document.activeElement===input,
      outerOutline:getComputedStyle(search).outlineWidth,innerOutline:getComputedStyle(input).outlineWidth,
      animation:getComputedStyle(vinyl).animationDuration,icon:document.querySelector('link[rel=icon]').getAttribute('href')};})()`);
    assert.deepEqual(design,{active:true,outerOutline:'2px',innerOutline:'0px',animation:'52s',icon:context+'/assets/images/melody.svg'});
    await guest.go(testSearch,'Search Melody');
    const target=card(fixture[0].id)+' img';
    await guest.eval('document.querySelector('+q(target)+').src='+q(context+'/assets/images/qa-missing-cover.png'));
    await guest.wait(`document.querySelector(${q(target)}).src.endsWith('default-cover.svg')&&document.querySelector(${q(target)}).naturalWidth>0`,'cover fallback renders');
    return {...design,failedCoverRenderedFallback:true};
  });
  await test('admin sidebar links reach distinct pages and catalog has one on-demand editor',async()=>{
    await admin.go('/admin','Manage your library.');
    assert.equal(await admin.eval('document.querySelectorAll("#catalog-editor").length'),0);
    await admin.click('.catalog-track a[href*="?edit="]');
    await admin.wait('document.querySelectorAll("#catalog-editor form").length===1','one edit form');
    const views=[];
    for(const [route,heading] of [['reviews','Track moderation'],['genres','Genre management'],['accounts','Account management']]){
      await clickNav(admin,'a.side-link[href$="/admin/'+route+'"]',heading);
      views.push(await admin.eval('({path:location.pathname,active:document.querySelector("nav [aria-current=page]").textContent.trim()})'));
    }
    return {views,onDemandEditors:1};
  });
  await test('artist, listener and admin logout through real controls',async()=>{
    await artist.go('/artist','Artist Studio');
    await clickNav(artist,'main a[href$="/logout"]','Artist Studio');
    await artist.wait('location.pathname.endsWith("/artist/login")','artist logout');
    await user.go('/home','Find your next favorite sound.');
    await clickNav(user,'a.logout-link','Welcome back');
    await admin.go('/admin','Manage your library.');
    await clickNav(admin,'a.collection-link[href$="/logout"]','Admin Portal');
    return {artist:await artist.eval('location.pathname'),user:await user.eval('location.pathname'),admin:await admin.eval('location.pathname')};
  });
}
async function interactionChecks(page){
  await test('favorite paints optimistically, suppresses duplicate and rolls back an interrupted request',async()=>{
    await page.go(testSearch,'Search Melody');
    const heart=card(fixture[0].id)+' .favorite-track';
    await page.send('Fetch.enable',{patterns:[{urlPattern:root+'/library/favorite',requestStage:'Request'}]});
    try{
      await page.click(heart);
      await page.wait(`document.querySelector(${q(heart)}).disabled&&document.querySelector(${q(heart)}).getAttribute('aria-pressed')==='true'`,'optimistic disabled heart');
      for(let i=0;i<20&&!page.pausedRequests.length;i++)await delay(50);
      assert.equal(page.pausedRequests.length,1);
      await page.click(heart);
      await delay(100);
      assert.equal(page.pausedRequests.length,1);
      assert.equal(await page.eval('audio.currentSrc'),'');
      await page.send('Fetch.failRequest',{requestId:page.pausedRequests[0],errorReason:'Failed'});
      await page.wait(`!document.querySelector(${q(heart)}).disabled&&document.querySelector(${q(heart)}).getAttribute('aria-pressed')==='false'`,'failed favorite rolled back');
      return {optimistic:true,requests:1,rolledBack:true,audioUntouched:true};
    }finally{await page.send('Fetch.disable');}
  });
  await test('Escape and outside click dismiss the playlist picker and return keyboard focus',async()=>{
    await page.go('/library/playlists','Your Playlists');
    await page.fill('form[action$="/create"] input[name=name]',stamp+' Picker');
    await page.click('form[action$="/create"] button');
    await page.wait('!!document.querySelector(".playlist-card")','picker fixture');
    await page.go(testSearch,'Search Melody');
    const trigger=card(fixture[0].id)+' .melody-choice-trigger';
    await page.click(trigger);
    await page.wait(`document.querySelector(${q(trigger)}).getAttribute('aria-expanded')==='true'`,'open picker');
    await page.key('Escape');
    const state=()=>page.eval(`({closed:document.querySelector(${q(trigger)}).getAttribute('aria-expanded')==='false',
      triggerFocused:document.activeElement===document.querySelector(${q(trigger)})})`);
    assert.deepEqual(await state(),{closed:true,triggerFocused:true});
    await page.click(trigger);
    const screenshot=await page.screenshot('playlist-picker-options');
    await page.click('.search-form input');
    assert.equal((await state()).closed,true);
    return {escape:true,focusReturned:true,outsideClick:true,screenshot};
  });
}
async function visibleUi(page){
  assert.ok(headed,'Headed mode is required for this phase.');
  const heading={guest:'Find your next favorite sound.',listener:'Search Melody',artist:'Artist Studio',admin:'Track moderation'};
  async function widths(label){
    const captured=[];
    for(const width of [320,400,768,1366]){
      await page.viewport(width);
      const sizes=await page.eval('({width:innerWidth,document:document.documentElement.scrollWidth,heading:document.querySelector("h1").innerText})');
      assert.equal(sizes.width,width);
      assert.ok(sizes.document<=width,'Visible horizontal overflow at '+width);
      if(width===320||width===1366)captured.push(await page.screenshot(label+'-'+width));
    }
    return captured;
  }
  const currentLogout='a[href$="/user/logout"], a[href$="/artist/logout"], a[href$="/admin/logout"]';
  const loggedIn=await page.eval(`[...document.querySelectorAll(${q(currentLogout)})].some(link=>link.getClientRects().length)`);
  if(loggedIn){
    await page.click(currentLogout);
    await page.wait('location.pathname.endsWith("/login")','previous disposable role signed out');
  }
  await test('visible guest home, browse, search focus and all four viewport widths',async()=>{
    await page.go('/home',heading.guest);
    const screenshots=await widths('guest');
    await clickNav(page,'a.side-link[href$="/browse"]','Find your sound');
    await page.click('.search-form input');
    assert.equal(await page.eval('getComputedStyle(document.querySelector(".search-form")).outlineWidth'),'2px');
    await clickNav(page,'a.side-link[href$="/search"]',heading.listener);
    return {widths:[320,400,768,1366],screenshots};
  });
  await test('visible typed listener registration, favorites and nested playlist CRUD',async()=>{
    await signIn(page,'user');
    await page.go('/library/playlists','Your Playlists');
    await page.fill('form[action$="/create"] input[name=name]',stamp+' Visible');
    await page.click('form[action$="/create"] button');
    await page.wait('!!document.querySelector(".playlist-card")','playlist created');
    await page.click('.playlist-actions summary');
    await page.fill('.playlist-actions input[name=name]',stamp+' Renamed');
    await page.click('.playlist-actions form[action$="/rename"] button');
    await page.wait('document.querySelector(".playlist-card b")?.textContent==='+q(stamp+' Renamed'),'rename rendered');
    await page.go(testSearch,heading.listener);
    const control=card(fixture[0].id);
    await page.click(control+' .favorite-track');
    await page.wait('document.querySelector('+q(control+' .favorite-track')+')?.getAttribute("aria-pressed")==="true"','favorite toggled');
    assert.equal(await page.eval('audio.currentSrc'),'');
    const screenshots=await widths('listener');
    await page.click(control+' .melody-choice-trigger');
    await page.key('End');await page.key('Enter');
    await page.click(control+' .quick-add button[type=submit]');
    await page.hasHeading(stamp+' Renamed');
    assert.ok(await page.eval('!!document.querySelector('+q(control)+')'));
    assert.equal(await page.eval('document.querySelector("[data-play-all]").disabled'),false);
    await page.click('.track-card form[action$="/remove"] button');
    await page.wait('document.querySelector("[data-play-all]").disabled','removed last track');
    await clickNav(page,'a.side-link[href$="/library/playlists"]','Your Playlists');
    await page.click('.playlist-actions summary');
    page.confirm=true;
    await page.click('.playlist-actions form[action$="/delete"] button');
    await page.wait('!document.querySelector(".playlist-card")','delete confirmed');
    await clickNav(page,'a.logout-link','Welcome back');
    return {favorite:true,keyboardPicker:true,nestedAudioUntouched:true,playlistRemoved:true,widths:[320,400,768,1366],screenshots};
  });
  const title=stamp+' Visible release';
  let id;
  const uploaded=await test('visible typed artist registration and real upload click',async()=>{
    await signIn(page,'artist');
    const screenshots=await widths('artist');
    await page.fill('#upload input[name=title]',title);
    await page.fill('#upload input[name=duration]','8');
    await page.file('#upload input[name=audio]','qa-tone.mp3');
    await page.file('#upload input[name=cover]','qa-cover.png');
    await page.click('#upload button[type=submit]');
    await page.wait('document.querySelector(".studio-notice")?.textContent.includes("submitted")','submission notice');
    const track=await page.eval(`(()=>{const row=[...document.querySelectorAll('article.studio-track')].find(r=>r.querySelector('b')?.textContent===${q(title)});
      return row&&{id:row.querySelector('input[name=id]').value,status:row.querySelector('.studio-status').textContent};})()`);
    assert.equal(track?.status,'PENDING');
    id=track.id;
    screenshots.push(await page.screenshot('artist-uploaded-pending'));
    await clickNav(page,'main a[href$="/logout"]','Artist Studio');
    await page.wait('location.pathname.endsWith("/artist/login")','visible artist logout');
    return {...track,widths:[320,400,768,1366],screenshots};
  });
  if(!uploaded){check('visible administration and listener publication','BLOCKED','No visible upload completed');return;}
  const row='article.studio-track:has(input[name=id][value="'+id+'"])';
  const approved=await test('visible typed admin login, sidebar, distinct destinations and real approval click',async()=>{
    await signIn(page,'admin');
    if(await page.eval('document.body.classList.contains("sidebar-collapsed")'))
      await page.click('[data-sidebar-collapse]');
    await page.click('[data-sidebar-collapse]');
    assert.ok(await page.eval('document.body.classList.contains("sidebar-collapsed")'));
    await clickNav(page,'a.side-link[href$="/admin/genres"]','Genre management');
    assert.ok(await page.eval('document.body.classList.contains("sidebar-collapsed")'));
    await clickNav(page,'a.side-link[href$="/admin/accounts"]','Account management');
    await clickNav(page,'a.side-link[href$="/admin/reviews"]',heading.admin);
    const screenshots=await widths('admin');
    await page.viewport(400);
    await page.click('#mobile-nav-toggle');
    assert.ok(await page.eval('document.querySelector("#mobile-nav-toggle").checked&&document.querySelector("#admin-navigation").getBoundingClientRect().height>0'));
    screenshots.push(await page.screenshot('admin-mobile-menu'));
    await page.viewport(1366);
    await page.eval(`document.addEventListener('submit',event=>{
      sessionStorage.setItem('qa-visible-pending',JSON.stringify({busy:event.target.getAttribute('aria-busy'),
        button:event.submitter.textContent,status:document.querySelector(${q(row+' .studio-status')}).textContent}));
    },{once:true})`);
    await page.click(row+' button[value=approve]');
    await page.wait('document.querySelector(".studio-notice")?.textContent.includes("published")','approval rendered');
    assert.equal(await page.eval('document.querySelector('+q(row+' .studio-status')+').textContent'),'Published');
    assert.ok(page.events.some(event=>event.action==='approve'&&event.id===id));
    const pending=await page.eval('JSON.parse(sessionStorage.getItem("qa-visible-pending"))');
    assert.deepEqual(pending,{busy:'true',button:'Saving review…',status:'Awaiting review'});
    screenshots.push(await page.screenshot('admin-approved'));
    await clickNav(page,'a.collection-link[href$="/logout"]','Admin Portal');
    return {id,sidebarPersisted:true,mobileMenu:true,approvePosted:true,pending,widths:[320,400,768,1366],screenshots};
  });
  if(approved)await test('visible listener sees approved track and its decoded cover',async()=>{
    await signIn(page,'user',false);
    await page.go(search(title),heading.listener);
    await page.wait('document.querySelector('+q(card(id)+' img')+')?.naturalWidth===32','approved cover displayed');
    return {id,coverWidth:32,screenshot:await page.screenshot('listener-published')};
  });
  if(approved)await test('visible reject and typed artist resubmission',async()=>{
    await clickNav(page,'a.logout-link','Welcome back');
    await signIn(page,'admin');
    await clickNav(page,'a.side-link[href$="/admin/reviews"]',heading.admin);
    await page.click(row+' button[value=reject]');
    await page.wait('document.querySelector(".studio-notice")?.textContent.includes("hidden")','rejection visible');
    await clickNav(page,'a.collection-link[href$="/logout"]','Admin Portal');
    await signIn(page,'artist',false);
    await page.click(row+' details summary');
    await page.fill(row+' details input[name=title]',title+' Edited');
    await page.click(row+' details button');
    await page.wait(`document.querySelector(${q(row+' b')})?.textContent===${q(title+' Edited')}`,'edited title displayed');
    assert.equal(await page.eval('document.querySelector('+q(row+' .studio-status')+').textContent'),'PENDING');
    return {id,rejected:true,pendingAgain:true,screenshot:await page.screenshot('artist-resubmitted')};
  });
}

async function artistAdminChecks(artist,admin,user,guest) {
  const title=stamp+' Audio';
  const upload='#upload form', reviewSelector='form[action$="/admin/reviews"]';
  let id,media;
  const uploaded=await test('artist real multipart form upload and pending track access',async()=>{
    await artist.go('/artist','Artist Studio');
    for(const [key,value] of Object.entries({title,album:stamp+' Album',genre:'QA Sound',duration:'8'}))
      await artist.fill(upload+' input[name='+key+']',value);
    await artist.file(upload+' input[name=audio]','qa-tone.mp3');
    await artist.file(upload+' input[name=cover]','qa-cover.png');
    await artist.click(upload+' button[type=submit]');
    await artist.wait('location.search.includes("uploaded")&&document.querySelector(".studio-notice")?.innerText.includes("submitted")','upload confirmation');
    const track=await artist.eval(`(()=>{const row=[...document.querySelectorAll('article.studio-track')].find(r=>r.querySelector('b')?.textContent===${q(title)});
      return row && {id:row.querySelector('input[name=id]').value,media:new URL(row.querySelector('audio').src).pathname,status:row.querySelector('.studio-status').textContent};})()`);
    assert.equal(track?.status,'PENDING');
    ({id,media}=track);
    assert.equal(await guest.eval('fetch('+q(media)+').then(r=>r.status)'),404);
    return {...track,guestMedia:404,screenshot:await artist.screenshot('artist-pending-upload')};
  });
  if(!uploaded){check('admin upload moderation','BLOCKED','Browser upload did not produce a usable fixture');return;}
  const selector=`article.studio-track:has(input[name=id][value="${id}"])`;
  const modButton=(action)=>selector+' '+reviewSelector+' button[value='+action+']';
  await test('admin real approve click and published listener search, cover and playback',async()=>{
    await clickNav(admin,'a.side-link[href$="/admin/reviews"]','Track moderation');
    assert.equal(await admin.eval('document.querySelector('+q(selector+' .studio-status')+').textContent'),'Awaiting review');
    const observePending=process.env.MELODY_QA_BROWSER_PHASE==='moderation-pending';
    if(observePending) await admin.eval(`
      document.addEventListener('submit', event=>{
        sessionStorage.setItem('melody-qa-review-pending',JSON.stringify({
          busy:event.target.getAttribute('aria-busy'),
          button:event.submitter.textContent,
          track:document.querySelector(${q(selector+' .studio-status')}).textContent
        }));
      },{once:true})`);
    await admin.click(modButton('approve'));
    await admin.wait('location.search.includes("notice=approve")&&document.querySelector(".studio-notice")?.textContent.includes("published")','approval redirect and notice');
    assert.equal(await admin.eval('document.querySelector('+q(selector+' .studio-status')+').textContent'),'Published');
    const post=admin.events.find(e=>e.id===id&&e.action==='approve');
    assert.equal(post?.method,'POST');
    const pending=observePending?await admin.eval('JSON.parse(sessionStorage.getItem("melody-qa-review-pending"))'):undefined;
    if(observePending)assert.deepEqual(pending,{busy:'true',button:'Saving review…',track:'Awaiting review'});
    const screenshot=await admin.screenshot('admin-approved-track');
    await user.go(search(title),'Search Melody');
    await user.wait('document.querySelector('+q(card(id)+' img')+')?.naturalWidth===32','uploaded cover decoded');
    await user.click(card(id)+' .track-meta');
    const player=await playback(user,title);
    assert.equal(player.path,media);
    const range=user.events.find(e=>e.path===media&&e.status===206&&e.range);
    assert.ok(range);
    return {id,post,pending,player,range:range.range,screenshots:[screenshot,await user.screenshot('listener-published-upload')]};
  });
  await test('admin reject hides approved upload and artist resubmission restores pending state',async()=>{
    await admin.click(modButton('reject'));
    await admin.wait('location.search.includes("notice=reject")&&document.querySelector(".studio-notice")?.textContent.includes("hidden")','reject confirmation');
    assert.equal(await guest.eval('fetch('+q(media)+',{cache:"no-store"}).then(r=>r.status)'),404);
    await artist.go('/artist','Artist Studio');
    await artist.click(selector+' details summary');
    await artist.fill(selector+' details input[name=title]',title+' Edited');
    await artist.click(selector+' details button');
    await artist.wait(`document.querySelector(${q(selector+' b')})?.textContent===${q(title+' Edited')}`,'artist edited release');
    assert.equal(await artist.eval('document.querySelector('+q(selector+' .studio-status')+').textContent'),'PENDING');
    return {id,rejectedMedia404:true,resubmittedPending:true,screenshot:await artist.screenshot('artist-resubmitted-track')};
  });
}

async function responsive(pages) {
  const matrix={
    guest:[['/home','guest-home'],['/user/login','user-login'],['/artist/login','artist-login'],['/admin/login','admin-login']],
    user:[['/home','listener-home'],[testSearch,'listener-search'],['/browse','listener-browse'],['/library/playlists','listener-library'],['/library/favorites','listener-favorites'],['/library/history','listener-history']],
    artist:[['/artist','artist-studio']],
    admin:[['/admin','admin-catalog'],['/admin?new=1','admin-editor'],['/admin/reviews','admin-reviews'],['/admin/genres','admin-genres'],['/admin/accounts','admin-accounts']]
  };
  for(const [role,routes] of Object.entries(matrix)){
    const page=pages[role];
    for(const [route,label] of routes){
      await page.go(route);
      for(const width of [320,400,768,1366]){
        await test('responsive '+label+' at '+width,async()=>{
          await page.viewport(width);
          const info=await page.eval(`(()=>{const main=document.querySelector('main'),bar=document.querySelector('.sidebar');
            const r=main.getBoundingClientRect();return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
            mainLeft:Math.round(r.left),mainRight:Math.round(r.right),heading:document.querySelector('h1').innerText,
            sidebarBottom:bar?Math.round(bar.getBoundingClientRect().bottom):null,mobileMenu:!!document.querySelector('.mobile-nav-label')?.getClientRects().length};})()`);
          if(['guest-home','listener-search','artist-studio','admin-reviews'].includes(label))
            info.screenshot=await page.screenshot(label+'-'+width);
          assert.equal(info.viewport,width);
          assert.ok(info.documentWidth<=width&&info.mainRight<=width,'Horizontal overflow '+JSON.stringify(info));
          if((role==='artist'||role==='admin')&&width>760)assert.equal(info.sidebarBottom,860);
          if(['listener-home','artist-studio','admin-reviews'].includes(label))assert.equal(info.mobileMenu,width<=760);
          return info;
        });
      }
    }
  }
  await test('desktop admin sidebar collapse persists and mobile menu remains functional',async()=>{
    const admin=pages.admin;
    await admin.go('/admin');
    await admin.viewport(1366);
    const left=()=>admin.eval('Math.round(document.querySelector("main").getBoundingClientRect().left)');
    const expanded=await left();
    if(await admin.eval('document.querySelector("[data-sidebar-collapse]").getAttribute("aria-expanded")==="false"'))
      await admin.click('[data-sidebar-collapse]');
    const normal=await left();
    await admin.click('[data-sidebar-collapse]');
    assert.equal(await admin.eval('document.querySelector("[data-sidebar-collapse]").getAttribute("aria-expanded")'),'false');
    const collapsed=await left();
    assert.ok(collapsed<normal);
    await admin.go('/admin/accounts','Account management');
    await admin.wait('document.body.classList.contains("sidebar-collapsed")','stored collapsed state');
    assert.equal(await left(),collapsed);
    const desktop=await admin.screenshot('admin-sidebar-collapsed-1366');
    await admin.viewport(400);
    assert.equal(await left(),0);
    const labelHit=await admin.eval(`(()=>{const r=document.querySelector('.mobile-nav-label').getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id;})()`);
    assert.equal(labelHit,'mobile-nav-toggle');
    await admin.click('#mobile-nav-toggle');
    assert.equal(await admin.eval('document.querySelector("#mobile-nav-toggle").checked'),true);
    assert.ok(await admin.eval('document.querySelector("#admin-navigation").getBoundingClientRect().height>0'));
    return {initial:expanded,normal,collapsed,persisted:true,mobileExpanded:true,screenshots:[desktop,await admin.screenshot('admin-mobile-menu-400')]};
  });
}

async function main(){
  assert.ok(process.env.MELODY_QA_ADMIN_PASSWORD,'Set the isolated administrator password through the environment');
  fs.mkdirSync(evidence,{recursive:true});
  fs.writeFileSync(results,'');
  const pages={};
  const phase=process.env.MELODY_QA_BROWSER_PHASE;
  const playbackPhases=['playback','transport','rapid','favorites'];
  const single=['playlist','queue','navigation','queue-modes','history-failure','interactions','visible-ui'].includes(phase)||playbackPhases.includes(phase);
  try{
    for(const [role,port] of Object.entries(ports)){
      if(single&&role!=='user')continue;
      pages[role]=new Page();
      await pages[role].connect(port);
      await pages[role].viewport(1366);
    }
    if(phase==='visible-ui'){
      await visibleUi(pages.user);
      if(fs.readFileSync(results,'utf8').includes('"result":"FAIL"'))process.exitCode=1;
      return;
    }
    if(pages.guest)await pages.guest.go('/home','Find your next favorite sound.');
    for(const role of ['user','artist','admin'].filter(role=>pages[role])){
      const ok=await test('browser '+role+' authentication',()=>signIn(pages[role],role));
      assert.ok(ok,'Browser sign-in prerequisite failed for '+role);
    }
    if(!phase||phase==='responsive')await responsive(pages);
    if(!phase||playbackPhases.includes(phase))await playerChecks(pages.user,phase);
    if(phase==='history-failure')await failedOutputHistory(pages.user);
    if(!phase||phase==='playlist'||phase==='queue')await playlistChecks(pages.user,phase).catch(error=>check('playlist setup','FAIL',error.message));
    if(!phase||phase==='navigation')await navigationChecks(pages.user);
    if(!phase||phase==='queue-modes')await queueModes(pages.user);
    if(!phase||phase==='artist'||phase==='moderation-pending')await artistAdminChecks(pages.artist,pages.admin,pages.user,pages.guest).catch(error=>check('artist/admin setup','FAIL',error.message));
    if(!phase||phase==='interface')await interfaceChecks(pages);
    if(!phase||phase==='interactions')await interactionChecks(pages.user);
    const failures=fs.readFileSync(results,'utf8').trim().split('\n').map(JSON.parse).filter(row=>row.result!=='PASS');
    if(failures.length)process.exitCode=1;
  } finally {
    for(const page of Object.values(pages))page.ws?.close();
  }
}
main().catch(error=>{console.error(error.message.split('\n')[0]);process.exitCode=1;});
