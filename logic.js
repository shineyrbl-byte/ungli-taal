// Three pads: left hand (baya), right hand (daya), or both together.
export const PADS = { left: { key: 'f', label: 'Left', says: 'Ge, Ka' }, both: { key: ' ', label: 'Both', says: 'Dha, Dhin, Dhi' }, right: { key: 'j', label: 'Right', says: 'Na, Ta, Tin, Ti, Tu' } };
export const HAND = { Dha: 'both', Dhin: 'both', Dhi: 'both', Ge: 'left', Ka: 'left', Na: 'right', Ta: 'right', Tin: 'right', Ti: 'right', Tu: 'right' };
// parts: claps and waves (khali) at the start of each section
export const TAALS = [
  { id: 'dadra', name: 'Dadra', about: '6 beats. Light songs and lullabies.', bols: 'Dha Dhi Na Dha Tu Na', parts: [3, 3], marks: ['X', '0'], bpm: 90 },
  { id: 'keherwa', name: 'Keherwa', about: '8 beats. Half of all film songs.', bols: 'Dha Ge Na Ti Na Ka Dhi Na', parts: [4, 4], marks: ['X', '0'], bpm: 100 },
  { id: 'rupak', name: 'Rupak', about: '7 beats. It starts on the wave, not the clap.', bols: 'Tin Tin Na Dhi Na Dhi Na', parts: [3, 2, 2], marks: ['0', '1', '2'], bpm: 90 },
  { id: 'teentaal', name: 'Teentaal', about: '16 beats. The king of taals.', bols: 'Dha Dhin Dhin Dha Dha Dhin Dhin Dha Dha Tin Tin Ta Ta Dhin Dhin Dha', parts: [4, 4, 4, 4], marks: ['X', '2', '0', '3'], bpm: 100 },
].map((t) => ({ ...t, bols: t.bols.split(' ') }));
export const PERFECT = 0.07, GOOD = 0.15, ROUNDS = 4;
export const SPEEDS = [0.7, 1, 1.3];
// Every beat you should play, in seconds from the start.
export const chart = (taal, speed, rounds = ROUNDS) => { const gap = 60 / (taal.bpm * speed); return Array.from({ length: taal.bols.length * rounds }, (_, i) => ({ i, t: i * gap, bol: taal.bols[i % taal.bols.length], pad: HAND[taal.bols[i % taal.bols.length]], got: null })); };
// Match a tap to the nearest unplayed beat.
export function judge(notes, pad, t) {
  const n = notes.filter((x) => !x.got && Math.abs(x.t - t) <= GOOD).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
  if (!n) return { result: 'extra' };
  const off = t - n.t; n.got = n.pad !== pad ? 'wrong' : Math.abs(off) <= PERFECT ? 'perfect' : 'good'; n.off = off;
  return { result: n.got, note: n, off };
}
export const sweep = (notes, t) => notes.filter((n) => !n.got && t > n.t + GOOD).map((n) => { n.got = 'miss'; return n; });
export function grade(notes, extra = 0) {
  const c = (k) => notes.filter((n) => n.got === k).length, score = Math.max(0, Math.round(((c('perfect') + c('good') * 0.7 - extra * 0.3) / notes.length) * 100));
  const hits = notes.filter((n) => n.got === 'perfect' || n.got === 'good'), lean = hits.length ? hits.reduce((s, n) => s + n.off, 0) / hits.length : 0;
  return { score, passed: score >= 75, tip: hits.length < notes.length / 3 ? 'Use Listen first, and say the bols aloud.' : lean > 0.03 ? 'You are a little late. Tap with the sound, not after it.' : lean < -0.03 ? 'You are rushing. Let the beat come to you.' : c('wrong') > 2 ? 'Good timing. Now watch which hand plays.' : 'Steady hands!' };
}
