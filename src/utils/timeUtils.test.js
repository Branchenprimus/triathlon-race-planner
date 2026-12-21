import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimeInput } from './timeUtils.js';

test('lenient time parsing accepts common typing patterns and rejects invalid ones', () => {
  const cases = { '01:30:00': 5400, '1:30:00': 5400, '1:5:0': 3900, '1.30.00': 5400, ' 2 15 30 ': 8130,
    '13000': 5400, '4500': 2700, '5': 5, '999999': null, '99:59:59': 359999, '0:60:00': null, '1:30': null,
    '': null, 'abc': null, '1:30:00:00': null, '-1:00:00': null, '1234567': null };
  for (const [input, expected] of Object.entries(cases)) assert.equal(parseTimeInput(input), expected, input);
});
