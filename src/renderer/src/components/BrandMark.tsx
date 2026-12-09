import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

/** The Motionwright symbol (arches with an ember node), coloured by theme tokens. */
export function LogoSymbol({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="24 40 212 200"
      role="img"
      aria-label="Motionwright symbol"
    >
      <path
        fill="var(--color-icon-primary)"
        d="M32 182.93 V92.93 A52 52 0 0 1 122 57.43 A52 52 0 0 1 212 92.93 V182.93 A14 14 0 0 1 184 182.93 V92.93 A24 24 0 0 0 136 92.93 V182.93 A14 14 0 0 1 108 182.93 V92.93 A24 24 0 0 0 60 92.93 V182.93 A14 14 0 0 1 32 182.93 Z"
      />
      <circle cx="198" cy="182.93" r="26" fill="var(--color-icon-accent)" />
    </svg>
  )
}

/** Logo at the top of the side nav: symbol plus wordmark. */
export function BrandMark() {
  return (
    <Stack direction="horizontal" gap={2} vAlign="center" aria-label="Motionwright">
      <LogoSymbol />
      <Text weight="bold" size="lg">
        Motionwright
      </Text>
    </Stack>
  )
}
