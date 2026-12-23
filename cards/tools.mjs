// The skills and the tools as rows of pills. A glint crosses the card and lights the edge of each pill it passes.

import { PILL_DEFS, pill, pillWidth } from './lib/pill.mjs'
import { text } from './lib/type.mjs'
import { LIGHT, panel, round, TEXT } from './lib/theme.mjs'

const GROUPS = {
  Skills: [
    ['UI/UX'],
    ['Animation'],
    ['3D motion design'],
    ['Immersive media'],
    ['Design systems'],
    ['State machines'],
    ['Interaction design'],
    ['Product design'],
    ['Micro-interactions'],
    ['Prototyping'],
    ['Design engineering'],
    ['User research'],
    ['Information architecture'],
    ['Front-end engineering'],
    ['Design tokens'],
    ['Design ops'],
    ['Figma plugins'],
    ['Accessibility'],
    ['Cross-platform design'],
    ['TV interfaces'],
    ['Type design'],
    ['Icon design'],
    ['Illustration'],
    ['Brand identity'],
    ['Art direction'],
    ['Character animation'],
    ['Storyboarding'],
    ['Sound design'],
    ['Brand films'],
    ['Video editing'],
    ['Visual effects'],
    ['Shaders'],
    ['Creative coding'],
    ['Physics simulation'],
    ['Scroll storytelling'],
    ['Real-time 3D'],
    ['Data visualization'],
    ['Node editors'],
    ['Compilers'],
    ['AI agents'],
  ],
  Code: [
    ['TypeScript', 'typescript'],
    ['JavaScript', 'javascript'],
    ['GLSL', 'opengl'],
    ['Python', 'python'],
    ['Swift', 'swift'],
    ['Kotlin', 'kotlin'],
    ['HTML', 'html5'],
    ['CSS', 'css'],
  ],
  Interface: [
    ['React 19', 'react'],
    ['Next.js 16', 'nextdotjs'],
    ['Tailwind CSS', 'tailwindcss'],
    ['Radix UI', 'radixui'],
    ['Base UI', 'baseui'],
    ['shadcn/ui', 'shadcnui'],
    ['React Flow', 'xyflow'],
    ['Storybook', 'storybook'],
    ['Zustand'],
  ],
  'Motion and 3D': [
    ['Three.js', 'threedotjs'],
    ['R3F', 'react'],
    ['WebGL2', 'webgl'],
    ['Motion', 'motion'],
    ['GSAP', 'gsap'],
    ['Lottie', 'lottiefiles'],
    ['Rive', 'rive'],
    ['Blender', 'blender'],
    ['Cinema 4D', 'cinema4d'],
    ['Spline'],
  ],
  Design: [
    ['Figma', 'figma'],
    ['Photoshop', 'adobephotoshop'],
    ['Illustrator', 'adobeillustrator'],
    ['After Effects', 'adobeaftereffects'],
    ['DaVinci Resolve', 'davinciresolve'],
    ['Framer', 'framer'],
    ['Webflow', 'webflow'],
  ],
  Backend: [
    ['Node.js', 'nodedotjs'],
    ['Supabase', 'supabase'],
    ['PostgreSQL', 'postgresql'],
    ['Drizzle', 'drizzle'],
    ['Cloudflare', 'cloudflare'],
    ['Vercel', 'vercel'],
  ],
  Tooling: [
    ['Vite', 'vite'],
    ['esbuild', 'esbuild'],
    ['Turbopack', 'turbopack'],
    ['Playwright', 'playwright'],
    ['Vitest', 'vitest'],
    ['pnpm', 'pnpm'],
    ['Git', 'git'],
    ['GitHub Actions', 'githubactions'],
    ['FFmpeg', 'ffmpeg'],
  ],
  AI: [
    ['Claude Code', 'claude'],
    ['Cursor', 'cursor'],
    ['Gemini', 'googlegemini'],
    ['GPT', 'openai'],
    ['MCP', 'modelcontextprotocol'],
    ['ElevenLabs', 'elevenlabs'],
  ],
}

const PILL = { height: 31, size: 14, gap: 6 } // px
const GROUP_GAP = 13 // px
const GLINT = { cycle: 9, speed: 330 } // seconds, px a second

const SIZES = {
  wide: { width: 846, padding: 28, label: 112 },
  narrow: { width: 390, padding: 22, label: 0 },
}

const STYLE = `
    @keyframes glint { 0%, 12%, 100% { opacity: 0 } 4% { opacity: .5 } }
    .glint { opacity: 0; animation: glint ${GLINT.cycle}s ease-in-out infinite }
  `

export function drawTools(_, { size, live }) {
  const { width, padding, label } = SIZES[size]
  const start = padding + label
  const parts = []
  let y = padding
  for (const [name, entries] of Object.entries(GROUPS)) {
    if (label === 0) y += 14
    parts.push(text(name, { x: padding, y: label === 0 ? y - 4 : y + 21, size: 14, fill: TEXT.muted }))
    if (label === 0) y += 8
    let x = start
    for (const [entryName, icon] of entries) {
      const entry = { label: entryName, icon }
      const room = pillWidth(entry, PILL.size)
      if (x > start && x + room > width - padding) {
        x = start
        y += PILL.height + PILL.gap
      }
      const wait = round((x + y) / GLINT.speed)
      const glint = live ? `class="glint" style="animation-delay:${wait}s" stroke="${LIGHT.bright}"` : ''
      parts.push(pill(entry, { ...PILL, x, y, glint }))
      x += room + PILL.gap
    }
    y += PILL.height + GROUP_GAP
  }
  return panel({
    width,
    height: y - GROUP_GAP + padding,
    label: `What I do and the tools I work with: ${Object.values(GROUPS)
      .flat()
      .map(([name]) => name)
      .join(', ')}`,
    style: live ? STYLE : '',
    defs: PILL_DEFS,
    body: parts.join('\n    '),
  })
}
