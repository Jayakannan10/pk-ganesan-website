# P.K Ganesan Documentation

The bilingual (Tamil / English) website for P.K Ganesan Documentation, government-licensed deed writers in Bodinayakanur.

Stack: Next.js 16 (App Router, statically prerendered), React 19, three.js, GSAP + ScrollTrigger, Lenis.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Where things are

| Path | What |
| --- | --- |
| `src/lib/content.ts` | **All copy, in both languages**, plus phone numbers, address, map link. Edit text here. |
| `src/components/hero/DeedScene.ts` | The WebGL scene: the deed sheet (drawn texture + shader), the rubber stamp model, dust. |
| `src/components/Hero.tsx` | Pinned hero and its scroll timeline (copy → stamp → closing line). |
| `src/components/SmoothScroll.tsx` | Lenis smooth scrolling and the site-wide reveal attributes (`data-split`, `data-reveal`, `data-rule`, `data-count`). |
| `src/app/globals.css` | The whole visual system: colours, type, layout, responsive rules. |

## Notes

- **Language**: Tamil is the default. Both languages are in the HTML; `html[data-lang]` picks which is shown, and the choice is saved in `localStorage` and restored before first paint.
- **No `#` in the URL**: sections carry `data-section="…"`, and nav buttons scroll to them via `scrollToSection()` in `src/lib/scroll.ts`. A hash in an incoming link is stripped.
- **3D without model files**: the sheet and stamp are modelled in code, so there is nothing extra to download. three.js loads in its own chunk, only in the browser, and stops rendering when the hero is off screen.
- **Reduced motion**: with the OS setting on, smooth scrolling, pins and reveals are off and the 3D scene is a still frame.
- **Without WebGL** the page works as normal, without the 3D layer.
