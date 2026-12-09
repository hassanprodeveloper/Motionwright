import type { ActivityService } from '../../activity/service'
import type { IpcHandlers } from '../register'

export const activityHandlers = (
  activity: ActivityService,
): Pick<IpcHandlers, 'activity:list'> => ({
  'activity:list': () => activity.list(),
})
