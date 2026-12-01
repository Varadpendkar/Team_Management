---
name: brainstorm-ideas
description: >
  Use this skill whenever the user wants to brainstorm, ideate, or generate creative concepts for a website, portfolio, product page, or any digital experience — especially when they reference sites like animejs.com, Awwwards winners, immersive portfolios, creative agency sites, scroll-driven storytelling, 3D web experiences, or any visual-heavy interactive design. Trigger this skill when the user says things like "give me website ideas", "brainstorm concepts for my site", "help me come up with a creative direction", "I want something like Awwwards", "help me think of ideas for my portfolio", "what could I build for X website", or pastes a reference URL and asks for creative directions. Always use this skill when the user wants to go beyond static design into motion, animation, storytelling, or experiential web — even if they don't explicitly say "brainstorm".
---

# Brainstorm Ideas Skill
## Awwwards-Level Creative Concept Generation

This skill generates **high-quality, production-ready creative ideas** for websites — covering UI/UX direction, 3D & animation strategy, full website flow, user journey, and story-driven narrative. Every idea output should feel like it could win a Site of the Day on Awwwards.

---

## What This Skill Does

Given a website context (type, brand, product, portfolio, etc.) provided by the user, this skill outputs **3–5 fully developed creative concepts**, each covering:

1. **The Big Idea** — the core metaphor or world that drives the whole experience
2. **Story Arc & Narrative** — how the site tells a story from landing to conversion
3. **UI/UX Direction** — layout philosophy, typography, color, spacing, interaction paradigm
4. **3D & Animation Strategy** — what moves, how it moves, what libraries to use, what the scroll triggers
5. **User Flow** — the emotional journey the visitor goes through, beat by beat
6. **Signature Moments** — 2–3 "wow" interactions that make the site unforgettable
7. **Technical Approach** — recommended stack, animation engine, shaders, WebGL use

---

## How to Use This Skill

### Step 1 — Gather Context

Before generating ideas, Claude MUST understand the following. If the user hasn't provided them, ask in one grouped question:

```
To generate the best ideas, I need to know:
1. What is this website FOR? (portfolio, SaaS product, agency, brand, event, e-commerce, etc.)
2. Who is the TARGET AUDIENCE? (developers, designers, creatives, enterprise, consumers, etc.)
3. What FEELING should visitors leave with? (trust, excitement, wonder, calm, power, etc.)
4. Any REFERENCE SITES you love? (URLs, or describe vibes)
5. What is the PRIMARY ACTION you want visitors to take? (hire, sign up, buy, explore, contact)
```

If the user has already answered these (e.g., pasted a reference URL and described their site), skip directly to idea generation.

---

### Step 2 — Analyze References Deeply

When reference URLs or sites are provided, analyze them across these lenses before generating ideas:

**Interaction Paradigm**
- How does scroll behave? (smooth scroll, snap, parallax, horizontal, scroll-synced animation)
- What triggers transitions? (scroll position, cursor, time, user gesture)
- What is the navigation model? (hamburger, fixed nav, no nav, side nav, tab-based)

**Narrative Structure**
- Is there a story arc? (problem → solution, journey, transformation, world-building)
- Where does emotion peak? (hero? mid-scroll reveal? CTA moment?)
- Is there a character, guide, or protagonist the user follows?

**Visual Language**
- Typography role: is type decorative, structural, or kinetic?
- Color philosophy: monochrome + accent, duotone, full palette, dark/light system?
- Density: maximalist vs. editorial minimalism vs. brutalist grid?

**Animation Grammar**
- What is the animation "accent"? (spring physics, easing curves, glitch, morph, particle)
- Is animation additive (layered) or singular (one thing at a time)?
- Does animation serve UX or pure delight?

**Technical Ambition**
- WebGL / Three.js / R3F / Babylon.js for 3D?
- Anime.js / GSAP / Framer Motion for DOM animation?
- Scroll-synced (ScrollObserver, Lenis, Locomotive Scroll)?
- Shader-driven visuals (custom GLSL, post-processing)?

---

### Step 3 — Generate Ideas

Output **3–5 creative concepts**. Each concept follows this structure:

---

```markdown
## Concept [N]: [BOLD TITLE IN CAPS]
*[One-line tagline that captures the essence]*

### 🎯 The Big Idea
[2–3 sentences. The core metaphor or world. Why this concept is unique and fits the brief.
Think: what is the THEME that unifies everything from the first pixel to the last CTA?]

### 📖 Story Arc & Narrative
[The website as a story. Break it into acts:]
- **Act 1 — Entry/Hook:** [What happens in the first 3 seconds. What emotion is triggered.]
- **Act 2 — Exploration:** [How the user moves through content. What they discover.]
- **Act 3 — Climax:** [The moment of peak engagement — the biggest visual or interactive beat.]
- **Act 4 — Resolution/CTA:** [How the story lands. What action feels natural here.]

### 🎨 UI/UX Direction
- **Layout Philosophy:** [e.g., full-bleed sections, editorial grid, canvas-based, infinite scroll]
- **Typography:** [Type role, font pairings, kinetic text use, hierarchy approach]
- **Color System:** [Palette concept, mood, light/dark treatment]
- **Interaction Paradigm:** [Cursor behavior, hover states, scroll behavior, transitions]
- **Micro-interactions:** [Specific small delights — button states, loading, form behaviors]

### 🌐 3D & Animation Strategy
- **Primary Animation Language:** [e.g., spring-physics, stagger reveals, scroll-sync, morphing]
- **3D Elements:** [What exists in 3D space, how it behaves, camera behavior]
- **Scroll Choreography:** [What animates at what scroll depth, how scenes transition]
- **Signature Shader/Effect:** [Any custom visual effect that makes this site feel otherworldly]
- **Tools Recommended:** [Three.js / R3F / GSAP / Anime.js / Lenis / Framer Motion / etc.]

### 🚶 User Flow & Emotional Journey
[A beat-by-beat emotional map of the visit:]
1. [Beat 1 — what the user sees, feels, does]
2. [Beat 2]
3. [Beat 3]
4. [Beat 4]
5. [Beat 5 — the CTA moment]

### ✨ Signature Moments (The "Wow" Interactions)
1. **[Moment name]:** [Specific description of the interaction and why it's memorable]
2. **[Moment name]:** [Specific description]
3. **[Moment name]:** [Specific description]

### 🛠 Technical Approach
- **Framework:** [Next.js / Nuxt / Astro / Vanilla / etc.]
- **3D Engine:** [Three.js / R3F / Babylon / None]
- **Animation Library:** [GSAP / Anime.js / Framer Motion / custom]
- **Scroll:** [Lenis / Locomotive / ScrollObserver / native]
- **Special Tech:** [WebGL shaders, particle systems, physics, SVG morphing, etc.]
- **Complexity Level:** [Low / Medium / High / Expert]
- **Estimated Dev Scope:** [e.g., "4–6 weeks for a 2-person team"]
```

---

### Step 4 — Add a "Synthesis Layer"

After all concepts, add a short section that cross-cuts:

```markdown
## 🔀 Mix & Match Suggestions
[Identify the strongest elements across concepts and suggest hybrid combinations.
e.g., "Take the scroll choreography from Concept 1, the color system from Concept 3,
and the signature entrance animation from Concept 5 for a unique hybrid direction."]

## 🏆 Which Concept Would Win on Awwwards and Why
[Pick one and explain the specific Awwwards scoring criteria it best satisfies:
Design (4pts), Usability (2pts), Creativity (2pts), Content (2pts), Developer score.]

## ⚠️ Common Pitfalls to Avoid
[2–3 specific warnings relevant to this brief — e.g., "Don't let 3D slow down LCP",
"Story-driven sites fail when the narrative is vague — make the metaphor specific."]
```

---

## Quality Standards for Every Idea

Every concept generated by this skill must pass these internal checks before output:

**✅ Specificity Check**
- Every idea must be *specific*, not generic. "Use scroll animations" is NOT enough. "At 60% scroll depth, the product explodes into its component parts in Three.js with a spring-physics reassembly on hover" IS specific.

**✅ Coherence Check**
- The Big Idea, UI direction, animation strategy, and user flow must all feel unified. If the Big Idea is "ocean voyage" but the color palette is neon red — that's incoherent.

**✅ Feasibility Check**
- Every concept must be buildable. Flag if a concept is Expert-level complexity and why.

**✅ Awwwards Viability Check**
- At least ONE concept should be "Site of the Day" material. Ask: would a jury member at Awwwards be wowed by the creativity AND the execution of this concept?

**✅ Story Driven Check**
- Every site must have a narrative arc. Even a SaaS product page can tell a story: the user's world before → the transformation → the world after. If the story arc is missing, the concept is incomplete.

---

## Lens Framework (Use These as Thinking Prompts)

When generating concepts, Claude should rotate through these creative lenses to avoid repetition:

| Lens | Question to Ask |
|------|----------------|
| **World-Building** | What if the entire website IS a place you visit? |
| **Character-Led** | Who is the guide/protagonist the user follows through the site? |
| **Material / Texture** | What physical material does this brand feel like? How do we simulate it? |
| **Time-Based** | What if scroll = time? Or the site responds to time of day / season? |
| **Inversión** | What if we flip the expected structure? (e.g., start at the bottom, work upward) |
| **Kinetic Type** | What if typography IS the primary animation? |
| **Spatial / 3D First** | What if the entire site lives in a 3D camera space? |
| **Data as Art** | What if real data drives the visual output? |
| **Sound + Motion** | What if audio is a first-class citizen? |
| **Minimalism Pushed to Extremes** | What if ONE element done perfectly was the whole site? |

---

## Reference Knowledge Base

### Sites to Know (Internal Reference)

These represent the current gold standard Claude should be aware of when generating ideas:

**Storytelling / Narrative Masters**
- Messenger (abeto) — WebGL planet, SOTY 2025. Interaction as play, world as a game.
- Persepolis Reimagined — WebGL historical journey. Developer SOTY 2022.
- Netflix Witcher: Welcome to the Continent — Webby Award UX winner. Map-driven lore exploration.

**Portfolio / Self-Promotion Masters**
- Bruno Simon Portfolio — Browser-based 3D drive-around world. SOTM Jan 2026.
- Rauno Freiberg Portfolio — Hero reveal, horizontal scroll, minimap navigation.
- Mat Voyce — Kinetic typography portfolio. GSAP SOTY nominee 2025.

**Agency Site Masters**
- Locomotive — Smooth scroll, parallax chained animations.
- Studio Freight / Analogue Agency — Developer Award SOTD.
- Uncommon Studio — SOTD + Developer Award + FWA.

**Technical Innovation Reference**
- Anime.js v4 site — Code-as-design, animated API demonstrations, dark theme with syntax highlighting as visual design element, scroll-synced code examples. Bundle size visualization as interactive graphic.

**Design Patterns That Win Awwwards**
- Scroll-synced 3D camera dolly
- Staggered text reveals on scroll (Anime.js stagger or GSAP SplitText)
- Spring-physics draggable elements
- SVG morphing transitions between sections
- Custom cursor that reacts to content zones
- Full-bleed video/WebGL hero with floating UI elements
- Horizontal scroll within a vertical scroll context
- Particle systems that respond to cursor
- Page transitions that feel like scene cuts in film

---

## Tone & Output Style

- **Be bold.** Generic ideas are worthless. Every concept should feel like someone spent a week thinking about it.
- **Be specific.** Name the animation type, the library, the exact scroll trigger, the exact color feel.
- **Be cinematic.** Describe the site the way a film director describes a scene — camera, light, movement, emotion.
- **Be buildable.** Beautiful ideas that can't be implemented are useless. Always ground ideas in real tech.
- **Never repeat patterns across concepts.** Each concept should feel completely different — different metaphor, different layout, different animation grammar.

---

## Example Trigger Phrases That Activate This Skill

- "Give me ideas for my portfolio site"
- "I want to build something like animejs.com"
- "Brainstorm concepts for a creative agency website"
- "What could I do for a SaaS landing page that would win on Awwwards?"
- "I want my site to be more immersive / story-driven / 3D"
- "Here's my reference — give me creative directions based on this"
- "What scroll animations could I use for my product page?"
- "How would you design a website for [brand/product]?"
- "I want something that feels like an experience, not just a website"
- [User pastes any URL + asks for ideas]
- "What's an interesting concept for a [type] website?"
