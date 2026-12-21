import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimeInput, parsePaceInput, parseSpeedInput, formatPace } from './timeUtils.js';

test('time input is read hours first; trailing single digits are tens', () => {
  const cases = { '12': 43200, '12:1': 43800, '12.1': 43800, '12,1': 43800, '12:': 43200, '1': 3600,
    '01:30:00': 5400, '1:30:00': 5400, '1:5:3': 6630, '1:05': 3900, '1 30': 5400, '1230': 45000, '123045': 45045,
    '99:59:59': 359999, '0:60': null, '1:30:00:00': null, '1234567': null, '': null, 'abc': null, '-1': null, '1::30': null };
  for (const [input, expected] of Object.entries(cases)) assert.equal(parseTimeInput(input), expected, input);
});

test('pace and speed inputs accept comma/point shorthand', () => {
  const pace = { '5': 300, '5:3': 330, '5.3': 330, '5,3': 330, '5:03': 303, '12:00': 720, '5:60': null, 'x': null };
  for (const [input, expected] of Object.entries(pace)) assert.equal(parsePaceInput(input), expected, input);
  assert.equal(formatPace(330), '5:30');
  assert.equal(parseSpeedInput('32,5'), 32.5);
  assert.equal(parseSpeedInput('0'), null);
  assert.equal(parseSpeedInput('3a'), null);
});
