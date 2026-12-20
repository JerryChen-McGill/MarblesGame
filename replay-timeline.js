(function () {
  'use strict';

  // Record the requested 10s–20s window at normal speed.
  class StarReplayTimeline {
    constructor(startedAt) {
      this.startedAt = startedAt;
      this.frames = [];
      this.tones = [];
      this.frameInterval = 1000 / 12;
      this.nextFrameAt = 0;
      this.toneInterval = 0;
      this.lastToneAt = -Infinity;
      this.latestTone = null;
      this.duration = 0;
      this.finished = false;
      this.captureLocked = false;
      this.windowStart = 10000;
      this.windowEnd = 20000;
      this.clipStart = 0;
      this.maxTones = 4096;
    }

    shouldCapture(now, force) {
      return !this.finished && !this.captureLocked && (force || now - this.startedAt >= this.nextFrameAt);
    }

    capture(scene, now, force) {
      if (!this.shouldCapture(now, force)) return;
      const rawTime = Math.max(0, now - this.startedAt);
      const time = Math.min(rawTime, this.windowEnd);
      if (this.frames.length && this.frames[this.frames.length - 1].time === time) this.frames.pop();
      this.frames.push({ time: time, scene: scene });
      this.duration = time;
      this.nextFrameAt = time + this.frameInterval;
      if (rawTime >= this.windowEnd) this.captureLocked = true;
    }

    addTone(frequency, duration, type, now) {
      if (this.finished) return;
      const event = { time: Math.max(0, now - this.startedAt), frequency: frequency, duration: duration, type: type || 'sine' };
      if (event.time >= this.windowEnd) return;
      this.latestTone = event;
      if (event.time - this.lastToneAt < this.toneInterval) return;
      if (this.tones.length >= this.maxTones) {
        this.tones = this.tones.filter((tone, index) => index % 2 === 0);
        this.toneInterval = Math.max(this.toneInterval * 2, event.time / this.maxTones);
      }
      this.tones.push(event);
      this.lastToneAt = event.time;
    }

    frameAt(sourceMilliseconds) {
      let low = 0;
      let high = this.frames.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (this.frames[middle].time <= sourceMilliseconds) low = middle;
        else high = middle - 1;
      }
      return this.frames[low] || null;
    }

    finish(scene, now) {
      if (this.finished) return;
      const sourceDuration = Math.max(0, now - this.startedAt);
      if (sourceDuration <= this.windowStart) {
        this.unavailable = true;
        this.frames = [];
        this.tones = [];
        this.duration = 0;
        this.finished = true;
        return;
      }

      if (!this.captureLocked && sourceDuration < this.windowEnd) this.capture(scene, now, true);
      if (!this.captureLocked && sourceDuration >= this.windowEnd) this.capture(scene, this.startedAt + this.windowEnd, true);
      this.clipStart = this.windowStart;
      const clipEnd = Math.min(sourceDuration, this.windowEnd);
      const clipDuration = clipEnd - this.clipStart;
      const startFrame = this.frameAt(this.clipStart) || this.frames[0];
      const endFrame = this.frameAt(clipEnd) || this.frames[this.frames.length - 1];
      const clippedFrames = this.frames
        .filter(frame => frame.time > this.clipStart && frame.time < clipEnd)
        .map(frame => ({ time: frame.time - this.clipStart, scene: frame.scene }));
      this.frames = [{ time: 0, scene: startFrame.scene }].concat(clippedFrames, [{ time: clipDuration, scene: endFrame.scene }]);

      if (this.latestTone && this.tones[this.tones.length - 1] !== this.latestTone && this.latestTone.time < clipEnd) {
        this.tones.push(this.latestTone);
      }
      this.tones = this.tones.reduce((clipped, tone) => {
        const toneStart = Math.max(this.clipStart, tone.time);
        const toneEnd = Math.min(clipEnd, tone.time + Math.max(0, tone.duration) * 1000);
        if (toneEnd > toneStart) clipped.push({
          time: toneStart - this.clipStart, frequency: tone.frequency,
          duration: (toneEnd - toneStart) / 1000, type: tone.type
        });
        return clipped;
      }, []);
      this.duration = clipDuration;
      this.finished = true;
    }

    plan() {
      const sourceSeconds = Math.max(0.001, this.duration / 1000);
      return { sourceSeconds: sourceSeconds, outputSeconds: sourceSeconds, speed: 1 };
    }
  }

  window.StarReplayTimeline = StarReplayTimeline;
})();
