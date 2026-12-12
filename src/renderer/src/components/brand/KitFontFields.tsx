import { useState, type ReactElement } from 'react'
import type { FontCheck } from '@shared/fonts'
import { invoke } from '../../lib/ipc'
import { useFontChoices } from '../../lib/use-font-choices'
import { FontField } from './FontField'

type Role = 'heading' | 'body'
type Used = { ok: boolean; message: string; check?: FontCheck | undefined }

/** A refusal without a font check (kit gone, bad file, IPC error) still shows its message inline. */
const refusal = (family: string, r: { message: string }): FontCheck => ({
  family,
  state: 'unusable',
  message: r.message,
})

/** Where a choice goes: a draft through its chat (`fonts:use`), or a saved kit (`brand:setKitFont`). */
type Target = { sessionId: string; kitId?: undefined } | { kitId: string; sessionId?: undefined }

type Props = Target & {
  fonts: Partial<Record<Role, string>>
  /** Called after a font was set, so the page can reload the kit. */
  onChanged?: () => void
}

/**
 * The heading and body font fields of a kit (spec 057 AC-8). A draft's choice goes through `fonts:use`, a saved
 * kit's through `brand:setKitFont`: main runs the usable gate and says why a font is refused.
 */
export function KitFontFields(props: Props): ReactElement {
  const { fonts, onChanged } = props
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
  const finish = (role: Role, family: string, r: Used | null): void => {
    if (r) done(role, r.check ?? refusal(family, r), r.ok)
  }
  const pick = (role: Role, family: string): void => {
    const run =
      props.kitId !== undefined
        ? invoke('brand:setKitFont', { kitId: props.kitId, role, family })
        : invoke('fonts:use', { sessionId: props.sessionId, role, family })
    void run.then((r) => finish(role, family, r)).catch((e) => failed(role, family, e))
  }
  const addFile = (role: Role): void => {
    const run =
      props.kitId !== undefined
        ? invoke('brand:addKitFontFile', { kitId: props.kitId, role })
        : invoke('fonts:addFile', { sessionId: props.sessionId, role })
    void run.then((r) => finish(role, '', r)).catch((e) => failed(role, '', e))
  }
  const failed = (role: Role, family: string, e: unknown): void =>
    done(role, refusal(family, { message: e instanceof Error ? e.message : String(e) }), false)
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
