const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const profile = process.argv[2];
const app = 'http://127.0.0.1:18086/MelodyKoel';
const { query, fixtures: [fixture] } = JSON.parse(fs.readFileSync(
  path.join('target', 'e2e-20261213', 'playback-fixtures.json'), 'utf8'));
const portFile = path.join(profile, 'DevToolsActivePort');
const log = (phase, detail = {}) => console.log(JSON.stringify({ phase, ...detail }));

async function until(operation, label, timeout = 6000) {
  const end = Date.now() + timeout;
  let issue;
  do {
    try {
      const result = await operation();
      if (result) return result;
    } catch (error) { issue = error.message; }
    await delay(100);
  } while (Date.now() < end);
  throw Error(label + (issue ? ': ' + issue : ' timed out'));
}

async function connect(url) {
  const socket = new WebSocket(url);
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const answer = JSON.parse(event.data);
    const wait = pending.get(answer.id);
    if (!wait) return;
    if (answer.error) wait.reject(Error(answer.error.message));
    else wait.resolve(answer.result);
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('DevTools connection timed out')), 3000);
    socket.onopen = () => { clearTimeout(timer); resolve(); };
    socket.onerror = () => { clearTimeout(timer); reject(Error('DevTools connection failed')); };
  }).catch(error => { socket.close(); throw error; });
  return {
    async call(method, params = {}) {
      const id = ++sequence;
      const timer = setTimeout(() => pending.get(id)?.reject(Error(method + ' timed out')), 4000);
      try {
        return await new Promise((resolve, reject) => {
          pending.set(id, { resolve, reject });
          socket.send(JSON.stringify({ id, method, params }));
        });
      } finally { clearTimeout(timer); pending.delete(id); }
    },
    async evaluate(expression) {
      const reply = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (reply.exceptionDetails) throw Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
      return reply.result.value;
    },
    async closeBrowser() {
      // Chromium can close the socket before replying. The launcher confirms the native exit code.
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 2000);
        socket.addEventListener('close', () => { clearTimeout(timer); resolve(); }, { once: true });
        socket.send(JSON.stringify({ id: ++sequence, method: 'Browser.close' }));
      });
    },
    disconnect() { socket.close(); }
  };
}

async function main() {
  let page, browser, failure, expectedFault = false, cleanupFailed = false;
  try {
    const target = await until(async () => {
      if (!fs.existsSync(portFile)) return false;
      const [port, browserPath] = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (!/^\d+$/.test(port) || !browserPath?.startsWith('/devtools/browser/')) return false;
      const origin = '127.0.0.1:' + port;
      const targets = await (await fetch('http://' + origin + '/json/list', { signal: AbortSignal.timeout(1200) })).json();
      const tab = targets.find(item => item.type === 'page');
      return tab && { browserUrl: 'ws://' + origin + browserPath, pageUrl: tab.webSocketDebuggerUrl };
    }, 'isolated DevTools discovery');
    browser = await connect(target.browserUrl);
    page = await connect(target.pageUrl);
    await page.call('Page.enable');
    await page.call('Network.enable');
    // This lifecycle check uses the loopback MP3 and excludes unrelated external fonts/covers.
    await page.call('Network.setBlockedURLs', { urls: ['https://*'] });
    await page.call('Page.bringToFront');
    await page.call('Emulation.setFocusEmulationEnabled', { enabled: true });
    await page.call('Page.addScriptToEvaluateOnNewDocument', { source: `
      addEventListener('pointerdown', () => {
        if (location.origin !== 'http://127.0.0.1:18086' || window.qaSink) return;
        const element = document.querySelector('#audio');
        if (!element) return;
        window.qaSink = new AudioContext({ sinkId: { type: 'none' } });
        window.qaSink.createMediaElementSource(element).connect(window.qaSink.destination);
        window.qaSink.resume();
      }, true);
    ` });
    const selector = '.track-card[data-song-id="' + fixture.id + '"] .track-meta';
    const navigation = await page.call('Page.navigate', { url: app + '/search?q=' + encodeURIComponent(query) });
    assert.ok(!navigation.errorText, navigation.errorText);
    await until(() => page.evaluate(`!!document.querySelector(${JSON.stringify(selector)}) &&
      document.querySelector('#play-toggle')?.getAttribute('aria-label')==='Play'`), 'QA fixture and player ready');
    const point = await page.evaluate(`(() => {
      const node = document.querySelector(${JSON.stringify(selector)});
      node.scrollIntoView({ block:'center', behavior:'instant' });
      const r = node.getBoundingClientRect();
      const x = r.left + r.width/2, y = r.top + r.height/2;
      if (!node.contains(document.elementFromPoint(x,y))) throw Error('Track card is obscured');
      return { x, y };
    })()`);
    for (const type of ['mousePressed', 'mouseReleased'])
      await page.call('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    const media = await until(() => page.evaluate(`(() => {
      const a = document.querySelector('#audio');
      if (a.error) throw Error(a.error.message);
      return !a.paused && a.currentTime > .4 && { time:a.currentTime, duration:a.duration,
        source:new URL(a.currentSrc).pathname, sink:window.qaSink?.state };
    })()`), 'actual browser playback');
    assert.equal(media.source, '/MelodyKoel' + fixture.media);
    assert.equal(media.sink, 'running');
    log('played', media);
    if (process.argv.includes('--fault-check')) {
      expectedFault = true;
      throw Error('Controlled QA driver failure after playback');
    }
  } catch (error) {
    failure = error;
    log('driver-failure', { reason: error.message });
    if (page) {
      const state = await page.evaluate(`(() => {
        const audio=document.querySelector('#audio');
        return { url:location.pathname, title:document.querySelector('#player-title')?.textContent,
          time:audio?.currentTime, paused:audio?.paused, source:audio?.currentSrc,
          error:audio?.error?.message, sink:window.qaSink?.state };
      })()`).catch(() => null);
      log('failure-state', state || {});
    }
  } finally {
    if (page) {
      try {
        const media = await page.evaluate(`(async () => {
          const a=document.querySelector('#audio'), sink=window.qaSink;
          if(a){a.pause();a.removeAttribute('src');a.load();}
          if(sink&&sink.state!=='closed') await sink.close();
          return {mediaReleased:!a||!a.hasAttribute('src'),audioContext:sink?.state??null};
        })()`);
        log('media-drained', media);
        await page.call('Page.navigate', { url: 'about:blank' });
        await until(() => page.evaluate('document.URL==="about:blank"&&document.readyState==="complete"'), 'tab drained', 2400);
        log('tab-drained');
      } catch (error) {
        log('drain-failure', { reason: error.message });
        cleanupFailed = true;
        failure ||= error;
      } finally { page.disconnect(); }
    }
    if (browser) {
      try { log('browser-close-request'); await browser.closeBrowser(); }
      catch (error) { cleanupFailed = true; failure ||= error; }
      finally { browser.disconnect(); }
    }
  }
  if (failure) process.exitCode = expectedFault && !cleanupFailed ? 17 : 1;
}
main().catch(error => { log('unhandled-failure', { reason: error.message }); process.exitCode = 1; });
