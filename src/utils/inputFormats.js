import { secondsToTime, isValidTimeFormat, parseTimeInput, parsePaceInput, formatPace, parseSpeedInput } from './timeUtils.js';

// Props for SpinInput per field type. Times step by minutes, paces by seconds, speed by 0.1 km/h.
export const TIME_FIELD = { parse: parseTimeInput, format: secondsToTime, isComplete: isValidTimeFormat,
  step: 60, min: 0, max: 359999, placeholder: 'HH:MM:SS' };
export const PACE_FIELD = { parse: parsePaceInput, format: formatPace, isComplete: text => /^\d{1,2}:[0-5]\d$/.test(text),
  step: 1, min: 1, max: 5999, placeholder: 'M:SS' };
export const SPEED_FIELD = { parse: parseSpeedInput, format: value => value.toFixed(1), isComplete: text => parseSpeedInput(text) !== null,
  step: 0.1, min: 0.1, max: 1000, placeholder: 'km/h' };
