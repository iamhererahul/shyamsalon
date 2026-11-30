/**
 * Google Sheets tracker – saves leads and video watch-time (no server / database).
 * Needs config.js loaded first.
 */
(function () {
  var URL = (window.AIR_CONFIG || {}).SCRIPT_URL || "";
  var QUEUE_KEY = "air_pending_queue";

  function enabled() {
    return URL && URL.indexOf("PASTE_YOUR") === -1;
  }

  function uid(prefix) {
    return (
      prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    );
  }

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function latestLead() {
    var list = readJSON("airevolution_leads", []);
    return Array.isArray(list) && list.length ? list[list.length - 1] : null;
  }

  /* text/plain keeps this a "simple" request, so no CORS preflight is needed */
  function send(payload, opts) {
    opts = opts || {};
    if (!enabled()) return Promise.resolve(false);
    var body = JSON.stringify(payload);

    if (opts.beacon && navigator.sendBeacon) {
      try {
        var ok = navigator.sendBeacon(
          URL,
          new Blob([body], { type: "text/plain;charset=UTF-8" }),
        );
        if (ok) return Promise.resolve(true);
      } catch (e) {}
    }

    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.timeout || 15000) : null;
    return fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: body,
      keepalive: true,
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (j) {
        return !!(j && j.ok);
      })
      .catch(function () {
        return false;
      })
      .then(function (ok) {
        if (t) clearTimeout(t);
        return ok;
      });
  }

  /* ---------- Leads (with offline retry queue) ---------- */
  function queueAdd(payload) {
    var q = readJSON(QUEUE_KEY, []);
    q.push(payload);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-50)));
    } catch (e) {}
  }

  function flushQueue() {
    var q = readJSON(QUEUE_KEY, []);
    if (!q.length || !enabled()) return;
    try {
      localStorage.removeItem(QUEUE_KEY);
    } catch (e) {}
    q.forEach(function (p) {
      send(p).then(function (ok) {
        if (!ok) queueAdd(p);
      });
    });
  }

  function saveLead(lead) {
    var qs = new URLSearchParams(location.search);
    var payload = {
      type: "lead",
      leadId: lead.leadId || uid("L"),
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      source: qs.get("utm_source") || document.referrer || "direct",
      campaign: qs.get("utm_campaign") || "",
      page: location.pathname,
    };
    return send(payload, { timeout: 10000 }).then(function (ok) {
      if (!ok) queueAdd(payload); // server dedupes by leadId, so retry is safe
      return ok;
    });
  }

  /* ---------- Video watch tracking ---------- */
  function trackVideo(video, label) {
    if (!video) return;
    var viewId = uid("V");
    var watched = 0; // real seconds played (skips/seeks are not counted)
    var furthest = 0;
    var plays = 0;
    var last = null;
    var completed = false;
    var timer = null;
    var dirty = false;

    function onTime() {
      var t = video.currentTime || 0;
      if (last !== null && !video.paused) {
        var d = t - last;
        if (d > 0 && d <= 1.5) {
          watched += d;
          dirty = true;
        }
      }
      last = t;
      if (t > furthest) furthest = t;
    }

    function payload() {
      var lead = latestLead() || {};
      return {
        type: "video",
        viewId: viewId,
        video: label,
        leadId: lead.leadId || "",
        name: lead.name || "",
        phone: lead.phone || "",
        email: lead.email || "",
        watchedSec: Math.round(watched),
        furthestSec: Math.round(furthest),
        duration: isFinite(video.duration) ? Math.round(video.duration) : 0,
        completed: completed,
        plays: plays,
      };
    }

    function flush(beacon) {
      if (!dirty && !beacon) return;
      if (watched < 1 && !plays) return;
      dirty = false;
      send(payload(), { beacon: beacon });
    }

    function startTimer() {
      if (!timer) timer = setInterval(function () { flush(false); }, 15000);
    }
    function stopTimer() {
      clearInterval(timer);
      timer = null;
    }

    video.addEventListener("timeupdate", onTime);
    video.addEventListener("play", function () {
      plays++;
      last = video.currentTime;
      dirty = true;
      startTimer();
    });
    video.addEventListener("playing", function () {
      last = video.currentTime;
    });
    video.addEventListener("seeking", function () {
      last = null;
    });
    video.addEventListener("seeked", function () {
      last = video.currentTime;
    });
    video.addEventListener("pause", function () {
      onTime();
      last = null;
      stopTimer();
      flush(false);
    });
    video.addEventListener("ended", function () {
      completed = true;
      furthest = Math.max(furthest, video.duration || 0);
      dirty = true;
      stopTimer();
      flush(false);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        onTime();
        flush(true);
      }
    });
    window.addEventListener("pagehide", function () {
      onTime();
      dirty = true;
      flush(true);
    });
  }

  window.AIR = { uid: uid, saveLead: saveLead, trackVideo: trackVideo, send: send };
  window.addEventListener("load", flushQueue);
})();
