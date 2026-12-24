(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var body = document.body, video = $('bg'), cover = $('cover');

  // MARK: Remembered choices
  var saved = {mode: 'moving', hold: false, port: 0, home: false, scene: {}};
  try { var s = JSON.parse(localStorage.getItem('drift') || '{}'); for (var k in s) saved[k] = s[k]; delete saved.back; } catch (e) {}
  function save() { try { localStorage.setItem('drift', JSON.stringify(saved)); } catch (e) {} }

  // MARK: The picture. Each mode is one HDR10 file holding all of its scenes, each fading from and to black, so the TV
  // stays in HDR and nothing flashes between scenes.
  var at = 0, playing = '', seeking = false;
  function scenes() { return SCENES[saved.mode].scenes; }
  function staying() { return saved.hold || SCENES[saved.mode].stay; }   // black never wanders off by itself
  function load() {
    var m = SCENES[saved.mode];
    body.className = body.className.replace(/ ?black/, '') + (saved.mode === 'black' ? ' black' : '');
    at = Math.min(saved.scene[saved.mode] || 0, m.scenes.length - 1);
    if (body.classList.contains('deep')) { describe(); return; }
    if (still) { if (playing !== saved.mode) playing = ''; drawStill(); describe(); return; }    // the video waits until the music stops
    if (playing !== saved.mode) {
      cover.className = '';
      if (playing) resume = null;      // another mode was picked: start its scene from the top
      playing = saved.mode;
      video.src = m.src;
      video.load();
    } else go(at);
    describe();
  }
  // Coming back from an app, the picture carries on from where it was, past the scene's fade from black.
  var resume = null;
  function go(i, t) {
    var l = scenes();
    at = (i + l.length) % l.length;
    saved.scene[saved.mode] = at;
    save();
    if (still) { drawStill(); describe(); return; }      // even a seek can take the sound away from the music
    seeking = true;
    video.currentTime = t === undefined ? l[at].start + 0.02 : Math.max(l[at].start + 1.7, Math.min(t, l[at].end - 4));
    video.play().catch(function () {});
    describe();
  }

  // MARK: While music plays on the TV. It runs one sound or video at a time, and starting either stops the other, so the
  // scene becomes a slowly drifting still, and the video carries on when the music has stopped for a few seconds.
  var still = false, stillTimer = null, stillSince = 0;
  function drawStill() {
    var box = $('still'), name = scenes()[at].name, src = name ? 'media/still/' + saved.mode + '-' + at + '.jpg' : '';
    stillSince = Date.now();
    if (box.getAttribute('data-src') === src) return;
    box.setAttribute('data-src', src);
    [].forEach.call(box.children, function (i) { i.className = i.className.replace('in', ''); setTimeout(function () { if (i.parentNode) box.removeChild(i); }, 2600); });
    if (!src) return;
    var img = document.createElement('img');
    img.alt = '';
    if (at % 2) img.className = 'back';      // every other scene moves the other way
    img.onload = function () { if (box.getAttribute('data-src') === src) img.className += ' in'; };
    img.src = src;
    box.appendChild(img);
  }
  function musicOrVideo() {
    if (document.hidden) return;
    if (Music.onTV()) {
      clearTimeout(stillTimer); stillTimer = null;
      if (still) return;
      still = true; drawStill(); body.classList.add('still'); video.pause();
    } else if (still && !stillTimer) stillTimer = setTimeout(endStill, 4000);
  }
  function endStill() {
    clearTimeout(stillTimer); stillTimer = null;
    if (!still) return;
    still = false; body.classList.remove('still');
    setTimeout(function () { if (!still) { $('still').innerHTML = ''; $('still').removeAttribute('data-src'); } }, 2000);
    if (document.hidden || body.classList.contains('deep')) return;
    if (playing) go(at); else load();
  }
  setInterval(function () { if (still && !staying() && !body.classList.contains('deep') && Date.now() - stillSince > 60000) go(at + 1); }, 5000);
  function describe() {
    var s = scenes()[at], c = $('caption');
    document.documentElement.style.setProperty('--glow', s.glow);
    c.innerHTML = '';
    if (!s.name) return;
    var b = document.createElement('b');
    b.textContent = s.name;
    c.appendChild(b);
    c.appendChild(document.createTextNode(s.credit));
  }
  video.addEventListener('loadedmetadata', function () { if (still) return; var t = resume; resume = null; if (t === null) go(at); else go(at, t); });
  video.addEventListener('seeked', function () { seeking = false; });
  video.addEventListener('playing', function () { cover.className = 'off'; });
  video.addEventListener('error', function () { cover.className = ''; if (video.getAttribute('src')) note('This TV couldn\u2019t play the background video'); });
  video.addEventListener('ended', function () { if (!still) go(staying() ? at : 0); });
  setInterval(function () {
    if (still || seeking || video.paused || !video.duration) return;
    var l = scenes(), end = l[at].end, t = video.currentTime;
    if (t < end - 0.06) return;
    if (staying()) go(at);
    else if (at + 1 < l.length) { at++; saved.scene[saved.mode] = at; save(); describe(); }
  }, 40);

  // The TV has one 4K decoder and the app being opened needs it, so let go of it whenever this screen isn't showing.
  function release() { Music.leave(); still = false; clearTimeout(stillTimer); stillTimer = null; body.classList.remove('still'); letGo(); }
  function letGo() { if (playing && !seeking) resume = video.currentTime; cover.className = ''; playing = ''; video.pause(); video.removeAttribute('src'); video.load(); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) release();
    else { load(); wake(); tick(); Music.poll(); weather(); }
  });

  // MARK: Clock, date, weather
  function tick() {
    var d = new Date(), h = d.getHours(), t = (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2);
    if ($('time').textContent === t) return;
    $('time').textContent = t;
    $('ampm').textContent = h < 12 ? 'AM' : 'PM';
    $('date').textContent = d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});
    // The resting clock moves every minute, so no pixel holds it for long.
    var r = $('rest');
    restText();
    r.style.transform = 'translate(' + Math.round(112 + Math.random() * (Music.now.playing ? 1040 : 1500)) + 'px,' + Math.round(110 + Math.random() * 810) + 'px)';
  }
  function restText() {
    var r = $('rest');
    r.textContent = $('time').textContent;
    if (!Music.now.playing || !Music.now.title) return;
    var s = document.createElement('small');
    s.textContent = Music.now.title + ', ' + Music.now.artist;
    r.appendChild(s);
  }
  setInterval(tick, 1000);
  var WX = {0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorms', 96: 'Thunderstorms', 99: 'Thunderstorms'};
  function weather() {
    var w = CONFIG.weather;
    if (CONFIG.sampleWeather) { $('wx').textContent = CONFIG.sampleWeather; return; }
    if (!w) return;
    var x = new XMLHttpRequest();
    x.open('GET', 'https://api.open-meteo.com/v1/forecast?latitude=' + w.lat + '&longitude=' + w.lon + '&current=temperature_2m,weather_code&temperature_unit=' + w.unit);
    x.timeout = 10000;
    x.onload = function () {
      try { var c = JSON.parse(x.responseText).current; $('wx').textContent = Math.round(c.temperature_2m) + '\u00b0  ' + (WX[c.weather_code] || ''); } catch (e) {}
    };
    x.send();
  }
  setInterval(function () { if (!document.hidden) weather(); }, 15 * 60000);

  // MARK: The rows
  var row = 'apps', focus = {apps: 0, scene: 0, ask: 0, controls: 1, list: 0, player: 1}, asking = null;
  function button(nav, text, act, cls) {
    var b = document.createElement('button');
    b.textContent = text;
    if (cls) b.className = cls;
    b.onclick = act;
    b.onmouseenter = function () { if (nav.id === 'controls' || nav.id === 'list' || nav.id === 'player' || (nav.id === 'apps' && row === 'player')) row = nav.id; focus[row] = [].indexOf.call(nav.children, b); draw(); };
    nav.appendChild(b);
    return b;
  }
  function draw() {
    body.setAttribute('data-row', asking ? 'ask' : inMusic() ? 'music' : row === 'player' ? 'apps' : row);
    $('list').style.transform = 'translateX(' + -268 * Math.max(0, focus.list - 5) + 'px)';
    ['apps', 'player', 'scene', 'controls', 'list', 'ask'].forEach(function (r) {
      var l = (r === 'ask' ? $('ask').querySelector('nav') : $(r)).children, now = asking ? 'ask' : row;
      for (var i = 0; i < l.length; i++) l[i].classList.toggle('at', r === now && i === focus[r]);
    });
  }
  function drawScene() {
    var n = $('scene');
    n.innerHTML = '';
    [['moving', 'Moving'], ['drift', 'Drifting'], ['black', 'Black']].forEach(function (m) {
      button(n, m[1], function () { saved.mode = m[0]; save(); load(); drawScene(); caption(); }, saved.mode === m[0] ? 'on' : '');
    });
    if (scenes().length > 1) button(n, 'Next scene', function () { go(at + 1); caption(); }, 'gap');
    if (scenes().length > 1) button(n, saved.hold ? 'Scene held' : 'Hold scene', function () { saved.hold = !saved.hold; save(); drawScene(); }, saved.hold ? 'on' : '');
    button(n, saved.home ? 'Home opens Drift' : 'Home opens LG', toggleHome, saved.home ? 'on gap' : 'gap');
    button(n, 'Go to LG home', function () { TV.lgHome(saved.home, function (ok) { note(TV.real && ok ? '' : ok ? 'LG\u2019s home screen opens here on the TV' : 'The TV didn\u2019t open it'); }); });
    draw();
  }
  function toggleHome() {
    if (saved.home) { TV.takeHome(false, function () {}); saved.home = false; save(); drawScene(); note('Home opens LG\u2019s own screen again'); return; }
    note('Choose Allow if the TV asks');
    TV.takeHome(true, function (ok) {
      saved.home = ok; save(); drawScene();
      note(ok ? 'Home, and closing an app, now bring you here' : 'The TV didn\u2019t allow it');
    });
  }
  // MARK: Spotify
  function inMusic() { return row === 'controls' || row === 'list'; }
  function openMusic() {
    if (!Music.connected) {
      ask('Spotify isn\u2019t connected yet', 'Run connect-spotify.py on your computer, then install Drift again. Until then you can use LG\u2019s own Spotify app.', [
        ['Open the Spotify app', function () { launch('spotify-beehive', 'Spotify'); }], ['Not now', function () {}]]);
      return;
    }
    row = 'list'; drawMusic(); draw();
    Music.lists().then(function (l) {
      var n = $('list');
      if (n.children.length !== l.length) {
        n.innerHTML = '';
        l.forEach(function (p) {
          var b = button(n, '', function () { play(p); }), pic = document.createElement(p.art ? 'img' : 'i'), name = document.createElement('span');
          if (p.art) { pic.src = p.art; pic.alt = ''; }
          name.textContent = p.name;
          b.appendChild(pic); b.appendChild(name);
        });
        focus.list = 0;
      }
      if (!l.length) { note('No playlists in this Spotify account yet'); if (row === 'list') row = 'controls'; }
      draw();
    }, trouble);
  }
  function play(p) { Music.play(p).catch(function (e) { if (e.message === 'device') pickDevice(function (d) { Music.play(p, d.id).catch(trouble); }); else trouble(e); }); }
  function pickDevice(then) {
    Music.devices().then(function (l) {
      if (!l.length) {
        ask('Nothing to play on', 'Open Spotify on your phone or a speaker, then try again. Or use LG\u2019s own Spotify app.', [
          ['Open the Spotify app', function () { launch('spotify-beehive', 'Spotify'); }], ['Not now', function () {}]]);
        return;
      }
      ask('Where should it play?', '', l.slice(0, 5).map(function (d) { return [d.name, function () { then(d); }]; }));
    }, trouble);
  }
  function trouble(e) {
    note({login: 'Spotify needs connecting again: run connect-spotify.py', premium: 'Spotify only allows this with Premium',
      device: 'That device has gone. Choose another', silent: 'That one wouldn\u2019t start. Try another playlist', busy: 'Spotify is busy. Try again in a moment', refused: 'Spotify didn\u2019t allow that just now'}[e.message] || 'Can\u2019t reach Spotify');
  }
  function hasSong() { return !!Music.now.title && !!Music.now.device; }
  function drawBar() { $('bar').firstChild.style.transform = 'scaleX(' + (Music.now.length ? Music.place() / Music.now.length : 0) + ')'; }
  setInterval(function () { if (!document.hidden && Music.now.playing && !body.classList.contains('idle')) drawBar(); }, 1000);
  function drawMusic() {
    var m = Music.now, c = $('controls'), t = $('track'), p = $('player');
    function art(img) { if (m.art) { if (img.getAttribute('src') !== m.art) img.src = m.art; } else img.removeAttribute('src'); }
    art($('song').querySelector('img')); art(t.querySelector('img'));
    $('song').querySelector('h2').textContent = m.title || 'Spotify';
    $('song').querySelector('p').textContent = m.title ? m.artist : Music.sample ? 'Sample music, no sound' : 'Choose something to play';
    t.querySelector('h3').textContent = m.title;
    t.querySelector('p').textContent = m.artist + (m.device && m.device !== 'Drift' ? '  on ' + m.device : '');
    t.className = hasSong() ? 'on' : '';
    if (row === 'player' && !hasSong()) { row = 'apps'; draw(); }
    if (!c.children.length) {
      button(p, 'Previous', function () { Music.skip('previous').catch(trouble); });
      button(p, '', function () { c.children[1].click(); });
      button(p, 'Next', function () { Music.skip('next').catch(trouble); });
      button(c, 'Previous', function () { Music.skip('previous').catch(trouble); });
      button(c, '', function () { Music.toggle().catch(function (e) { if (e.message === 'device') pickDevice(function (d) { Music.move(d).catch(trouble); }); else trouble(e); }); });
      button(c, 'Next', function () { Music.skip('next').catch(trouble); });
      button(c, '', function () { Music.shuffle().catch(trouble); });
      button(c, '', function () { pickDevice(function (d) { Music.move(d).catch(trouble); }); });
    }
    c.children[1].textContent = p.children[1].textContent = m.playing ? 'Pause' : 'Play';
    drawBar();
    c.children[3].textContent = m.shuffle ? 'Shuffle is on' : 'Shuffle is off';
    c.children[4].textContent = m.device ? 'Playing on ' + m.device : 'Choose where to play';
    restText(); musicOrVideo();
  }
  Music.watch(drawMusic);

  function openApp(a) {
    if (a.id === 'spotify') { openMusic(); return; }
    if (a.id !== 'hdmi') { launch(a.id, a.name); return; }
    if (saved.port) { launch('com.webos.app.hdmi' + saved.port, a.name); return; }
    ask('Which port is the ' + a.name + ' on?', 'It\u2019s printed beside the cable on the TV. You\u2019ll only be asked once.', [1, 2, 3, 4].map(function (p) {
      return ['HDMI ' + p, function () { saved.port = p; save(); launch('com.webos.app.hdmi' + p, a.name); }];
    }));
  }
  function launch(id, name) {
    TV.open(id, function (ok) { note(!ok ? name + ' isn\u2019t installed on this TV' : TV.real ? '' : name + ' opens here on the TV'); });
  }
  function ask(title, text, options) {
    var a = $('ask'), n = a.querySelector('nav');
    a.querySelector('h2').textContent = title;
    a.querySelector('p').textContent = text;
    n.innerHTML = '';
    options.forEach(function (o) { button(n, o[0], function () { unask(); o[1](); }); });
    [].forEach.call(n.children, function (b, i) { b.onmouseenter = function () { focus.ask = i; draw(); }; });
    asking = n; focus.ask = 0; a.hidden = false; draw();
  }
  function unask() { asking = null; $('ask').hidden = true; draw(); }

  var noteTimer;
  function note(t) {
    clearTimeout(noteTimer);
    if (t) $('note').textContent = t;
    $('note').className = t ? 'show' : '';
    noteTimer = setTimeout(function () { $('note').className = ''; }, 4000);
  }
  var capTimer;
  function caption() {
    clearTimeout(capTimer);
    $('caption').className = 'show';
    capTimer = setTimeout(function () { $('caption').className = ''; }, 6000);
  }

  // MARK: Resting
  var idleTimer, deepTimer;
  function wake() {
    var was = body.classList.contains('idle');
    body.classList.remove('idle');
    if (was) $('caption').className = '';
    if (body.classList.contains('deep')) { body.classList.remove('deep'); load(); }
    clearTimeout(idleTimer); clearTimeout(deepTimer);
    deepTimer = setTimeout(deep, CONFIG.sleep * 60000);
    idleTimer = setTimeout(rest, CONFIG.idle * 1000);
    return was;
  }
  function rest() {
    if (asking) unask();
    row = 'apps'; focus.apps = 0; draw();
    body.classList.add('idle');
    caption();
  }
  // Untouched for a long time: every pixel off but the clock. Letting go of the video also lets LG's own screen saver come.
  function deep() {
    if (document.hidden) return;
    if (!body.classList.contains('idle')) rest();
    body.classList.add('deep');
    $('caption').className = '';
    setTimeout(function () { if (body.classList.contains('deep')) letGo(); }, 4200);
  }

  // MARK: The remote
  function key(code) {
    var arrow = code >= 37 && code <= 40;
    if (code === 415 || code === 19 || code === 179) { if (Music.connected) Music.toggle().catch(trouble); return; }   // a remote's play and pause
    if (wake() && (arrow || code === 13 || code === 461 || code === 27)) {     // the first press only wakes it
      if (Music.now.playing && hasSong()) { row = 'player'; focus.player = 1; draw(); }     // with Pause ready under OK
      return;
    }
    var now = asking ? 'ask' : row, nav = asking || $(row), n = nav.children.length;
    if (code === 37) focus[now] = Math.max(0, focus[now] - 1);
    else if (code === 39) focus[now] = Math.min(n - 1, focus[now] + 1);
    else if (code === 13) { if (nav.children[focus[now]]) nav.children[focus[now]].click(); return; }
    else if (code === 461 || code === 27 || code === 8) { if (asking) unask(); else if (row !== 'apps') row = 'apps'; else rest(); }
    else if (inMusic() && !asking) { if (code === 38) row = 'controls'; else if (code === 40 && $('list').children.length) row = 'list'; }
    else if (row === 'player' && !asking) { if (code === 40) row = 'apps'; else if (code === 38) rest(); }
    else if (code === 40 && !asking) { if (row === 'apps') { row = 'scene'; focus.scene = ['moving', 'drift', 'black'].indexOf(saved.mode); caption(); } }
    else if (code === 38 && !asking) { if (row === 'scene') row = 'apps'; else if (hasSong()) { row = 'player'; focus.player = 1; } else rest(); }
    draw();
  }
  document.addEventListener('keydown', function (e) { if ([13, 27, 37, 38, 39, 40, 461].indexOf(e.keyCode) >= 0) e.preventDefault(); key(e.keyCode); });
  var lastX = -1, lastY = -1;
  document.addEventListener('mousemove', function (e) { if (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 6) { lastX = e.clientX; lastY = e.clientY; wake(); } });
  document.addEventListener('wheel', function (e) { key(e.deltaY > 0 ? 40 : 38); });
  window.DRIFT = {key: key};

  CONFIG.apps.forEach(function (a) { button($('apps'), a.name, function () { openApp(a); }); });
  drawScene(); tick(); drawMusic(); weather(); load(); wake(); draw(); Music.begin();
  if (saved.home) TV.takeHome(true, function (ok) { if (!ok) note('The TV stopped Drift from using the Home button'); });
})();
