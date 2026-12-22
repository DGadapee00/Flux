import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { lastPractised } from '../src/last.js';
import { PLATES, plateHref } from '../src/plates.js';
import { TRACKS, visibleTracks } from '../src/tracks.js';

const root = path.resolve(import.meta.dirname, '../..');

test('every subject on the hub has a picture of a real lab from one of its own courses', () => {
  for (const track of visibleTracks()) {
    const plate = PLATES[track.id];
    assert.ok(plate, `${track.id} has a picture`);
    assert.ok(fs.existsSync(path.join(root, 'site/public', plate.src)), plate.src);
    assert.ok(plate.caption);
    const course = track.courses.find((c) => c.id === plate.course);
    assert.ok(course?.href, `${plate.course} is a built course in ${track.id}`);
    assert.ok(plateHref(plate).startsWith(course.href));
    if (!plate.route) {
      assert.ok(fs.existsSync(path.join(root, 'site', course.href, 'index.html')), `${plate.course} is a page of the hub`);
      continue;
    }
    const lab = plate.route.split('/').at(-1);
    const src = path.join(root, 'courses', plate.course, 'src');
    const files = fs.readdirSync(src, { recursive: true }).map(String).filter((f) => f.endsWith(`${path.sep}${lab}.js`));
    assert.ok(files.length, `${plate.course} has a lab file ${lab}.js`);
  }
  assert.deepEqual(Object.keys(PLATES).sort(), TRACKS.map((t) => t.id).sort());
});

const part = (courseId, items) => ({ courseId, store: { readJSON: (name) => (name === 'problems' && items ? { v: 1, items } : null) } });

test('Continue is the newest problem in any course, with its numbers', () => {
  const found = lastPractised([
    part('phy2049', { 'e3.a': { last: 100, lastSeed: 4 }, 'e4.b': { last: 300, lastSeed: 7 } }),
    part('eml3100', { 'u1.c': { last: 200, lastSeed: 1 } }),
  ]);
  assert.equal(found.course.id, 'phy2049');
  assert.equal(found.href, 'phy2049/#/?p=e4.b&s=7');
});

test('Continue: none for a new visitor, and odd records are skipped', () => {
  assert.equal(lastPractised([part('phy2049', null), part('eml3100', {})]), null);
  assert.equal(lastPractised([part('phy2049', { x: { last: 0 }, y: null, z: { last: 'soon' } })]), null);
  assert.equal(lastPractised([part('applications', { x: { last: 9 } })]), null);
  const broken = { courseId: 'phy2049', store: { readJSON: () => { throw new Error('blocked'); } } };
  assert.equal(lastPractised([broken, part('eml3100', { a: { last: 5, lastSeed: 0 } })]).course.id, 'eml3100');
});

test('Continue: Calculus II progress opens the joint calculus course', () => {
  const found = lastPractised([part('mac2312', { 'c3.x': { last: 5, lastSeed: 2 } })]);
  assert.equal(found.course.id, 'mac2311');
  assert.equal(found.href, 'mac2311/');
});

test('Continue: a problem id is escaped in the link', () => {
  assert.equal(lastPractised([part('phy2049', { 'a&b': { last: 5 } })]).href, 'phy2049/#/?p=a%26b&s=0');
});
