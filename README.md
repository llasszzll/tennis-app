# Tennis App

A full-stack tennis match scoring and tracking application built with Next.js 14. Track live matches point-by-point, view match history and player stats, and share results via email.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| Database | MongoDB + Mongoose ODM |
| Auth | NextAuth v5 (credentials / JWT) |
| UI Components | shadcn/ui (base-nova style) |
| Styling | Tailwind CSS 3 |
| Animations | Framer Motion |
| Charts | Recharts |
| Server State | TanStack React Query v5 |
| Email | Resend |
| Icons | Lucide React |
| Toasts | Sonner |

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB database (local or Atlas)
- Resend API key (for email features)

### Environment Variables

Create a `.env.local` file at the project root:

```env
MONGODB_URI=your_mongodb_connection_string
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
RESEND_API_KEY=your_resend_api_key
```

### Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

---

## Project Structure

```
src/
├── app/                     # Next.js App Router pages & API routes
│   ├── page.tsx             # Landing page
│   ├── layout.tsx           # Root layout
│   ├── globals.css          # Global styles & CSS variables
│   ├── api/                 # API routes
│   │   ├── auth/            # NextAuth handlers
│   │   ├── register/        # User registration
│   │   └── matches/         # Match CRUD + scoring
│   ├── auth/                # Login, register, error pages
│   ├── dashboard/           # Match history + stats
│   ├── match/
│   │   ├── new/             # 3-step match creation wizard
│   │   └── live/[id]/       # Live scoring interface
│   └── player/[id]/         # Player profile (in progress)
├── components/
│   ├── ui/                  # shadcn/ui base components
│   ├── providers/           # SessionProvider, QueryProvider
│   ├── Navbar.tsx
│   └── MatchCompleteModal.tsx
├── models/                  # Mongoose schemas (User, Player, Match)
├── lib/                     # MongoDB connection, auth config, utils
└── types/                   # Tennis domain types & helpers
```

---

## API Reference

| Method | Route | Description |
|---|---|---|
| POST | `/api/register` | Register a new user |
| POST | `/api/matches` | Create a match |
| GET | `/api/matches` | List user's matches |
| GET | `/api/matches/[id]` | Get single match |
| POST | `/api/matches/[id]/point` | Score a point |
| POST | `/api/matches/[id]/send-score` | Email match result |

---

## Task Backlog

### Visual & Design (Priority 1)

#### Landing Page (`src/app/page.tsx`)
- [ ] Polish hero section — stronger headline hierarchy, CTA button prominence
- [ ] Feature cards — consistent icon sizing, spacing, hover states
- [ ] Add visual mock score display in hero section
- [ ] Footer with links and branding
- [ ] Smooth scroll and entrance animations (Framer Motion)

#### Navbar (`src/components/Navbar.tsx`)
- [ ] Active link highlighting for current route
- [ ] Mobile hamburger menu / drawer
- [ ] User avatar / initials dropdown (profile, logout)
- [ ] Consistent sticky behavior

#### Auth Pages (`src/app/auth/login`, `src/app/auth/register`)
- [ ] Centered card layout with branding (tennis ball logo at top)
- [ ] Field focus rings using tennis-green
- [ ] Inline error display below fields (not just toast)
- [ ] Link between login ↔ register pages

#### Dashboard (`src/app/dashboard/page.tsx`)
- [ ] Top stats bar — wins / losses / win rate as large numerals
- [ ] Match history cards — cleaner set score display (e.g. "6-4, 6-2")
- [ ] Empty state illustration when no matches exist
- [ ] Skeleton loaders during data fetch
- [ ] Filter tabs (All / Won / Lost)
- [ ] Wire up Recharts win-rate trend chart

#### Match Creation Wizard (`src/app/match/new/page.tsx`)
- [ ] Visual step indicator ("Step 1 of 3")
- [ ] Format selection as cards with icons (not raw `<select>`)
- [ ] Animated transitions between steps
- [ ] Summary review step before final submit

#### Live Match Scoring (`src/app/match/live/[id]/page.tsx`)
- [ ] Tighten neo/cyberpunk design — consistent spacing and scale
- [ ] Score hierarchy: current points → games → set history
- [ ] Server indicator badge next to serving player name
- [ ] Set history mini-table (e.g. "Set 1: 6-4 | Set 2: ...")
- [ ] Undo last point button + API endpoint
- [ ] Keyboard shortcuts (← / → arrow keys to score)
- [ ] Responsive layout for mobile screens

#### Match Complete Modal (`src/components/MatchCompleteModal.tsx`)
- [ ] Celebratory animation (confetti or trophy icon)
- [ ] Full set-by-set score summary in modal body
- [ ] Email input with improved styling
- [ ] "View match summary" link after sending

#### Player Profile Page (`src/app/player/[id]/page.tsx`)
- [ ] Build page from scratch
- [ ] Stats card (wins, losses, win rate, sets won/lost)
- [ ] Match history for that player
- [ ] Double fault stat display
- [ ] Head-to-head comparison section

#### Global Polish
- [ ] Consistent border-radius and shadow tokens across all cards
- [ ] Dark mode audit — confirm every page renders correctly
- [ ] Loading skeletons for all async sections
- [ ] 404 and error boundary pages
- [ ] Toast position and styling consistency
- [ ] Favicon and `<title>` meta per page
- [ ] `robots.txt` and basic SEO meta tags

---

### Functional Features (Priority 2)

#### Player Profile API
- [ ] `GET /api/players/[id]` — return player + stats + match history

#### Double Fault Tracking
- [ ] "Double Fault" button on live scoring page (awards point to opponent + logs fault)
- [ ] Display double fault count in match summary and player profile

#### Analytics / Charts
- [ ] Win/loss trend over time (line chart — Recharts already installed)
- [ ] Set win percentage (pie/donut chart)
- [ ] Per-match point distribution

#### Player Invitation System
- [ ] UI flow for inviting an opponent by email
- [ ] Accept-invite registration flow via invite token
- [ ] Link invited player to registered user account

#### Match Detail / Replay Page
- [ ] `/match/[id]` route — full point-by-point history
- [ ] Set timeline visualization

#### User Settings Page
- [ ] Change display name
- [ ] Change password
- [ ] Delete account

#### Leaderboard (Optional)
- [ ] Global leaderboard ranked by win rate

---

### Infrastructure & Quality (Priority 3)
- [ ] Add `POST /api/matches/[id]/undo` endpoint for undoing last point
- [ ] Write unit tests for tennis scoring logic (`src/types/tennis.ts`)
- [ ] Write integration tests for key API routes
- [ ] Set up CI pipeline (GitHub Actions)
- [ ] Add rate limiting on auth and match endpoints
- [ ] Deploy to Vercel with production MongoDB Atlas connection
