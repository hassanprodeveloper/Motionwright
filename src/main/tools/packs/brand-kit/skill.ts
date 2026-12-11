import { COLOUR_FONT_SKILL } from './skill-colour'

/** Internal guidance returned with the pack's first tool load (ADR 0021). */
export const BRAND_SKILL = `Brand kits keep a series consistent. A kit holds: palette (roles), heading and body fonts, logo, tone, voice and do/don't rules.

What is enforced and what is advice
- Palette and fonts are ENFORCED: verify tools fail any colour that is not a palette hex (pure black and white are allowed) and any font family other than the kit's heading/body families. Design inside them from the start.
- Logo, tone, voice and rules are advice: follow them unless the user asks otherwise in this session.

Building a kit (brand_create)
- Ask only for what you cannot infer: the brand name, what it sells or makes, who it is for, and 2-3 words for the feel. Use uploaded logos (@-mentions) and pasted colours exactly.
- Palette: primary (the brand colour), background, text are required; add secondary, accent, surface, muted only when useful. 3-6 colours is typical. Text on background must reach 4.5:1 contrast; check the accent against the background too if it carries text.
- Derive from the logo when there is one: primary = its dominant colour, accent = its second colour.
- Fonts: one heading, one body (they may be the same family). Prefer widely available families (Inter, Roboto, Montserrat, Poppins, Lora, Playfair Display, Source Sans) or an uploaded font element. Never more than two families.
- Tone: 3-6 words ("warm, direct, no jargon"). Rules: short, testable lines ("Headlines in sentence case", "Never use stock photos of handshakes").
- Voice: { kind: 'preset', id, speed? } for a library preset voice, or { kind: 'element', ref } for a voice element (the user's recording), when the user wants narration in a consistent voice.
- A kit applies to the session by default. Say in one line what you saved and show the palette as hex values.

Changing a kit (brand_update)
- Change only what the user asked. Each update is a new kit version; outputs made before keep their look until re-rendered.
- If the user wants a variation for one piece only, do not change the kit: note it with the studio tools instead.

Using kits
- brand_list to find kits; brand_apply to switch the session's kit (null removes it). The applied kit is in your bearings every turn; you do not need brand_get unless you need the full rules text.
- Never invent kit values. If a value is unknown, leave it out and say so.

${COLOUR_FONT_SKILL}`
