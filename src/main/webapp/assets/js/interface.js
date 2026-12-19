(() => {
  'use strict';
  const context = document.currentScript.dataset.context;
  const fallback = context + '/assets/images/default-cover.svg';
  function sidebarKey(toggle) {
    const role=toggle.dataset.sidebarCollapse || 'admin';
    return role==='admin'?'melody-sidebar-collapsed':'melody-sidebar-collapsed-'+role;
  }
  function setCollapsed(toggle,collapsed) {
    document.body.classList.toggle('sidebar-collapsed',collapsed);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    toggle.setAttribute('aria-label',collapsed?'Expand navigation':'Collapse navigation');
    toggle.title=toggle.getAttribute('aria-label');
    toggle.textContent=collapsed?'›':'‹';
  }
  function prepareSidebar() {
    const toggle=document.querySelector('[data-sidebar-collapse]');
    if(!toggle) return;
    try {setCollapsed(toggle,localStorage.getItem(sidebarKey(toggle))==='true');}
    catch {setCollapsed(toggle,false);}
  }
  document.addEventListener('click',event=>{
    const toggle=event.target.closest?.('[data-sidebar-collapse]');
    if(!toggle)return;
    const collapsed=!document.body.classList.contains('sidebar-collapsed');
    setCollapsed(toggle,collapsed);
    try {localStorage.setItem(sidebarKey(toggle),String(collapsed));}catch{}
  });

  let openChoice;
  let choiceId = 0;
  function enhanceSelect(select) {
    if (select.hidden || select.multiple || select.disabled) return;
    const form=select.form;
    const quickAdd=select.name==='playlistId' && form?.classList.contains('quick-add') && form.action.endsWith('/library/add');
    const submit=quickAdd?form.querySelector('button[type="submit"]'):null;
    const widget = document.createElement('span');
    widget.className = quickAdd?'melody-choice playlist-picker':'melody-choice';
    widget.dataset.choice = '';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'melody-choice-trigger';
    const list = document.createElement('span');
    list.className = 'melody-choice-list';
    list.id = 'melody-choice-' + ++choiceId;
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    const label = select.getAttribute('aria-label') || select.labels?.[0]?.textContent.trim() || 'Choose an option';
    list.setAttribute('aria-label', label);
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', list.id);
    const buttons = [...select.options].map((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'option');
      button.tabIndex = -1;
      button.disabled = option.disabled || (quickAdd && !option.value);
      if(quickAdd && !option.value)button.hidden=true;
      button.textContent = option.label;
      button.addEventListener('click', () => {
        select.selectedIndex = index;
        select.dispatchEvent(new Event('change', {bubbles:true}));
        close(true);
        if(quickAdd && option.value && !form.dataset.pending){
          form.requestSubmit(submit||undefined);
          select.selectedIndex=0;
          refresh();
        }
      });
      list.append(button);
      return button;
    });
    const enabled = buttons.filter(button => !button.disabled);
    function refresh() {
      const current = select.selectedOptions[0]?.label || 'Select an option';
      trigger.textContent = quickAdd?(form.classList.contains('explore-quick-add')?'＋ Playlist':'＋  Add to playlist'):current;
      trigger.setAttribute('aria-label', quickAdd?'Add to playlist':label + ': ' + current);
      buttons.forEach((button, i) => button.setAttribute('aria-selected', String(i === select.selectedIndex)));
      if(form?.classList.contains('genre-move')){
        const move=form.querySelector('button[value="changeGenre"]');
        if(move){move.disabled=!select.value;move.classList.toggle('btn-primary',!!select.value);}
      }
    }
    function close(focus = false) {
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (openChoice?.widget === widget) openChoice = undefined;
      if (focus) trigger.focus();
    }
    function open() {
      if(quickAdd && form.dataset.pending)return;
      openChoice?.close();
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openChoice = {widget,close};
      const selected = buttons[select.selectedIndex];
      (selected && !selected.disabled ? selected : enabled[0])?.focus();
    }
    trigger.addEventListener('click', () => list.hidden ? open() : close(true));
    widget.addEventListener('focusout', event => { if (!widget.contains(event.relatedTarget)) close(); });
    widget.addEventListener('keydown', event => {
      const {key} = event;
      if (key === 'Escape' && !list.hidden) {
        event.preventDefault(); close(true); return;
      }
      if ((key === 'Enter' || key === ' ') && !list.hidden && enabled.includes(document.activeElement)) {
        event.preventDefault();
        document.activeElement.click();
        return;
      }
      if (!['ArrowDown','ArrowUp','Home','End'].includes(key)) return;
      event.preventDefault();
      if (list.hidden) { open(); return; }
      const current = enabled.indexOf(document.activeElement);
      const index = key === 'Home' ? 0 : key === 'End' ? enabled.length-1 :
        (current + (key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
      enabled[index]?.focus();
    });
    select.addEventListener('change', refresh);
    select.addEventListener('invalid', event => { event.preventDefault(); open(); });
    select.form?.addEventListener('reset', () => setTimeout(refresh));
    select.hidden = true;
    if(submit){submit.hidden=true;form.classList.add('quick-add-enhanced');}
    select.after(widget);
    widget.append(trigger,list);
    refresh();
  }

  function repairImage(image) {
    if (image.matches('[data-playlist-cover]')) { image.hidden=true; return; }
    if (image.matches('[data-cover-image], .browse-album img, #player-cover') && image.getAttribute('src') !== fallback)
      image.src = fallback;
  }
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) repairImage(event.target);
  },true);
  // Client sidebar follows the current URL, including AJAX navigation and browser history.
  function updateClientNavigation() {
    const links = document.querySelectorAll('[data-client-nav]');
    if (!links.length) return;
    const route = location.pathname.slice(context.length).replace(/\/$/, '') || '/';
    const key = ({'/':'home','/home':'home','/charts':'home','/user':'home','/search':'search','/browse':'browse','/library/favorites':'favorites','/library/history':'history','/library/playlist':'playlists'})[route] ||
      (['/library/playlists','/library'].includes(route) ? 'playlists' : '');
    links.forEach(link => {
      const active = link.dataset.clientNav === key;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
  }
  document.addEventListener('pointerdown', event => {
    document.querySelectorAll('[data-client-profile][open]').forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = document.querySelector('[data-client-profile][open]');
    if (menu) { menu.open = false; menu.querySelector('summary')?.focus(); event.preventDefault(); }
  });
  document.addEventListener('focusout', event => {
    const menu = event.target.closest?.('[data-client-profile][open]');
    if (menu && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  const appearanceUi = document.documentElement.matches('[data-client-ui],[data-staff-ui]');
  const colorScheme = window.matchMedia('(prefers-color-scheme: light)');
  function savedPreferences() {
    const defaults={theme:'dark',compact:false,reduceMotion:false,volume:75,advance:true};
    try {
      const theme=localStorage.getItem('melody-theme');
      const rawVolume=localStorage.getItem('melody-volume');
      return {
        theme:['dark','light','system'].includes(theme)?theme:defaults.theme,
        compact:localStorage.getItem('melody-compact')==='true',
        reduceMotion:localStorage.getItem('melody-reduce-motion')==='true',
        volume:rawVolume!==null&&Number.isFinite(Number(rawVolume))?Math.round(Math.max(0,Math.min(1,Number(rawVolume)))*100):defaults.volume,
        advance:localStorage.getItem('melody-auto-advance')!=='false'
      };
    } catch {return defaults;}
  }
  function applyAppearance(prefs=savedPreferences()) {
    if(!appearanceUi)return;
    const html=document.documentElement;
    html.dataset.theme=(prefs.theme==='light'||(prefs.theme==='system'&&colorScheme.matches))?'light':'dark';
    html.dataset.compact=String(prefs.compact);
    html.dataset.reduceMotion=String(prefs.reduceMotion);
  }
  if(appearanceUi) {
    colorScheme.addEventListener('change',()=>applyAppearance());
    window.addEventListener('storage',event=>{
      if(event.key===null||['melody-theme','melody-compact','melody-reduce-motion'].includes(event.key))applyAppearance();
    });
  }
  function prepareSettings() {
    const form=document.querySelector('[data-client-settings],[data-staff-settings]');
    if(!form||form.dataset.settingsReady)return;
    form.dataset.settingsReady='true';
    const fields=form.elements,volume=fields.volume,advance=fields.advance;
    const output=form.querySelector('output');
    const status=form.querySelector('[role=status]');
    const show=()=>{if(output&&volume)output.textContent=volume.value+'%';};
    const populate=prefs=>{
      fields.theme.value=prefs.theme;fields.compact.checked=prefs.compact;
      fields.reduceMotion.checked=prefs.reduceMotion;
      if(volume)volume.value=prefs.volume;if(advance)advance.checked=prefs.advance;show();
    };
    populate(savedPreferences());
    form.addEventListener('input',()=>{show();status.textContent='Unsaved changes';});
    form.querySelector('[data-settings-reset]').addEventListener('click',()=>{
      populate({theme:'dark',compact:false,reduceMotion:false,volume:75,advance:true});
      status.textContent='Defaults selected. Save changes to apply.';
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const previous=savedPreferences();
      const prefs={theme:fields.theme.value,compact:fields.compact.checked,reduceMotion:fields.reduceMotion.checked,volume:volume?Number(volume.value):previous.volume,advance:advance?advance.checked:previous.advance};
      try {
        localStorage.setItem('melody-theme',prefs.theme);
        localStorage.setItem('melody-compact',String(prefs.compact));
        localStorage.setItem('melody-reduce-motion',String(prefs.reduceMotion));
        if(volume)localStorage.setItem('melody-volume',String(prefs.volume/100));
        if(advance)localStorage.setItem('melody-auto-advance',String(prefs.advance));
        applyAppearance(prefs);
        const audio=document.getElementById('audio'),slider=document.getElementById('volume');
        if(audio)audio.volume=prefs.volume/100;
        if(slider)slider.value=prefs.volume/100;
        status.textContent='Settings saved for this browser.';
      } catch {status.textContent='Unable to save browser settings.';}
    });
  }
  // Rename directly from a playlist card; delete keeps the existing confirmation flow.
  function closePlaylistRename(tile,focus=false){
    const form=tile.querySelector('.playlist-rename-form');
    const trigger=tile.querySelector('[data-playlist-rename]');
    if(!form||!trigger)return;
    form.reset();form.hidden=true;trigger.setAttribute('aria-expanded','false');
    if(focus)trigger.focus();
  }
  document.addEventListener('click',event=>{
    const rename=event.target.closest?.('[data-playlist-rename]');
    const cancel=event.target.closest?.('[data-playlist-rename-cancel]');
    if(cancel){closePlaylistRename(cancel.closest('.playlist-tile'),true);return;}
    if(!rename)return;
    const tile=rename.closest('.playlist-tile'),form=tile.querySelector('.playlist-rename-form');
    if(!form.hidden){closePlaylistRename(tile,true);return;}
    document.querySelectorAll('.playlist-rename-form:not([hidden])').forEach(open=>closePlaylistRename(open.closest('.playlist-tile')));
    form.hidden=false;rename.setAttribute('aria-expanded','true');
    const input=form.querySelector('[name=name]');input.focus();input.select();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      const form=event.target.closest?.('.playlist-rename-form');
      if(form&&!form.hidden){event.preventDefault();closePlaylistRename(form.closest('.playlist-tile'),true);}
    }
  });
  // Preview MP3 length immediately. The upload servlet calculates the authoritative duration.
  const durationChecks=new WeakMap();
  document.addEventListener('change',event=>{
    const input=event.target;
    if(!input.matches?.('[data-audio-input]'))return;
    const output=input.form?.querySelector('[data-audio-duration]');
    if(!output)return;
    const previous=durationChecks.get(input);if(previous)previous();
    const file=input.files?.[0];
    if(!file){output.textContent=output.dataset.default||'Select an MP3 file';return;}
    output.textContent='Reading audio…';
    const url=URL.createObjectURL(file),audio=new Audio();
    let finished=false,timer;
    const cleanup=()=>{if(finished)return;finished=true;clearTimeout(timer);audio.onloadedmetadata=null;audio.onerror=null;audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);durationChecks.delete(input);};
    durationChecks.set(input,cleanup);
    audio.preload='metadata';
    audio.onloadedmetadata=()=>{
      if(Number.isFinite(audio.duration)&&audio.duration>0){
        const seconds=Math.max(1,Math.round(audio.duration));
        output.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      }else output.textContent='Calculated on upload';
      cleanup();
    };
    audio.onerror=()=>{output.textContent='Calculated on upload';cleanup();};
    timer=setTimeout(()=>{output.textContent='Calculated on upload';cleanup();},8000);
    audio.src=url;
  });
  function preparePage() {
    prepareSidebar();
    applyAppearance();
    prepareSettings();
    updateClientNavigation();
    openChoice?.close();
    document.querySelectorAll('select:not([multiple])').forEach(enhanceSelect);
    document.querySelectorAll('img[data-cover-image], img[data-playlist-cover], .browse-album img, #player-cover').forEach(image => {
      if (!image.getAttribute('src') || (image.complete && !image.naturalWidth)) repairImage(image);
    });
  }
  document.addEventListener('melody:page', preparePage);
  document.addEventListener('pointerdown', event => {
    if (!openChoice?.widget.contains(event.target)) openChoice?.close();
  });
  document.addEventListener('submit', event => {
    const form = event.target;
    const message = form.dataset.confirm;
    if (message && !window.confirm(message)) { event.preventDefault(); return; }
    if (!form.dataset.pendingText || event.defaultPrevented) return;
    if (form.getAttribute('aria-busy') === 'true') { event.preventDefault(); return; }
    const button = event.submitter;
    form.setAttribute('aria-busy','true');
    if (button) {
      button.dataset.idleLabel = button.textContent;
      button.textContent = form.dataset.pendingText;
    }
  });
  window.addEventListener('pageshow', () => {
    prepareSidebar();
    updateClientNavigation();
    document.querySelectorAll('form[data-pending-text][aria-busy]').forEach(form => {
      form.removeAttribute('aria-busy');
      const button = form.querySelector('[data-idle-label]');
      if (button) button.textContent = button.dataset.idleLabel;
    });
  });
  preparePage();
})();
