import { useState, type ReactElement } from 'react'
import type { FontCheck } from '@shared/fonts'
import { invoke } from '../../lib/ipc'
import { useFontChoices } from '../../lib/use-font-choices'
import { FontField } from './FontField'

type Role = 'heading' | 'body'

type Props = {
  /** The chat that makes the kit; `fonts:use` writes to its draft. */
  sessionId: string
  fonts: Partial<Record<Role, string>>
  /** Called after a font was set, so the page can reload the kit. */
  onChanged?: () => void
}

/**
 * The heading and body font fields of a kit being made (spec 057 AC-8). A choice goes through `fonts:use`: main
 * runs the usable gate and says why a font is refused. A kit saves itself when it is complete.
 */
export function KitFontFields({ sessionId, fonts, onChanged }: Props): ReactElement {
  const [issues, setIssues] = useState<Partial<Record<Role, FontCheck>>>({})
  const [version, setVersion] = useState(0)
  const { choices, refresh, isRefreshing } = useFontChoices(version)
  const done = (role: Role, check: FontCheck | undefined, ok: boolean): void => {
    setIssues((prev) => ({ ...prev, [role]: ok ? undefined : check }))
    if (ok) {
      setVersion((v) => v + 1)
      onChanged?.()
    }
  }
  const pick = (role: Role, family: string): void => {
    void invoke('fonts:use', { sessionId, role, family }).then((r) => done(role, r.check, r.ok))
  }
  const addFile = (role: Role): void => {
    void invoke('fonts:addFile', { sessionId, role }).then((r) => {
      if (r) done(role, r.check, r.ok)
    })
  }
  return (
    <>
      {(['heading', 'body'] as const).map((role) => (
        <FontField
          key={role}
          label={role === 'heading' ? 'Heading font' : 'Body font'}
          family={fonts[role]}
          check={undefined}
          issue={issues[role]}
          choices={choices}
          isRefreshing={isRefreshing}
          onPick={(family) => pick(role, family)}
          onAddFile={() => addFile(role)}
          onRefresh={() => void refresh()}
        />
      ))}
    </>
  )
}
