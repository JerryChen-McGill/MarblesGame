(function () {
  'use strict';
  // Convert MediaRecorder's fragmented AVC/AAC MP4 to a regular seekable MP4.
  // Keep encoded samples and codec configuration; rebuild all timing/index boxes.
  function fail() { throw new Error('视频时间戳或媒体结构异常，请重新生成视频'); }
  function join(parts) {
    const size = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(size); let at = 0;
    parts.forEach(p => { out.set(p, at); at += p.length; }); return out;
  }
  function numbers(values) {
    const out = new Uint8Array(values.length * 4); const view = new DataView(out.buffer);
    values.forEach((v, i) => view.setUint32(i * 4, v)); return out;
  }
  function box(type, parts) {
    const body = join(parts); const out = new Uint8Array(body.length + 8);
    new DataView(out.buffer).setUint32(0, out.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(body, 8); return out;
  }
  function full(type, values, version) { const head = new Uint8Array(4); head[0] = version || 0; return box(type, [head, numbers(values)]); }
  function readBlob(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('无法读取生成的视频')); reader.readAsArrayBuffer(blob);
    });
  }
  function remux(buffer, expectedSeconds) {
    const bytes = new Uint8Array(buffer); const view = new DataView(buffer);
    const u32 = at => { if (at < 0 || at + 4 > bytes.length) fail(); return view.getUint32(at); };
    const u64 = at => { const n = u32(at) * 4294967296 + u32(at + 4); if (!Number.isSafeInteger(n)) fail(); return n; };
    function children(start, end) {
      const list = []; let at = start;
      while (at < end) {
        if (at + 8 > end) fail();
        let size = u32(at); let header = 8;
        if (size === 1) { size = u64(at + 8); header = 16; }
        if (size === 0) size = end - at;
        if (size < header || at + size > end) fail();
        const type = String.fromCharCode.apply(null, bytes.subarray(at + 4, at + 8));
        list.push({ type: type, start: at, end: at + size, body: at + header }); at += size;
      }
      return list;
    }
    const inside = b => children(b.body, b.end);
    function get(b, type) { const found = inside(b).find(c => c.type === type); if (!found) fail(); return found; }
    const raw = b => bytes.slice(b.start, b.end);
    function durationHeader(b, seconds, movieScale) {
      const data = raw(b); const v = new DataView(data.buffer); const p = b.body - b.start;
      const version = data[p]; if (version > 1) fail();
      const scaleOffset = p + (version ? 20 : 12);
      const durationOffset = b.type === 'tkhd' ? p + (version ? 28 : 20) : scaleOffset + 4;
      const scale = b.type === 'tkhd' ? movieScale : v.getUint32(scaleOffset);
      const ticks = Math.round(seconds * scale);
      if (version) { v.setUint32(durationOffset, Math.floor(ticks / 4294967296)); v.setUint32(durationOffset + 4, ticks % 4294967296); }
      else { if (ticks > 4294967295) fail(); v.setUint32(durationOffset, ticks); }
      return data;
    }
    const top = children(0, bytes.length); const moov = top.find(b => b.type === 'moov');
    const ftyp = top.find(b => b.type === 'ftyp'); const fragments = top.filter(b => b.type === 'moof');
    if (!moov || !ftyp || !(expectedSeconds > 0 && expectedSeconds <= 10.01)) fail();
    const mdats = top.filter(b => b.type === 'mdat');
    const movieHeader = get(moov, 'mvhd');
    const movieScale = u32(movieHeader.body + (bytes[movieHeader.body] ? 20 : 12));
    if (!movieScale) fail();
    const defaults = {};
    const mvex = inside(moov).find(b => b.type === 'mvex');
    if (mvex) inside(mvex).filter(b => b.type === 'trex').forEach(b => {
      defaults[u32(b.body + 4)] = { description: u32(b.body + 8), duration: u32(b.body + 12), size: u32(b.body + 16), flags: u32(b.body + 20) };
    });
    const tracks = inside(moov).filter(b => b.type === 'trak').map(trak => {
      const tkhd = get(trak, 'tkhd'); const mdia = get(trak, 'mdia'); const mdhd = get(mdia, 'mdhd');
      const minf = get(mdia, 'minf'); const stbl = get(minf, 'stbl'); const stsd = get(stbl, 'stsd');
      const handler = get(mdia, 'hdlr');
      const kind = String.fromCharCode.apply(null, bytes.subarray(handler.body + 8, handler.body + 12));
      const scale = u32(mdhd.body + (bytes[mdhd.body] ? 20 : 12));
      if (!scale || (kind !== 'vide' && kind !== 'soun') || u32(stsd.body + 4) !== 1) fail();
      const entry = children(stsd.body + 8, stsd.end)[0];
      if ((kind === 'vide' && entry.type !== 'avc1') || (kind === 'soun' && entry.type !== 'mp4a')) fail();
      return { trak: trak, tkhd: tkhd, mdia: mdia, mdhd: mdhd, minf: minf, stbl: stbl, stsd: stsd, kind: kind, scale: scale,
        id: u32(tkhd.body + (bytes[tkhd.body] ? 20 : 12)), samples: [], rate: kind === 'soun' ? u32(entry.start + 32) / 65536 : 12 };
    });
    if (tracks.length !== 2 || !tracks.some(t => t.kind === 'vide') || !tracks.some(t => t.kind === 'soun')) fail();
    if (!fragments.length) tracks.forEach(track => {
      const stsz = get(track.stbl, 'stsz'); const count = u32(stsz.body + 8); const constant = u32(stsz.body + 4);
      if (!count || count > 20000) fail();
      function expand(type) {
        const table = inside(track.stbl).find(b => b.type === type); if (!table) return null;
        const out = []; const entries = u32(table.body + 4);
        if (table.body + 8 + entries * 8 > table.end) fail();
        for (let i = 0; i < entries; i++) {
          const n = u32(table.body + 8 + i * 8); const valueAt = table.body + 12 + i * 8;
          const value = type === 'ctts' && bytes[table.body] === 1 ? view.getInt32(valueAt) : u32(valueAt);
          if (out.length + n > count) fail(); for (let j = 0; j < n; j++) out.push(value);
        }
        if (out.length !== count) fail(); return out;
      }
      const durations = expand('stts'); const composition = expand('ctts'); if (!durations) fail();
      const sync = inside(track.stbl).find(b => b.type === 'stss'); const syncSamples = {};
      if (sync) { const n = u32(sync.body + 4); if (sync.body + 8 + n * 4 > sync.end) fail(); for (let i = 0; i < n; i++) syncSamples[u32(sync.body + 8 + i * 4)] = true; }
      const offsets = inside(track.stbl).find(b => b.type === 'stco' || b.type === 'co64'); if (!offsets) fail();
      const chunks = u32(offsets.body + 4); const sc = get(track.stbl, 'stsc'); const entries = u32(sc.body + 4);
      if (!entries || sc.body + 8 + entries * 12 > sc.end || !chunks || chunks > count) fail();
      let index = 0, entry = 0;
      for (let chunk = 1; chunk <= chunks; chunk++) {
        while (entry + 1 < entries && u32(sc.body + 8 + (entry + 1) * 12) <= chunk) entry++;
        if (u32(sc.body + 16 + entry * 12) !== 1) fail();
        const n = u32(sc.body + 12 + entry * 12); if (index + n > count) fail();
        const at = offsets.body + 8 + (chunk - 1) * (offsets.type === 'co64' ? 8 : 4);
        if (at + (offsets.type === 'co64' ? 8 : 4) > offsets.end) fail();
        let cursor = offsets.type === 'co64' ? u64(at) : u32(at);
        for (let i = 0; i < n; i++, index++) {
          if (!constant && stsz.body + 12 + index * 4 + 4 > stsz.end) fail();
          const size = constant || u32(stsz.body + 12 + index * 4);
          if (!size || !mdats.some(m => cursor >= m.body && cursor + size <= m.end)) fail();
          track.samples.push({ data: bytes.subarray(cursor, cursor + size), duration: durations[index], cto: composition ? composition[index] : 0, sync: !sync || !!syncSamples[index + 1] });
          cursor += size;
        }
      }
      if (index !== count) fail();
    });
    fragments.forEach(fragment => {
      let implicitBase = fragment.start;
      inside(fragment).filter(b => b.type === 'traf').forEach(traf => {
        const tfhd = get(traf, 'tfhd'); let p = tfhd.body; const flags = u32(p) & 0xffffff; p += 4;
        const id = u32(p); p += 4; const track = tracks.find(t => t.id === id); if (!track) fail();
        const def = Object.assign({ description: 1, duration: 0, size: 0, flags: 0 }, defaults[id]);
        let base = flags & 0x20000 ? fragment.start : implicitBase;
        if (flags & 1) { base = u64(p); p += 8; }
        if (flags & 2) { def.description = u32(p); p += 4; }
        if (flags & 8) { def.duration = u32(p); p += 4; }
        if (flags & 16) { def.size = u32(p); p += 4; }
        if (flags & 32) { def.flags = u32(p); p += 4; }
        if (def.description !== 1 || p > tfhd.end) fail();
        let cursor = base;
        inside(traf).filter(b => b.type === 'trun').forEach(run => {
          let q = run.body; const version = bytes[q]; const rf = u32(q) & 0xffffff; q += 4;
          const count = u32(q); q += 4; if (count > 20000 || version > 1) fail();
          if (rf & 1) { cursor = base + view.getInt32(q); q += 4; }
          let firstFlags = def.flags;
          if (rf & 4) { firstFlags = u32(q); q += 4; }
          for (let i = 0; i < count; i++) {
            let duration = def.duration, size = def.size, sf = i === 0 ? firstFlags : def.flags, cto = 0;
            if (rf & 0x100) { duration = u32(q); q += 4; }
            if (rf & 0x200) { size = u32(q); q += 4; }
            if (rf & 0x400) { sf = u32(q); q += 4; }
            if (rf & 0x800) { cto = version ? view.getInt32(q) : u32(q); q += 4; }
            if (q > run.end || !size || !mdats.some(m => cursor >= m.body && cursor + size <= m.end) || Math.abs(cto / track.scale) > 0.5) fail();
            track.samples.push({ data: bytes.subarray(cursor, cursor + size), duration: duration, cto: cto, sync: !(sf & 0x10000) });
            cursor += size;
          }
        });
        implicitBase = cursor;
      });
    });
    tracks.forEach(track => {
      if (!track.samples.length || (track.kind === 'vide' && !track.samples[0].sync)) fail();
      const valid = track.samples.map(s => s.duration).filter(d => d > 0 && d / track.scale <= 0.5).sort((a, b) => a - b);
      const nominal = track.kind === 'soun' ? Math.round(track.scale * 1024 / track.rate) : (valid[Math.floor(valid.length / 2)] || Math.round(track.scale / 12));
      if (!(nominal > 0)) fail();
      let total = 0;
      track.samples.forEach(s => {
        if (!(s.duration > 0 && s.duration / track.scale <= expectedSeconds + 0.5)) s.duration = nominal;
        total += s.duration;
      });
      track.seconds = total / track.scale;
      // Reject missing/truncated samples; never stretch arbitrary media to 10s.
      if (Math.abs(track.seconds - expectedSeconds) > 0.75) {
        throw new Error('视频样本时长异常：' + track.kind + ' ' + track.seconds.toFixed(3) + ' 秒，预期 ' + expectedSeconds.toFixed(3) + ' 秒');
      }
    });
    if (Math.abs(tracks[0].seconds - tracks[1].seconds) > 0.35) fail();
    const movieSeconds = Math.max.apply(null, tracks.map(t => t.seconds));
    const ftypOut = raw(ftyp); let offset = ftypOut.length + 8;
    const media = [];
    tracks.forEach(track => { track.offset = offset; track.samples.forEach(s => { media.push(s.data); offset += s.data.length; }); });
    function runs(values) {
      const result = []; values.forEach(v => { if (result.length && result[result.length - 1] === v) result[result.length - 2]++; else result.push(1, v); }); return result;
    }
    const outTracks = tracks.map(track => {
      const samples = track.samples; const timing = runs(samples.map(s => s.duration));
      const tables = [raw(track.stsd), full('stts', [timing.length / 2].concat(timing)),
        full('stsc', [1, 1, samples.length, 1]), full('stsz', [0, samples.length].concat(samples.map(s => s.data.length))), full('stco', [1, track.offset])];
      if (samples.some(s => s.cto !== 0)) { const composition = runs(samples.map(s => s.cto)); tables.push(full('ctts', [composition.length / 2].concat(composition), 1)); }
      if (track.kind === 'vide') tables.push(full('stss', [samples.filter(s => s.sync).length].concat(samples.map((s, i) => s.sync ? i + 1 : 0).filter(Boolean))));
      const minf = box('minf', inside(track.minf).map(b => b.type === 'stbl' ? box('stbl', tables) : raw(b)));
      const mdia = box('mdia', inside(track.mdia).map(b => b.type === 'mdhd' ? durationHeader(b, track.seconds, movieScale) : b.type === 'minf' ? minf : raw(b)));
      return box('trak', [durationHeader(track.tkhd, track.seconds, movieScale), mdia]);
    });
    const outputMoov = box('moov', [durationHeader(movieHeader, movieSeconds, movieScale)].concat(outTracks));
    return { blob: new Blob([ftypOut, box('mdat', media), outputMoov], { type: 'video/mp4' }), seconds: movieSeconds,
      tracks: tracks.map(t => ({ kind: t.kind, seconds: t.seconds, samples: t.samples.length })) };
  }
  window.StarMp4Export = { remux: remux, normalize: async function (blob, seconds) { return remux(await readBlob(blob), seconds); } };
})();
