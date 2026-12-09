export type CopyResult = { text: string; copied: boolean }

/** One line under the button after copying. Plain words, no jargon. */
export function diagnosticsMessage(result: CopyResult | undefined): string {
  if (!result) {
    return 'Copies versions, system facts, tool health and recent errors. It leaves out your files, titles, prompts and chats.'
  }
  return result.copied
    ? 'Copied. Read it below before you paste it into a bug report.'
    : 'The clipboard did not accept it. Select the text below and copy it yourself.'
}
