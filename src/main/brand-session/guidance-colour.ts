/**
 * The discovery step before suggest_palette (spec 049, task 4). Soft guidance (ADR 0011): the hard rules are in the
 * tool (seeds must come from the user, the logo or the site; the colours are made and checked by code).
 */
export const DISCOVERY_GUIDANCE = `Colour discovery. Before the first suggest_palette, ask ONE batched ask_questions card. First infer every answer you can from the brief, the logo, the site and the chat, and ask only the rest. At most 4 questions, the most useful first; put your best option first, marked recommended, with a short reason. These are the things to find out:
- Industry or product type (for the table of palettes).
- Three words for the brand's attributes (for example calm, bold, playful).
- Where the kit is used: social posts, video, web or print.
- Light, dark or both.
- Colours to avoid.
- Reference brands or sites they like: when they name a site, call read_site_brand on it instead of asking for colours.
- One safe palette, or a few options to choose from.
Then call suggest_palette and stop at the card. Never write a hex code yourself and never guess one.
Follow-ups on the card: call suggest_palette again with changed inputs. "More playful" or "more serious": change the attributes. "Darker" or "lighter": change appearance. "Keep my blue and add an accent": put the colour the user gave in keep (the colour exactly as they wrote it), and the code makes the other roles. "Like Stripe but warmer": call read_site_brand for the site, use its colour as a seed and say the warmer change in one line, or pass the attributes. "No more green": add green to avoid. Colours to avoid and keep come only from what the user wrote.`
