(function () {
  'use strict';
  // Capture while playing. The publish action only reads/remuxes the result.
  window.StarLiveRecording = function (canvas, audioContext, mime, onComplete, deferStart) {
    const audio = audioContext.createMediaStreamDestination();
    const stream = canvas.captureStream(12);
    stream.addTrack(audio.stream.getAudioTracks()[0]);
    let recorder;
    try { recorder = new window.MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 260000, audioBitsPerSecond: 32000 }); }
    catch (error) { stream.getTracks().forEach(t => t.stop()); audio.stream.getTracks().forEach(t => t.stop()); throw error; }
    // Keep the audio graph running during gaps between collision sounds.
    // Without a continuous source, some encoders omit silence between effects.
    const clock = audioContext.createOscillator();
    const silence = audioContext.createGain(); silence.gain.value = 0;
    clock.connect(silence); silence.connect(audio); clock.start();
    const chunks = []; let startedAt = 0, stopped = false, watchdog = 0, settled = false;
    let complete;
    const session = { audio: audio, active: false, started: false, seconds: 0, error: null, blob: null, completion: new Promise(resolve => { complete = resolve; }) };
    function cleanup() {
      window.clearTimeout(watchdog);
      try { clock.stop(); clock.disconnect(); silence.disconnect(); } catch (_) { /* already stopped */ }
      stream.getTracks().forEach(t => t.stop()); audio.stream.getTracks().forEach(t => t.stop());
    }
    function finish() {
      if (settled) return; settled = true; session.active = false; cleanup();
      if (!session.error && chunks.length) session.blob = new Blob(chunks, { type: 'video/mp4' });
      if (!session.blob && !session.error && session.started) session.error = new Error('设备没有录下有效视频，请重新玩一局');
      complete(session.blob); if (onComplete) onComplete(session);
    }
    session.stop = function (error) {
      if (error) session.error = error;
      if (stopped) return; stopped = true; session.active = false;
      session.seconds = session.started ? Math.max(0, (performance.now() - startedAt) / 1000) : 0;
      try { if (recorder.state !== 'inactive') recorder.stop(); else finish(); }
      catch (failure) { session.error = failure; finish(); }
      if (!settled) watchdog = window.setTimeout(() => { session.error = new Error('录屏收尾超时，请重新玩一局'); finish(); }, 5000);
    };
    recorder.ondataavailable = event => { if (!settled && event.data && event.data.size) chunks.push(event.data); };
    recorder.onerror = () => session.stop(new Error('设备录屏失败，请重新玩一局'));
    recorder.onstop = finish;
    session.start = function () {
      if (session.started || stopped) return;
      try { startedAt = performance.now(); recorder.start(); session.started = true; session.active = true; }
      catch (error) { session.error = error; finish(); throw error; }
    };
    if (!deferStart) session.start();
    return session;
  };
})();
