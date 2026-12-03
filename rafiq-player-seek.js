(function () {
  'use strict';
  if (window.__RFQ_PLAYER_SEEK) return;
  window.__RFQ_PLAYER_SEEK = true;

  function $(id) { return document.getElementById(id); }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function activeAudio() {
    var main = $('quranAudioPlayer');
    var page = $('pageReadAudio');
    if (page && !page.paused && page.src && isFinite(page.duration)) return page;
    if (main && main.src) return main;
    return page && page.src ? page : null;
  }

  function wire() {
    var seek = $('mpSeek');
    if (!seek) return false;
    if (seek.__rfqLiveSeek) return true;
    seek.__rfqLiveSeek = true;

    function apply() {
      var el = activeAudio();
      if (!el || !isFinite(el.duration) || !el.duration) return;
      var ratio = Math.max(0, Math.min(1, parseFloat(seek.value) / 100));
      try { el.currentTime = el.duration * ratio; } catch (e) {}
      var cur = $('mpCur');
      if (cur) cur.textContent = fmt(el.duration * ratio);
    }

    seek.addEventListener('input', function (ev) {
      ev.stopPropagation();
      apply();
    }, true);

    seek.addEventListener('change', function (ev) {
      ev.stopPropagation();
      apply();
    }, true);

    seek.addEventListener('pointerup', apply);
    seek.addEventListener('touchend', apply);

    var main = $('quranAudioPlayer');
    var page = $('pageReadAudio');
    function sync(el) {
      if (!el) return;
      el.addEventListener('timeupdate', function () {
        if (document.activeElement === seek) return;
        if (!isFinite(el.duration) || !el.duration) return;
        if (el !== activeAudio()) return;
        seek.value = (el.currentTime / el.duration) * 100;
        var cur = $('mpCur');
        if (cur) cur.textContent = fmt(el.currentTime);
        var dur = $('mpDur');
        if (dur) dur.textContent = fmt(el.duration);
      });
      el.addEventListener('loadedmetadata', function () {
        var dur = $('mpDur');
        if (dur && isFinite(el.duration)) dur.textContent = fmt(el.duration);
      });
    }
    sync(main);
    sync(page);
    return true;
  }

  function boot() {
    if (wire()) return;
    var tries = 0;
    var timer = setInterval(function () {
      if (wire() || ++tries > 40) clearInterval(timer);
    }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
