import type { DraftView } from '@shared/brand-session'
import type { FontCheck } from '@shared/fonts'
import type { FontChoices } from '../lib/font-picker'
import { FontField } from './FontField'

type Role = 'heading' | 'body'

export type FontPanel = {
  choices: FontChoices
  isRefreshing: boolean
  /** The last refusal of each role. */
  issues: Partial<Record<Role, FontCheck>>
  onPick: (role: Role, family: string) => void
  onAddFile: (role: Role) => void
  onRefresh: () => void
}

type Props = { view: DraftView; fonts: FontPanel }

/** The heading and body font fields of the draft panel (spec 048, task 7). */
export function KitFontFields({ view, fonts }: Props) {
  return (
    <>
      {(['heading', 'body'] as const).map((role) => (
        <FontField
          key={role}
          label={role === 'heading' ? 'Heading font' : 'Body font'}
          family={view.draft.fonts[role]}
          check={view.fontChecks?.[role]}
          issue={fonts.issues[role]}
          choices={fonts.choices}
          isRefreshing={fonts.isRefreshing}
          onPick={(family) => fonts.onPick(role, family)}
          onAddFile={() => fonts.onAddFile(role)}
          onRefresh={fonts.onRefresh}
        />
      ))}
    </>
  )
}
