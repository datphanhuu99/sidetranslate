// Chạy trong MAIN world của YouTube: bắt response phụ đề player tải về, điều khiển player.
(() => {
  const post = (data) => window.postMessage(Object.assign({ source: 'st-yt' }, data), location.origin);
  const isCap = (u) => typeof u === 'string' && u.includes('/api/timedtext');

  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input && input.url;
    const p = origFetch.apply(this, arguments);
    if (isCap(url)) p.then((r) => r.clone().text()).then((text) => post({ type: 'captions', url, text })).catch(() => {});
    return p;
  };
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url) {
    if (isCap(String(url))) {
      this.addEventListener('load', () => {
        try {
          const r = this.response; let text;
          if (typeof r === 'string') text = r;
          else if (r instanceof ArrayBuffer) text = new TextDecoder().decode(r);
          else if (r instanceof Blob) { r.text().then((t) => post({ type: 'captions', url: String(url), text: t })); return; }
          else text = JSON.stringify(r);
          post({ type: 'captions', url: String(url), text });
        } catch (e) {}
      });
    }
    return origOpen.apply(this, arguments);
  };

  const player = () => document.getElementById('movie_player');

  function tracks() {
    const p = player();
    let pr = null;
    try { pr = p && p.getPlayerResponse && p.getPlayerResponse(); } catch (e) {}
    const list = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer &&
      pr.captions.playerCaptionsTracklistRenderer.captionTracks || [];
    const r = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer || {};
    // track mặc định theo âm thanh gốc của video
    let defaultIdx = -1;
    try {
      const at = (r.audioTracks || [])[r.defaultAudioTrackIndex || 0];
      if (at && at.defaultCaptionTrackIndex != null) defaultIdx = at.defaultCaptionTrackIndex;
      else if (at && at.captionTrackIndices) defaultIdx = at.captionTrackIndices[0];
    } catch (e) {}
    // track player đang bật (người dùng đã bấm CC)
    let current = null;
    try {
      const c = p.getOption && p.getOption('captions', 'track');
      if (c && c.languageCode) current = { lang: c.languageCode, kind: c.kind || '' };
    } catch (e) {}
    return {
      videoId: pr && pr.videoDetails && pr.videoDetails.videoId, defaultIdx, current,
      tracks: list.map((t) => ({ lang: t.languageCode, kind: t.kind || '', name: t.name && (t.name.simpleText || (t.name.runs || []).map((x) => x.text).join('')) || t.languageCode, vss: t.vssId }))
    };
  }

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (e.source !== window || !d || d.source !== 'st-yt-cmd') return;
    const p = player();
    if (d.cmd === 'tracks') post(Object.assign({ type: 'tracks', req: d.req }, tracks()));
    if (!p) return;
    if (d.cmd === 'enable') {
      try {
        // nạp lại module để player tải phụ đề lại (bắt được qua hook kể cả khi đã cache)
        if (d.reload && p.unloadModule) p.unloadModule('captions');
        p.loadModule && p.loadModule('captions');
        setTimeout(() => {
          try {
            const list = (p.getOption && p.getOption('captions', 'tracklist')) || [];
            const want = list.find((t) => t.languageCode === d.lang && ((t.kind || '') === (d.kind || ''))) ||
              list.find((t) => t.languageCode === d.lang) || list[0];
            if (want) p.setOption('captions', 'track', want);
            else if (p.toggleSubtitlesOn) p.toggleSubtitlesOn();
          } catch (err) { post({ type: 'error', message: String(err) }); }
        }, d.reload ? 300 : 0);
      } catch (err) { post({ type: 'error', message: String(err) }); }
    }
    if (d.cmd === 'seek') { p.seekTo(d.t, true); p.playVideo && p.playVideo(); }
  });
})();
