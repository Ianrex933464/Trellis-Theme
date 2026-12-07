/* ==========================================================================
   VINE 2015 — custom video player
   Replaces the native <video controls> UI with Vine's own chrome: centre
   play, green scrubber, time readout, mute, loop and fullscreen.
   Enhance any <video data-v-player>; safe to run again after a re-render.
   ========================================================================== */
(function () {
  "use strict";

  if (window.vinePlayer) return;

  var ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6l13 7.4-13 7.4z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 4.8h4.1v14.4H6.4zM13.5 4.8h4.1v14.4h-4.1z"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 9.4h3.4L12 5.2v13.6L7.2 14.6H3.8z"/><path d="M15 8.6a4.8 4.8 0 010 6.8l1.4 1.4a6.8 6.8 0 000-9.6z"/><path d="M17.9 5.7a8.9 8.9 0 010 12.6l-1.4-1.4a7 7 0 000-9.8z"/></svg>',
    muted: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 9.4h3.4L12 5.2v13.6L7.2 14.6H3.8z"/><path d="M15.6 9.1l1.4-1.4 4.9 4.9-1.4 1.4z"/><path d="M20.5 9.1l1.4 1.4-4.9 4.9-1.4-1.4z"/></svg>',
    loop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 6.6h8.9V3.5l4.6 3.9-4.6 3.9V8.4H8.9a2 2 0 00-2 2v.5H4.2v-.5a4.7 4.7 0 013-4.3z"/><path d="M16.8 17.4H7.9v3.1l-4.6-3.9 4.6-3.9v2.9h7.2a2 2 0 002-2v-.5h2.7v.5a4.7 4.7 0 01-3 4.3z"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6.2v2.3H6.3V10H4zM13.8 4H20v6h-2.3V6.3h-3.9zM4 14h2.3v3.7h3.9V20H4zM17.7 14H20v6h-6.2v-2.3h3.9z"/></svg>'
  };

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var s = Math.floor(sec);
    var m = Math.floor(s / 60);
    s = s % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function button(kind, icon, label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "v-player__btn " + kind;
    b.innerHTML = icon;
    b.setAttribute("aria-label", label);
    b.title = label;
    return b;
  }

  function build(video) {
    if (video.getAttribute("data-player-ready")) return;
    video.setAttribute("data-player-ready", "1");
    video.removeAttribute("controls");
    video.controls = false;
    video.setAttribute("playsinline", "");
    if (!video.getAttribute("preload")) video.setAttribute("preload", "metadata");

    var host = document.createElement("div");
    host.className = "v-player is-paused";
    video.parentNode.insertBefore(host, video);
    host.appendChild(video);

    var big = document.createElement("button");
    big.type = "button";
    big.className = "v-player__big";
    big.setAttribute("aria-label", "Play");
    big.innerHTML = ICONS.play;

    var bar = document.createElement("div");
    bar.className = "v-player__bar";

    var play = button("v-player__play", ICONS.play, "Play");
    var rail = document.createElement("input");
    rail.type = "range";
    rail.className = "v-player__rail";
    rail.min = "0";
    rail.max = "100";
    rail.step = "0.1";
    rail.value = "0";
    rail.setAttribute("aria-label", "Seek");
    var time = document.createElement("span");
    time.className = "v-player__time";
    time.textContent = "0:00 / 0:00";
    var mute = button("v-player__mute is-muted", ICONS.muted, "Unmute");
    var loop = button("v-player__loop", ICONS.loop, "Loop on");
    var full = button("v-player__full", ICONS.full, "Fullscreen");

    bar.appendChild(play);
    bar.appendChild(rail);
    bar.appendChild(time);
    bar.appendChild(mute);
    bar.appendChild(loop);
    bar.appendChild(full);
    host.appendChild(big);
    host.appendChild(bar);

    /* ---- state ---------------------------------------------------------- */

    function toggle() {
      if (video.paused || video.ended) {
        var p = video.play();
        if (p && p.catch) p.catch(function () { host.classList.add("is-paused"); });
      } else {
        video.pause();
      }
    }

    function paint() {
      var d = video.duration;
      var c = video.currentTime;
      var pct = d ? (c / d) * 100 : 0;
      if (!seeking) {
        host.style.setProperty("--p", pct.toFixed(2) + "%");
        rail.value = pct.toFixed(2);
        time.textContent = fmt(c) + " / " + fmt(d);
      }
      rail.setAttribute("aria-valuetext", fmt(c) + " of " + fmt(d));
    }

    function syncPlay() {
      var paused = video.paused || video.ended;
      host.classList.toggle("is-paused", paused);
      play.innerHTML = paused ? ICONS.play : ICONS.pause;
      play.setAttribute("aria-label", paused ? "Play" : "Pause");
      play.title = paused ? "Play" : "Pause";
      big.setAttribute("aria-label", paused ? "Play" : "Pause");
    }

    function syncMute() {
      mute.innerHTML = video.muted ? ICONS.muted : ICONS.volume;
      mute.classList.toggle("is-muted", video.muted);
      mute.setAttribute("aria-label", video.muted ? "Unmute" : "Mute");
      mute.title = video.muted ? "Unmute" : "Mute";
    }

    function syncLoop() {
      var on = video.loop;
      loop.classList.toggle("is-off", !on);
      loop.setAttribute("aria-pressed", on ? "true" : "false");
      loop.setAttribute("aria-label", on ? "Loop on" : "Loop off");
      loop.title = on ? "Loop on" : "Loop off";
    }

    function fullscreen() {
      if (document.fullscreenElement === host || document.webkitFullscreenElement === host) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      if (host.requestFullscreen) host.requestFullscreen();
      else if (host.webkitRequestFullscreen) host.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    }

    /* ---- wiring --------------------------------------------------------- */

    var seeking = false;

    big.addEventListener("click", toggle);
    video.addEventListener("click", toggle);
    play.addEventListener("click", toggle);
    rail.addEventListener("input", function () {
      if (!video.duration) return;
      seeking = true;
      var t = (rail.value / 100) * video.duration;
      time.textContent = fmt(t) + " / " + fmt(video.duration);
      video.currentTime = t;
    });
    rail.addEventListener("change", function () {
      seeking = false;
      paint();
    });
    rail.addEventListener("pointerup", function () {
      seeking = false;
      paint();
    });
    mute.addEventListener("click", function () {
      video.muted = !video.muted;
      if (!video.muted && video.volume === 0) video.volume = 1;
      syncMute();
    });
    loop.addEventListener("click", function () {
      video.loop = !video.loop;
      syncLoop();
    });
    full.addEventListener("click", fullscreen);

    host.addEventListener("keydown", function (e) {
      if (e.target === rail) return;
      var k = e.key;
      if (k === " " || k === "Spacebar" || k === "k" || k === "K") {
        e.preventDefault();
        toggle();
      } else if (k === "m" || k === "M") {
        mute.click();
      } else if (k === "f" || k === "F") {
        e.preventDefault();
        fullscreen();
      }
    });

    video.addEventListener("play", syncPlay);
    video.addEventListener("pause", syncPlay);
    video.addEventListener("ended", syncPlay);
    video.addEventListener("timeupdate", paint);
    video.addEventListener("loadedmetadata", paint);
    video.addEventListener("durationchange", paint);
    video.addEventListener("progress", paint);
    video.addEventListener("volumechange", syncMute);

    syncPlay();
    syncMute();
    syncLoop();
    paint();

    /* ---- Vine behaviour: the post loops silently as soon as it loads ----- */

    video.muted = true;
    syncMute();
    var started = video.play();
    if (started && started.catch) {
      started.catch(function () {
        host.classList.add("is-paused");
        syncPlay();
      });
    }
  }

  function enhance(root) {
    var scope = root || document;
    if (scope.matches && scope.matches("video[data-v-player]")) build(scope);
    if (!scope.querySelectorAll) return 0;
    var list = scope.querySelectorAll("video[data-v-player]");
    for (var i = 0; i < list.length; i++) build(list[i]);
    return list.length;
  }

  window.vinePlayer = { enhance: enhance };
})();
