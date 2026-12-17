/** What the locked website's screens read in place of app-catalog: no later steps, no fees. */
import preview from './preview-catalog.generated.json';
import type { Procedure } from './types';

export const catalog = preview as unknown as Procedure[];
export const findProcedure = (id: string): Procedure | null => catalog.find(procedure => procedure.id === id) ?? null;
export const STEPS_LOCKED: boolean = true;
