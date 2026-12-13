import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseLab, diffSamples } from '../src/utils/labParser.js';

// 1. Parse Ronar's sample-data/test-patient-a.csv
const sampleCsv = fs.readFileSync(new URL('../sample-data/test-patient-a.csv', import.meta.url), 'utf8');
const parsedCsv = parseLab(sampleCsv);

assert.equal(parsedCsv.length, 6, 'Expected 6 rows from test-patient-a.csv');
assert.deepEqual(
  parsedCsv.map((r) => r.status),
  ['Critical', 'Critical', 'Abnormal', 'Abnormal', 'Normal', 'Normal'],
  'Rows must sort Critical -> Abnormal -> Normal'
);

const cypRow = parsedCsv.find((r) => r.marker === 'CYP2C19');
assert.equal(cypRow.unit, null, 'Genotype unit must be null');
assert.equal(cypRow.refLow, null, 'Genotype refLow must be null');
assert.equal(cypRow.critHigh, null, 'Genotype critHigh must be null');
assert.equal(cypRow.expected, 'Wild-Type');

// 2. Parse JSON input with unsorted rows and genotype mismatch
const jsonInput = JSON.stringify([
  {
    patientId: 'P-001',
    sampleId: 'S-A002',
    collectedAt: '2026-12-12T08:00:00Z',
    marker: 'Sodium',
    type: 'numeric',
    value: 142,
    unit: 'mmol/L',
    refLow: 135,
    refHigh: 145,
    critLow: 120,
    critHigh: 160,
  },
  {
    patientId: 'P-001',
    sampleId: 'S-A002',
    collectedAt: '2026-12-12T08:00:00Z',
    marker: 'CYP2C19',
    type: 'genotype',
    value: '*2/*2',
    expected: 'Wild-Type',
  },
  {
    patientId: 'P-001',
    sampleId: 'S-A002',
    collectedAt: '2026-12-12T08:00:00Z',
    marker: 'Potassium',
    type: 'numeric',
    value: 5.0,
    unit: 'mmol/L',
    refLow: 3.5,
    refHigh: 5.1,
    critLow: 2.8,
    critHigh: 6.2,
  },
]);

const parsedJson = parseLab(jsonInput);
assert.equal(parsedJson.length, 3);
assert.equal(parsedJson[0].marker, 'CYP2C19');
assert.equal(parsedJson[0].status, 'Abnormal');
assert.equal(parsedJson[1].expected, null, 'Numeric expected field must be null');

// 3. diffSamples() comparison across draws
const diffs = diffSamples(parsedCsv, parsedJson);
const potassiumDiff = diffs.find((d) => d.marker === 'Potassium');
assert.equal(potassiumDiff.trend, 'improved');
assert.equal(potassiumDiff.delta, -1.8);

const cypDiff = diffs.find((d) => d.marker === 'CYP2C19');
assert.equal(cypDiff.trend, 'worsened');
assert.equal(cypDiff.delta, null);

// 4. Empty & malformed inputs
assert.deepEqual(parseLab(''), [], 'Blank file must return empty array');
assert.deepEqual(
  parseLab('patientId,sampleId,collectedAt,marker,type,value,unit,refLow,refHigh,critLow,critHigh,expected\n'),
  [],
  'Header-only CSV must return empty array'
);
assert.throws(() => parseLab('{"invalid": true}'), 'Non-row JSON object must throw');
assert.throws(
  () =>
    parseLab(
      'patientId,sampleId,collectedAt,marker,type,value,unit,refLow,refHigh,critLow,critHigh,expected\nJohn Doe,S-1,2026-12-10T08:00:00Z,Sodium,numeric,140,mmol/L,135,145,120,160,'
    ),
  'patientId with spaces must throw'
);

console.log('PASS: All labParser and diffSamples tests passed!');
