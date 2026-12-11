import { SYSTEM_TOOLS } from './specs-system'
import { WORK_TOOLS } from './specs-work'

/** Every app tool, its actions and their tiers (spec 056 AC-2). */
export const APP_TOOLS = [...WORK_TOOLS, ...SYSTEM_TOOLS]
