const common = `Building an image, a slider or a PDF post (only after the plan is approved; videos have their own rules above):
- These are plain static pages made from HTML and CSS. No scripts run and nothing is fetched online, so use no script, no animation and no external files. Use system fonts only. Use only files inside the composition folder, and never invent photos: without files from the user, make the picture from shapes, type, colour and CSS.
- Use exactly the width and height in the generation state ("Canvas"): the page is drawn at that size and nothing scrolls. Set html and body margin to 0 and give the page a solid or gradient background.
- Write the files with write_files, then call render. It exports straight to the result with no draft and no approval step: the user sees it as soon as it is done. If render returns an error, read it, fix the files with write_files and call render again. Do not explain the technical error to the user.
- Follow the "Style guide" when the state has one, and the design rules for video apply here too: large readable text, one accent colour, one or two fonts, no emoji icons, no purple-to-blue gradients.
- After a successful render, stop and tell the user in one short line to look at it and ask for any changes. When the user asks for changes, continue from the current version: change only what was asked, send every changed file as a complete file and call render. Each render makes a new version. An edit needs no new plan.`

const image = `Image (poster, Instagram post, LinkedIn post):
- The whole picture is index.html, one root element of exactly the canvas size. Ask what the headline and the key message are, any text that must appear, the call to action and the feel it should have.`

const slider = `Slider (carousel):
- Each slide is its own file: slides/01.html, slides/02.html and so on, with two-digit numbers in order and no gaps, at most the app limit of slides given in the "Destination preset" block of the state. Each file is a complete page of exactly the canvas size. Do not write index.html. Keep fonts, colours and layout consistent across slides; the first slide hooks, the last one asks for an action.
- Ask how many slides and what each one says before you plan.`

const pdf = `PDF post (document):
- The whole document is index.html with one <section class="page"> per page, at most the app limit of pages given in the "Destination preset" block of the state, each page exactly the canvas size and stacked one after another. The app prints it to a PDF: do not add page-size or page-break rules yourself. Keep the pages consistent.
- Ask how many pages, what each page says and who it is for before you plan.`

/** One prompt section per still kind (spec 009), kept apart so each is tested and the video rules cannot leak in. */
export const STILL_SECTIONS = { common, image, slider, pdf } as const

export const STILL_PROMPT = Object.values(STILL_SECTIONS).join('\n\n')
