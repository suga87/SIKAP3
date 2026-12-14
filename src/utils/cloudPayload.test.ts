import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chunkArray,
  mergeChunks,
  isDemoOnlyDataset,
  shouldPreserveLocalOverCloud,
  sanitizeDataForDefaultExport,
  parseBackupOrDefaultBundle,
} from './cloudPayload';
import { Student } from '../types';
import {
  INITIAL_STUDENTS,
  INITIAL_POINT_CATEGORIES,
  INITIAL_REWARDS,
  INITIAL_USERS,
  INITIAL_SETTINGS,
  INITIAL_LOGS,
  IS_BUNDLED_DATA_ACTIVE,
} from '../data/initialData';

function makeStudents(count: number, prefix: string = 'std_real'): Student[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${prefix}_${idx + 1}`,
    nisn: String((prefix === 'demo' ? 8000000000 : 1000000001) + idx),
    name: `Siswa ${idx + 1}`,
    className: `X-${(idx % 10) + 1}`,
    gender: idx % 2 === 0 ? 'L' : 'P',
    parentName: `Wali ${idx + 1}`,
    parentPhone: '081234567890',
    positivePoints: 50,
    negativePoints: 0,
    totalPoints: 50,
    status: 'Baik',
    createdAt: '2026-01-01',
  }));
}

test('bundled defaultData.json provides all 695 students of SMP NEGERI 3 SERANG BARU', () => {
  assert.equal(IS_BUNDLED_DATA_ACTIVE, true);
  assert.equal(INITIAL_STUDENTS.length, 695);
  assert.equal(INITIAL_SETTINGS.schoolName, 'SMP NEGERI 3 SERANG BARU');
  assert.equal(INITIAL_POINT_CATEGORIES.length, 48);
});

test('chunkArray and mergeChunks preserve 695 students cleanly', () => {
  const chunks = chunkArray(INITIAL_STUDENTS, 250);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 250);
  assert.equal(chunks[1].length, 250);
  assert.equal(chunks[2].length, 195);

  const merged = mergeChunks(chunks);
  assert.equal(merged.length, 695);
  assert.equal(merged[0].name, INITIAL_STUDENTS[0].name);
  assert.equal(merged[694].name, INITIAL_STUDENTS[694].name);
});

test('isDemoOnlyDataset distinguishes baseline dataset from modified school dataset', () => {
  const baseline8 = makeStudents(8, 'demo');
  assert.equal(isDemoOnlyDataset(baseline8, baseline8), true);
  assert.equal(isDemoOnlyDataset([], baseline8), true);

  const real695 = makeStudents(695, 'std_real');
  assert.equal(isDemoOnlyDataset(real695, baseline8), false);

  const modifiedOne = [...baseline8];
  modifiedOne[0] = { ...modifiedOne[0], id: 'std_custom_1', nisn: '9999999999' };
  assert.equal(isDemoOnlyDataset(modifiedOne, baseline8), false);
});

test('shouldPreserveLocalOverCloud protects 695 local students from empty or baseline cloud data', () => {
  const baseline8 = makeStudents(8, 'demo');
  const real695 = makeStudents(695, 'std_real');

  // Cloud empty -> keep local 695
  assert.equal(shouldPreserveLocalOverCloud(real695, [], baseline8), true);
  assert.equal(shouldPreserveLocalOverCloud(real695, undefined, baseline8), true);

  // Cloud has 8 baseline students -> keep local 695
  assert.equal(shouldPreserveLocalOverCloud(real695, baseline8, baseline8), true);

  // Local only has baseline and cloud has 695 -> accept cloud 695!
  assert.equal(shouldPreserveLocalOverCloud(baseline8, real695, baseline8), false);

  // Both have real data -> accept cloud updates
  const updated696 = makeStudents(696, 'std_real');
  assert.equal(shouldPreserveLocalOverCloud(real695, updated696, baseline8), false);
});

test('sanitizeDataForDefaultExport & parseBackupOrDefaultBundle round-trip 695 students', () => {
  const bundle = sanitizeDataForDefaultExport({
    students: INITIAL_STUDENTS,
    pointCategories: INITIAL_POINT_CATEGORIES,
    pointLogs: INITIAL_LOGS,
    rewards: INITIAL_REWARDS,
    redemptions: [],
    users: INITIAL_USERS,
    settings: INITIAL_SETTINGS,
  });

  const serialized = JSON.stringify(bundle);
  const parsed = parseBackupOrDefaultBundle(serialized);

  assert.equal(parsed.success, true);
  assert.equal(parsed.data?.students?.length, 695);
  assert.equal(parsed.data?.settings?.schoolName, 'SMP NEGERI 3 SERANG BARU');
});

test('parseBackupOrDefaultBundle rejects invalid payloads', () => {
  assert.equal(parseBackupOrDefaultBundle('not-json').success, false);
  assert.equal(parseBackupOrDefaultBundle('{"foo": 123}').success, false);
});
