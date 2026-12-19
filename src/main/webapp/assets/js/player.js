(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const audio = $('audio');
  if (!audio) return;
  const root = audio.dataset.context;
  const fallback = root + '/assets/images/default-cover.svg';
  const state = {queue: [], order: [], position: -1, shuffle: false, repeat: 'off', source: ''};
  let playlistRequest=0, playlistTarget=null, playlistTrigger=null, playlistBusy=false, queueSignature='';
  let liked = new Set(), navVersion = 0, navAbort;
  const favoritePending = new Set();
  let likesVersion = 0, playVersion = 0, recorded = false, counted = false, buffering = false, wanted = false;
  let selectionTimer, previousSelection=-Infinity, sourceTrack;
  const switchDelay=180;
  let toastTimer;
  const current = () => state.order[state.position];
  const cards = () => [...document.querySelectorAll('.track-card[data-audio]')];
  const time = n => Number.isFinite(n) ? Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0') : '0:00';
  const loggedIn = () => !!document.querySelector('.sidebar .profile-mini');
  const toast = (message, error=false) => {
    let node = $('melody-toast');
    if(!node){node=document.createElement('div');node.id='melody-toast';node.setAttribute('role','status');document.body.append(node);}
    node.textContent=message;node.className=error?'visible error':'visible';
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.className='',3200);
  };
  // Resolve the current track's publisher, not the credited artist text.
  let followTrackId='',followState=null,followVersion=0,followPending=false;
  function paintFollowButton(){
    const b=$('player-follow');if(!b)return;
    const on=!!followState?.following,available=!!followState?.available;
    b.disabled=!available||followPending;
    b.classList.toggle('is-following',on);
    b.setAttribute('aria-pressed',String(on));
    const label=!current()?'Follow artist':!available?'Artist not available':
      !followState.signedIn?'Log in to follow artist':on?'Unfollow artist':'Follow artist';
    b.title=label;b.setAttribute('aria-label',label);
  }
  function refreshFollow(force=false){
    const id=current()?.songId||'';
    if(!force&&id===followTrackId)return;
    followTrackId=id;followState=null;const version=++followVersion;
    paintFollowButton();
    if(!id)return;
    fetch(root+'/track?id='+encodeURIComponent(id)+'&format=follow',{cache:'no-store'})
      .then(r=>{if(!r.ok||r.redirected)throw Error('Artist unavailable');return r.json();})
      .then(data=>{if(version===followVersion&&current()?.songId===id){followState=data;paintFollowButton();}})
      .catch(()=>{if(version===followVersion)paintFollowButton();});
  }
  async function togglePlayerFollow(){
    if(!followState?.available||followPending)return;
    if(!loggedIn()||!followState.signedIn){toast('Log in to follow artists.');return;}
    const target=followState,desired=!target.following;
    followPending=true;paintFollowButton();
    try{
      const r=await fetch(root+'/library/'+(desired?'follow':'unfollow'),{method:'POST',
        body:new URLSearchParams({artistId:target.artistId,csrf:target.csrf,format:'json'})});
      if(!r.ok||r.redirected)throw Error('Unable to update artist follow. Try again.');
      const data=await r.json();if(!data.success)throw Error('Unable to update artist follow.');
      if(followState?.artistId===target.artistId)followState.following=data.following;
      const path=location.pathname.slice(root.length);
      if(['/','/home','/user','/charts','/track','/artist-profile'].includes(path))await navigate(location.href,{replace:true,keepScroll:true});
      else refreshFollow(true);
      toast(data.following?'Artist followed':'Artist unfollowed');
    }catch(e){toast(e.message,true);refreshFollow(true);}
    finally{followPending=false;paintFollowButton();}
  }
  function sync() {
    const song=current();
    if(song){
      $('player-title').textContent=song.title;
      $('player-artist').textContent=song.artist;
      if($('player-cover').getAttribute('src')!==(song.cover||fallback)) $('player-cover').src=song.cover||fallback;
    }
    const trackLink=$('player-track-link');
    if(trackLink){
      if(song){trackLink.href=root+'/track?id='+encodeURIComponent(song.songId);trackLink.removeAttribute('aria-disabled');trackLink.title='Open track details';trackLink.setAttribute('aria-label','Open track details: '+song.title);}
      else{trackLink.removeAttribute('href');trackLink.setAttribute('aria-disabled','true');trackLink.removeAttribute('title');trackLink.removeAttribute('aria-label');}
    }
    $('play-toggle').textContent=wanted?'Ⅱ':'▶';
    $('play-toggle').setAttribute('aria-label',wanted?'Pause':'Play');
    $('play-toggle').title=buffering?'Buffering…':wanted?'Pause':'Play';
    $('play-toggle').classList.toggle('is-buffering',buffering);
    $('player-status').textContent=buffering?'Buffering audio…':'';
    $('shuffle').classList.toggle('active',state.shuffle);
    $('shuffle').setAttribute('aria-pressed',String(state.shuffle));
    $('shuffle').title=state.shuffle?'Shuffle on':'Shuffle off';
    $('shuffle').setAttribute('aria-label',$('shuffle').title);
    const repeatLabel=({off:'Repeat off',all:'Repeat all',one:'Repeat one'})[state.repeat];
    $('repeat').classList.toggle('active',state.repeat!=='off');
    $('repeat').dataset.repeatMode=state.repeat;
    $('repeat').title=repeatLabel;
    $('repeat').setAttribute('aria-label',repeatLabel);
    $('repeat').setAttribute('aria-pressed',String(state.repeat!=='off'));
    $('player-like').dataset.songId=song?.songId||'';
    $('player-like').disabled=!song||favoritePending.has(song?.songId);
    $('player-save').disabled=!song;
    refreshFollow();paintFollowButton();
    if(playlistTarget&&playlistTrigger===$('player-save')&&playlistTarget.songId!==song?.songId)closePlayerPopup('player-playlists');
    $('queue-toggle').title='Playback queue ('+Math.max(0,state.order.length-state.position-1)+' upcoming)';
    if(!$('player-queue').hidden)renderQueue();
    cards().forEach(c=>{
      const selected=song && c.dataset.songId===song.songId;
      c.classList.toggle('is-playing',!!selected);
      const b=c.querySelector('.play-track');
      if(b){b.textContent=selected&&wanted?'Ⅱ':'▶';b.setAttribute('aria-label',(selected&&wanted?'Pause ':'Play ')+c.dataset.title);}
    });
    const hero=document.querySelector('[data-featured-track]');
    if(hero){
      const selected=song?.songId===hero.dataset.songId;
      const active=selected&&wanted;
      hero.classList.toggle('record-playing',!!(active&&!buffering&&!audio.paused&&sourceTrack===song));
      hero.querySelector('.hero-play-icon').textContent=active?'Ⅱ':'▶';
      hero.querySelector('.hero-play-label').textContent=active?'Pause':'Play now';
    }
    timeline();
    document.querySelectorAll('.favorite-track').forEach(b=>{
      const on=liked.has(b.dataset.songId);
      b.disabled=!b.dataset.songId||favoritePending.has(b.dataset.songId);
      b.classList.toggle('is-liked',on);
      if(b.id!=='player-like')b.textContent=on?'♥':'♡';
      b.setAttribute('aria-pressed',String(on));
      const title=b.closest('.track-card')?.dataset.title||(b.id==='player-like'?song?.title:null);
      if(title){const label=(on?'Remove from Liked Songs: ':'Like track: ')+title;b.setAttribute('aria-label',label);if(b.id==='player-like')b.title=label;}
    });
  }
  function stop() {
    ++playVersion;
    clearTimeout(selectionTimer);
    wanted=buffering=false;
    audio.pause();
    sync();
  }
  function playbackError(message) {
    stop();
    toast(message,true);
    $('melody-toast').classList.add('playback-error');
  }
  async function play() {
    const version=++playVersion;
    wanted=true;
    buffering=audio.readyState<3;
    sync();
    try {
      await audio.play();
      if(version!==playVersion) return;
      buffering=false;
      sync();
    } catch(error) {
      if(version!==playVersion)return;
      if(error.name==='AbortError') stop();
      else playbackError('Unable to play this track. Try again.');
    }
  }
  function select(position){
    if(!state.order.length||position<0||position>=state.order.length)return;
    state.position=position;
    recorded=counted=false;
    const toastNode=$('melody-toast');
    if(toastNode?.classList.contains('playback-error')) toastNode.className='';
    const now=performance.now();
    const rapid=now-previousSelection<switchDelay;
    previousSelection=now;
    clearTimeout(selectionTimer);
    ++playVersion;
    audio.pause();
    if(rapid){
      // Update the selected track immediately and open only the last source in a burst.
      wanted=buffering=true;
      sync();
      selectionTimer=setTimeout(startSelected,switchDelay);
    } else startSelected();
  }
  function startSelected(){
    sourceTrack=current();
    audio.src=sourceTrack.audio;
    play();
  }
  function shuffled(list){
    const result=list.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function queueSource(){
    const path=location.pathname.slice(root.length);
    if(path==='/browse'||path==='/home'||path==='/user'){
      const params=new URLSearchParams(location.search);
      if(params.get('genre'))return 'Genre: '+params.get('genre');
      if(path==='/browse'&&params.get('album')&&params.get('artist'))return 'Album: '+params.get('album');
      if(path==='/browse'&&params.get('view')==='all')return 'All tracks';
      if(path==='/browse')return 'Explore mix';
    }
    if(path==='/search'){
      const params=new URLSearchParams(location.search);
      if(params.has('album'))return 'Album: '+params.get('album');
      if(params.has('genre'))return 'Genre: '+params.get('genre');
      if(params.get('q'))return 'Search: '+params.get('q');
      return 'All songs';
    }
    if(path==='/track')return 'Track details';
    if(path==='/charts')return 'Top Charts';
    if(path==='/artist-profile')return 'Artist profile';
    if(path==='/library/favorites')return 'Liked Songs';
    if(path==='/library/history')return 'Recently Played';
    if(path==='/library/playlist')return 'Playlist: '+(document.querySelector('.page-title')?.textContent.trim().replace(/ on Melody$/,'')||'Your playlist');
    return 'Home · Recently added';
  }
  function startQueue(card){
    const featured=card?.hasAttribute('data-featured-track');
    const group=card?.closest('[data-queue-group]')||(featured?document.querySelector('.home-release-grid'):null);
    const fullQueue=document.querySelector('[data-full-queue]');
    let queue=(fullQueue&&!group?[...fullQueue.querySelectorAll('[data-song-id][data-audio]')]:cards()).filter(c=>c.dataset.audio&&(!group||group.contains(c))).map(c=>({...c.dataset}));
    queue=queue.filter((song,index)=>queue.findIndex(s=>s.songId===song.songId)===index);
    if(featured)queue=[{...card.dataset},...queue.filter(s=>s.songId!==card.dataset.songId)];
    const first=card?queue.find(s=>s.songId===card.dataset.songId):
      (state.shuffle?queue[Math.floor(Math.random()*queue.length)]:queue[0]);
    if(!first){toast('Choose a track from the music library.');return;}
    state.queue=queue;
    state.source=featured?'Home · Featured track':group?.dataset.queueGroup||queueSource();
    state.order=state.shuffle?[first,...shuffled(state.queue.filter(s=>s!==first))]:state.queue.slice();
    select(state.order.indexOf(first));
  }
  function choose(card){
    if(current()?.songId===card.dataset.songId){toggle();return;}
    startQueue(card);
  }
  function toggle(){
    if(!current()){if(state.order.length)select(0);else startQueue();}
    else if(wanted)stop();
    else if(audio.error||sourceTrack!==current())startSelected();
    else if(audio.ended){select(state.position);}
    else play();
  }
  function nextTrack(manual=false){
    if(!current()){if(manual&&state.order.length)select(0);return;}
    if(state.position+1<state.order.length){select(state.position+1);return;}
    if(state.repeat==='all'){select(0);return;}
    if(manual)toast('You reached the end of this queue.');
    else stop();
  }
  function previous(){
    if(!current())return;
    if(sourceTrack===current()&&audio.currentTime>3){audio.currentTime=0;return;}
    if(state.position>0)select(state.position-1);
    else if(state.repeat==='all'&&state.order.length>1)select(state.order.length-1);
    else if(sourceTrack===current())audio.currentTime=0;
  }
  $('play-toggle').onclick=toggle;$('next').onclick=()=>nextTrack(true);$('previous').onclick=previous;
  $('shuffle').onclick=()=>{
    state.shuffle=!state.shuffle;
    if(state.order.length){
      // Do not change the current song or replay the already traversed prefix.
      const prefix=state.order.slice(0,state.position+1);
      const remaining=state.order.slice(state.position+1);
      const pendingIds=new Set(remaining.map(s=>s.songId));
      state.order=prefix.concat(state.shuffle?shuffled(remaining):state.queue.filter(s=>pendingIds.has(s.songId)));
    }
    sync();
    toast(state.shuffle?'Shuffle on — upcoming tracks shuffled':'Shuffle off — upcoming tracks restored');
  };
  $('repeat').onclick=()=>{
    state.repeat=({off:'all',all:'one',one:'off'})[state.repeat];
    // Repeat one restarts the source through the ended handler, giving each pass its own play count.
    sync();
    toast(({off:'Repeat off',all:'Repeat entire queue',one:'Repeat current track'})[state.repeat]);
  };
  try{const v=localStorage.getItem('melody-volume');if(v!==null&&Number.isFinite(Number(v)))audio.volume=Math.max(0,Math.min(1,Number(v)));else audio.volume=.75;}catch{audio.volume=.75;}
  $('volume').value=audio.volume;
  $('volume').oninput=e=>{audio.volume=Number(e.target.value);try{localStorage.setItem('melody-volume',String(audio.volume));}catch{}};
  $('seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/100;};
  function timeline(){
    const d=audio.duration,valid=Number.isFinite(d)&&d>0;
    $('seek').value=valid?100*audio.currentTime/d:0;
    $('current-time').textContent=time(audio.currentTime);$('total-time').textContent=time(d);
    const detail=$('detail-seek');
    if(detail){
      const card=detail.closest('[data-track-detail]');
      const active=card?.dataset.songId===current()?.songId && sourceTrack===current() && valid;
      detail.disabled=!active;detail.value=active?100*audio.currentTime/d:0;
      $('detail-current-time').textContent=active?time(audio.currentTime):'0:00';
      $('detail-total-time').textContent=active?time(d):$('detail-total-time').dataset.duration;
      const playLabel=card?.querySelector('.detail-play-control>span');
      if(playLabel)playLabel.textContent=card.dataset.songId===current()?.songId&&wanted?'Pause track':'Play track';
    }
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='detail-seek'&&!e.target.disabled&&Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/100;
  });
  ['loadedmetadata','durationchange','emptied'].forEach(e=>audio.addEventListener(e,timeline));
  // Count actual media ranges, not the seek position. Pause/resume never resets a pass.
  function recordPlayback(finished=false){
    const track=current();
    if(!wanted||(!finished&&(audio.paused||audio.seeking))||!track||sourceTrack!==track||!loggedIn())return;
    let seconds=0;
    for(let i=0;i<audio.played.length;i++)seconds+=audio.played.end(i)-audio.played.start(i);
    if(!recorded&&seconds>=0.1){
      recorded=true;
      fetch(root+'/library/played',{method:'POST',body:new URLSearchParams({songId:track.songId})}).catch(()=>{});
    }
    const qualified=seconds>=30||(finished&&audio.duration<30&&seconds>=Math.max(.1,audio.duration-.25));
    if(!counted&&qualified){
      counted=true;
      const featuredAtRequest=document.querySelector('[data-featured-track]');
      fetch(root+'/library/played',{method:'POST',body:new URLSearchParams({songId:track.songId,countPlay:'true'})})
        .then(r=>{
          if(r.status!==204)return;
          const detail=document.querySelector('[data-track-detail]');
          if(detail?.dataset.songId===track.songId){
            const count=detail.querySelector('[data-detail-plays]');if(count)count.textContent=String(Number(count.textContent)+1);
          }
          const hero=document.querySelector('[data-featured-track]');
          if(hero===featuredAtRequest&&hero?.dataset.songId===track.songId){
            const count=hero.querySelector('[data-play-count]');
            if(count){
              const n=Number(count.textContent)+1;
              count.textContent=n;
              hero.querySelector('[data-play-label]').textContent=n===1?'play':'plays';
            }
            const label=hero.querySelector('[data-featured-label]');
            if(label)label.textContent='COMMUNITY FAVORITE';
          }
        }).catch(()=>{});
    }
  }
  audio.addEventListener('timeupdate',()=>{timeline();recordPlayback();});
  audio.addEventListener('waiting',()=>{if(wanted&&sourceTrack===current()&&audio.readyState<3){buffering=true;sync();}});
  audio.addEventListener('playing',()=>{if(wanted&&sourceTrack===current()){buffering=false;timeline();sync();}});
  audio.addEventListener('ended',()=>{
    if(!audio.ended||!wanted||sourceTrack!==current())return;
    recordPlayback(true);
    if(state.repeat==='one'){select(state.position);return;}
    let autoAdvance=true;try{autoAdvance=localStorage.getItem('melody-auto-advance')!=='false';}catch{}
    if(autoAdvance||state.repeat==='all')nextTrack();
    else stop();
  });
  audio.addEventListener('error',()=>{
    if(wanted&&sourceTrack===current()&&audio.error&&audio.error.code!==1) playbackError('Audio is unavailable. Choose another track.');
  });
  async function loadLikes(){
    const version=++likesVersion;
    if(!loggedIn()){liked.clear();sync();return;}
    if(favoritePending.size)return;
    try{
      const r=await fetch(root+'/library/liked-ids',{cache:'no-store'});
      if(!r.ok||r.redirected)return;
      const ids=await r.json();
      if(version!==likesVersion)return;
      liked=new Set(ids.map(String));
      sync();
    }catch{}
  }
  async function favorite(button){
    if(!loggedIn()){toast('Log in to save your favorite songs.');return;}
    const id=button.dataset.songId;
    if(favoritePending.has(id))return;
    const previous=liked.has(id), desired=!previous;
    ++likesVersion;
    favoritePending.add(id);
    if(desired)liked.add(id);else liked.delete(id);
    sync();
    try{
      const r=await fetch(root+'/library/favorite',{method:'POST',body:new URLSearchParams({songId:id,liked:String(desired)})});
      if(r.redirected||!r.ok)throw Error('Please log in or try again.');
      const data=await r.json();if(!data.success)throw Error('Unable to save favorite.');
      if(data.liked)liked.add(id);else liked.delete(id);
      const detail=document.querySelector('[data-track-detail]');
      if(detail?.dataset.songId===id&&data.liked!==previous){
        const count=detail.querySelector('[data-detail-likes]');if(count)count.textContent=String(Math.max(0,Number(count.textContent)+(data.liked?1:-1)));
      }
      if(!data.liked&&location.pathname.endsWith('/favorites')) cards().find(card=>card.dataset.songId===id)?.remove();
      sync();toast(data.liked?'Added to Liked Songs':'Removed from Liked Songs');
      if(location.pathname.endsWith('/favorites')&&!cards().length)await navigate(location.href,{replace:true});
    }catch(e){
      if(previous)liked.add(id);else liked.delete(id);
      toast(e.message,true);
    }finally{
      favoritePending.delete(id);
      sync();
      loadLikes();
    }
  }
  // Queue edits are local to this player session. Current/played tracks stay fixed.
  function addToQueue(song){
    if(!song?.songId||!song.audio)return;
    if(state.order.some(item=>item.songId===song.songId)){toast('Track is already in this queue.');return;}
    if(!state.order.length)state.source='Custom queue';
    else if(state.source!=='Custom queue'&&!state.source.endsWith(' + added tracks'))state.source+=' + added tracks';
    state.queue.push(song);
    state.order.push(song);
    sync();
    toast('Added to queue: '+song.title);
  }
  function editUpcoming(index,action){
    const first=state.position+1;
    if(!Number.isInteger(index)||index<first||index>=state.order.length)return;
    let focusIndex=index;
    const song=state.order[index];
    if(action==='remove'){
      state.order.splice(index,1);
      state.queue=state.queue.filter(item=>item.songId!==song.songId);
      if(!state.order.length)state.source='';
      focusIndex=Math.min(index,state.order.length-1);
      toast('Removed from queue: '+song.title);
    }else{
      const next=index+(action==='up'?-1:1);
      if(next<first||next>=state.order.length)return;
      [state.order[index],state.order[next]]=[state.order[next],state.order[index]];
      // The manually edited order becomes the reference order for future shuffle toggles.
      state.queue=state.order.slice();
      focusIndex=next;
    }
    sync();
    const selector=action==='remove'?'[data-queue-index="'+focusIndex+'"]':'[data-queue-edit="'+action+'"][data-edit-index="'+focusIndex+'"]:not(:disabled)';
    const focus=$('queue-list').querySelector(selector)||$('queue-list').querySelector('[data-queue-index="'+focusIndex+'"]')||$('player-queue').querySelector('[data-player-close]');
    focus?.focus({preventScroll:true});
  }
  function closePlayerPopup(id,restoreFocus=false){
    const panel=$(id);
    if(panel.hidden)return;
    panel.hidden=true;
    const toggleButton=id==='player-queue'?$('queue-toggle'):(playlistTrigger||$('player-save'));
    toggleButton.setAttribute('aria-expanded','false');
    if(id==='player-playlists'){++playlistRequest;playlistTarget=null;playlistTrigger=null;}
    if(restoreFocus&&toggleButton.isConnected)toggleButton.focus({preventScroll:true});
  }
  function openPlayerPopup(id){
    const other=id==='player-queue'?'player-playlists':'player-queue';
    closePlayerPopup(other);
    $(id).hidden=false;
    const toggleButton=id==='player-queue'?$('queue-toggle'):(playlistTrigger||$('player-save'));
    toggleButton.setAttribute('aria-expanded','true');
    $(id).querySelector('[data-player-close]').focus({preventScroll:true});
  }
  function renderQueue(){
    const count=state.order.length;
    const remaining=Math.max(0,count-state.position-1);
    const label=state.source?(state.source+' · '+remaining+' upcoming'+(state.shuffle?' · Shuffled':'')):'Choose a track or add one to the queue.';
    $('queue-source').textContent=label;
    const signature=state.order.map(s=>s.songId).join(',')+'|'+state.position+'|'+state.repeat;
    if(signature===queueSignature)return;
    queueSignature=signature;
    const list=$('queue-list');
    const scroll=$('player-queue').scrollTop;
    list.replaceChildren();
    function heading(text){const h=document.createElement('h3');h.textContent=text;list.append(h);}
    function empty(text){const p=document.createElement('p');p.className='popup-empty';p.textContent=text;list.append(p);}
    function editButton(action,index,title,disabled=false){
      const button=document.createElement('button');button.type='button';button.className='queue-edit queue-edit-'+action;
      button.dataset.queueEdit=action;button.dataset.editIndex=String(index);
      button.title=title;button.setAttribute('aria-label',title);button.disabled=disabled;
      button.textContent=({up:'↑',down:'↓',remove:'×'})[action];
      return button;
    }
    function row(song,index,active){
      const item=document.createElement('div');item.className='queue-row'+(active?' current':'');
      const button=document.createElement('button');button.type='button';button.className='queue-track-main';
      button.dataset.queueIndex=String(index);button.setAttribute('aria-label',(active?'Current track: ':'Play ')+song.title);
      if(active)button.setAttribute('aria-current','true');
      const img=document.createElement('img');img.src=song.cover||fallback;img.alt='';img.addEventListener('error',()=>{if(img.getAttribute('src')!==fallback)img.src=fallback;});
      const copy=document.createElement('span');copy.className='queue-copy';
      const title=document.createElement('b');title.textContent=song.title;
      const artist=document.createElement('small');artist.textContent=song.artist;copy.append(title,artist);
      const icon=document.createElement('span');icon.className='queue-row-marker';icon.textContent=active?'♫':'▶';
      button.append(img,copy,icon);item.append(button);
      if(!active){
        const actions=document.createElement('div');actions.className='queue-row-actions';
        actions.append(editButton('up',index,'Move '+song.title+' up',index===state.position+1),editButton('down',index,'Move '+song.title+' down',index===state.order.length-1),editButton('remove',index,'Remove '+song.title+' from queue'));
        item.append(actions);
      }
      list.append(item);
    }
    if(!count){empty('Your queue is empty. Use Queue on any track to add it.');return;}
    if(current()){heading('Current track');row(current(),state.position,true);}
    heading('Up next');
    if(state.position+1>=count)empty(state.repeat==='all'?'Repeat all will restart this queue.':'No more tracks in this queue.');
    else for(let index=state.position+1;index<count;index++)row(state.order[index],index,false);
    $('player-queue').scrollTop=scroll;
  }
  $('queue-toggle').onclick=()=>{
    if(!$('player-queue').hidden){closePlayerPopup('player-queue',true);return;}
    queueSignature='';openPlayerPopup('player-queue');renderQueue();
  };
  $('queue-list').addEventListener('click',event=>{
    const edit=event.target.closest('[data-queue-edit]');
    if(edit){if(!edit.disabled)editUpcoming(Number(edit.dataset.editIndex),edit.dataset.queueEdit);return;}
    const button=event.target.closest('[data-queue-index]');if(!button)return;
    const index=Number(button.dataset.queueIndex);
    if(index===state.position)toggle();else select(index);
  });
  function setPlaylistBusy(busy) {
    playlistBusy=busy;
    $('player-playlist-options').querySelectorAll('button').forEach(button=>button.disabled=busy);
    $('player-new-playlist').disabled=busy;
    $('player-new-playlist-form').querySelectorAll('input,button').forEach(control=>control.disabled=busy);
  }
  function resetNewPlaylistForm() {
    const form=$('player-new-playlist-form');
    form.reset();
    form.hidden=true;
    $('player-new-playlist-status').textContent='';
    $('player-new-playlist').setAttribute('aria-expanded','false');
    $('player-new-playlist').hidden=false;
  }
  $('player-new-playlist').onclick=()=>{
    if(!playlistTarget||playlistBusy)return;
    $('player-new-playlist').hidden=true;
    $('player-new-playlist').setAttribute('aria-expanded','true');
    $('player-new-playlist-form').hidden=false;
    $('player-new-playlist-name').focus();
  };
  $('player-new-playlist-cancel').onclick=()=>{
    resetNewPlaylistForm();
    $('player-new-playlist').focus();
  };
  $('player-new-playlist-form').addEventListener('submit',async event=>{
    event.preventDefault();
    if(!playlistTarget||playlistBusy)return;
    const name=$('player-new-playlist-name').value.trim();
    const status=$('player-new-playlist-status');
    if(!name||name.length>80){status.textContent='Enter a playlist name (1–80 characters).';$('player-new-playlist-name').focus();return;}
    const song=playlistTarget;
    const version=playlistRequest;
    status.textContent='Creating playlist…';
    setPlaylistBusy(true);
    try{
      const response=await fetch(root+'/library/create?format=json',{method:'POST',body:new URLSearchParams({name,songId:song.songId})});
      if(response.redirected||!response.ok)throw Error(response.status===409?'This track is no longer available.':'Unable to create playlist. Try again.');
      const result=await response.json();
      if(!result.success)throw Error('Unable to create playlist.');
      if(version===playlistRequest)closePlayerPopup('player-playlists',true);
      toast('Created '+name+' and added track');
      if(location.pathname.endsWith('/library/playlists'))navigate(location.href,{replace:true});
    }catch(error){
      if(version===playlistRequest){status.textContent=error.message;setPlaylistBusy(false);}
      else toast(error.message,true);
    }
  });
  async function openPlaylistPicker(song,trigger){
    if(!song?.songId)return;
    if(!loggedIn()){toast('Log in to add tracks to your playlists.');return;}
    if(!$('player-playlists').hidden){
      if(playlistTrigger===trigger){closePlayerPopup('player-playlists',true);return;}
      closePlayerPopup('player-playlists');
    }
    playlistTarget=song;playlistTrigger=trigger;
    const version=++playlistRequest;
    $('player-playlist-track').textContent=song.title+' — '+song.artist;
    const list=$('player-playlist-options');list.textContent='Loading your playlists…';
    resetNewPlaylistForm();setPlaylistBusy(false);
    openPlayerPopup('player-playlists');
    try{
      const r=await fetch(root+'/library/playlists?format=json',{cache:'no-store'});
      if(r.redirected||!r.ok)throw Error('Unable to load playlists. Check your login.');
      const playlists=await r.json();
      if(version!==playlistRequest)return;
      list.replaceChildren();
      if(!playlists.length){
        const p=document.createElement('p');p.className='popup-empty';p.textContent='No playlists yet. Create one above to save this track.';
        list.append(p);return;
      }
      for(const playlist of playlists){
        const button=document.createElement('button');button.type='button';button.className='playlist-option';button.disabled=playlistBusy;
        const copy=document.createElement('span');const title=document.createElement('b');title.textContent=playlist.name;const count=document.createElement('small');count.textContent=playlist.songCount+' tracks';copy.append(title,count);
        const icon=document.createElement('span');icon.textContent='＋';icon.className='playlist-add-icon';
        button.append(copy,icon);
        button.addEventListener('click',async()=>{
          if(version!==playlistRequest||button.disabled||playlistBusy)return;
          setPlaylistBusy(true);
          try{
            const res=await fetch(root+'/library/add?format=json',{method:'POST',body:new URLSearchParams({songId:song.songId,playlistId:String(playlist.id)})});
            if(!res.ok||res.redirected)throw Error('Unable to add this track. Try again.');
            const result=await res.json();if(!result.success)throw Error('Unable to add this track.');
            if(version===playlistRequest)closePlayerPopup('player-playlists',true);
            toast(result.added?'Added to '+playlist.name:'Already in '+playlist.name);
            if(location.pathname.endsWith('/library/playlist')&&new URLSearchParams(location.search).get('id')===String(playlist.id))navigate(location.href,{replace:true});
          }catch(error){
            if(version===playlistRequest)setPlaylistBusy(false);
            toast(error.message,true);
          }
        });
        list.append(button);
      }
    }catch(error){if(version===playlistRequest)list.textContent=error.message;}
  }
  $('player-save').onclick=()=>openPlaylistPicker(current(),$('player-save'));
  $('player-follow').onclick=togglePlayerFollow;
  document.addEventListener('pointerdown',event=>{
    if(!$('player-playlists').hidden&&!event.target.closest('#player-playlists,#player-save,[data-track-save]'))closePlayerPopup('player-playlists');
    if(!$('player-queue').hidden&&!event.target.closest('#player-queue,#queue-toggle,#shuffle,#repeat,#previous,#next,#play-toggle,[data-track-queue]'))closePlayerPopup('player-queue');
  });
  document.addEventListener('click',event=>{
    const close=event.target.closest('[data-player-close]');
    if(close)closePlayerPopup(close.closest('.player-popup').id,true);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(!$('player-playlists').hidden)closePlayerPopup('player-playlists',true);
      if(!$('player-queue').hidden)closePlayerPopup('player-queue',true);
    }
  });
  const clientRoute=u=>u.origin===location.origin && (u.pathname===root+'/' || ['/home','/user','/search','/browse','/charts','/track','/artist-profile','/profile','/settings','/stats','/library/favorites','/library/playlists','/library/playlist','/library/history','/library/profile','/library/stats','/library/settings'].some(p=>u.pathname===root+p));
  async function navigate(target,{replace=false,pop=false,response=null,scrollToDiscover=false,scrollToArtists=false,keepScroll=false}={}){
    const oldScroll=window.scrollY;
    closePlayerPopup('player-playlists');
    const url=new URL(target,location.href);if(!clientRoute(url)){location.assign(url.href);return;}
    const id=++navVersion;navAbort?.abort();navAbort=new AbortController();
    document.body.classList.add('client-loading');
    try{
      const r=response||await fetch(url.href,{signal:navAbort.signal,cache:'no-store'});
      if(id!==navVersion)return;
      if(!r.ok){toast('Unable to open this page. Try again.',true);return;}
      const final=new URL(r.url||url.href);
      if(!clientRoute(final)){location.assign(final.href);return;}
      const doc=new DOMParser().parseFromString(await r.text(),'text/html');
      if(id!==navVersion)return;
      const incoming=doc.querySelector('.app-shell'),old=document.querySelector('.app-shell');
      if(!incoming||!doc.getElementById('audio')||!old){location.assign(final.href);return;}
      old.replaceWith(document.importNode(incoming,true));
      document.title=doc.title;
      if(!pop){if(replace)history.replaceState(null,'',final.href);else history.pushState(null,'',final.href);}
      if(scrollToArtists)document.getElementById('home-artists')?.scrollIntoView({block:'start'});
      else if(scrollToDiscover)document.getElementById('discover')?.scrollIntoView({block:'start'});
      else window.scrollTo(0,keepScroll?oldScroll:0);
      sync();loadLikes();refreshFollow(true);
      document.dispatchEvent(new Event('melody:page'));
      const notice=final.searchParams.get('notice');
      if(notice){toast(({created:'Playlist created',renamed:'Playlist renamed',deleted:'Playlist deleted',added:'Added to playlist',duplicate:'Track is already in this playlist',removed:'Removed from playlist'})[notice]||'Saved');final.searchParams.delete('notice');history.replaceState(null,'',final.href);}
    }catch(e){if(e.name!=='AbortError')toast('Connection failed. Try again.',true);}
    finally{if(id===navVersion)document.body.classList.remove('client-loading');}
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0)return;
    const featuredPlay=e.target.closest('[data-featured-play]');
    if(featuredPlay){const hero=featuredPlay.closest('[data-featured-track]');if(hero)choose(hero);return;}
    const save=e.target.closest('[data-track-save]');
    if(save){const card=save.closest('.track-card[data-audio]');if(card)openPlaylistPicker({...card.dataset},save);return;}
    const enqueue=e.target.closest('[data-track-queue]');
    if(enqueue){const card=enqueue.closest('.track-card[data-audio]');if(card)addToQueue({...card.dataset});return;}
    const all=e.target.closest('[data-play-all]');if(all){startQueue();return;}
    const playButton=e.target.closest('.play-track');if(playButton){const card=playButton.closest('.track-card');if(card)choose(card);return;}
    const like=e.target.closest('.favorite-track');if(like){favorite(like);return;}
    const card=e.target.closest('.track-card[data-audio]');
    if(card&&!card.hasAttribute('data-track-detail')&&!e.target.closest('a,button,input,select,textarea,label,form,summary,[data-choice]')){choose(card);return;}
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
    const url=new URL(a.href,location.href);
    if(clientRoute(url)&&!url.hash){e.preventDefault();navigate(url.href,{scrollToDiscover:a.hasAttribute('data-home-filter')||(a.hasAttribute('data-page-link')&&url.pathname===root+'/home'&&url.searchParams.has('genre')),scrollToArtists:a.hasAttribute('data-home-artists')||(a.hasAttribute('data-page-link')&&url.pathname===root+'/home'&&!url.searchParams.has('genre'))});}
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.track-card[data-audio]') && (e.key==='Enter'||e.key===' ')){
      e.preventDefault();
      if(!e.repeat)choose(e.target);
    }
  });
  document.addEventListener('submit',async e=>{
    if(e.defaultPrevented)return;
    const form=e.target,submitter=e.submitter;
    const url=new URL(submitter?.getAttribute('formaction')||form.action,location.href);
    const method=(submitter?.getAttribute('formmethod')||form.method||'get').toLowerCase();
    const params=new URLSearchParams(new FormData(form));
    if(method==='get'&&clientRoute(url)){e.preventDefault();url.search=params.toString();navigate(url.href);return;}
    const followAction=['follow','unfollow'].some(a=>url.pathname===root+'/library/'+a);
    if(method!=='post'||url.origin!==location.origin||!['create','rename','delete','add','remove','follow','unfollow'].some(a=>url.pathname===root+'/library/'+a))return;
    e.preventDefault();
    if(form.dataset.pending)return;
    const originVersion=navVersion, label=submitter?.textContent;
    form.dataset.pending='true';form.setAttribute('aria-busy','true');
    if(submitter){submitter.disabled=true;submitter.textContent='Saving…';}
    const name=url.pathname.endsWith('/rename')&&form.closest('.playlist-tile')?.querySelector('.playlist-card b');
    const previousName=name?.textContent;
    if(name)name.textContent=params.get('name').trim();
    try{
      const r=await fetch(url.href,{method:'POST',body:params});
      if(!r.ok)throw Error(followAction?'Unable to update artist follow. Try again.':'Unable to update playlist. Check the selected values.');
      if(originVersion!==navVersion)return;
      if(!clientRoute(new URL(r.url))){location.assign(r.url);return;}
      await navigate(r.url,{response:r,scrollToArtists:followAction&&new URL(r.url).pathname===root+'/home'});
      if(followAction)toast(url.pathname.endsWith('/unfollow')?'Artist unfollowed':'Artist followed');
    }catch(err){
      if(name)name.textContent=previousName;
      toast(err.message,true);
    }finally{
      delete form.dataset.pending;form.removeAttribute('aria-busy');
      if(submitter){submitter.disabled=false;submitter.textContent=label;}
    }
  });
  window.addEventListener('popstate',()=>navigate(location.href,{pop:true}));
  $('player-cover').addEventListener('error',()=>{
    if(current())current().cover=fallback;
  });
  sync();loadLikes();
})();
