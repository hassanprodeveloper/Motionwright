import { Switch } from '@astryxdesign/core/Switch'
import { switchView } from '../lib/research-view'

type Props = { app: boolean; generation: boolean; onChange: (enabled: boolean) => Promise<void> }

/** The chat header's web research switch. Turning on is blocked while the app switch is off. */
export function ResearchSwitch({ app, generation, onChange }: Props) {
  const view = switchView({ app, generation })
  return (
    <Switch
      label="Web research"
      size="sm"
      value={view.isOn}
      isDisabled={view.isDisabled}
      disabledMessage={view.hint}
      changeAction={onChange}
    />
  )
}
