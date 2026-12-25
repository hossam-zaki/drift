/* Spotify on the home screen: your playlists, what is playing, and the controls.
   Sound comes from this screen through Spotify's own web player where the TV can run it; otherwise the same buttons
   drive any other Spotify Connect device (a phone, a speaker). Needs Premium and spotify-login.js (connect-spotify.py). */
var Music = (function () {
  'use strict';
  var login = window.SPOTIFY || null, real = !!(window.PalmServiceBridge), sample = !login && !real;
  var KEY = 'drift.spotify', API = 'https://api.spotify.com/v1';
  var changed = function () {}, access = '', until = 0, refreshing = null, broken = false, waitUntil = 0;
  var player = null, here = '', started = false, timer = null;
  // `at` is where the song was at the moment `seen`.
  var now = {title: '', artist: '', art: '', playing: false, shuffle: false, device: '', deviceId: '', at: 0, length: 0, seen: 0, context: null};
  var liked = null;       // the songs Liked Songs was started with: it has no address of its own to go back to
  var lists = null;

  // MARK: Signing in. Spotify may swap the refresh token each time, so the newest one is kept on the TV.
  function kept() {
    try { var k = JSON.parse(localStorage.getItem(KEY) || 'null'); if (k && k.from === login.refresh) return k.token; } catch (e) {}
    return login.refresh;
  }
  function token() {
    if (access && Date.now() < until) return Promise.resolve(access);
    if (broken) return Promise.reject(new Error('login'));
    if (refreshing) return refreshing;
    refreshing = fetch('https://accounts.spotify.com/api/token', {
      method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: 'grant_type=refresh_token&client_id=' + encodeURIComponent(login.clientId) + '&refresh_token=' + encodeURIComponent(kept())
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { if (j.error === 'invalid_grant') broken = true; throw new Error(broken ? 'login' : 'network'); }
        access = j.access_token;
        until = Date.now() + (j.expires_in - 60) * 1000;
        if (j.refresh_token) try { localStorage.setItem(KEY, JSON.stringify({from: login.refresh, token: j.refresh_token})); } catch (e) {}
        return access;
      });
    });
    var over = function () { refreshing = null; };
    refreshing.then(over, over);
    return refreshing;
  }
  function api(method, path, data, again) {
    if (Date.now() < waitUntil) return Promise.reject(new Error('busy'));
    return token().then(function (t) {
      return fetch(API + path, {method: method, headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'},
        body: data ? JSON.stringify(data) : undefined});
    }).then(function (r) {
      if (r.status === 401 && !again) { access = ''; return api(method, path, data, true); }
      if (r.status === 429) { waitUntil = Date.now() + (+r.headers.get('Retry-After') || 5) * 1000; throw new Error('busy'); }
      return r.text().then(function (text) {
        var j = null;
        try { j = JSON.parse(text); } catch (e) {}          // several commands answer with nothing, or not JSON
        if (r.ok) return j;
        var why = j && j.error && j.error.reason;
        throw new Error(why === 'PREMIUM_REQUIRED' ? 'premium' : r.status === 404 ? 'device' : 'refused');
      });
    });
  }

  // MARK: What is playing
  function picture(images) {
    var best = '';
    (images || []).forEach(function (i) { if (!best || (i.width || 300) >= 300) best = i.url; });   // largest first
    return best;
  }
  function show(item) {
    now.title = item ? item.name : '';
    now.artist = item ? (item.artists || []).map(function (a) { return a.name; }).join(', ') || (item.show && item.show.name) || '' : '';
    now.art = item ? picture((item.album || item.show || item).images) : '';
  }
  function poll() {
    clearTimeout(timer);
    if (sample || !login || document.hidden) return;
    api('GET', '/me/player').then(function (s) {
      // While a song plays here, Spotify can answer without naming it, for ten seconds or more. This player knows better.
      if (heard && (!s || !s.device || !s.item || (s.device.id !== here && Date.now() - heard < 4000))) return;
      if (s && s.device) {
        show(s.item);
        now.at = s.progress_ms || 0; now.length = (s.item && s.item.duration_ms) || 0; now.seen = Date.now(); now.playing = s.is_playing; now.shuffle = s.shuffle_state; now.device = s.device.name; now.deviceId = s.device.id; now.context = s.context && s.context.uri || null;
      } else { now.playing = false; now.device = ''; now.deviceId = ''; }
      changed();
    }).catch(function () {}).then(function () { clearTimeout(timer); timer = setTimeout(poll, now.playing ? 5000 : 20000); });
  }
  var heard = 0;       // when this screen's own player last said it was playing; 0 once it says otherwise
  function soon() { clearTimeout(timer); timer = setTimeout(poll, 900); }

  // MARK: This screen as the speaker
  function startPlayer() {
    if (started) return;
    started = true;
    window.onSpotifyWebPlaybackSDKReady = function () {
      player = new window.Spotify.Player({name: 'Drift', volume: 0.8, getOAuthToken: function (give) { token().then(give, function () {}); }});
      player.addListener('ready', function (d) { here = d.device_id; changed(); });
      player.addListener('not_ready', function () { here = ''; heard = 0; changed(); });
      player.addListener('player_state_changed', function (s) {
        if (!s) { heard = 0; soon(); return; }      // the music has moved to another device
        show(s.track_window.current_track);
        now.at = s.position; now.length = s.duration; now.seen = Date.now(); now.playing = !s.paused; now.shuffle = s.shuffle; now.device = 'Drift'; now.deviceId = here;
        heard = s.paused ? 0 : Date.now();
        if (s.context && s.context.uri) now.context = s.context.uri;
        changed();
      });
      ['initialization_error', 'authentication_error', 'account_error'].forEach(function (e) {
        player.addListener(e, function (m) { here = ''; if (window.console) console.warn('Spotify player: ' + e, m && m.message); });
      });
      player.connect();
    };
    var s = document.createElement('script');
    s.src = 'https://sdk.scdn.co/spotify-player.js';
    s.onerror = function () { started = false; };
    document.head.appendChild(s);
  }

  // MARK: Made-up music, only for the demo in a browser that has not been connected
  var SAMPLE = [['Liked Songs', '#4a3aa8', '#b9a7f2'], ['Slow morning', '#c8643c', '#f3c07a'], ['Night drive', '#12203f', '#4f7ec9'], ['Kitchen', '#5d6b2c', '#d3cf74'],
    ['Deep focus', '#1d3b3a', '#6fa79a'], ['Friends over', '#8c2342', '#ee8a7c'], ['Rain', '#39434f', '#9fb0bf'], ['Sunday jazz', '#6b3f22', '#d9a066']];
  function sampleArt(s) {
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + s[1] + '"/><stop offset="1" stop-color="' + s[2] + '"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/></svg>');
  }

  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function choose(target) { return target ? '?device_id=' + encodeURIComponent(target) : ''; }

  return {
    now: now,
    sample: sample,
    connected: !!login || sample,
    /** Told of every change: a song, pause, another device. */
    watch: function (f) { changed = f; },
    begin: function () { if (login) { startPlayer(); poll(); } },
    poll: poll,

    /** [{name, art, play}], Liked Songs first; kept for the evening. */
    lists: function () {
      if (sample) return Promise.resolve(SAMPLE.map(function (s, i) { return {key: 's' + i, name: s[0], art: sampleArt(s), sample: i}; }));
      if (lists) return Promise.resolve(lists);
      return Promise.all([api('GET', '/me/tracks?limit=50').catch(function (e) { if (e.message === 'login') throw e; return null; }), api('GET', '/me/playlists?limit=30')]).then(function (r) {
        var out = [], liked = r[0] && r[0].items ? r[0].items.filter(function (i) { return i.track; }) : [];
        if (liked.length) out.push({key: 'liked', name: 'Liked Songs', art: picture(liked[0].track.album.images), body: {uris: liked.map(function (i) { return i.track.uri; })}});
        ((r[1] && r[1].items) || []).forEach(function (p) { if (p) out.push({key: p.uri, name: p.name, art: picture(p.images), body: {context_uri: p.uri}}); });
        return (lists = out);
      });
    },

    /** Rejects with 'device' when there is nothing to play on. */
    play: function (list, target) {
      if (sample) {
        var s = SAMPLE[list.sample];
        now.title = 'A song from ' + s[0]; now.artist = 'Sample music, no sound'; now.art = list.art; now.at = 0; now.length = 200000; now.seen = Date.now(); now.playing = true; now.device = now.device || 'Drift';
        changed();
        return Promise.resolve();
      }
      liked = list.key === 'liked' ? list.body.uris : null;
      if (player && player.activateElement) player.activateElement();
      var to = target || now.deviceId || here;
      if (!to) return Promise.reject(new Error('device'));
      // An idle device accepts "play" and then does nothing: hand playback to it first, and look once that it started.
      function start() { return api('PUT', '/me/player/play' + choose(to), list.body); }
      var ready = to === now.deviceId ? Promise.resolve() : api('PUT', '/me/player', {device_ids: [to], play: false}).then(function () { return pause(700); });
      return ready.then(start).then(function () { now.deviceId = to; return pause(1800); }).then(function () { return api('GET', '/me/player'); }).then(function (s) {
        if (s && s.is_playing) return;
        return start().then(function () { return pause(1800); }).then(function () { return api('GET', '/me/player'); }).then(function (again) {
          if (!again || !again.is_playing) throw new Error('silent');
        });
      }).then(soon);
    },
    toggle: function () {
      if (sample) { now.at = Music.place(); now.seen = Date.now(); now.playing = !now.playing; changed(); return Promise.resolve(); }
      if (!now.deviceId && !here) return Promise.reject(new Error('device'));
      var on = !now.playing;
      if (player && player.activateElement) player.activateElement();
      return api('PUT', '/me/player/' + (on ? 'play' : 'pause') + choose(now.deviceId || here)).then(function () { now.at = Music.place(); now.seen = Date.now(); now.playing = on; changed(); soon(); });
    },
    skip: function (way) { return sample ? Promise.resolve() : api('POST', '/me/player/' + way).then(soon); },
    shuffle: function () {
      if (sample) { now.shuffle = !now.shuffle; changed(); return Promise.resolve(); }
      var on = !now.shuffle;
      return api('PUT', '/me/player/shuffle?state=' + on).then(function () { now.shuffle = on; changed(); soon(); });
    },

    /** What plays after this song: [{title, artist, uri}]. */
    queue: function () {
      if (sample) return Promise.resolve([1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return {title: 'Song ' + n + ' in the queue', artist: 'Sample artist', uri: ''}; }));
      return api('GET', '/me/player/queue').then(function (r) {
        return ((r && r.queue) || []).slice(0, 20).map(function (t) { return {title: t.name, artist: (t.artists || []).map(function (a) { return a.name; }).join(', ') || (t.show && t.show.name) || '', uri: t.uri}; });
      });
    },
    /** Straight to the i-th of those. Spotify can only start a list at a song or skip one at a time, so skipping is the fallback. */
    jump: function (i, song) {
      if (sample) { now.title = song.title; now.artist = song.artist; now.at = 0; now.seen = Date.now(); now.playing = true; changed(); return Promise.resolve(); }
      function skip(n) { return api('POST', '/me/player/next').then(function () { if (n > 0) return pause(350).then(function () { return skip(n - 1); }); }); }
      var from = liked && liked.indexOf(song.uri) >= 0 ? {uris: liked, offset: {uri: song.uri}} : now.context && /:(playlist|album):/.test(now.context) ? {context_uri: now.context, offset: {uri: song.uri}} : null;
      return (from ? api('PUT', '/me/player/play' + choose(now.deviceId || here), from).catch(function (e) { if (e.message !== 'refused') throw e; return skip(i); }) : skip(i)).then(soon);
    },

    /** [{id, name}]: this screen first when it can play. */
    devices: function () {
      if (sample) return Promise.resolve([{id: '1', name: 'Drift'}, {id: '2', name: 'Phone'}, {id: '3', name: 'Kitchen speaker'}]);
      return api('GET', '/me/player/devices').then(function (r) {
        var l = ((r && r.devices) || []).filter(function (d) { return d.id && !d.is_restricted && d.id !== here; }).map(function (d) { return {id: d.id, name: d.name}; });
        if (here) l.unshift({id: here, name: 'Drift'});
        return l;
      });
    },
    move: function (d) {
      if (sample) { now.device = d.name; changed(); return Promise.resolve(); }
      return api('PUT', '/me/player', {device_ids: [d.id], play: now.playing}).then(function () { now.device = d.name; now.deviceId = d.id; changed(); soon(); });
    },
    /** Another app is taking the TV's sound. Music on a phone or speaker carries on. */
    leave: function () { clearTimeout(timer); if (player && here && now.deviceId === here) { player.pause(); now.playing = false; heard = 0; } },
    /** How far into the song it is, in milliseconds. */
    place: function () { return Math.min(now.length, now.at + (now.playing ? Date.now() - now.seen : 0)); },
    /** Is the sound coming out of this screen? */
    onTV: function () { return now.playing && (sample ? now.device === 'Drift' : !!here && now.deviceId === here); }
  };
})();
