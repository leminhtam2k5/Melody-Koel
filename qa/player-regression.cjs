const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname,'../src/main/webapp/assets/js/player.js'),'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((success,failure) => {resolve=success;reject=failure;});
  return {promise,resolve,reject};
}
function element() {
  const handlers = new Map(), attributes = new Map(), classes = new Set();
  return {
    dataset:{}, textContent:'', className:'',
    setAttribute:(key,value)=>attributes.set(key,value),
    getAttribute:key=>attributes.get(key),
    addEventListener:(type,listener)=>handlers.set(type,listener),
    fire:(type,event={})=>handlers.get(type)?.(event),
    classList:{add:key=>classes.add(key),contains:key=>classes.has(key),remove:key=>classes.delete(key),
      toggle:(key,enabled)=>enabled?classes.add(key):classes.delete(key)}
  };
}
function harness(rapid=false) {
  const doc=element(), controls=new Map(), window=element(), played=[], mutations=[];
  const audio=element(), plays=[];
  const timers=new Map();
  let serial=0, now=0;
  let cards=Array.from({length:10},(_,i)=>{
    const card=element(), button=element(), heart=element();
    const id=String(i+1);
    card.dataset={songId:id,title:'Track '+id,artist:'QA',audio:'/media/'+id+'.mp3'};
    heart.dataset.songId=id;
    card.querySelector=()=>button;
    card.matches=()=>true;
    card.heart=heart;
    heart.closest=selector=>selector==='.favorite-track'||selector.startsWith('a,')?heart:
      selector==='.track-card[data-audio]'?card:null;
    card.closest=selector=>selector==='.track-card[data-audio]'?card:null;
    return card;
  });
  Object.assign(audio,{readyState:0,paused:true,currentTime:0,duration:8,ended:false,played:{length:0},
    play(){this.paused=false;const next=deferred();plays.push(next);return next.promise;},
    pause(){this.paused=true;}
  });
  audio.dataset.context='/MelodyKoel';
  controls.set('audio',audio);
  doc.body=element();
  doc.body.append=item=>controls.set(item.id,item);
  doc.createElement=element;
  doc.querySelector=()=>({replaceWith(){},});
  doc.querySelectorAll=selector=>selector==='.favorite-track'?cards.map(card=>card.heart):cards;
  doc.getElementById=id=>{
    if(id==='melody-toast')return controls.get(id);
    if(!controls.has(id)) controls.set(id,element());
    return controls.get(id);
  };
  doc.dispatchEvent=()=>{};
  doc.importNode=value=>value;
  const likes=deferred();
  const location=new URL('http://qa.local/MelodyKoel/library/playlist?id=1');
  const navigateResponse=deferred();
  const router={
    replaceState(){},pushState(){},};
  window.scrollTo=()=>{};
  const fetch=(url,options)=>{
    if(url.endsWith('/played')) {played.push(options.body.get('songId'));return Promise.resolve({ok:true});}
    if(url.endsWith('/liked-ids'))return likes.promise;
    if(url.endsWith('/favorite')){
      const action=deferred();mutations.push({action,body:options.body});return action.promise;
    }
    return navigateResponse.promise;
  };
  class DOMParser { parseFromString(){return {title:'QA',querySelector:()=>element(),getElementById:()=>audio};} }
  vm.runInNewContext(script,{document:doc,window,location,history:router,DOMParser,URL,URLSearchParams,AbortController,Event,
    performance:{now:()=>rapid?now:(now+=250)},localStorage:{getItem:()=>null,setItem(){}},
    setTimeout:(fn,delay)=>{timers.set(++serial,{fn,at:now+delay});return serial;},
    clearTimeout:id=>timers.delete(id),fetch});
  return {audio,doc,window,plays,played,mutations,likes,navigateResponse,location,cards,
    advance(ms){now+=ms;for(const [id,timer] of timers)if(now>=timer.at){timers.delete(id);timer.fn();}},
    replaceCards(){cards=[];},click(target){doc.fire('click',{target,button:0});},
    control:id=>doc.getElementById(id)};
}

test('a burst of ten clicks selects immediately but opens only the first and last media sources',async()=>{
  const h=harness(true);
  for(const card of h.cards){h.click(card);h.advance(100);}
  assert.equal(h.control('player-title').textContent,'Track 10');
  assert.equal(h.audio.src,'/media/1.mp3');
  assert.equal(h.plays.length,1);
  h.plays[0].reject(Object.assign(new Error('superseded'),{name:'AbortError'}));
  h.advance(180);
  await flush();
  assert.equal(h.audio.src,'/media/10.mp3');
  assert.equal(h.plays.length,2);
  assert.equal(h.control('melody-toast'),undefined);
});

test('ten card clicks ignore obsolete play rejections and record only the audible selection',async()=>{
  const h=harness();
  h.cards.forEach(card=>h.click(card));
  assert.equal(h.audio.src,'/media/10.mp3');
  assert.match(h.control('player-status').textContent,/Buffering/);
  for(const earlier of h.plays.slice(0,-1)) earlier.reject(new Error('old request failed'));
  h.plays.at(-1).resolve();
  await flush();
  assert.equal(h.control('melody-toast'),undefined);
  assert.equal(h.control('player-status').textContent,'');
  assert.deepEqual(h.played,[],'A resolved play promise without actual media progress is not history');
  h.audio.played={length:1,start:()=>0,end:()=>.4};
  h.audio.fire('timeupdate');
  assert.deepEqual(h.played,['10']);
  h.control('play-toggle').onclick();
  h.control('play-toggle').onclick();
  h.plays.at(-1).resolve();
  await flush();
  h.audio.fire('timeupdate');
  assert.deepEqual(h.played,['10']);
});

test('Play All, next, previous, repeat, shuffle, ended, navigation and seek preserve the queue',async()=>{
  const h=harness();
  h.click({closest:selector=>selector==='[data-play-all]'?{}:null});
  assert.equal(h.audio.src,'/media/1.mp3');
  h.control('next').onclick(); assert.equal(h.audio.src,'/media/2.mp3');
  h.control('previous').onclick(); assert.equal(h.audio.src,'/media/1.mp3');
  h.control('seek').oninput({target:{value:75}}); assert.equal(h.audio.currentTime,6);
  h.control('previous').onclick(); assert.equal(h.audio.currentTime,0);
  h.control('repeat').onclick(); assert.equal(h.audio.loop,true);
  h.audio.ended=true;h.audio.fire('ended'); assert.equal(h.audio.src,'/media/1.mp3');
  h.control('repeat').onclick();
  h.audio.fire('ended');assert.equal(h.audio.src,'/media/2.mp3');
  h.control('shuffle').onclick();
  h.control('next').onclick();assert.notEqual(h.audio.src,'/media/2.mp3');
  h.control('previous').onclick();assert.equal(h.audio.src,'/media/2.mp3');
  h.window.fire('popstate');
  h.navigateResponse.resolve({ok:true,url:h.location.href,text:async()=>'<html></html>'});
  await flush();
  h.replaceCards();
  h.control('next').onclick();
  assert.match(h.audio.src,/\/media\/\d+\.mp3/);
  assert.notEqual(h.audio.src,'/media/2.mp3');
});

test('nested controls and the keyboard card target stay independent of the queue',()=>{
  const h=harness();
  h.click({closest:selector=>selector.startsWith('a,')?{}:selector==='.track-card[data-audio]'?h.cards[1]:null});
  assert.equal(h.audio.src,undefined);
  h.doc.fire('keydown',{target:h.cards[3],key:'Enter',preventDefault(){}});
  assert.equal(h.audio.src,'/media/4.mp3');
  h.click(h.cards[0].heart);
  assert.equal(h.audio.src,'/media/4.mp3');
});

test('favorite updates optimistically, ignores stale reads and duplicate clicks, and rolls back on failure',async()=>{
  const h=harness(), heart=h.cards[0].heart;
  h.click(heart); h.click(heart);
  assert.equal(heart.getAttribute('aria-pressed'),'true');
  assert.equal(h.mutations.length,1);
  assert.equal(h.mutations[0].body.get('liked'),'true');
  h.likes.resolve({ok:true,json:async()=>[]});
  await flush();
  assert.equal(heart.getAttribute('aria-pressed'),'true');
  h.mutations[0].action.resolve({ok:false});
  await flush();
  assert.equal(heart.getAttribute('aria-pressed'),'false');
  assert.equal(heart.disabled,false);
  assert.match(h.control('melody-toast').textContent,/try again/i);
});

test('a current genuine playback failure reports an error; a current AbortError stays quiet',async()=>{
  const h=harness();
  h.click(h.cards[0]);
  h.plays[0].reject(Object.assign(new Error('interrupted'),{name:'AbortError'}));
  await flush();
  assert.equal(h.control('melody-toast'),undefined);
  h.click(h.cards[1]);h.plays[1].reject(new Error('media unavailable'));
  await flush();
  h.audio.fire('timeupdate');
  assert.deepEqual(h.played,[]);
  assert.match(h.control('melody-toast').textContent,/Unable to play/);
  h.audio.error={code:2};
  h.control('play-toggle').onclick();
  assert.equal(h.audio.src,'/media/2.mp3');
  assert.equal(h.plays.length,3);
  h.click(h.cards[2]);
  assert.equal(h.control('melody-toast').className,'');
});
