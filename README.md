# VI-Sanchika (वि-संचिका)

**The Vicharanashala New Year Memory Book (2026 → 2027)**

> *"Different journeys. Different memories. One Vicharanashala."*  
> *"A year to remember. A year to begin."*

VI-Sanchika is a collective digital diary and memory archive for the Vicharanashala community. Visitors can pause, reflect on 2026, share their resolution for 2027, and attach up to three photographs — with **no account or login required**.

---

## Features

- **Editorial Journal Experience** — Warm saffron, muted teal, and soft cotton-cream palette anchored directly by the Vicharanashala logo, with refined serif (`Newsreader`), clean sans (`Inter`), and Devanagari (`Noto Sans Devanagari`) typography.
- **5-Step Guided Memory Composer** —
  1. Your introduction (*"First things first..."*)
  2. Best memory of 2026 (*"A moment worth keeping."*)
  3. Resolution for 2027 (*"A new chapter begins."*)
  4. Optional photographs (*up to 3 JPG, PNG, or WEBP images with drag-and-drop, preview, replace/remove, and live upload progress*)
  5. Full journal-page preview & submit with duplicate-submission protection and draft preservation
- **Shared Scrapbook Gallery** — Responsive masonry-inspired journal cards, newest-first ordering, live search by contributor name, photograph-focused layouts, full-page modal reader with image carousel, and a warm empty state.
- **अनकहे ख़त (The Unsaid Letters)** — Optional anonymous letter-writing experience with three letter categories (*To Someone Special*, *To a Team*, *To Vicharanashala*), a separate `unsaid_letters` table that stores zero sender-identifying metadata, moderation-before-publish workflow, case-insensitive recipient discovery (*"Someone has something to tell you..."* / *"{N} letters are waiting for you."*), and animated envelope-opening letters with a gentle first-time open sparkle burst.
- **New Year 2027 Celebration** — Refined paper-confetti/ribbon animation in brand tones, respecting `prefers-reduced-motion`.
- **Real Persistence & Image Storage** — Built-in Node.js SQLite (`node:sqlite`) database and validated filesystem photo storage (`/uploads`).
- **Curator Moderation** — Unobtrusive *Curator* link in the footer for project administrators authenticated via `ADMIN_TOKEN` to review, approve, hide, or permanently delete memory pages and anonymous letters.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons
- **Backend:** Express 5, Node.js built-in `node:sqlite`, Multer, Helmet, `express-rate-limit`
- **Storage:** SQLite (`server/data/vi-sanchika.sqlite`) + local persistent disk (`server/data/uploads/`)
- **Optional Cloud Schema:** A PostgreSQL / Supabase RLS schema is included in [`supabase/schema.sql`](supabase/schema.sql) for teams wishing to migrate to Supabase.

---

## Getting Started Locally

### Prerequisites
- **Node.js** `>= 22.5.0` (tested on Node `24.x` with built-in `node:sqlite`)

### Installation

```bash
npm install
```

### Optional Configuration

Copy `.env.example` to `.env` to enable Curator moderation or customize the port:

```bash
cp .env.example .env
```

Generate a strong `ADMIN_TOKEN`:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

### Development Mode

Runs both the Express API (`http://localhost:3001`) and Vite dev server (`http://localhost:5173`):

```bash
npm run dev
```

### Production Build & Run

```bash
npm run build
npm start
```

The app will be served at `http://localhost:3001`.

---

## Security Highlights

- Parameterized SQLite queries prevent SQL injection.
- Server-side input sanitization and strict length limits.
- Image **magic-byte verification** (`JPG`, `PNG`, `WEBP`) rejects spoofed file extensions.
- UUID filenames + `X-Content-Type-Options: nosniff` on `/uploads`.
- Rate limiting on entry submissions and curator endpoints.
- Idempotent `submissionToken` prevents accidental duplicate entries.
- Hidden honeypot field reduces automated bot spam.
- Public endpoints never expose private metadata (`submission_token`, `is_hidden`) and cannot modify or delete existing entries.
- Curator endpoints use constant-time (`crypto.timingSafeEqual`) token verification and stay disabled until a strong `ADMIN_TOKEN` is configured.

---

## Project Structure

```
├── public/
│   └── vicharanashala-logo.png   # Brand logo
├── server/
│   ├── db.js                     # SQLite schema & parameterized queries
│   ├── validation.js             # Input sanitization & magic-byte image checks
│   ├── index.js                  # Express API, uploads, static serving, security
│   └── data/                     # Runtime database & uploads (gitignored)
├── src/
│   ├── components/               # Header, Hero, 5-step Composer, Gallery, Dialogs, Celebration, Footer
│   ├── lib/                      # API client, draft persistence, date formatting
│   ├── types/                    # Shared TypeScript interfaces
│   ├── index.css                 # Design tokens, paper textures & accessible dialog motion
│   └── App.tsx
├── supabase/
│   └── schema.sql                # Optional Supabase / PostgreSQL RLS schema
└── package.json
```

---

*Made with memories, for the Vicharanashala community.*
