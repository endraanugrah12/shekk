import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sect-wing-stats.js';

test('wing progression expands from 14 to 19 levels',()=>{
  assert.equal(SECT_WINGS.thresholds.length,24);
  assert.equal(SECT_WINGS.bonuses.length,25);
  assert.equal(SECT_WINGS.level(7839999),13);
  assert.equal(SECT_WINGS.level(7840000),14);
  assert.equal(SECT_WINGS.level(8999999),14);
  assert.equal(SECT_WINGS.level(9000000),15);
  assert.equal(SECT_WINGS.level(10240000),16);
  assert.equal(SECT_WINGS.level(11560000),17);
  assert.equal(SECT_WINGS.level(12960000),18);
  assert.equal(SECT_WINGS.level(14440000),19);
  assert.equal(SECT_WINGS.level(15210000),19);
  assert.equal(SECT_WINGS.bonus(15210000),3600);
});
