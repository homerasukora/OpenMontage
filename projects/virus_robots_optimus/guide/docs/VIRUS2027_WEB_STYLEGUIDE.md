# VIRUS2027 Web Design & Vibe-Coding Guide

**Version:** 1.0  
**Purpose:** Canonical visual and interaction specification for building the VIRUS2027 landing page with Claude or another coding agent.  
**Default language of the public website:** English.

---

## 1. Master Direction

Build VIRUS2027 as a **classified transmission from the near future**, not as a conventional crypto landing page.

The experience should feel like a visitor has discovered a credible, partially declassified archive connected to the year 2027. The surface is mysterious; deeper sections become increasingly factual and transparent. The visual language combines:

- archival intelligence dossiers;
- analog signal interference;
- restrained conspiracy imagery;
- editorial brutalism;
- modern on-chain product credibility.

The result must feel **premium, intelligent, sparse, cinematic, and slightly unsettling**, with a dry sense of play. It must never feel like horror, a cult, a casino, a generic cyberpunk dashboard, or a meme-coin template.

### Core tension

> Mystery on the surface. Verifiable product underneath.

### Primary narrative

> Something is coming. 2027.

Never reveal what is supposedly coming. The unresolved question is part of the brand.

---

## 2. Design Principles

1. **One dominant idea per screen.** Every viewport should have one headline, one focal visual, and one intended action.
2. **Darkness is structure, not decoration.** Use large near-black areas to create suspense and focus.
3. **Orange is a signal.** The accent color must guide attention; it must not flood every component.
4. **Mystery first, proof second.** The hero may be cryptic. Product sections must be direct, legible, and specific.
5. **Editorial, not dashboard-like.** Prefer strong typography, rules, full-width media, lists, and asymmetrical grids over collections of rounded cards.
6. **Artifacts imply a larger world.** Timecodes, coordinates, redactions, file numbers, scans, and incomplete diagrams should suggest unseen context.
7. **Restraint creates credibility.** Use fewer effects at higher quality. Do not animate everything.
8. **Every factual claim must be verifiable.** Never use invented metrics, unsupported security claims, price projections, or implied returns.

---

## 3. Visual Keywords

Use these terms consistently in prompts and implementation notes:

`classified archive` · `found evidence` · `analog transmission` · `declassified dossier` · `editorial brutalism` · `signal interference` · `warm monochrome` · `condensed typography` · `redaction` · `grain` · `2027 date anchor` · `controlled orange flare` · `credible conspiracy fiction`

Avoid these terms and aesthetics:

`neon cyberpunk` · `metaverse` · `glossy crypto coin` · `purple gradient` · `glassmorphism` · `futuristic dashboard` · `hacker terminal cliché` · `horror` · `biohazard` · `apocalypse` · `casino` · `Web3 stock template`

---

## 4. Color System

### Canonical palette

```css
:root {
  --v27-bg: #090806;
  --v27-bg-elevated: #11100e;
  --v27-surface: #171512;
  --v27-surface-hover: #1d1a17;

  --v27-text: #e8e3db;
  --v27-text-soft: #b8b2aa;
  --v27-text-muted: #77726b;

  --v27-signal: #ff531f;
  --v27-signal-hover: #ff6a3c;
  --v27-signal-deep: #bd3512;

  --v27-line: rgba(232, 227, 219, 0.14);
  --v27-line-strong: rgba(232, 227, 219, 0.28);
  --v27-signal-line: rgba(255, 83, 31, 0.62);

  --v27-shadow: rgba(0, 0, 0, 0.55);
  --v27-selection: rgba(255, 83, 31, 0.28);
}
```

### Usage ratio

- Near-black and charcoal: **80–88%**
- Warm gray/off-white: **8–15%**
- Signal orange `#FF531F`: **3–7%**

Orange may occupy a larger area only for a deliberate interruption, such as one full-width transmission panel or a temporary loading state. Do not use more than one large orange field in a normal page sequence.

### Prohibited color behavior

- No blue, cyan, purple, magenta, or rainbow neon.
- No generic black-to-purple crypto gradients.
- No glossy multicolor token surfaces.
- Do not use pure white `#FFFFFF` for large areas; use warm off-white.

---

## 5. Typography

### Recommended type stack

```css
:root {
  --font-display: "Barlow Condensed", "Arial Narrow", sans-serif;
  --font-body: "Inter", "Helvetica Neue", Arial, sans-serif;
  --font-mono: "IBM Plex Mono", "SFMono-Regular", Consolas, monospace;
}
```

If these fonts are unavailable, choose close open-source substitutes. Preserve the roles: **condensed display**, **neutral body**, **technical mono**.

### Display headlines

- Typeface: Barlow Condensed, weight 700–800.
- Case: uppercase by default.
- Line height: `0.86–0.94`.
- Letter spacing: `-0.025em` to `0`.
- Maximum: two lines in hero layouts.
- Color: warm off-white; use orange on one word, number, or punctuation mark only.

```css
.display-xl {
  font-family: var(--font-display);
  font-size: clamp(4.5rem, 11vw, 10.5rem);
  font-weight: 800;
  line-height: 0.88;
  letter-spacing: -0.025em;
  text-transform: uppercase;
}

.display-lg {
  font-family: var(--font-display);
  font-size: clamp(3.25rem, 7vw, 7rem);
  font-weight: 750;
  line-height: 0.92;
  text-transform: uppercase;
}
```

### Body copy

- Size: `16–19px` desktop, never below `16px` for meaningful copy.
- Line height: `1.5–1.65`.
- Maximum line length: `62–72ch`.
- Keep paragraphs short. Prefer one clear idea per paragraph.

### Technical labels

- Typeface: IBM Plex Mono.
- Size: `10–13px`.
- Case: uppercase.
- Letter spacing: `0.12–0.22em`.
- Use for file numbers, coordinates, states, timestamps, counters, and section markers.
- Technical labels are atmosphere; they must not carry essential information alone.

### Punctuation language

Use slashes, periods, question marks, and indexed notation:

`///` · `01 / 07` · `TRANSMISSION 01` · `FILE 2027` · `ACCESS: PARTIAL` · `SIGNAL DETECTED`

Do not fill the page with pseudo-code or meaningless strings.

---

## 6. Grid, Spacing, and Geometry

### Desktop grid

- 12 columns.
- Maximum content width: `1440px`.
- Horizontal page padding: `clamp(24px, 5vw, 88px)`.
- Standard section padding: `clamp(88px, 12vw, 180px)` vertically.
- Use asymmetry inside a disciplined grid: common splits are `7/5`, `5/7`, and `8/4`.

### Mobile grid

- 4 columns.
- Horizontal padding: `20px` minimum.
- Section padding: `72–104px` vertically.
- Stack content logically; do not preserve desktop asymmetry at the cost of readability.

### Spacing scale

```css
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
  --space-9: 96px;
  --space-10: 144px;
}
```

### Corners and borders

- Primary radius: `0px`.
- Secondary radius: `2px`.
- Maximum radius for utility surfaces: `8px`.
- Avoid pills unless the element is a compact status indicator.
- Borders: one-pixel warm-gray lines at low opacity.
- Dividers should often span wider than their content to feel editorial.

---

## 7. Texture and Background Treatment

Every main dark surface should have subtle material depth.

### Required layers

1. Near-black base color.
2. Fine monochrome grain at `3–7%` opacity.
3. Very faint vignette or radial light field.
4. Sparse scanlines, map lines, crop marks, or data artifacts.
5. Optional orange flare around one focal element.

### Grain implementation

Use a small seamless noise texture or an inline SVG `feTurbulence` overlay. The overlay must be fixed, non-interactive, and visually quiet.

```css
.v27-grain::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.055;
  mix-blend-mode: soft-light;
  background-image: url("/assets/noise-monochrome.png");
  background-repeat: repeat;
  background-size: 220px 220px;
}
```

Do not allow texture to reduce copy contrast or make body text shimmer.

---

## 8. Logo System

The primary mark is the supplied angular **V** emblem.

### Rules

- Always use the supplied asset. Do not redraw, reinterpret, bevel, or turn it into a generic crypto symbol.
- Maintain clear space equal to at least half the emblem height.
- Preferred dark-layout version: signal orange mark on near-black.
- Preferred high-impact version: warm off-white mark on signal orange.
- The social avatar uses a full-bleed orange square with a centered warm off-white/gray V mark and grain.
- Do not place the mark inside a glossy 3D coin unless the content specifically calls for a cultural or editorial visual metaphor.
- Never add glow, chrome, gradients, drop shadows, wings, rings, or blockchain nodes to the logo.

---

## 9. Image Art Direction

### Core treatment

- Monochrome or warm grayscale.
- Strong but not crushed contrast.
- Film grain, photocopy texture, halftone, dust, scratches, and scan interference.
- One isolated signal-orange object or annotation.
- Crops may feel archival, surveillance-like, or partially damaged.
- Images should have visual silence around the focal subject.

### Approved subjects

- UFO/disclosure imagery.
- Lunar and astronomical diagrams.
- Simulation theory, mathematical patterns, radar, maps, coordinates.
- Anonymous redacted officials or institutional silhouettes.
- Classified folders, burned edges, stamps, censored lines, film stills.
- Public-domain art remixed with dry humor and analysis motifs.
- Cultural prediction references handled as questions, not claims.

### Do not use

- Biohazard signs, medical imagery, viruses, masks, syringes, pandemics.
- Real tragedies, victims, war imagery, or explicit disasters.
- Recognizable politicians or business figures portrayed as factual conspirators.
- Religious iconography presented seriously.
- Gore, horror faces, cult robes, demons, or apocalyptic destruction.
- Stock images of people staring at charts.
- Generic gold coins, spinning tokens, rockets, moons, lamborghinis, or price candles.

### Suggested CSS image treatment

```css
.archive-image {
  filter: grayscale(1) sepia(0.08) contrast(1.16) brightness(0.78);
}

.archive-image-frame {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--v27-line);
  background: var(--v27-bg-elevated);
}
```

---

## 10. UI Component Language

Keep the component system flat and editorial. Components should feel like sections of one document, not a dashboard assembled from cards.

### 10.1 Navigation

- Transparent or near-black.
- Logo left; two to five links maximum; one action right.
- Technical mono labels, uppercase, compact.
- On scroll, add a thin bottom rule and mild background opacity.
- No oversized rounded header container.

### 10.2 Primary action

Use for actions such as `EXPLORE THE TOKEN`, `VERIFY ON-CHAIN`, or `ENTER THE SIGNAL`.

```css
.button-primary {
  min-height: 48px;
  padding: 0 22px;
  border: 1px solid var(--v27-signal);
  border-radius: 0;
  background: var(--v27-signal);
  color: var(--v27-bg);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
```

Secondary actions should be transparent with a warm-gray border and an orange line/arrow on hover.

### 10.3 Dossier header

Use a small orange section label, a large condensed heading, an index number, and a thin horizontal divider. Do not place all of these inside a rounded card.

### 10.4 Fact rows

Use full-width rows separated by thin rules. Left side: short label. Right side: concise value or explanation. Align numbers precisely. Use cards only when facts need to be grouped into two or three distinct categories.

### 10.5 Metric or counter

- Large condensed number.
- Mono timestamp or block reference beneath it.
- Orange used on the changing digit, cursor, or live indicator.
- If a value is dynamic, label the update time and data source.
- Never present a dynamic number as live unless it is actually connected to data.

### 10.6 Redacted media block

Use an image with one or two black redaction bars, a small file label, and optional orange corner brackets. Redactions must be sparse and compositionally meaningful.

### 10.7 Contract block

- High legibility, mono type, copy action, chain label, and external verification link.
- Never truncate the contract address without offering the full value.
- Use explicit feedback after copy: `ADDRESS COPIED`.

### 10.8 Transmission ticker

May repeat a short phrase such as `VIRUS2027 · GLOBAL CHANGE · FILE 2027` at low speed. Use only once on the page. It must stop when reduced motion is enabled.

---

## 11. Recommended Landing-Page Sequence

This sequence preserves the intended 80/20 balance: mystery attracts attention, while product proof earns trust.

### 01 — Hero: The Signal

- Full viewport.
- Headline: `SOMETHING IS COMING.`
- `2027` is the dominant graphic anchor.
- One cinematic archival collage or atmospheric scene.
- One primary action and one subtle scroll cue.
- Do not lead with Pulse, staking, presale, or tokenomics.

### 02 — The Question

- Hook such as `WHAT'S THE POINT?`
- Short explanation of VIRUS2027 as a token connected to prediction-market infrastructure.
- Cultural/editorial visual with one orange focal object.

### 03 — Product Layer

- Transition from cryptic to direct.
- Explain the relationship to Pulse prediction-market infrastructure in plain language.
- Use one simple diagram only if it materially clarifies the relationship.

### 04 — Token Parameters

- BNB Smart Chain.
- BEP-20.
- PancakeSwap V2.
- Fixed supply of 1,000,000,000.
- No mint.
- Public verified contract.
- Present as calm fact rows, not sales copy.

### 05 — Supply Mechanics

- Explain buyback and burn.
- If a burn number is shown, retrieve it from a verified source and display a timestamp.
- Use a restrained counter or supply-line visualization; do not imply a guaranteed price outcome.

### 06 — Distribution and Vesting

- Show community allocation and team vesting clearly.
- Use exact percentages and neutral labels.
- Avoid decorative pie charts when a clean list or bar is easier to read.

### 07 — Verification

- Full contract address.
- Copy action.
- BscScan link.
- Security facts only when they can be verified.
- Tone: `DO NOT TRUST. VERIFY.`

### 08 — The Rabbit Hole

- Reveal `POWERED BY PULSE` only after the visitor understands the token.
- Link to deeper product documentation, platform information, and official channels.

### 09 — Final Transmission

- Short unresolved line.
- One action: follow, explore, or verify.
- End with the year `2027`, not with price language.

### 10 — Legal Footer

- Make risk and entertainment language readable.
- No tiny low-contrast disclaimer text.
- Do not describe the content as a promise, forecast, or investment recommendation.

---

## 12. Motion and Interaction

Motion must feel like a signal being acquired, not like a gaming interface.

### Timing tokens

```css
:root {
  --motion-fast: 160ms;
  --motion-base: 320ms;
  --motion-slow: 720ms;
  --ease-signal: cubic-bezier(0.22, 1, 0.36, 1);
}
```

### Approved motion

- Slow reveal of headings through a vertical mask.
- One short glitch burst when a major section first appears.
- Subtle parallax between an archival image and technical overlays.
- Orange line drawing from left to right.
- Counter digits changing with a restrained mechanical transition.
- Rare scanline passing over a visual.
- Hover state that shifts a rule, arrow, or index number by `2–6px`.

### Motion limits

- No continuous heavy glitching.
- No random screen shake.
- No scroll-jacking.
- No long preloader that blocks content.
- No animated background that competes with reading.
- Respect `prefers-reduced-motion`; disable parallax, tickers, scan sweeps, and glitch effects.

---

## 13. Tone of Voice for Interface Copy

### Mystery layer

- Ask rather than declare.
- Use short fragments.
- Leave one unanswered question.
- Sound intelligent and controlled, not mystical for its own sake.

Examples:

- `WAS 2027 EVER JUST A DATE?`
- `YOU FOUND THE SIGNAL.`
- `WHAT'S THE POINT?`
- `THE REST REMAINS CLASSIFIED.`
- `COINCIDENCE?`
- `FOLLOW THE SIGNAL.`

### Product layer

- Use complete, direct sentences.
- Explain mechanisms before benefits.
- Prefer exact numbers, sources, and links.
- Separate current facts from scenarios.
- Do not mix mysterious language into contract or security explanations.

### Forbidden copy

- `Buy now before it is too late.`
- `Guaranteed.`
- `100x` or any return multiple.
- Price predictions disguised as prophecy.
- Claims that a world event will definitely happen in 2027.
- Fear-based apocalypse language.

---

## 14. Responsive Behavior

### Desktop

- Preserve large type and strong asymmetry.
- Use one major visual per section.
- Allow substantial negative space.
- Keep factual sections within readable widths rather than stretching copy across the screen.

### Tablet

- Reduce overlap between image and text.
- Convert complex split sections to `6/6` or stacked layouts.
- Keep decorative labels, but remove nonessential ones.

### Mobile

- Prioritize the headline, focal object, and action.
- Crop visuals deliberately; never shrink an entire desktop collage into illegibility.
- Use `clamp()` for display type and test at 320px width.
- Full-width buttons are acceptable when the label remains short.
- Technical text must remain at least `10px`, while meaningful copy stays at least `16px`.
- Disable hover-only disclosures; all essential content must be available by tap or directly visible.

---

## 15. Accessibility and Performance

- Meet WCAG AA contrast for all meaningful copy and controls.
- Do not use orange alone to communicate state.
- Provide visible keyboard focus using an orange outline plus spacing.
- Use semantic headings in logical order.
- Add useful alt text to editorial images; mark purely decorative texture as empty alt.
- Keep grain and scanline overlays out of the accessibility tree.
- Provide pause/stop behavior for moving content where required.
- Honor reduced motion.
- Serve responsive AVIF/WebP images with explicit dimensions.
- Lazy-load below-the-fold media, but preload the hero visual responsibly.
- Avoid video backgrounds on mobile unless compressed, optional, muted, and nonessential.
- Target a fast first meaningful paint; mystery must not become latency.

---

## 16. Implementation Guidance

### Preferred architecture

- Semantic HTML sections.
- CSS variables as the source of truth for tokens.
- Reusable components for headings, fact rows, media frames, counters, buttons, and contract verification.
- Minimal animation library footprint. CSS transitions are sufficient for most interactions.
- Use GSAP or Framer Motion only for specific high-value sequences, not every element.

### Suggested component names

```text
SiteHeader
SignalHero
DossierHeading
ArchiveMedia
QuestionSection
ProductLayer
FactRows
SupplyCounter
DistributionSection
ContractVerifier
TransmissionTicker
FinalTransmission
LegalFooter
```

### Asset naming

```text
logo-v27-signal.svg
logo-v27-paper.svg
noise-monochrome.png
hero-signal-2027.webp
archive-ufo-01.webp
archive-art-01.webp
redaction-texture.svg
scanline-overlay.svg
```

Do not generate placeholder gradients or generic stock photos when a final asset is missing. Use a clearly labeled neutral placeholder and preserve the intended frame.

---

## 17. Non-Negotiable Do / Don't Checklist

### Do

- Use near-black, warm gray, off-white, and `#FF531F`.
- Make 2027 a recurring graphic anchor.
- Use condensed uppercase headlines.
- Use grain, redaction, timecodes, and scan artifacts sparingly.
- Give every section generous negative space.
- Shift from mystery to factual clarity as the user scrolls.
- Make contract and token parameters easy to verify.
- Keep cultural remixes intelligent and dryly humorous.
- Test every screen in grayscale and at mobile width.

### Don't

- Do not build a glossy neon crypto website.
- Do not create a grid of rounded glass cards.
- Do not use blue/purple gradients.
- Do not overload the page with fake code or random numbers.
- Do not use constant glitch effects.
- Do not make medical, pandemic, or biohazard references.
- Do not present real public figures as factual conspirators.
- Do not promise price growth or financial returns.
- Do not hide important product facts behind lore.
- Do not allow visual effects to reduce legibility.

---

## 18. Copy-Paste Master Prompt for Claude

Use the following block at the beginning of a landing-page build request:

```text
Create a premium, responsive VIRUS2027 landing page using the attached VIRUS2027 Web Design & Vibe-Coding Guide as the canonical visual specification.

The page must feel like a credible classified transmission from the near future: deep near-black surfaces, warm off-white condensed typography, fine analog grain, sparse signal-orange #FF531F accents, redacted archival imagery, technical numbering, and generous negative space. Use editorial brutalism, not a crypto dashboard. Keep the layout flat, cinematic, asymmetrical, and highly legible. Avoid glassmorphism, blue/purple neon, glossy 3D coins, rounded card grids, constant glitching, and generic Web3 imagery.

The narrative must evolve from mystery to proof. The hero introduces the unresolved 2027 signal without explaining it. Subsequent sections progressively reveal the prediction-market infrastructure, token parameters, supply mechanics, distribution, vesting, and on-chain verification. Mystery copy should be short and question-led. Product copy should be direct, factual, and verifiable. Never include price promises, return projections, urgency-to-buy language, medical/biohazard imagery, or factual conspiracy claims about real people.

Implement the exact color, typography, spacing, component, motion, responsive, accessibility, and performance rules defined in the guide. Use semantic HTML, reusable components, CSS variables, restrained motion, and prefers-reduced-motion support. Do not invent data. Clearly mark any missing live value or asset as a placeholder.
```

---

## 19. Final Quality Gate

Before presenting the landing page, verify all of the following:

- The site is immediately recognizable as the same brand as the black/orange VIRUS2027 profile header and orange avatar.
- The hero has one dominant focal point and no product-detail clutter.
- Orange occupies less than roughly 7% of a normal viewport.
- Headings use the condensed display role; data labels use mono; body text is neutral and readable.
- No section looks like a generic SaaS or crypto dashboard.
- Image treatment is monochrome, grainy, archival, and consistent.
- Product facts become clearer as the visitor moves deeper.
- Every number and security claim has a source or is explicitly marked as a placeholder.
- There are no price promises, return multiples, false urgency, or guaranteed-outcome language.
- Mobile crops and line breaks have been reviewed manually.
- Keyboard focus, contrast, alt text, and reduced-motion behavior work correctly.
- The final screen leaves one question unanswered.

