/* The TV's side: opening apps and inputs, and coming back here when one closes. In a desktop browser it only pretends.
   The calls and the helper service come from Free My TV (MIT, github.com/simbasjungles/free-my-tv). */
var TV = (function () {
  'use strict';
  var real = typeof window.PalmServiceBridge !== 'undefined', held = [], SELF = 'tv.drift.home', KEY = 'drift.tvKey';

  function luna(uri, params, done) {
    if (!real) { if (done) setTimeout(function () { done(null); }, 0); return; }
    var b = new window.PalmServiceBridge(), over = false;
    held.push(b);                                   // a bridge is collected if nothing holds it until its reply
    b.onservicecallback = function (m) {
      if (over) return;
      over = true;
      held.splice(held.indexOf(b), 1);
      var r = null;
      try { r = JSON.parse(m); } catch (e) {}
      if (done) done(r && r.returnValue !== false ? r : null);
    };
    b.call(uri, JSON.stringify(params || {}));
  }
  function key() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  /** The service keeps watching while this page sleeps, and after the TV has been off. */
  function home(params, done) {
    if (params.on && key()) params.clientKey = key();
    luna('luna://' + SELF + '.service/returnHome', params, function (r) {
      try {
        if (r && r.clientKey) localStorage.setItem(KEY, r.clientKey);
        if (r && r.refused) localStorage.removeItem(KEY);
      } catch (e) {}
      if (done) done(!!r && !r.refused);
    });
  }

  return {
    real: real,
    /** Opens an app or input; done(ok). */
    open: function (id, done) {
      if (!real) { setTimeout(function () { done(true); }, 0); return; }
      luna('luna://com.webos.applicationManager/launch', {id: id}, function (r) { done(!!r); });
    },
    /** Home, or closing an app, brings Drift up in place of LG's home screen. The TV asks to allow it once; done(ok). */
    takeHome: function (on, done, saver) { if (real) home({on: on, saver: !!saver}, done); else done(true); },
    /** The app Drift is covering as its screensaver, or null. */
    guest: function (done) {
      if (!real) { done(null); return; }
      var over = false, end = function (r) { if (!over) { over = true; done(r && r.app || null); } };
      luna('luna://' + SELF + '.service/guest', {}, end);
      setTimeout(end, 600);
    },
    /** Lists Drift with HDMI and the other inputs: a TV that starts on its last input can then start on Drift. done(ok). */
    asInput: function (on, done) {
      if (!real) { done(true); return; }
      if (on) luna('luna://com.webos.service.eim/addDevice', {appId: SELF, pigImage: '', mvpdIcon: '', type: 'MVPD_IP', showPopup: false, label: 'Drift'}, function (r) { done(!!r); });
      else luna('luna://com.webos.service.eim/deleteDevice', {appId: SELF}, function (r) { done(!!r); });
    },
    /** Whether this TV lets Drift add itself as an input; newer ones keep that for LG's partners. Taking Drift off the list, where it isn't, changes nothing. */
    mayInput: function (done) {
      if (!real) { done(false); return; }
      var b = new window.PalmServiceBridge(), over = false;
      held.push(b);
      b.onservicecallback = function (m) { if (over) return; over = true; held.splice(held.indexOf(b), 1); done(!/denied|not permitted|permission/i.test(m)); };
      b.call('luna://com.webos.service.eim/deleteDevice', JSON.stringify({appId: SELF}));
    },
    /** The apps on this TV, [{id, name}], or null. It asks to allow it if Home hasn't been turned on. */
    apps: function (done) {
      if (!real) { done([['Disney+', 'demo.disney'], ['Hulu', 'demo.hulu'], ['Max', 'demo.max'], ['Plex', 'demo.plex'], ['Twitch', 'demo.twitch'], ['Web Browser', 'demo.web']].map(function (a) { return {name: a[0], id: a[1]}; })); return; }
      luna('luna://' + SELF + '.service/ssap', {uri: 'com.webos.applicationManager/listLaunchPoints', clientKey: key()}, function (r) {
        try { if (r && r.clientKey) localStorage.setItem(KEY, r.clientKey); } catch (e) {}
        var l = r && r.payload && r.payload.launchPoints;
        done(l ? l.filter(function (a) { return a.id && a.title && a.id !== SELF; }).map(function (a) { return {id: a.id, name: a.title}; }).sort(function (a, b) { return a.name.localeCompare(b.name); }) : null);
      });
    },
    /** A line over whatever is on screen. */
    toast: function (text) { luna('luna://com.webos.notification/createToast', {sourceId: SELF, message: text}); },
    /** LG's own home screen, left alone until an app is opened from it. */
    lgHome: function (taken, done) {
      if (!real) { done(true); return; }
      function show() { luna('luna://com.webos.applicationManager/launch', {id: 'com.webos.app.home'}, function (r) { done(!!r); }); }
      if (taken) home({on: true, hold: true}, show); else show();
    }
  };
})();
