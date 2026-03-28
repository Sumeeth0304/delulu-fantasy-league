# Delulu Fantasy League — Season 2 Auction Platform

A live auction platform for the **Delulu Fantasy League (DFL) Season 2** mini-auction. Built to be run by one auctioneer on a shared screen, managing bids across 8 teams for 100+ players.

---

## How to Run

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Share your screen during the auction.

---

## The Two Phases

### Phase 1 — Setup (Release Selection)

Before the auction begins, each team declares which players they are releasing.

- Click on any team card to expand it and see their full roster
- Click a player to **toggle their release** (highlighted in red = released)
- Each team can release a **maximum of 6 players**
- Replacement players (once marked) cannot be released
- The **Purse Summary table** at the bottom updates live as you make selections:

| Column | What it shows |
|--------|--------------|
| Last Season | Remaining balance carried over from DFL Season 1 |
| BLR Bonus | ₹11.3 CR added to every team from Bengaluru Lions' pool |
| Releases | Money added from released players (updates live) |
| Total Purse | Final starting purse = Last Season + BLR Bonus + Releases |

Once all teams have decided their releases, click **Start Auction →** to lock everything in and proceed.

> **Test Mode:** Click 🧪 Test Mode to run a full practice auction without touching your real saved data. An orange banner will confirm you're in test mode. Click Exit Test Mode to return to your real data.

---

### Phase 2 — The Auction

The main auction screen is split into three panels.

#### Left Panel — Teams
Eight team cards showing live stats for each team:
- **Remaining purse** (updates after every sale)
- Squad composition: Batters/WK · Allrounders · Bowlers · Foreign
- **LEADING** badge highlights whoever is currently winning the bid
- **RELEASED** badge disables a team from bidding on their own released players
- Yellow warning if buying this player would breach squad limits

#### Center Panel — Player Spotlight

**Category Filter Bar** (top):
Filter the draw pool by category:
- `All Players` — full remaining pool
- `New Players` — new IPL 2026 additions (31 players)
- `Bengaluru Lions` — players from the non-participating team (15 players)
- `Unsold S1` — players unsold in last season's auction (56 players)
- `Released` — players released by teams in setup (varies)

Each button shows a live count of remaining players in that category.

**Drawing a Player:**
1. Click **DRAW NEXT PLAYER** — a random player is selected from the filtered pool
2. Click **REVEAL** — the player card dramatically animates in showing:
   - Player name, role, IPL team, country
   - Foreign player badge (if applicable)
   - Category badge (New / Bengaluru Lions / Unsold S1 / Released)
   - Base price

**Running the Bid:**
1. As teams shout bids, click their **team card** (left panel) to mark them as the current leader — their card flashes **LEADING**
2. Use the raise buttons to increment the current bid:
   - `+25L` `+50L` `+75L` `+1CR` `+2CR` `+5CR`
3. Or type any custom amount in the **Set Custom Bid** box and click Set
4. Keep clicking the team cards and raise buttons as bidding progresses
5. When the hammer falls, click:
   - **SOLD ✓** — assigns the player to the leading team, deducts the price from their purse
   - **UNSOLD ✗** — removes the player from the pool without assigning them

> Use **← Put back / Skip** (bottom right of center panel) to return a drawn player to the pool without marking them unsold.

#### Right Panel — Auction Log
A live scrolling log of every completed result (most recent at top), showing player name, role, winning team, and price paid. Unsold players are shown in grey.

---

## Squad Limits (enforced with warnings)

| Rule | Limit |
|------|-------|
| Max squad size | 18 players |
| Max Batters + Wicketkeepers | 6 |
| Max Allrounders | 6 |
| Max Bowlers | 6 |
| Max Foreign players | 6 |
| Min Wicketkeepers | 1 (warning only) |

Warnings appear on a team's card when buying a player would breach a limit. The sale is not blocked — the auctioneer makes the final call.

---

## Teams

| Team | Starting Purse |
|------|---------------|
| Kutte Kamine Riders | ₹23.2 CR |
| Mangaluru Bevarsis | ₹21.9 CR |
| Hyderabad Haramis | ₹19.5 CR |
| Rajasthan Ragers | ₹18.05 CR |
| Nepali Rhinos | ₹13.25 CR |
| Kochi Tuskers | ₹11.75 CR |
| Andhra Capitals | ₹11.4 CR |
| Chennai Thunder | ₹11.4 CR |

*Purses shown are pre-release. Each team also gets +₹11.3 CR from Bengaluru Lions' distribution.*

---

## Auction Pool

| Category | Count |
|----------|-------|
| New IPL 2026 players | 31 |
| Bengaluru Lions (non-participating) | 15 |
| Unsold from Season 1 | 56 |
| Team releases (decided on auction day) | Up to 48 |

---

## Data Persistence

All auction progress is automatically saved to your browser's `localStorage`. If you accidentally refresh the page mid-auction, everything is exactly where you left it.

To start completely fresh, click **Reset All** on the setup page.
