## Visual design

The visual design follows `docs/BRAND.md`.

All colors are centralized as theme tokens. Components and charts do not define separate mode-specific color overrides.

Light mode:

- Page background: `#F0F4F5`
- Cards and panels: white
- Ink: Midnight `#073B4C`
- Primary: Sea Green `#06D6A0`
- Secondary: Marigold `#FFC145`
- Tertiary: Coral `#F78C6B`
- Information: Cerulean `#118AB2`
- Alert: Raspberry `#EF476F`

Dark mode:

- Page background: `#04232E`
- Cards and panels: black
- Ink: Sea Mist `#CDD8DB`
- Brand accents use the same palette, with darkened tones for light surfaces and lightened tones for dark surfaces as needed for text and controls
- Information and alert colors remain distinguishable from surrounding surfaces

Theme selection is in the signed-in user's initials menu. The app supports light and dark themes and a system choice that follows the device's setting. Dark mode applies to every page and section, including charts, dialogs, confirmation messages, forms, tables, timelines, cards, and status indicators. Controls and surfaces do not rely on color alone to communicate state.

Headings and body use Instrument Sans. Accents use Instrument Serif. Numbers and identifiers use JetBrains Mono.

Panels use rounded surfaces and strong spacing without outer or edge-only borders. The interface avoids decorative gradients and never relies on color alone to communicate state.
