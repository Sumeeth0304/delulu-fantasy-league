import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TEAMS } from '../data/teamsData'
import { ALL_POOL_PLAYERS } from '../data/auctionPool'

export const isTestMode = () => sessionStorage.getItem('dfl-test-mode') === 'true'
export const enterTestMode = () => { sessionStorage.setItem('dfl-test-mode', 'true'); window.location.reload() }
export const exitTestMode  = () => { sessionStorage.removeItem('dfl-test-mode'); window.location.reload() }

// In test mode: reads nothing from localStorage, writes nothing — state lives only in memory
const smartStorage = {
  getItem:    (name) => isTestMode() ? null : localStorage.getItem(name),
  setItem:    (name, value) => { if (!isTestMode()) localStorage.setItem(name, value) },
  removeItem: (name) => localStorage.removeItem(name),
}

// Squad composition limits
export const LIMITS = {
  MAX_SQUAD: 18,
  MAX_FOREIGN: 6,
  MAX_BATTERS_WK: 6,
  MAX_ALLROUNDERS: 6,
  MAX_BOWLERS: 6,
  MIN_WK: 1,
}

const FOREIGN_COUNTRIES = [
  'Australia', 'England', 'New Zealand', 'South Africa', 'West Indies',
  'Afghanistan', 'Sri Lanka', 'Zimbabwe', 'Singapore', 'Bangladesh', 'Pakistan',
]

export const isForeign = (country) => FOREIGN_COUNTRIES.includes(country)

export const getSquadStats = (squad) => {
  const batters = squad.filter(p => p.role === 'Batter').length
  const wks = squad.filter(p => p.role === 'WK').length
  const allrounders = squad.filter(p => p.role === 'Allrounder').length
  const bowlers = squad.filter(p => p.role === 'Bowler').length
  const foreign = squad.filter(p => isForeign(p.country)).length
  return { batters, wks, allrounders, bowlers, foreign, total: squad.length }
}

export const checkLimits = (squad, newPlayer) => {
  const stats = getSquadStats(squad)
  const warnings = []
  if (stats.total >= LIMITS.MAX_SQUAD) warnings.push('Squad is full (max 18)')
  if (isForeign(newPlayer.country) && stats.foreign >= LIMITS.MAX_FOREIGN) warnings.push('Foreign player limit reached (max 6)')
  if ((newPlayer.role === 'Batter' || newPlayer.role === 'WK') && (stats.batters + stats.wks) >= LIMITS.MAX_BATTERS_WK) warnings.push('Batter/WK limit reached (max 6)')
  if (newPlayer.role === 'Allrounder' && stats.allrounders >= LIMITS.MAX_ALLROUNDERS) warnings.push('Allrounder limit reached (max 6)')
  if (newPlayer.role === 'Bowler' && stats.bowlers >= LIMITS.MAX_BOWLERS) warnings.push('Bowler limit reached (max 6)')
  return warnings
}

const initialTeams = TEAMS.reduce((acc, team) => {
  const defaultReleases = team.defaultReleases || []
  const releasedValue = defaultReleases.reduce((sum, id) => {
    const p = team.players.find(p => p.id === id)
    return sum + (p ? p.price : 0)
  }, 0)
  acc[team.id] = {
    ...team,
    purse: parseFloat((team.basePurse + releasedValue).toFixed(2)),
    releases: defaultReleases,
    squad: [],
    retainedPlayers: team.players,
  }
  return acc
}, {})

export const useAuctionStore = create(
  persist(
    (set, get) => ({
      phase: 'setup',   // 'setup' | 'auction' | 'done'
      teams: initialTeams,
      pool: ALL_POOL_PLAYERS,  // full pool (releases added dynamically)
      remaining: [],           // pool minus auctioned - built when auction starts
      auctioned: [],           // { player, soldTo, price } or { player, status: 'unsold' }

      // Current auction state
      currentPlayer: null,
      currentBid: 0,
      currentBidder: null,   // team id
      isRevealed: false,
      categoryFilter: 'all', // 'all' | 'new' | 'bengaluru' | 'unsold' | 'released'

      // ─── SETUP PHASE ──────────────────────────────────────────────
      toggleRelease(teamId, playerId) {
        set(state => {
          const team = state.teams[teamId]
          const player = team.retainedPlayers.find(p => p.id === playerId)
          if (!player || player.isReplacement) return state

          const alreadyReleased = team.releases.includes(playerId)
          if (!alreadyReleased && team.releases.length >= 6) return state // max 6

          const newReleases = alreadyReleased
            ? team.releases.filter(id => id !== playerId)
            : [...team.releases, playerId]

          const releasedValue = newReleases.reduce((sum, id) => {
            const p = team.retainedPlayers.find(p => p.id === id)
            return sum + (p ? p.price : 0)
          }, 0)

          return {
            teams: {
              ...state.teams,
              [teamId]: {
                ...team,
                releases: newReleases,
                purse: parseFloat((team.basePurse + releasedValue).toFixed(2)),
              },
            },
          }
        })
      },

      startAuction() {
        const state = get()
        // Build released players list and add to pool
        const releasedPlayers = []
        Object.values(state.teams).forEach(team => {
          team.releases.forEach(pid => {
            const p = team.retainedPlayers.find(rp => rp.id === pid)
            if (p && !p.noAuction) {
              releasedPlayers.push({
                id: `rel_${p.id}`,
                name: p.name,
                role: p.role,
                iplTeam: p.iplTeam,
                country: p.country,
                basePrice: p.releaseBasePrice ?? p.price,
                category: 'released',
                releasedBy: team.id,
                tier: p.tier ?? 'low',
              })
            }
          })
        })

        const fullPool = [...state.pool, ...releasedPlayers]
        set({ phase: 'auction', pool: fullPool, remaining: fullPool })
      },

      // ─── AUCTION PHASE ────────────────────────────────────────────
      setCategoryFilter(cat) { set({ categoryFilter: cat }) },

      drawPlayer() {
        const { remaining, categoryFilter } = get()
        const filtered =
          categoryFilter === 'all'      ? remaining :
          categoryFilter === 'phase1'   ? remaining.filter(p => p.tier === 'top') :
          categoryFilter === 'phase2'   ? remaining.filter(p => p.tier === 'mid') :
          categoryFilter === 'phase3'   ? remaining.filter(p => p.tier === 'low') :
          remaining.filter(p => p.category === categoryFilter)
        if (filtered.length === 0) return

        const idx = Math.floor(Math.random() * filtered.length)
        const player = filtered[idx]
        set({
          currentPlayer: player,
          currentBid: player.basePrice,
          currentBidder: null,
          isRevealed: false,
        })
      },

      revealPlayer() { set({ isRevealed: true }) },

      setBidder(teamId) { set({ currentBidder: teamId }) },

      raiseBid(amount) {
        set(state => ({
          currentBid: parseFloat((state.currentBid + amount).toFixed(2)),
        }))
      },

      setCustomBid(amount) {
        set({ currentBid: parseFloat(amount) })
      },

      soldPlayer() {
        const { currentPlayer, currentBid, currentBidder, teams, remaining, auctioned } = get()
        if (!currentPlayer || !currentBidder) return

        const team = teams[currentBidder]
        const soldEntry = {
          player: currentPlayer,
          soldTo: currentBidder,
          price: currentBid,
          timestamp: Date.now(),
        }

        set({
          teams: {
            ...teams,
            [currentBidder]: {
              ...team,
              purse: parseFloat((team.purse - currentBid).toFixed(2)),
              squad: [...team.squad, { ...currentPlayer, soldPrice: currentBid }],
            },
          },
          remaining: remaining.filter(p => p.id !== currentPlayer.id),
          auctioned: [...auctioned, soldEntry],
          currentPlayer: null,
          currentBid: 0,
          currentBidder: null,
          isRevealed: false,
        })
      },

      unsoldPlayer() {
        const { currentPlayer, remaining, auctioned } = get()
        if (!currentPlayer) return
        set({
          remaining: remaining.filter(p => p.id !== currentPlayer.id),
          auctioned: [...auctioned, { player: currentPlayer, status: 'unsold', timestamp: Date.now() }],
          currentPlayer: null,
          currentBid: 0,
          currentBidder: null,
          isRevealed: false,
        })
      },

      resetCurrentPlayer() {
        set({ currentPlayer: null, currentBid: 0, currentBidder: null, isRevealed: false })
      },

      hardReset() {
        set({
          phase: 'setup',
          teams: initialTeams,
          pool: ALL_POOL_PLAYERS,
          remaining: [],
          auctioned: [],
          currentPlayer: null,
          currentBid: 0,
          currentBidder: null,
          isRevealed: false,
          categoryFilter: 'all',
        })
      },
    }),
    {
      name: 'dfl-auction-store',
      version: 2,
      storage: smartStorage,
      onRehydrateStorage: () => (rehydratedState) => {
        if (!rehydratedState) return
        const correctedTeams = { ...rehydratedState.teams }
        TEAMS.forEach(team => {
          if (!correctedTeams[team.id]) return
          const defaultReleases = team.defaultReleases || []
          const releasedValue = defaultReleases.reduce((sum, id) => {
            const p = team.players.find(p => p.id === id)
            return sum + (p ? p.price : 0)
          }, 0)
          const spentOnSquad = (correctedTeams[team.id].squad || []).reduce((s, p) => s + (p.soldPrice || 0), 0)
          correctedTeams[team.id] = {
            ...correctedTeams[team.id],
            releases: defaultReleases,
            purse: parseFloat((team.basePurse + releasedValue - spentOnSquad).toFixed(2)),
          }
        })
        useAuctionStore.setState({ teams: correctedTeams })
      },
    }
  )
)
