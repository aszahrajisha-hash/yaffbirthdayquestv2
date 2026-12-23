// Suara chiptune sederhana (dibuat dengan Web Audio, tanpa file suara)
(function () {
  let ac = null, master = null, musicGain = null, musicOn = true, musicTimer = null, curSong = null;
  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0.18; musicGain.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, start, dur, type = 'square', vol = 0.15, dest) {
    const c = ctx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest || master); o.start(start); o.stop(start + dur + 0.02);
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const SFX = {
    blip() { const c = ctx(); if (!c) return; tone(880 + Math.random() * 120, c.currentTime, 0.03, 'square', 0.04); },
    select() { const c = ctx(); if (!c) return; tone(660, c.currentTime, 0.06, 'square', 0.1); tone(990, c.currentTime + 0.05, 0.08, 'square', 0.1); },
    item() { const c = ctx(); if (!c) return; const t = c.currentTime; [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.07, 0.15, 'square', 0.12)); },
    quest() { const c = ctx(); if (!c) return; const t = c.currentTime; [67, 71, 74, 79, 83, 86].forEach((n, i) => tone(N(n), t + i * 0.08, 0.25, 'triangle', 0.2)); },
    portal() { const c = ctx(); if (!c) return; const t = c.currentTime; for (let i = 0; i < 10; i++) tone(300 + i * 90, t + i * 0.035, 0.12, 'sine', 0.1); },
    door() { const c = ctx(); if (!c) return; tone(220, c.currentTime, 0.08, 'square', 0.08); tone(165, c.currentTime + 0.07, 0.1, 'square', 0.08); },
    glitch() { const c = ctx(); if (!c) return; const t = c.currentTime; for (let i = 0; i < 12; i++) tone(80 + Math.random() * 900, t + i * 0.03, 0.05, 'sawtooth', 0.07); },
    bump() { const c = ctx(); if (!c) return; tone(110, c.currentTime, 0.05, 'triangle', 0.08); },
    meow() { const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); const t = c.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(1100, t + 0.12); o.frequency.linearRampToValueAtTime(600, t + 0.35);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.42); },
    riff() { const c = ctx(); if (!c) return; const t = c.currentTime;
      [40, 40, 43, 45, 40, 48, 47, 45].forEach((n, i) => { tone(N(n), t + i * 0.11, 0.12, 'sawtooth', 0.12); tone(N(n + 7), t + i * 0.11, 0.12, 'square', 0.05); }); },
    fanfare() { const c = ctx(); if (!c) return; const t = c.currentTime;
      [[60,0],[64,.15],[67,.3],[72,.45],[67,.75],[72,.9],[76,1.05]].forEach(([n, d]) => { tone(N(n), t + d, 0.35, 'square', 0.12); tone(N(n - 12), t + d, 0.35, 'triangle', 0.15); }); }
  };
  // Musik latar sederhana per dunia
  const SONGS = {
    home:  { bpm: 100, wave: 'triangle', mel: [72,76,79,76, 74,77,81,77, 72,76,79,84, 83,79,77,74], bass: [48,48,53,53,50,50,55,55] },
    wild:  { bpm: 128, wave: 'square',   mel: [76,0,79,81, 79,76,74,0, 72,74,76,79, 77,76,74,0], bass: [45,45,48,48,43,43,47,47] },
    robot: { bpm: 118, wave: 'sawtooth', mel: [69,0,72,69, 76,0,74,72, 69,0,72,76, 79,77,76,74], bass: [45,45,45,45,41,41,43,43] },
    party: { bpm: 140, wave: 'square',   mel: [72,72,74,72, 77,76,0,0, 72,72,74,72, 79,77,0,0], bass: [48,48,53,53,55,55,48,48] },
    title: { bpm: 90,  wave: 'triangle', mel: [79,0,76,0, 72,0,76,79, 81,0,79,0, 76,74,72,0], bass: [48,48,45,45,41,41,43,43] }
  };
  function playMusic(name) {
    if (curSong === name) return;
    curSong = name; clearInterval(musicTimer); musicTimer = null;
    if (!name || !musicOn) return;
    const c = ctx(); if (!c) return;
    const s = SONGS[name]; const step = 60 / s.bpm / 2; let i = 0, next = c.currentTime + 0.1;
    musicTimer = setInterval(() => {
      while (next < c.currentTime + 0.3) {
        const m = s.mel[i % s.mel.length];
        if (m) tone(N(m), next, step * 0.9, s.wave, 0.12, musicGain);
        if (i % 2 === 0) tone(N(s.bass[(i / 2) % s.bass.length]), next, step * 1.8, 'triangle', 0.22, musicGain);
        i++; next += step;
      }
    }, 100);
  }
  window.AUDIO = {
    sfx(n) { try { SFX[n] && SFX[n](); } catch (e) {} },
    music(n) { try { playMusic(n); } catch (e) {} },
    unlock() { ctx(); },
    toggle() { musicOn = !musicOn; const s = curSong; curSong = null; if (musicOn) playMusic(s); else { clearInterval(musicTimer); curSong = s; } return musicOn; },
    get on() { return musicOn; }
  };
})();
