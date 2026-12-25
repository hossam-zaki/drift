(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var body = document.body, video = $('bg'), cover = $('cover');

  // MARK: Remembered choices
  var saved = {mode: 'moving', hold: false, port: 0, home: false, scene: {},
    nowplaying: true, match: true, list: null, clock: 'thin', h24: false, idle: CONFIG.idle, sleep: CONFIG.sleep, apps: null, layout: 'row', start: 'first', last: '', timer: 0, saver: false};
  try { var s = JSON.parse(localStorage.getItem('drift') || '{}'); for (var k in s) saved[k] = s[k]; delete saved.back; } catch (e) {}
  if (!SCENES[saved.mode]) saved.mode = 'moving';
  saved.mix = (saved.mix || []).filter(function (m) { return SCENES[m]; });      // the backgrounds taking turns; mode is the one showing
  if (saved.mix.indexOf(saved.mode) < 0) saved.mix = [saved.mode];
  function save() { try { localStorage.setItem('drift', JSON.stringify(saved)); } catch (e) {} }

  // MARK: The picture. One HDR10 file holds every scene, each fading from and to black, and ends in a stretch of plain
  // black. It stays open for as long as Drift is in front: each time a video opens, the TV shows its HDR logo again.
  // Pictures (space and art) are stills over the plain black part, drifting just as a scene does while music plays.
  var at = 0, playing = '', seeking = false;
  var BLACK = SCENES.black.scenes[0];
  function onBlack() { return pictures() || body.classList.contains('deep'); }
  function blank() {      // stay in the black part, going round before it runs out
    var t = video.currentTime;
    if (t < BLACK.start || t > BLACK.end - 1) { seeking = true; video.currentTime = BLACK.start + 0.02; }
    if (video.paused) video.play().catch(function () {});
  }
  function pictures() { return !!SCENES[saved.mode].pictures; }
  function scenes() { return SCENES[saved.mode].scenes; }
  function staying() { return saved.hold || SCENES[saved.mode].stay; }   // black never wanders off by itself
  /** On to the next scene. With several backgrounds chosen they take turns, one scene each. */
  function next() {
    if (saved.mix.length < 2) { go(at + 1); return; }
    saved.scene[saved.mode] = (at + 1) % scenes().length;
    saved.mode = saved.mix[(saved.mix.indexOf(saved.mode) + 1) % saved.mix.length];
    save(); load();
  }
  function load() {
    if (arriving) return;      // first find out whether an app is waiting underneath
    var m = SCENES[saved.mode];
    body.classList.toggle('black', saved.mode === 'black');
    body.classList.toggle('pics', pictures());
    at = Math.min(saved.scene[saved.mode] || 0, m.scenes.length - 1);
    if (still || pictures()) drawStill(); else clearStill();
    describe();
    if (still) { resume = null; return; }        // the video waits until the music stops
    if (body.classList.contains('deep')) return;
    if (playing !== m.src) {
      cover.className = '';
      playing = m.src;
      video.src = m.src;
      video.load();
      return;
    }
    if (video.readyState) carryOn();      // otherwise it goes on as soon as the file has opened
  }
  function carryOn() { var t = resume; resume = null; if (t === null) go(at); else go(at, t); }
  // Coming back from an app, the picture carries on from where it was, past the scene's fade from black.
  var resume = null;
  function go(i, t) {
    var l = scenes();
    at = (i + l.length) % l.length;
    saved.scene[saved.mode] = at;
    save();
    if (still || pictures()) drawStill();
    if (still) { describe(); return; }      // even a seek can take the sound away from the music
    if (pictures()) { describe(); blank(); return; }
    seeking = true;
    video.currentTime = t === undefined ? l[at].start + 0.02 : Math.max(l[at].start + 1.7, Math.min(t, l[at].end - 4));
    video.play().catch(function () {});
    describe();
  }

  // MARK: While music plays on the TV. It runs one sound or video at a time, and starting either stops the other, so the
  // scene becomes a slowly drifting still, and the video carries on when the music has stopped for a few seconds.
  var still = false, stillTimer = null, stillSince = 0;
  function drawStill() {
    var box = $('still'), name = scenes()[at].name, src = scenes()[at].img || (name ? 'media/still/' + saved.mode + '-' + at + '.jpg' : '');
    stillSince = Date.now();
    if (box.getAttribute('data-src') === src) return;
    box.setAttribute('data-src', src);
    [].forEach.call(box.children, function (i) { i.classList.remove('in'); setTimeout(function () { if (i.parentNode) box.removeChild(i); }, 2600); });
    if (!src) return;
    var img = document.createElement('img');
    img.alt = '';
    img.className = (saved.mode === 'art' ? 'art' : '') + (at % 2 ? ' back' : '');      // every other scene moves the other way
    img.onload = function () { if (box.getAttribute('data-src') === src) img.classList.add('in'); };
    img.src = src;
    box.appendChild(img);
  }
  function clearStill() {
    setTimeout(function () { if (!still && !pictures()) { $('still').innerHTML = ''; $('still').removeAttribute('data-src'); } }, 2000);
  }
  function musicOrVideo() {
    if (document.hidden || guest) return;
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
    clearStill();
    if (document.hidden) return;
    if (!playing) load(); else if (onBlack()) blank(); else go(at);
  }
  setInterval(function () { if ((still || pictures()) && !document.hidden && !staying() && !body.classList.contains('deep') && Date.now() - stillSince > 60000) next(); }, 5000);
  function describe() {
    var s = scenes()[at], c = $('caption');
    paint();
    c.innerHTML = '';
    if (!s.name) return;
    var b = document.createElement('b');
    b.textContent = s.name;
    c.appendChild(b);
    c.appendChild(document.createTextNode(s.credit));
  }
  video.addEventListener('loadedmetadata', function () { if (!still) carryOn(); });
  video.addEventListener('seeked', function () { seeking = false; });
  video.addEventListener('playing', function () { cover.className = 'off'; });
  video.addEventListener('error', function () { cover.className = ''; if (video.getAttribute('src')) note('This TV couldn\u2019t play the background video'); });
  video.addEventListener('ended', function () { if (still) return; if (onBlack()) blank(); else if (staying()) go(at); else next(); });
  setInterval(function () {
    if (still || seeking || video.paused || !video.duration) return;
    if (onBlack()) { blank(); return; }
    var l = scenes(), end = l[at].end, t = video.currentTime;
    if (t < end - 0.06) return;
    if (staying()) go(at);
    else if (saved.mix.length > 1 || at + 1 === l.length) next();
    else { at++; saved.scene[saved.mode] = at; save(); describe(); }
  }, 40);

  // The TV has one 4K decoder and the app being opened needs it, so let go of it whenever this screen isn't showing.
  function release() { Music.leave(); still = false; clearTimeout(stillTimer); stillTimer = null; body.classList.remove('still'); letGo(); }
  function letGo() { if (playing && !seeking) resume = video.currentTime; cover.className = ''; playing = ''; video.pause(); video.removeAttribute('src'); video.load(); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { guest = null; release(); }
    else { if (row === 'apps') focus.apps = startAt(); draw(); arrive(); tick(); ring(); Music.poll(); weather(); }
  });

  // MARK: As the screensaver of another app. Only stills and the clock: a video would take the decoder from the app
  // waiting underneath, and show the TV's HDR logo. The first press goes back to the app.
  var guest = null, arriving = false;
  function arrive() {
    if (!saved.saver || !saved.home) { load(); wake(); return; }
    arriving = true;
    stillSince = Date.now();
    TV.guest(function (app) {
      arriving = false;
      if (document.hidden) return;
      guest = app;
      if (app) { lastX = -1; still = true; body.classList.add('still'); }
      load(); wake();
      if (app) rest();
    });
  }
  function leaveGuest() {
    if (!guest) return false;
    var app = guest;
    guest = null;
    TV.open(app, function (ok) { if (!ok) { endStill(); wake(); } });
    return true;
  }

  // MARK: Clock, date, weather
  var CLOCKS = [['thin', 'Thin'], ['bold', 'Bold'], ['classic', 'Classic'], ['outline', 'Outline']];
  function clock(d) { var h = d.getHours(); return (saved.h24 ? ('0' + h).slice(-2) : h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function tick(again) {
    var d = new Date(), t = clock(d);
    if (again !== true && $('time').textContent === t) return;
    body.setAttribute('data-clock', saved.clock);
    $('time').textContent = $('pclock').textContent = $('nptime').textContent = t;
    $('ampm').textContent = saved.h24 ? '' : d.getHours() < 12 ? 'AM' : 'PM';
    $('date').textContent = d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});
    restText();
    // What shows at rest moves every minute, so no pixel holds it for long.
    var np = $('npbox');
    $('rest').style.transform = 'translate(' + Math.round(112 + Math.random() * (Music.now.playing || saved.timer ? 1040 : 1500)) + 'px,' + Math.round(110 + Math.random() * 780) + 'px)';
    np.className = 'away';
    setTimeout(function () { np.style.transform = 'translate(' + Math.round(112 + Math.random() * 540) + 'px,' + Math.round(130 + Math.random() * 420) + 'px)'; np.className = ''; }, 900);
  }
  function restText() {
    var r = $('rest');
    r.innerHTML = '';
    function line(tag, t) { var e = document.createElement(tag); e.textContent = t; r.appendChild(e); return e; }
    line('b', $('time').textContent);
    if (saved.timer) line('small', left()).id = 'resttimer';
    if (Music.now.playing && Music.now.title) line('small', Music.now.title + ', ' + Music.now.artist);
  }
  setInterval(tick, 1000);

  // MARK: The timer. It counts down by the clock, and is kept as the moment it ends so that opening an app doesn't stop it.
  function left() {
    var s = Math.max(0, Math.ceil((saved.timer - Date.now()) / 1000)), m = Math.floor(s / 60);
    return (m >= 60 ? Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2) : m) + ':' + ('0' + s % 60).slice(-2);
  }
  function drawTimer() {
    var t = saved.timer ? left() : '';
    if ($('timer').textContent !== t) $('timer').textContent = t;
    if ($('resttimer') && t) $('resttimer').textContent = t;
  }
  function setTimer(minutes) { saved.timer = minutes ? Date.now() + minutes * 60000 : 0; save(); tick(true); drawTimer(); drawScene(); }
  function ring() {
    if (!saved.timer || Date.now() < saved.timer) { drawTimer(); return; }
    var ended = new Date(saved.timer), late = Date.now() - saved.timer > 60000;
    if (document.hidden) { if (!late && !toasted) { toasted = true; TV.toast('Your timer has finished'); } return; }      // shown when you're back
    toasted = false;
    setTimer(0); wake();
    if (late) { note('Your timer finished at ' + clock(ended)); return; }
    var n = 0, bell = setInterval(function () { if (!asking || ++n > 5) clearInterval(bell); else chime(); }, 4000);
    chime();
    ask('Time\u2019s up', '', [['Done', function () {}], ['5 more minutes', function () { setTimer(5); }]]);
  }
  var toasted = false, sound = null;
  function chime() {
    try {
      sound = sound || new (window.AudioContext || window.webkitAudioContext)();
      if (sound.resume) sound.resume();
      [660, 880, 1320].forEach(function (f, i) {
        var o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + 0.05 + i * 0.22;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g); g.connect(sound.destination); o.start(t); o.stop(t + 1.7);
      });
    } catch (e) {}
  }
  setInterval(function () { if (saved.timer) ring(); }, 1000);

  // MARK: Colour. The highlight takes the scene's own colour, or the album cover's while a song plays.
  var coverOf = '', coverGlow = '';
  function paint() {
    var on = saved.match && Music.now.playing && coverGlow && coverOf === Music.now.art;
    document.documentElement.style.setProperty('--glow', on ? coverGlow : scenes()[at].glow);
  }
  function readCover() {
    var art = Music.now.art;
    if (!art || !saved.match || art === coverOf) { paint(); return; }
    coverOf = art; coverGlow = '';
    var i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = function () { if (coverOf !== art) return; try { coverGlow = vivid(i); } catch (e) {} paint(); };
    i.src = art;
  }
  /** The cover's strongest colour, light enough to read on black; near white for a cover without any. */
  function vivid(img) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), n = 24, bins = [], best = null, total = 0;
    c.width = c.height = n;
    x.drawImage(img, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data;
    for (var i = 0; i < d.length; i += 4) {
      var R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B), w = hi - lo;
      if (w < 0.08) continue;
      var h = hi === R ? ((G - B) / w + 6) % 6 : hi === G ? (B - R) / w + 2 : (R - G) / w + 4, k = Math.round(h * 2) % 12;
      var b = bins[k] = bins[k] || {w: 0, x: 0, y: 0, s: 0};
      b.w += w; b.x += w * Math.cos(h * Math.PI / 3); b.y += w * Math.sin(h * Math.PI / 3); b.s += w * w; total += w;
    }
    bins.forEach(function (b) { if (b && (!best || b.w > best.w)) best = b; });
    if (!best || total < n * n * 0.03) return '#f4f1ec';
    var hue = (Math.atan2(best.y, best.x) * 180 / Math.PI + 360) % 360;
    return 'hsl(' + Math.round(hue) + ',' + Math.round(55 + 40 * Math.min(1, best.s / best.w * 1.4)) + '%,72%)';
  }
  var wxAt = 0;
  function weather() {
    var w = CONFIG.weather;
    if (CONFIG.sampleWeather) { $('wx').textContent = CONFIG.sampleWeather; return; }
    if (!w) return;
    var x = new XMLHttpRequest();
    x.open('GET', Weather.url(w));
    x.timeout = 10000;
    x.onload = function () { try { $('wx').textContent = Weather.words(JSON.parse(x.responseText), w.unit); wxAt = Date.now(); } catch (e) {} };
    x.onloadend = function () { if (Date.now() - wxAt > 50 * 60000) $('wx').textContent = ''; };     // old weather is worse than none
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
    b.onmouseenter = function () { if (nav.id === 'controls' || nav.id === 'list' || nav.id === 'player' || (nav.id === 'apps' && row === 'player')) row = nav.id;
      if (row === 'page') return; focus[row] = [].indexOf.call(nav.children, b); draw(); };
    nav.appendChild(b);
    return b;
  }
  function draw() {
    body.setAttribute('data-row', asking ? 'ask' : inMusic() ? 'music' : row === 'player' ? 'apps' : row);
    $('list').style.transform = 'translateX(' + -268 * Math.max(0, focus.list - 5) + 'px)';
    fitApps();
    if (row === 'page') drawPage();
    ['apps', 'player', 'scene', 'controls', 'list', 'ask'].forEach(function (r) {
      var l = (r === 'ask' ? $('ask').querySelector('nav') : $(r)).children, now = asking ? 'ask' : row;
      for (var i = 0; i < l.length; i++) l[i].classList.toggle('at', r === now && i === focus[r]);
    });
  }
  function drawScene() {
    var n = $('scene');
    n.innerHTML = '';
    button(n, 'Settings', openSettings);
    if (scenes().length > 1) button(n, 'Next scene', function () { next(); caption(); });
    button(n, saved.timer ? 'Stop timer' : 'Timer', function () {
      if (saved.timer) { setTimer(0); return; }
      ask('How long?', '', [5, 10, 15, 30, 60].map(function (m) { return [m + ' minutes', function () { setTimer(m); row = 'apps'; draw(); }]; }));
    });
    button(n, 'LG home', function () { TV.lgHome(saved.home, function (ok) { note(TV.real && ok ? '' : ok ? 'LG\u2019s home screen opens here on the TV' : 'The TV didn\u2019t open it'); }); });
    focus.scene = Math.min(focus.scene, n.children.length - 1);
    draw();
  }

  // MARK: The apps along the bottom: yours if you have changed them in Settings, otherwise config.js's
  function apps() { return saved.apps || CONFIG.apps; }
  function drawApps() {
    var n = $('apps'), placed = !saved.list;
    n.innerHTML = '';
    function song() { placed = true; button(n, short(saved.list.name), function () { playOne(); }).setAttribute('data-id', 'playlist'); }
    apps().forEach(function (a) {
      button(n, a.name, function () { saved.last = a.id; save(); openApp(a); }).setAttribute('data-id', a.id);
      if (a.id === 'spotify' && !placed) song();
    });
    if (!placed) song();
    n.classList.remove('tight');
    body.classList.toggle('list', inList());
    if (!inList() && n.lastChild && n.lastChild.offsetLeft + n.lastChild.offsetWidth > 1696) n.classList.add('tight');
    focus.apps = Math.min(focus.apps, n.children.length - 1);
  }
  function short(t) { return t.length > 20 ? t.slice(0, 19).replace(/\s+$/, '') + '\u2026' : t; }
  function startAt() {
    if (saved.start !== 'last') return 0;
    var l = $('apps').children;
    for (var i = 0; i < l.length; i++) if (l[i].getAttribute('data-id') === saved.last) return i;
    return 0;
  }
  function inList() { return saved.layout === 'list'; }
  // More names than fit: the row slides, or the list scrolls, just far enough to show the one you're on.
  var SHOWN = 6, first = 0;
  function fitApps() {
    if (inList()) {
      var l = $('apps'), many = l.children.length;
      first = Math.max(0, Math.min(Math.max(focus.apps - SHOWN + 1, Math.min(first, focus.apps)), many - SHOWN));
      l.style.left = '';
      l.scrollTop = first * 78;
      l.classList.toggle('above', first > 0);
      l.classList.toggle('below', first + SHOWN < many);
      return;
    }
    var n = $('apps'), b = n.children[focus.apps], over = b ? b.offsetLeft + b.offsetWidth - 1696 : 0;
    n.style.left = 112 - Math.max(0, over) + 'px';
  }
  function playOne() {
    note('Starting ' + saved.list.name);
    Music.lists().then(function (l) {
      var p = l.filter(function (x) { return x.key === saved.list.key; })[0];
      if (!p) { note('That playlist has gone. Choose another in Settings'); return; }
      play(p);
    }, trouble);
  }

  // MARK: Pages: Settings, and the lists that open from it. Each row is a line of choices; OK picks one.
  var pages = [];
  function page() { return pages[pages.length - 1]; }
  function openPage(p) { p.at = p.at || 0; p.col = -1; pages.push(p); row = 'page'; fillPage(); }
  function closePage() { pages.pop(); if (pages.length) fillPage(); else { row = 'apps'; drawApps(); drawScene(); wake(); } }
  function fillPage() {
    var p = page(), box = $('rows');
    $('page').className = p.settings ? 'settings' : '';
    $('page').querySelector('h2').textContent = p.title;
    box.innerHTML = '';
    p.lines = p.rows();
    p.lines.forEach(function (l, i) {
      var d = document.createElement('div'), g = document.createElement('span'), t = document.createElement('span'), n = document.createElement('nav');
      d.className = 'line' + (l.group ? ' first' : '') + (l.act ? ' act' : ''); g.className = 'group'; t.className = 'label';
      g.textContent = l.group || ''; t.textContent = l.label || '';
      d.appendChild(g); if (!l.act) d.appendChild(t); d.appendChild(n);
      (l.act ? [{t: l.label, go: l.act}] : l.choices).forEach(function (c, j) {
        var b = button(n, c.t, function () { c.go(); if (page() === p) fillPage(); }, c.on ? 'on' : '');
        b.onmouseenter = function () { p.at = i; p.col = j; draw(); };
        if (l.sub) { var e = document.createElement('small'); e.textContent = l.sub; b.appendChild(e); }
      });
      box.appendChild(d);
    });
    p.at = Math.max(0, Math.min(p.at, p.lines.length - 1));
    if (p.col < 0) p.col = usual(p);
    draw();
  }
  function usual(p) {      // a row opens on the choice that's set
    var c = p.lines[p.at] && p.lines[p.at].choices || [];
    for (var i = 0; i < c.length; i++) if (c[i].on) return i;
    return 0;
  }
  function drawPage() {
    var p = page(), box = $('rows'), l = box.children, now = l[p.at];
    if (!now) return;
    var b = now.querySelector('nav').children;
    p.col = Math.max(0, Math.min(p.col, b.length - 1));
    for (var i = 0; i < l.length; i++) {
      l[i].classList.toggle('here', i === p.at);
      [].forEach.call(l[i].querySelectorAll('button'), function (x, j) { x.classList.toggle('at', i === p.at && j === p.col && !asking); });
    }
    var down = Math.max(0, Math.min(now.offsetTop - 340, box.scrollHeight - $('view').clientHeight));
    box.style.transform = 'translateY(' + -down + 'px)';
  }
  function pageKey(code) {
    var p = page(), b = $('rows').children[p.at];
    if (code === 38) { if (p.at > 0) { p.at--; p.col = p.lines[p.at].keep ? p.col : usual(p); } }
    else if (code === 40) { if (p.at < p.lines.length - 1) { p.at++; p.col = p.lines[p.at].keep ? p.col : usual(p); } }
    else if (code === 37) p.col--;
    else if (code === 39) p.col++;
    else if (code === 13) { if (b && b.querySelectorAll('button')[p.col]) b.querySelectorAll('button')[p.col].click(); return; }
    else if (code === 461 || code === 27 || code === 8) { closePage(); return; }
    draw();
  }
  function choice(name, values) {      // values: [[value, label]]
    return values.map(function (v) { return {t: v[1], on: saved[name] === v[0], go: function () { saved[name] = v[0]; save(); applied(name); }}; });
  }
  var ONOFF = [[true, 'On'], [false, 'Off']];
  function applied(name) {
    if (name === 'layout') { drawApps(); draw(); }
    if (name === 'match') { coverOf = ''; readCover(); }
    if (name === 'nowplaying') drawMusic();
    if (name === 'clock' || name === 'h24') tick(true);
    if (name === 'sleep' || name === 'idle') wake();
  }
  var BACKGROUNDS = [['moving', 'Motion'], ['drift', 'Skies'], ['space', 'Space'], ['art', 'Art'], ['black', 'Black']];
  /** OK adds a background to the mix and shows it, or takes it out. Black is only ever by itself. */
  function pickBackground(m) {
    var had = saved.mix.indexOf(m) >= 0;
    if (had && saved.mix.length < 2) { note('Keep at least one'); return; }
    if (m === 'black') saved.mix = [m];
    else saved.mix = BACKGROUNDS.map(function (b) { return b[0]; }).filter(function (x) { return x !== 'black' && (x === m ? !had : saved.mix.indexOf(x) >= 0); });
    if (!had) saved.mode = m;
    else if (saved.mode === m) saved.mode = saved.mix[0];
    else { save(); return; }
    save(); load();
  }
  function openSettings() {
    openPage({title: 'Settings', settings: true, rows: function () {
      return [
        {group: 'Background', label: 'Show (pick any)', choices: BACKGROUNDS.map(function (b) { return {t: b[1], on: saved.mix.indexOf(b[0]) >= 0, go: function () { pickBackground(b[0]); }}; })},
        {label: 'Scenes', choices: choice('hold', [[false, 'Change on their own'], [true, 'Stay on one']])},
        {label: 'Hide controls after', choices: choice('idle', [[10, '10 sec'], [25, '25 sec'], [60, '1 min'], [120, '2 min']])},
        {label: 'Black screen after', choices: choice('sleep', [[5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min'], [60, '1 hour']])},
        {group: 'Music', label: 'Now Playing screen', choices: choice('nowplaying', ONOFF)},
        {label: 'Match album colors', choices: choice('match', ONOFF)},
        {label: 'One-press playlist', choices: saved.list ? [{t: short(saved.list.name), on: true, go: pickList}, {t: 'Remove', go: function () { saved.list = null; save(); }}] : [{t: 'Choose', go: pickList}]},
        {group: 'Clock', label: 'Style', choices: choice('clock', CLOCKS)},
        {label: 'Hours', choices: choice('h24', [[false, '12-hour'], [true, '24-hour']])},
        {group: 'Apps', label: 'Your apps', choices: [{t: 'Edit apps', go: editApps}]},
        {label: 'Layout', choices: choice('layout', [['row', 'Row'], ['list', 'List']])},
        {label: 'Start on', choices: choice('start', [['first', 'First app'], ['last', 'Last app used']])},
        {group: 'TV', label: 'Home button opens', choices: [{t: 'Drift', on: saved.home, go: function () { if (!saved.home) toggleHome(); }}, {t: 'LG home', on: !saved.home, go: function () { if (saved.home) toggleHome(); }}]}
      ].concat(saved.home ? [{label: 'Screensaver in apps', choices: [{t: 'Drift', on: saved.saver, go: function () { setSaver(true); }}, {t: 'LG\u2019s own', on: !saved.saver, go: function () { setSaver(false); }}]}] : [], saved.input || mayInput ? [{label: 'Show as an input', choices: [{t: 'On', on: !!saved.input, go: function () { setInput(true); }}, {t: 'Off', on: !saved.input, go: function () { setInput(false); }}]}] : []);
    }});
  }
  function pickList() {
    if (!Music.connected) { note('Connect Spotify first'); return; }
    Music.lists().then(function (l) {
      if (!l.length) { note('No playlists in this Spotify account yet'); return; }
      openPage({title: 'Choose a playlist', rows: function () {
        return l.map(function (x) { return {label: x.name, act: function () { saved.list = {key: x.key, name: x.name}; save(); closePage(); }}; });
      }});
    }, trouble);
  }
  function editApps() {
    var p = {title: 'Edit apps', rows: function () {
      var l = apps(), out = l.map(function (a, i) {
        function move(by) { return function () { var j = i + by, c = l.slice(); if (j < 0 || j >= c.length) return; c.splice(i, 1); c.splice(j, 0, a); keep(c); p.at = j; }; }
        var c = [{t: 'Earlier', go: move(-1)}, {t: 'Later', go: move(1)}, {t: 'Remove', go: function () { if (l.length < 2) { note('Keep at least one'); return; } keep(l.filter(function (x) { return x !== a; })); }}];
        if (a.id === 'hdmi') c.push({t: saved.port ? 'HDMI ' + saved.port : 'Set HDMI port', go: function () { pickPort(a, function () {}); }});
        return {label: a.name, choices: c, keep: i > 0};
      });
      out.push({label: 'Add an app', act: addApp});
      if (saved.apps) out.push({label: 'Put the usual apps back', act: function () { saved.apps = null; save(); }});
      return out;
    }};
    openPage(p);
  }
  function keep(l) { saved.apps = l; save(); }
  function addApp() {
    if (TV.real) note('Asking the TV for its apps');
    TV.apps(function (found) {
      if (row !== 'page') return;
      if (!found) note('The TV didn\u2019t share its app list');
      var have = {};
      apps().forEach(function (a) { have[a.id] = 1; });
      var l = CONFIG.apps.concat((found || []).map(function (a) { return a.id === 'spotify-beehive' ? {id: a.id, name: 'Spotify\u2019s own app'} : a; }))
        .concat([1, 2, 3, 4].map(function (n) { return {id: 'com.webos.app.hdmi' + n, name: 'HDMI ' + n}; }))
        .filter(function (a) { if (have[a.id]) return false; have[a.id] = 1; return true; });
      openPage({title: 'Add an app', rows: function () {
        return l.map(function (a) { return {label: a.name, act: function () { keep(apps().concat([{id: a.id, name: a.name}])); closePage(); }}; });
      }});
    });
  }
  function upNext() {
    Music.queue().then(function (l) {
      if (!l.length) { note('Nothing is queued'); return; }
      openPage({title: 'Up next', music: true, rows: function () {
        return l.map(function (x, i) { return {label: x.title, sub: x.artist, act: function () { note('Skipping to ' + x.title); pages = []; row = 'controls'; draw(); wake(); Music.jump(i, x).catch(trouble); }}; });
      }});
    }, trouble);
  }
  function toggleHome() {
    if (saved.home) { TV.takeHome(false, function () {}); saved.home = false; save(); refresh(); note('Home opens LG\u2019s own screen again'); return; }
    note('Choose Allow if the TV asks');
    TV.takeHome(true, function (ok) {
      saved.home = ok; save(); refresh();
      note(ok ? 'Home, and closing an app, now bring you here' : 'The TV didn\u2019t allow it');
    }, saved.saver);
  }
  function setSaver(on) {
    saved.saver = on; save(); refresh();
    TV.takeHome(true, function () {}, on);
    note(on ? 'LG\u2019s screensaver setting decides how soon' : 'Other apps get LG\u2019s screensaver again');
  }
  var mayInput = false;
  if (!saved.input) TV.mayInput(function (ok) { mayInput = ok; });
  function setInput(on) {
    if (on === !!saved.input) return;
    TV.asInput(on, function (ok) {
      if (ok) { saved.input = on; save(); refresh(); }
      note(!ok ? 'The TV didn\u2019t allow it' : on ? 'Drift is now in the TV\u2019s list of inputs' : 'Drift is no longer an input');
    });
  }
  function refresh() { if (row === 'page') fillPage(); }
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
      button(c, 'Up next', upNext);
    }
    c.children[1].textContent = p.children[1].textContent = m.playing ? 'Pause' : 'Play';
    drawBar();
    c.children[3].textContent = m.shuffle ? 'Shuffle is on' : 'Shuffle is off';
    c.children[4].textContent = m.device ? 'Playing on ' + m.device : 'Choose where to play';
    var np = $('npbox');
    art(np.querySelector('img'));
    np.querySelector('h3').textContent = m.title;
    np.querySelector('p').textContent = m.artist;
    body.classList.toggle('np', saved.nowplaying && m.playing && hasSong());
    restText(); readCover(); musicOrVideo();
  }
  Music.watch(drawMusic);

  function openApp(a) {
    if (a.id === 'spotify') { openMusic(); return; }
    if (a.id !== 'hdmi') { launch(a.id, a.name); return; }
    if (saved.port) { launch('com.webos.app.hdmi' + saved.port, a.name); return; }
    pickPort(a, function () { launch('com.webos.app.hdmi' + saved.port, a.name); });
  }
  function pickPort(a, then) {
    ask('Which port is the ' + a.name + ' on?', 'It\u2019s printed beside the cable on the TV.', [1, 2, 3, 4].map(function (p) {
      return ['HDMI ' + p, function () { saved.port = p; save(); refresh(); then(); }];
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
    deepTimer = setTimeout(deep, saved.sleep * 60000);
    idleTimer = setTimeout(rest, (pages.length ? Math.max(90, saved.idle) : saved.idle) * 1000);
    return was;
  }
  function rest() {
    if (asking) unask();
    pages = [];
    row = 'apps'; drawApps(); focus.apps = startAt(); draw();
    body.classList.add('idle');
    if (!body.classList.contains('np')) caption();
  }
  // Untouched for a long time: every pixel off but the clock. Letting go of the video also lets LG's own screen saver come.
  function deep() {
    if (document.hidden) return;
    if (!body.classList.contains('idle')) rest();
    body.classList.add('deep');
    $('caption').className = '';
    // The video goes on under the black screen, in its own black part, so the TV has no reason to leave HDR.
    setTimeout(function () {
      if (!body.classList.contains('deep') || still || !playing || document.hidden) return;
      if (!pictures() && !seeking) resume = video.currentTime;
      blank();
    }, 4200);
  }

  // MARK: The remote
  function key(code) {
    if (leaveGuest()) return;
    var arrow = code >= 37 && code <= 40;
    if (code === 415 || code === 19 || code === 179) { if (Music.connected) Music.toggle().catch(trouble); return; }   // a remote's play and pause
    if (wake() && (arrow || code === 13 || code === 461 || code === 27)) {     // the first press only wakes it
      if (Music.now.playing && hasSong()) { row = 'player'; focus.player = 1; draw(); }     // with Pause ready under OK
      return;
    }
    if (row === 'page' && !asking) { pageKey(code); return; }
    var now = asking ? 'ask' : row, nav = asking || $(row), n = nav.children.length;
    if (row === 'apps' && !asking && inList() && arrow) {      // up and down go through the list; right is the player, left is Settings
      var i = focus.apps + code - 39;
      if (code === 39) { if (hasSong()) { row = 'player'; focus.player = 1; } }
      else if (code === 37 || i >= n) { row = 'scene'; focus.scene = 0; caption(); }
      else if (i >= 0) focus.apps = i;
      else if (hasSong()) { row = 'player'; focus.player = 1; } else rest();
      draw();
      return;
    }
    if (code === 37 && now === 'player' && inList() && !focus.player) row = 'apps';
    else if (code === 37) focus[now] = Math.max(0, focus[now] - 1);
    else if (code === 39) focus[now] = Math.min(n - 1, focus[now] + 1);
    else if (code === 13) { if (nav.children[focus[now]]) nav.children[focus[now]].click(); return; }
    else if (code === 461 || code === 27 || code === 8) { if (asking) unask(); else if (row !== 'apps') row = 'apps'; else rest(); }
    else if (inMusic() && !asking) { if (code === 38) row = 'controls'; else if (code === 40 && $('list').children.length) row = 'list'; }
    else if (row === 'player' && !asking) { if (code === 40) row = 'apps'; else if (code === 38) rest(); }
    else if (code === 40 && !asking) { if (row === 'apps') { row = 'scene'; focus.scene = 0; caption(); } }
    else if (code === 38 && !asking) { if (row === 'scene') row = 'apps'; else if (hasSong()) { row = 'player'; focus.player = 1; } else rest(); }
    draw();
  }
  document.addEventListener('keydown', function (e) { if ([13, 27, 37, 38, 39, 40, 461].indexOf(e.keyCode) >= 0) e.preventDefault(); key(e.keyCode); });
  var lastX = -1, lastY = -1;
  document.addEventListener('mousemove', function (e) { if (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 6) { var first = lastX < 0; lastX = e.clientX; lastY = e.clientY; if (first && guest || leaveGuest()) return; wake(); } });
  document.addEventListener('wheel', function (e) { key(e.deltaY > 0 ? 40 : 38); });
  window.DRIFT = {key: key};

  drawApps(); focus.apps = startAt();
  drawScene(); tick(); drawMusic(); weather(); arrive(); draw(); Music.begin();
  if (saved.home) TV.takeHome(true, function (ok) { if (!ok) note('The TV stopped Drift from using the Home button'); }, saved.saver);
})();
