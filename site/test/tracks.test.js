import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { builtCourses, listed, TRACKS, trackSiblings, visibleTracks } from '../src/tracks.js';

const LIVE = {};

/** Relative hrefs are the copies in this repo. The rest stay on their own sites until imported. */
const PLATFORM_HREF = {
  phy2048: 'phy2048/',
  phy2049: 'phy2049/',
  statics: 'statics/',
  mac2311: 'mac2311/',
  mac2313: 'mac2313/',
  sta3032: 'sta3032/',
  egn3321: 'egn3321/',
  eml3100: 'eml3100/',
  eml3015: 'eml3015/',
  eml4140: 'eml4140/',
  eel3111: 'eel3111/',
  satellite: 'satellite/',
  dome: 'dome/',
  modern: 'modern/',
  quantum: 'quantum/',
  nuclear: 'nuclear/',
  ast3204: 'ast3204/',
  ast3113: 'ast3113/',
  ast3303: 'ast3303/',
  ast3414: 'ast3414/',

  eml3101: 'eml3101/',
  design: 'design/',
  egn3203: 'egn3203/',
  ema3010: 'ema3010/',
  egn3331: 'egn3331/',
  rocket: 'rocket/',
  map2302: 'map2302/',
};

const PLATFORM = 'https://flux-study.pages.dev/';
const DIST = path.resolve(import.meta.dirname, '../../site/dist');

/** Tracks whose first course is not built yet. The hub lists the courses without links. */
const UNBUILT_TRACKS = [];

test('eight tracks in order, each with a built course unless it is still to come', () => {
  assert.deepEqual(
    TRACKS.map((track) => track.id),
    ['physics', 'math', 'mechanics', 'astronomy', 'stats', 'thermal', 'circuits', 'projects'],
  );
  assert.deepEqual(
    visibleTracks().map((track) => track.id),
    ['physics', 'math', 'mechanics', 'astronomy', 'stats', 'thermal', 'circuits', 'projects'],
  );
  for (const track of TRACKS) {
    const built = track.courses.filter((course) => course.href);
    if (UNBUILT_TRACKS.includes(track.id)) assert.equal(built.length, 0, `${track.id} has no built course yet`);
    else assert.ok(built.length >= 1, `${track.id} has a built course`);
    for (const course of built) {
      if (PLATFORM_HREF[course.id]) {
        assert.equal(course.href, PLATFORM_HREF[course.id]);
        assert.equal(course.href.includes('://'), false);
        assert.equal(new URL(course.href, PLATFORM).href, `${PLATFORM}${course.href}`);
      } else {
        assert.equal(course.href, LIVE[course.id]);
        assert.equal(course.href.startsWith('https://'), true);
      }
    }
    for (const course of track.courses) {
      if (!course.href) assert.equal(course.href, null);
    }
  }
});

test('the built courses, in hub order', () => {
  assert.deepEqual(
    builtCourses().map((course) => course.id),
    ['phy2048', 'phy2049', 'modern', 'quantum', 'nuclear', 'mac2311', 'mac2313', 'map2302', 'egn3203', 'statics', 'egn3321', 'ema3010', 'egn3331', 'ast3204', 'ast3113', 'ast3303', 'ast3414', 'sta3032', 'eml3100', 'eml3101', 'eml3015', 'eml4140', 'eel3111', 'rocket', 'satellite', 'design', 'dome'],
  );
});

test('the hub lists the rocket page in place of the two courses it leads to', () => {
  const projects = TRACKS.find((track) => track.id === 'projects');
  assert.deepEqual(listed(projects).map((course) => course.id), ['rocket', 'satellite']);
  for (const course of projects.courses) if (course.through) assert.ok(listed(projects).some((x) => x.id === course.through));
  for (const track of TRACKS) if (track.id !== 'projects') assert.deepEqual(listed(track), track.courses);
});

test('Phase 8: Dynamics, Mechanics of Materials and Thermodynamics are built', () => {
  const card = (id) => TRACKS.flatMap((track) => track.courses.map((course) => ({ track: track.id, ...course }))).find((course) => course.id === id);
  assert.deepEqual(
    TRACKS.find((track) => track.id === 'mechanics').courses.map((course) => course.code),
    ['EGN 3311', 'EGN 3321', 'EMA 3010', 'EGN 3331'],
  );
  const dynamics = card('egn3321');
  assert.deepEqual([dynamics.track, dynamics.code, dynamics.title, dynamics.href], ['mechanics', 'EGN 3321', 'Dynamics', 'egn3321/']);
  const thermo = card('eml3100');
  assert.deepEqual([thermo.track, thermo.code, thermo.title, thermo.href], ['thermal', 'EML 3100', 'Thermodynamics', 'eml3100/']);
  const materials = card('egn3331');
  assert.deepEqual([materials.track, materials.code, materials.title, materials.href], ['mechanics', 'EGN 3331', 'Mechanics of Materials', 'egn3331/']);
  assert.equal(
    visibleTracks().some((track) => track.id === 'thermal'),
    true,
  );
});

test('a course header gets its track, in hub order, with unbuilt siblings unlinked', () => {
  assert.deepEqual(
    trackSiblings('egn3321').map((course) => [course.id, course.code, course.href]),
    [
      ['statics', 'EGN 3311', '../statics/'],
      ['egn3321', 'EGN 3321', '../egn3321/'],
      ['ema3010', 'EMA 3010', '../ema3010/'],
      ['egn3331', 'EGN 3331', '../egn3331/'],
    ],
  );
  assert.deepEqual(
    trackSiblings('mac2312').map((course) => course.href),
    ['../mac2311/', '../mac2313/', '../map2302/', '../egn3203/'],
  );
  assert.deepEqual(trackSiblings('sta3032').map((course) => course.code), ['STA 3032']);
  assert.deepEqual(trackSiblings('missing'), []);
  const external = trackSiblings('phy2049', [
    {
      id: 'physics',
      name: 'Physics',
      courses: [{ id: 'phy2049', code: 'PHY 2049', title: 'Physics II', href: 'https://example.test/phy/' }],
    },
  ]);
  assert.equal(external[0].href, 'https://example.test/phy/');
});

test('after a build, each platform copy has an index under site/dist', (t) => {
  if (!fs.existsSync(DIST)) return;
  // Only judge a build of this commit. A dist left over from an older checkout is not this build.
  const stampFile = path.join(DIST, 'version.json');
  let head = '';
  try {
    head = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return;
  }
  const stamp = fs.existsSync(stampFile) ? JSON.parse(fs.readFileSync(stampFile, 'utf8')) : {};
  if (!stamp.commit || !head.startsWith(stamp.commit.slice(0, 7))) {
    t.skip(`site/dist is from ${stamp.commit || 'an unknown build'}, not ${head}`);
    return;
  }
  for (const course of builtCourses()) {
    if (!PLATFORM_HREF[course.id]) continue;
    const index = path.join(DIST, course.href, 'index.html');
    assert.equal(fs.existsSync(index), true, index);
  }
});
