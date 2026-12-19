/** App-wide constants that are not data (they never come from the database). */

/** The simulated playback window (one morning), in WIB. */
export const TIMELINE_START = '2026-12-10T08:00:00+07:00';
export const TIMELINE_END = '2026-12-10T10:00:00+07:00';
export const TIMELINE_START_MS = new Date(TIMELINE_START).getTime();
export const TIMELINE_END_MS = new Date(TIMELINE_END).getTime();
export const INITIAL_SEEK_MS = new Date('2026-12-10T08:30:00+07:00').getTime();

/** Map starting view: all of Jakarta. [longitude, latitude] */
export const MAP_CENTER: [number, number] = [106.835, -6.2];
export const MAP_ZOOM = 10.5;

/** Signed-in users are signed out after this long without mouse, keyboard or touch input. */
export const IDLE_LOGOUT_MS = 15 * 60 * 1000;
