import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, parseBars, barUnits, chordNotes } from '../js/audio/synth.js';

test('cada pista: un acorde por compás y 8 unidades por compás de melodía', () => {
  for (const [id, tr] of Object.entries(TRACKS)) {
    const bars = parseBars(tr.lead), chords = tr.chords.split(/\s+/);
    assert.equal(bars.length, chords.length, `${id}: compases y acordes`);
    bars.forEach((b, i) => assert.equal(barUnits(b), 8, `${id} compás ${i + 1}`));
    chords.forEach((c) => chordNotes(c));
    assert.ok(bars.flat().every((n) => n.f === 0 || n.f > 50), `${id}: notas válidas`);
  }
});
