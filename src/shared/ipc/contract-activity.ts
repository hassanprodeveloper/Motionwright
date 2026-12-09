import { z } from 'zod'
import { ActivityRun } from '../activity'

/** Renders and agent turns across all generations, derived from saved chats (spec 037). */
export const activityContract = {
  'activity:list': { input: z.void(), output: z.array(ActivityRun) },
} as const
