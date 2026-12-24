// Čipové zvuky bez souborů. iPhone je pustí až po prvním klepnutí.
let ac = null, on = 1, mus = null;
export const setSound = v => { on = v; };
export function unlock() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } } if (ac.state !== 'running') ac.resume().catch(() => { }); }
function tone(f, t, d, type = 'square', v = .05, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v = .05) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(ac.destination); s.start(t); }
const seq = (ns, step, d, type, v) => ns.forEach((n, i) => n && tone(n, ac.currentTime + i * step, d, type, v));
const FX = {
  tap: () => tone(520, ac.currentTime, .05, 'square', .03), done: () => seq([523, 659, 784, 1047], .06, .14, 'square', .05), part: () => seq([523, 659], .06, .1, 'square', .04),
  undo: () => seq([400, 300], .07, .1, 'square', .04), coin: () => seq([988, 1319], .05, .12, 'square', .025), hit: () => { noise(ac.currentTime, .07, .05); tone(220, ac.currentTime, .07, 'square', .03, 110); },
  crit: () => { noise(ac.currentTime, .12, .08); tone(440, ac.currentTime, .12, 'sawtooth', .04, 90); }, hurt: () => tone(180, ac.currentTime, .16, 'sawtooth', .05, 70), die: () => tone(300, ac.currentTime, .22, 'square', .035, 60),
  level: () => seq([523, 659, 784, 1047, 784, 1047, 1319], .08, .2, 'square', .06), chest: () => seq([392, 523, 659, 784, 1047, 1319], .07, .18, 'triangle', .1), loot: () => seq([659, 880, 1175], .07, .2, 'triangle', .1),
  win: () => seq([523, 523, 523, 659, 784, 0, 659, 784], .1, .18, 'square', .05), lose: () => seq([392, 330, 262, 196], .16, .25, 'square', .05), skill: () => { noise(ac.currentTime, .2, .05); tone(300, ac.currentTime, .2, 'triangle', .1, 900); },
  boss: () => seq([110, 0, 104, 0, 98, 98], .14, .3, 'sawtooth', .06), heal: () => seq([440, 554, 659], .06, .16, 'triangle', .08),
  junk: () => { noise(ac.currentTime, .09, .04); tone(150, ac.currentTime, .12, 'triangle', .09, 90); },
  epic: () => { noise(ac.currentTime, .3, .04); seq([392, 523, 659, 784, 1047], .06, .3, 'triangle', .1); seq([0, 0, 0, 0, 0, 1319, 1568, 1319, 1568, 2093], .07, .3, 'square', .035); },
  legend: () => { noise(ac.currentTime, .5, .06); tone(98, ac.currentTime, .7, 'sawtooth', .05, 392); seq([523, 659, 784, 1047, 1319, 1568, 2093], .08, .5, 'triangle', .1); seq([0, 0, 0, 0, 0, 0, 0, 1568, 2093, 2637, 2093, 2637, 3136], .08, .4, 'square', .035); },
};
// Jemné cvaknutí telefonu: přepínač v Safari dává haptickou odezvu i webu. Jinde se nic nestane.
let hap = null;
export function haptic() { if (!on) return; try { if (navigator.vibrate) return void navigator.vibrate(12); if (!hap) { hap = document.createElement('label'); hap.setAttribute('aria-hidden', 'true'); hap.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(hap); } hap.click(); } catch { } }
export const sfx = n => { if (on && ac?.state === 'running') try { FX[n]?.(); } catch { } };
// Krátká smyčka: basa a melodie v mollové pentatonice, pro každou oblast jiný základ.
const MEL = [[0, 7, 12, 10, 7, 5, 3, 5, 7, 0, 3, 5, 7, 10, 7, 0], [12, 10, 7, 0, 5, 7, 10, 0, 12, 15, 12, 10, 7, 5, 3, 0]];
export function music(play, zone = 0) {
  clearInterval(mus); mus = null; if (!play || !ac) return; let i = 0; const root = [220, 196, 174.6, 164.8, 207.6, 233.1, 155.6, 146.8][zone];
  mus = setInterval(() => { if (ac.state !== 'running') return; const t = ac.currentTime + .05, m = MEL[(i >> 5) & 1][i % 16]; if (i % 2 === 0) tone(root / 2 * (i % 16 < 8 ? 1 : i % 16 < 12 ? .891 : .75), t, .22, 'triangle', .05); if (m && Math.sin(i * 7.3) > -.4) tone(root * 2 ** (m / 12), t, .16, 'square', .012); i++; }, 230);
}
