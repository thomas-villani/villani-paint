# Villani Paint

A vector-first art program for kids.

Villani Paint was inspired by my son, Phil, and is part of a small series of projects I’m building for my kids and sharing publicly as I go. The goal is to make a creative tool that feels simple and fun for children, while still letting their drawings stay editable, movable, and reusable.

## Why this project exists

A lot of kid art apps turn every mark into pixels right away. That makes drawing easy, but editing hard. This project takes the opposite approach: it keeps artwork as objects whenever possible, so kids can pick things back up, move them around, recolor them, group them, and keep building on what they already made.

Phil especially likes making flags, maps, stamps, and shapes, so the app leans into those kinds of drawings.

## Features

- Vector-first drawing tools
- Select, move, resize, group, and ungroup artwork
- Freehand pen, line, box, circle, star, polygon, and text tools
- Fill/bucket tool that works with editable shapes
- Color palette with separate fill and outline control
- Eyedropper and saved custom colors
- Object eraser
- Background lock/unlock
- Layer ordering controls
- Built-in stamp drawer with searchable bundled SVG stamps
- Save and open project files
- Export to PNG and SVG
- Undo and redo
- Paste and add pictures

## Getting started

### Prerequisites

- Node.js 18+ recommended
- npm

### Install

```bash
npm install
```

### Run locally

```bash
npm run dev
```

Then open the local Vite URL shown in the terminal.

### Build

```bash
npm run build
```

### Run tests

```bash
npm test
```

## Project structure

- `src/` — application source
- `public/` — static assets and bundled stamps
- `scripts/` — build-time helpers, including stamp fetching
- `design.md` — design philosophy and rationale
- `plan.md` — roadmap and worklog
- `notes.md` — Phil’s feedback and product notes

## Design philosophy

A few principles guide the project:

1. **Vector-first** — drawings should stay editable and scalable.
2. **Everything stays grabbable** — if a child makes something, they should be able to get it back.
3. **Direct manipulation over adult UI** — the app should teach through gestures, not panels.
4. **AI should amplify the child’s work, not replace it** — if AI appears later, it should help refine what the child already made.
5. **Curated imports only** — kid-safe imports should come from a walled garden, not open web search.

## Roadmap

This project is still evolving. Planned areas include:

- Deeper stamp editing
- Better duplication and clipping tools
- More kid-friendly import workflows
- AI-assisted cleanup tools that preserve the child’s intent
- Improved persistence and polish

## Credits

Created by Tom Villani, inspired by Phil.

This project is part of a family of kid-focused software experiments shared publicly so other builders, parents, and curious tinkerers can follow along.

## License

Add your preferred license here if/when you’re ready to publish one.
