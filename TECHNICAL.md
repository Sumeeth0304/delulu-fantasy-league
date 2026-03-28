# Technical Documentation — DFL S2 Auction Platform

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | React 18 + Vite | Fast dev server, instant HMR, minimal config |
| Styling | Tailwind CSS v3 | Utility-first — fast to build dense auction UI without writing CSS files |
| State | Zustand + persist middleware | Lightweight, no boilerplate, localStorage persistence built-in |
| Animations | Framer Motion | Player reveal animation, bid pop, leading team transitions |
| Build | Vite | Sub-second builds, native ESM |

No backend, no database, no authentication. Everything runs in the browser.

---

## Project Structure

```
d:/Delulu Fantasy League/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── src/
    ├── main.jsx              # React root
    ├── App.jsx               # Phase router (setup → auction)
    ├── index.css             # Tailwind directives + scrollbar styles
    ├── data/
    │   ├── teamsData.js      # 8 team rosters with S1 prices and base purses
    │   └── auctionPool.js    # New players (31), Bengaluru Lions (15), Unsold S1 (56)
    ├── store/
    │   └── auctionStore.js   # Zustand store — all state and actions
    └── components/
        ├── SetupPhase.jsx    # Release selection UI
        └── AuctionPhase.jsx  # Main auction (all subcomponents co-located)
```

---

## Data Model

### Prices
All monetary values are stored as **Crore (CR)** floats throughout the codebase.
- 30 lakhs → `0.30`
- 75 lakhs → `0.75`
- 1 crore → `1.0`

The `formatPrice()` helper renders values below 1 CR as lakhs (e.g. `₹75L`) and ≥1 CR with two decimal places (e.g. `₹12.5 CR`).

### Team Object (teamsData.js)
```js
{
  id: 'kkr',
  name: 'Kutte Kamine Riders',
  shortName: 'KKR',
  color: '#7B2FBE',       // used for team card backgrounds throughout the UI
  textColor: '#FFFFFF',
  basePurse: 23.2,        // last season balance + 11.3 CR Bengaluru bonus (pre-release)
  players: [
    {
      id: 'kkr_p1',
      name: 'D. Miller',
      role: 'Batter',          // 'Batter' | 'WK' | 'Allrounder' | 'Bowler'
      iplTeam: 'LSG',
      country: 'South Africa',
      price: 8.5,              // price paid in DFL Season 1
      isReplacement: false,    // true = cannot be released (set once replacements confirmed)
    },
    ...
  ]
}
```

### Auction Pool Player Object (auctionPool.js)
```js
{
  id: 'np_1',
  name: 'Finn Allen',
  role: 'WK',
  iplTeam: 'KKR',
  country: 'New Zealand',
  basePrice: 2.0,
  category: 'new',   // 'new' | 'bengaluru' | 'unsold' | 'released'
}
```

Released players are added dynamically at auction start with an additional `releasedBy` field (team id) — used to block that team from bidding on their own released players.

---

## State Architecture (Zustand Store)

The entire app state lives in one Zustand store with two logical sections.

### Store Shape
```
phase          'setup' | 'auction'
teams          { [teamId]: TeamState }
pool           Full player pool (built at auction start)
remaining      Pool minus already-auctioned players
auctioned      Array of { player, soldTo, price } or { player, status: 'unsold' }

currentPlayer  Player currently on the block (null between draws)
currentBid     Current bid amount in CR
currentBidder  Team id of current highest bidder
isRevealed     Whether the player card has been revealed
categoryFilter 'all' | 'new' | 'bengaluru' | 'unsold' | 'released'
```

### Team State (runtime, inside `teams`)
Each team from `teamsData.js` is augmented at runtime:
```
purse           Current remaining purse (basePurse + releases, decrements on SOLD)
releases        Array of player ids released this season
squad           Players won at auction this season
retainedPlayers Original roster carried over from Season 1
```

### Key Actions

| Action | What it does |
|--------|-------------|
| `toggleRelease(teamId, playerId)` | Adds/removes player from team's releases, recalculates purse |
| `startAuction()` | Builds released player list, merges into pool, transitions to auction phase |
| `drawPlayer()` | Picks a random player from filtered remaining pool, sets as currentPlayer |
| `revealPlayer()` | Flips isRevealed → triggers reveal animation |
| `setBidder(teamId)` | Sets current leading team |
| `raiseBid(amount)` | Increments currentBid |
| `setCustomBid(amount)` | Overrides currentBid to exact value |
| `soldPlayer()` | Assigns player to bidder, deducts price from purse, removes from pool |
| `unsoldPlayer()` | Removes player from pool, logs as unsold |
| `hardReset()` | Wipes all state back to initial (clears localStorage via persist) |

---

## Persistence & Test Mode

State is persisted to `localStorage` via Zustand's `persist` middleware under the key `dfl-auction-store`. The store rehydrates automatically on page load, so a refresh mid-auction loses nothing.

### Test Mode Implementation
Test mode uses a custom storage engine that intercepts the persist middleware:

```js
const smartStorage = {
  getItem:    (name) => isTestMode() ? null : localStorage.getItem(name),
  setItem:    (name, value) => { if (!isTestMode()) localStorage.setItem(name, value) },
  removeItem: (name) => localStorage.removeItem(name),
}
```

`isTestMode()` reads from `sessionStorage` (not `localStorage`), so:
- Test mode flag is scoped to the current browser tab session
- Real data in `localStorage` is never touched during a test
- Closing the tab or exiting test mode immediately restores real state
- `enterTestMode()` / `exitTestMode()` set/clear the sessionStorage flag and reload the page

---

## Squad Limit Checking

The `checkLimits(squad, newPlayer)` utility runs on every team card whenever a player is on the block. It returns an array of warning strings (empty = no issues). Warnings are displayed on the team card but do not block the sale — the auctioneer has override authority.

```js
export const LIMITS = {
  MAX_SQUAD: 18,
  MAX_FOREIGN: 6,
  MAX_BATTERS_WK: 6,
  MAX_ALLROUNDERS: 6,
  MAX_BOWLERS: 6,
  MIN_WK: 1,
}
```

Foreign player detection uses a hardcoded country list (`isForeign(country)`). Singapore (Tim David) is included as foreign.

---

## Purse Calculation

```
Starting Purse = basePurse + sum(released player prices)

where basePurse = (Season 1 remaining balance) + 11.3 CR (Bengaluru Lions share)
```

The 11.3 CR Bengaluru bonus is already baked into each team's `basePurse` in `teamsData.js`. The setup summary table back-calculates it for display:

```js
const BENGALURU_BONUS = 11.3
const lastSeasonBalance = basePurse - BENGALURU_BONUS
```

---

## Component Architecture

### SetupPhase.jsx
- `TeamReleaseCard` — self-contained card per team; manages its own `expanded` state
- The player dropdown is `position: absolute` (`top-full`, `z-50`) so it floats over other cards rather than pushing the layout
- Summary table recalculates all four columns inline from store state on every render

### AuctionPhase.jsx
All auction subcomponents are co-located in this one file for simplicity (the auction phase has no reuse needs outside itself):

- `TeamCard` — left panel team tile; shows purse, squad stats, limit warnings, leading/released badges
- `PlayerSpotlight` — center reveal area; two states: pre-reveal (blurred category card + REVEAL button) and post-reveal (animated player card)
- `BidConsole` — raise buttons, custom bid input, SOLD/UNSOLD — only renders when `isRevealed` is true
- `AuctionLog` — reverse-chronological scrollable log in the right panel

---

## Replacement Players

The `isReplacement` flag on each player in `teamsData.js` defaults to `false` because IPL 2026 replacements had not been finalised at the time of building. Once known, set `isReplacement: true` for the relevant players and they will:
- Show a **REPL** badge in the setup phase
- Be greyed out and unclickable (cannot be released)

---

## Known Data Notes

- **Bengaluru Lions** did not participate in DFL Season 2. Their 15 players were released into the auction pool at their original Season 1 base prices.
- **4 players** (Mangesh Yadav, Mukul Choudhary, Sakib Hussain, Ashok Sharma) appeared in both the new players list and the unsold list. They are kept only in the new players list (`category: 'new'`).
- **K. Nagarkoti** (Mangaluru Bevarsis) had no price visible in the source document. Set to ₹1 CR as a placeholder — verify and update in `teamsData.js` if needed.
- **Sam Curran** (Rajasthan Ragers) had no price visible in the source document. Set to ₹5 CR as a placeholder.
