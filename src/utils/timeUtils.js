/**
 * Time conversion utilities for the Triathlon Race Planner
 */

/**
 * Convert HH:MM:SS string to total seconds
 * @param {string} timeString - Time in format "HH:MM:SS"
 * @returns {number} Total seconds
 */
export function timeToSeconds(timeString) {
    if (!timeString || typeof timeString !== 'string') return 0;

    const parts = timeString.split(':').map(part => parseInt(part, 10) || 0);

    if (parts.length === 3) {
        const [hours, minutes, seconds] = parts;
        return hours * 3600 + minutes * 60 + seconds;
    } else if (parts.length === 2) {
        const [minutes, seconds] = parts;
        return minutes * 60 + seconds;
    }

    return 0;
}

/**
 * Convert seconds to HH:MM:SS string
 * @param {number} totalSeconds - Total seconds
 * @returns {string} Time in format "HH:MM:SS"
 */
export function secondsToTime(totalSeconds) {
    if (typeof totalSeconds !== 'number' || totalSeconds < 0) return '00:00:00';

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    return [hours, minutes, seconds]
        .map(val => String(val).padStart(2, '0'))
        .join(':');
}

/**
 * Format seconds to MM:SS for display
 * @param {number} totalSeconds - Total seconds
 * @returns {string} Time in format "MM:SS"
 */
export function secondsToMinutesSeconds(totalSeconds) {
    if (typeof totalSeconds !== 'number' || totalSeconds < 0) return '00:00';

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Calculate pace in min/km for running
 * @param {number} seconds - Time in seconds
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Pace in format "MM:SS /km"
 */
export function calculateRunPace(seconds, distanceKm) {
    if (!distanceKm || distanceKm <= 0) return '--:-- /km';

    const paceSeconds = seconds / distanceKm;
    return `${secondsToMinutesSeconds(paceSeconds)} /km`;
}

/**
 * Calculate pace in min/100m for swimming
 * @param {number} seconds - Time in seconds
 * @param {number} distanceM - Distance in meters
 * @returns {string} Pace in format "MM:SS /100m"
 */
export function calculateSwimPace(seconds, distanceM) {
    if (!distanceM || distanceM <= 0) return '--:-- /100m';

    const paceSeconds = (seconds / distanceM) * 100;
    return `${secondsToMinutesSeconds(paceSeconds)} /100m`;
}

/**
 * Calculate speed in km/h for cycling
 * @param {number} seconds - Time in seconds
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Speed in format "XX.X km/h"
 */
export function calculateBikeSpeed(seconds, distanceKm) {
    if (!seconds || seconds <= 0) return '0.0 km/h';

    const hours = seconds / 3600;
    const speed = distanceKm / hours;

    return `${speed.toFixed(1)} km/h`;
}

/**
 * Validate time string format (HH:MM:SS)
 * @param {string} timeString - Time string to validate
 * @returns {boolean} True if valid
 */
export function isValidTimeFormat(timeString) {
    if (!timeString || typeof timeString !== 'string') return false;

    const timeRegex = /^([0-9]{1,2}):([0-5][0-9]):([0-5][0-9])$/;
    return timeRegex.test(timeString);
}

/**
 * Calculate percentage of total
 * @param {number} value - Part value
 * @param {number} total - Total value
 * @returns {number} Percentage (0-100)
 */
export function calculatePercentage(value, total) {
    if (!total || total <= 0) return 0;
    return Math.round((value / total) * 100);
}

// Made with Bob

const SEPARATOR = /\s*[:.,\s]\s*/;

// Leading segment as-is, following segments read like clock digits typed
// left to right: a single digit is the tens digit ("1" -> 10, "05" -> 5).
function splitSegments(value, count) {
    let parts;
    if (/^\d+$/.test(value)) {
        if (value.length > count * 2) return null;
        parts = value.match(/\d{1,2}/g);
    } else {
        parts = value.split(SEPARATOR);
        if (parts[parts.length - 1] === '') parts.pop();
        if (!parts.length || parts.length > count || !parts.every(part => /^\d{1,2}$/.test(part))) return null;
    }
    const numbers = parts.map((part, index) => index === 0 ? Number(part) : Number(part.padEnd(2, '0')));
    if (numbers.slice(1).some(n => n > 59)) return null;
    while (numbers.length < count) numbers.push(0);
    return numbers;
}

/**
 * Parse a user-typed duration, hours first.
 * "12" -> 12:00:00, "12:1" / "12.1" / "12,1" -> 12:10:00, "1:5:3" -> 01:50:30,
 * "1:05" -> 01:05:00, "1230" -> 12:30:00, "01:30:00" -> 01:30:00.
 * @param {string} text - User input
 * @returns {number|null} Seconds, or null if the input is not a valid duration
 */
export function parseTimeInput(text) {
    if (typeof text !== 'string') return null;
    const parts = splitSegments(text.trim(), 3);
    if (!parts) return null;
    const [hours, minutes, seconds] = parts;
    return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Parse a user-typed pace, minutes first ("5" -> 5:00, "5:3" / "5.3" / "5,3" -> 5:30).
 * @param {string} text - User input
 * @returns {number|null} Seconds per unit, or null if invalid
 */
export function parsePaceInput(text) {
    if (typeof text !== 'string') return null;
    const parts = splitSegments(text.trim(), 2);
    if (!parts) return null;
    return parts[0] * 60 + parts[1];
}

/**
 * Format seconds per unit as M:SS.
 * @param {number} seconds
 * @returns {string}
 */
export function formatPace(seconds) {
    const total = Math.max(0, Math.round(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Parse a speed in km/h, accepting decimal point or comma.
 * @param {string} text
 * @returns {number|null}
 */
export function parseSpeedInput(text) {
    if (typeof text !== 'string') return null;
    const value = text.trim().replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
    const speed = Number(value);
    return speed > 0 ? speed : null;
}
