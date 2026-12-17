/**
 * The catalog the app's screens read. When the website's lock is on, the build swaps this file for
 * app-catalog.preview (see next.config.ts). Server code reads ./catalog, which is always whole.
 */
export { catalog, findProcedure } from './catalog';
export const STEPS_LOCKED: boolean = false;
