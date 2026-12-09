import { useToast } from '@astryxdesign/core/Toast'
import { fixPrompt } from './runs-view'
import { errorMessage } from './screen-state'
import { invoke } from './ipc'

/** The existing channels behind the Activity buttons: render:cancel, render:retry, chat:send. */
export function useRunActions(onOpenChat: (id: string) => void, reload: () => Promise<void>) {
  const showToast = useToast()
  const fail = (e: unknown) => showToast({ body: errorMessage(e), uniqueID: 'activity-error' })
  return {
    onOpen: (r: { generationId: string }) => onOpenChat(r.generationId),
    onCancel: (r: { generationId: string }) =>
      void invoke('render:cancel', { id: r.generationId }).catch(fail).then(reload),
    onRetry: (r: { generationId: string }) => {
      // The render runs to its end, so do not wait for it: refresh once it has started.
      void invoke('render:retry', { id: r.generationId }).catch(fail).then(reload)
      setTimeout(() => void reload(), 800)
    },
    onFix: (r: Parameters<typeof fixPrompt>[0]) => {
      // `chat:send` resolves when the turn ends: open the chat to watch it instead of waiting.
      void invoke('chat:send', {
        id: r.generationId,
        message: { kind: 'text', text: fixPrompt(r) },
      }).catch(fail)
      onOpenChat(r.generationId)
    },
  }
}
