import type { Canvas } from '@shared/canvas'

const PAGE_BOX = (c: Canvas): string =>
  `.page{box-sizing:border-box!important;display:block!important;width:${c.width}px!important;height:${c.height}px!important;overflow:hidden!important;margin:0!important}`

/** Put at the start of the head of the temporary copy that is printed: one PDF page of exactly the canvas per `.page`. */
export const printHead = (c: Canvas): string =>
  `<style>@page{size:${c.width}px ${c.height}px;margin:0}html,body{margin:0!important;padding:0!important}${PAGE_BOX(c)}.page{break-after:page;page-break-after:always}.page:last-of-type{break-after:auto;page-break-after:auto}</style>`

/** For the preview of page `index` (zero-based): the document moved up so that page fills the window. */
export const previewHead = (c: Canvas, index: number): string =>
  `<style>html,body{margin:0!important;padding:0!important;overflow:hidden!important}${PAGE_BOX(c)}body{position:relative!important;top:-${index * c.height}px!important}</style>`
