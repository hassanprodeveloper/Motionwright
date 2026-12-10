import type { Size } from '@shared/design-targets'

/** Ported from `src/main/still/pdf-prepare.ts`: one PDF page of exactly the canvas per `.page`. */
const PAGE_BOX = (c: Size): string =>
  `.page{box-sizing:border-box!important;display:block!important;width:${c.width}px!important;height:${c.height}px!important;overflow:hidden!important;margin:0!important}`

/** Put at the start of the head of the copy that is printed. */
export const printHead = (c: Size): string =>
  `<style>@page{size:${c.width}px ${c.height}px;margin:0}html,body{margin:0!important;padding:0!important}${PAGE_BOX(c)}.page{break-after:page;page-break-after:always}.page:last-of-type{break-after:auto;page-break-after:auto}</style>`

/** For the preview of page `index` (zero-based): the document moved up so that page fills the window. */
export const previewHead = (c: Size, index: number): string =>
  `<style>html,body{margin:0!important;padding:0!important;overflow:hidden!important}${PAGE_BOX(c)}body{position:relative!important;top:-${index * c.height}px!important}</style>`
