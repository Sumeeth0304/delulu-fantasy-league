import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuctionStore, getSquadStats, checkLimits, isForeign, isTestMode, exitTestMode } from '../store/auctionStore'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(cr) {
  if (cr === 0) return '₹0'
  if (cr >= 1) return `₹${parseFloat(cr.toFixed(2))} CR`
  return `₹${Math.round(cr * 100)}L`
}

const ROLE_COLORS = {
  Batter:     { bg: 'bg-blue-800',   text: 'text-blue-100',   border: 'border-blue-500' },
  WK:         { bg: 'bg-purple-800', text: 'text-purple-100', border: 'border-purple-500' },
  Allrounder: { bg: 'bg-green-800',  text: 'text-green-100',  border: 'border-green-500' },
  Bowler:     { bg: 'bg-red-800',    text: 'text-red-100',    border: 'border-red-500' },
}

const CATEGORY_LABELS = {
  all:        { label: 'All Players',     color: 'bg-white/10' },
  new:        { label: 'New Players',     color: 'bg-blue-800' },
  bengaluru:  { label: 'Bengaluru Lions', color: 'bg-yellow-700' },
  unsold:     { label: 'Unsold (S1)',     color: 'bg-gray-700' },
  released:   { label: 'Released',        color: 'bg-red-800' },
}

const PHASE_LABELS = {
  phase1: { label: 'Phase 1 — Top Tier',  color: 'bg-yellow-600', dot: '🥇' },
  phase2: { label: 'Phase 2 — Mid Tier',  color: 'bg-blue-700',   dot: '🥈' },
  phase3: { label: 'Phase 3 — Low Tier',  color: 'bg-gray-600',   dot: '🥉' },
}

// ─── Team Card ─────────────────────────────────────────────────────────────────

function TeamCard({ team, isLeader, onSelect, currentPlayer }) {
  const retained = team.retainedPlayers.filter(p => !team.releases.includes(p.id))
  const fullSquad = [...retained, ...team.squad]
  const stats = getSquadStats(fullSquad)
  const warnings = currentPlayer ? checkLimits(fullSquad, currentPlayer) : []
  const cannotBuyOwn = currentPlayer?.releasedBy === team.id
  const canAfford = currentPlayer ? team.purse >= 0 : true

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      onClick={() => !cannotBuyOwn && onSelect(team.id)}
      className={`rounded-xl overflow-hidden border-2 transition-all cursor-pointer select-none
        ${isLeader ? 'border-yellow-400 shadow-lg shadow-yellow-400/30 scale-[1.02]' : 'border-white/10 hover:border-white/30'}
        ${cannotBuyOwn ? 'opacity-40 cursor-not-allowed' : ''}
      `}
    >
      {/* Team header */}
      <div className="px-3 py-2 flex items-center justify-between" style={{ backgroundColor: team.color }}>
        <div>
          <div className="text-white font-bold text-sm leading-tight">{team.name}</div>
          <div className="text-white/70 text-xs">{team.shortName}</div>
        </div>
        {isLeader && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="bg-yellow-400 text-black text-xs font-black px-2 py-0.5 rounded-full"
          >
            LEADING
          </motion.div>
        )}
        {cannotBuyOwn && (
          <div className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            RELEASED
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="bg-[#13131a] px-3 py-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-gray-400 text-xs">Purse</span>
          <span className={`font-bold text-sm ${team.purse < 2 ? 'text-red-400' : 'text-[#d4a017]'}`}>
            {fmt(team.purse)}
          </span>
        </div>
        <div className="flex gap-2 text-xs text-gray-500">
          <span title="Squad size">👤 {stats.total}/18</span>
          <span title="Batters+WK">🏏 {stats.batters + stats.wks}/6</span>
          <span title="Allrounders">⚡ {stats.allrounders}/6</span>
          <span title="Bowlers">🎳 {stats.bowlers}/6</span>
          <span title="Foreign">🌍 {stats.foreign}/6</span>
        </div>
        {warnings.length > 0 && (
          <div className="mt-1 text-yellow-400 text-xs">⚠ {warnings[0]}</div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Player Spotlight ──────────────────────────────────────────────────────────

function PlayerSpotlight({ player, isRevealed, onReveal }) {
  const rc = ROLE_COLORS[player.role] || ROLE_COLORS.Batter

  return (
    <div className="flex flex-col items-center justify-center h-full">
      {!isRevealed ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="text-8xl mb-6">🎴</div>
          <div className="text-gray-400 text-lg mb-2">Player drawn — ready to reveal</div>
          <div className={`inline-block px-4 py-1 rounded-full text-sm font-medium mb-6 ${rc.bg} ${rc.text}`}>
            {player.role}
          </div>
          <br />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onReveal}
            className="px-10 py-4 rounded-xl bg-gradient-to-r from-[#d4a017] to-[#f0c040] text-black font-black text-xl shadow-xl shadow-yellow-900/40"
          >
            REVEAL
          </motion.button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="text-center w-full max-w-sm"
        >
          {/* Category badge */}
          <div className="mb-3">
            <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest
              ${player.category === 'new' ? 'bg-blue-700 text-blue-100' : ''}
              ${player.category === 'bengaluru' ? 'bg-yellow-700 text-yellow-100' : ''}
              ${player.category === 'unsold' ? 'bg-gray-700 text-gray-100' : ''}
              ${player.category === 'released' ? 'bg-red-700 text-red-100' : ''}
            `}>
              {player.category === 'new' && '✨ New Player'}
              {player.category === 'bengaluru' && '🦁 Bengaluru Lions'}
              {player.category === 'unsold' && '📋 Unsold S1'}
              {player.category === 'released' && '🔓 Released'}
            </span>
          </div>

          {/* Name */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-5xl font-black text-white mb-2 leading-tight"
          >
            {player.name}
          </motion.div>

          {/* Role + IPL team + country */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="flex items-center justify-center gap-2 mb-4 flex-wrap"
          >
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${rc.bg} ${rc.text}`}>
              {player.role}
            </span>
            <span className="bg-white/10 text-white px-3 py-1 rounded-full text-sm">{player.iplTeam}</span>
            <span className="bg-white/10 text-gray-300 px-3 py-1 rounded-full text-sm">{player.country}</span>
            {isForeign(player.country) && (
              <span className="bg-indigo-700 text-indigo-100 px-3 py-1 rounded-full text-sm font-semibold">FOREIGN</span>
            )}
          </motion.div>

          {/* Base price */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            className="text-gray-400 text-sm"
          >
            Base price: <span className="text-[#d4a017] font-bold">{fmt(player.basePrice)}</span>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}

// ─── Bid Console ───────────────────────────────────────────────────────────────

function BidConsole() {
  const { currentPlayer, currentBid, currentBidder, isRevealed, teams,
    raiseBid, setBidder, soldPlayer, unsoldPlayer, setCustomBid } = useAuctionStore()
  const [customSetInput, setCustomSetInput] = useState('')
  const [customRaiseInput, setCustomRaiseInput] = useState('')

  const bidder = currentBidder ? teams[currentBidder] : null

  const RAISE_BUTTONS = [
    { label: '+10L', amt: 0.10 },
    { label: '+25L', amt: 0.25 },
    { label: '+50L', amt: 0.50 },
    { label: '+75L', amt: 0.75 },
    { label: '+1CR', amt: 1.0 },
    { label: '+2CR', amt: 2.0 },
    { label: '+5CR', amt: 5.0 },
    { label: '+10CR', amt: 10.0 },
  ]

  if (!currentPlayer || !isRevealed) return null

  return (
    <div className="space-y-4">
      {/* Current bid display */}
      <div className="text-center bg-black/40 rounded-xl p-4 border border-white/10">
        <div className="text-gray-400 text-xs uppercase tracking-widest mb-1">Current Bid</div>
        <motion.div
          key={currentBid}
          initial={{ scale: 1.2, color: '#f0c040' }}
          animate={{ scale: 1, color: '#d4a017' }}
          className="text-5xl font-black"
          style={{ color: '#d4a017' }}
        >
          {fmt(currentBid)}
        </motion.div>
        {bidder && (
          <motion.div
            key={currentBidder}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 inline-flex items-center gap-2 px-4 py-1 rounded-full text-white font-bold text-sm"
            style={{ backgroundColor: bidder.color }}
          >
            🏆 {bidder.name}
          </motion.div>
        )}
        {!bidder && (
          <div className="text-gray-500 text-sm mt-2">No bidder selected</div>
        )}
      </div>

      {/* Raise buttons */}
      <div>
        <div className="text-gray-500 text-xs uppercase tracking-widest mb-2">Raise Bid</div>
        <div className="grid grid-cols-4 gap-2">
          {RAISE_BUTTONS.map(({ label, amt }) => (
            <button
              key={label}
              onClick={() => raiseBid(amt)}
              className="py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition-colors border border-white/10 hover:border-white/30"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom raise */}
      <div>
        <div className="text-gray-500 text-xs uppercase tracking-widest mb-2">Raise by Custom Amount (CR)</div>
        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            min="0"
            value={customRaiseInput}
            onChange={e => setCustomRaiseInput(e.target.value)}
            placeholder="e.g. 1.5"
            className="flex-1 bg-black/40 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={() => { if (customRaiseInput) { raiseBid(parseFloat(customRaiseInput)); setCustomRaiseInput('') } }}
            className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm"
          >
            +Raise
          </button>
        </div>
      </div>

      {/* Custom set */}
      <div>
        <div className="text-gray-500 text-xs uppercase tracking-widest mb-2">Set Bid to Exact Amount (CR)</div>
        <div className="flex gap-2">
          <input
            type="number"
            step="0.25"
            min="0"
            value={customSetInput}
            onChange={e => setCustomSetInput(e.target.value)}
            placeholder="e.g. 12.5"
            className="flex-1 bg-black/40 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-yellow-500"
          />
          <button
            onClick={() => { if (customSetInput) { setCustomBid(parseFloat(customSetInput)); setCustomSetInput('') } }}
            className="px-4 py-2 rounded-lg bg-yellow-700 hover:bg-yellow-600 text-white font-bold text-sm"
          >
            Set
          </button>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          onClick={soldPlayer}
          disabled={!currentBidder}
          className="py-3 rounded-xl bg-green-700 hover:bg-green-600 disabled:opacity-30 disabled:cursor-not-allowed text-white font-black text-lg transition-colors shadow-lg shadow-green-900/30"
        >
          SOLD ✓
        </button>
        <button
          onClick={unsoldPlayer}
          className="py-3 rounded-xl bg-red-800 hover:bg-red-700 text-white font-black text-lg transition-colors shadow-lg shadow-red-900/30"
        >
          UNSOLD ✗
        </button>
      </div>
    </div>
  )
}

// ─── Auction Log ───────────────────────────────────────────────────────────────

function AuctionLog({ auctioned, teams }) {
  if (auctioned.length === 0) return (
    <div className="text-gray-600 text-sm text-center py-8">No players auctioned yet</div>
  )
  return (
    <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
      {[...auctioned].reverse().map((entry, i) => {
        const team = entry.soldTo ? teams[entry.soldTo] : null
        return (
          <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm
            ${entry.status === 'unsold' ? 'bg-gray-900/60 border border-gray-700' : 'bg-black/40 border border-white/5'}`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 ${ROLE_COLORS[entry.player.role]?.bg} ${ROLE_COLORS[entry.player.role]?.text}`}>
                {entry.player.role === 'Allrounder' ? 'AR' : entry.player.role.slice(0, 4)}
              </span>
              <span className="text-white truncate">{entry.player.name}</span>
            </div>
            {entry.status === 'unsold' ? (
              <span className="text-gray-500 text-xs shrink-0 ml-2">UNSOLD</span>
            ) : (
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-[#d4a017] font-bold">{fmt(entry.price)}</span>
                <span className="text-xs px-2 py-0.5 rounded text-white font-bold"
                  style={{ backgroundColor: team?.color }}>
                  {team?.shortName}
                </span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Not Auctioned ──────────────────────────────────────────────────────────────

function NotAuctioned({ teams }) {
  const teamList = Object.values(teams)
  const excluded = []
  teamList.forEach(team => {
    team.releases.forEach(pid => {
      const p = team.retainedPlayers.find(rp => rp.id === pid)
      if (p && p.noAuction) {
        excluded.push({ ...p, teamColor: team.color, teamShortName: team.shortName })
      }
    })
  })

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#0a0a0f]">
      <div className="max-w-3xl mx-auto">
        <div className="mb-4">
          <h2 className="text-white font-bold text-lg">Released but Not Auctioned</h2>
          <p className="text-gray-500 text-sm mt-1">
            These players were released by their DFL teams and their purse money has been returned, but they are not entering the auction pool because they are retired or went unsold in the real IPL 2026 auction.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 overflow-hidden">
          <div className="grid grid-cols-4 gap-2 px-4 py-2 bg-[#1a1a2e] text-xs text-gray-500 uppercase tracking-widest font-semibold">
            <div>Player</div>
            <div>Role</div>
            <div>Released By</div>
            <div>Status</div>
          </div>
          {excluded.map(player => (
            <div key={player.id} className="grid grid-cols-4 gap-2 px-4 py-2.5 border-t border-white/5 bg-[#13131a] hover:bg-white/5 transition-colors items-center">
              <div className="text-white text-sm font-medium">{player.name}</div>
              <div>
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ROLE_COLORS[player.role]?.bg} ${ROLE_COLORS[player.role]?.text}`}>
                  {player.role === 'Allrounder' ? 'AR' : player.role === 'Batter' ? 'BAT' : player.role}
                </span>
              </div>
              <div>
                <span className="text-xs px-2 py-0.5 rounded font-bold text-white" style={{ backgroundColor: player.teamColor }}>
                  {player.teamShortName}
                </span>
              </div>
              <div className="text-gray-400 text-xs">
                {player.country === 'India' ? '🏏 Unsold / Retired' : '🌍 Unsold / Retired'}
              </div>
            </div>
          ))}
          {excluded.length === 0 && (
            <div className="px-4 py-6 text-gray-600 text-sm text-center italic">No excluded players</div>
          )}
        </div>

        <div className="mt-3 text-gray-600 text-xs text-right">{excluded.length} player{excluded.length !== 1 ? 's' : ''} excluded from pool</div>
      </div>
    </div>
  )
}

// ─── Squads Database ────────────────────────────────────────────────────────────

function SquadsDatabase({ teams }) {
  const teamList = Object.values(teams)

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#0a0a0f]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {teamList.map(team => {
            const retained = team.retainedPlayers.filter(p => !team.releases.includes(p.id))
            const bought = team.squad

            const totalSpent = bought.reduce((s, p) => s + (p.soldPrice || 0), 0)
            const retainedValue = retained.reduce((s, p) => s + (p.price || 0), 0)

            return (
              <div key={team.id} className="rounded-xl overflow-hidden border border-white/10">
                {/* Team header */}
                <div className="px-3 py-2.5 flex items-center justify-between" style={{ backgroundColor: team.color }}>
                  <div>
                    <div className="text-white font-black text-sm">{team.shortName}</div>
                    <div className="text-white/70 text-xs">{retained.length + bought.length} players · ₹{team.purse.toFixed(2)} CR left</div>
                  </div>
                  <div className="text-right text-xs text-white/70">
                    <div>{retained.length} retained</div>
                    <div>{bought.length} bought</div>
                  </div>
                </div>

                {/* Retained players */}
                {retained.length > 0 && (
                  <>
                    <div className="px-3 py-1 bg-[#1a1a2e] text-xs text-gray-500 uppercase tracking-widest font-semibold border-b border-white/5">
                      Retained
                    </div>
                    {retained.map(player => (
                      <div key={player.id} className="px-3 py-1.5 flex items-center justify-between bg-[#13131a] border-b border-white/5 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-xs px-1 py-0.5 rounded shrink-0 font-medium ${ROLE_COLORS[player.role]?.bg} ${ROLE_COLORS[player.role]?.text}`}>
                            {player.role === 'Allrounder' ? 'AR' : player.role === 'Batter' ? 'BAT' : player.role}
                          </span>
                          <span className="text-white text-xs truncate">{player.name}</span>
                        </div>
                        <span className="text-gray-400 text-xs shrink-0 ml-1">{fmt(player.price)}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* Bought players */}
                {bought.length > 0 && (
                  <>
                    <div className="px-3 py-1 bg-[#1a2a1a] text-xs text-green-600 uppercase tracking-widest font-semibold border-b border-white/5">
                      Bought at Auction
                    </div>
                    {bought.map(player => (
                      <div key={player.id} className="px-3 py-1.5 flex items-center justify-between bg-[#13131a] border-b border-white/5 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-xs px-1 py-0.5 rounded shrink-0 font-medium ${ROLE_COLORS[player.role]?.bg} ${ROLE_COLORS[player.role]?.text}`}>
                            {player.role === 'Allrounder' ? 'AR' : player.role === 'Batter' ? 'BAT' : player.role}
                          </span>
                          <span className="text-white text-xs truncate">{player.name}</span>
                        </div>
                        <span className="text-green-400 text-xs font-bold shrink-0 ml-1">{fmt(player.soldPrice)}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* Empty state */}
                {retained.length === 0 && bought.length === 0 && (
                  <div className="px-3 py-4 text-gray-600 text-xs text-center italic">No players yet</div>
                )}

                {/* Footer totals */}
                <div className="px-3 py-2 bg-black/40 border-t border-white/10 flex justify-between text-xs">
                  <span className="text-gray-500">Retained: <span className="text-gray-300">{fmt(retainedValue)}</span></span>
                  <span className="text-gray-500">Bought: <span className="text-green-400">{fmt(totalSpent)}</span></span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Main Auction Phase ─────────────────────────────────────────────────────────

export default function AuctionPhase() {
  const {
    teams, remaining, auctioned, currentPlayer, currentBid, currentBidder,
    isRevealed, categoryFilter,
    drawPlayer, revealPlayer, setBidder, setCategoryFilter, resetCurrentPlayer,
    hardReset,
  } = useAuctionStore()

  const [view, setView] = useState('auction') // 'auction' | 'squads' | 'excluded'
  const [showPoolList, setShowPoolList] = useState(false)

  const teamList = Object.values(teams)
  const catCounts = {
    all:       remaining.length,
    new:       remaining.filter(p => p.category === 'new').length,
    bengaluru: remaining.filter(p => p.category === 'bengaluru').length,
    unsold:    remaining.filter(p => p.category === 'unsold').length,
    released:  remaining.filter(p => p.category === 'released').length,
    phase1:    remaining.filter(p => p.tier === 'top').length,
    phase2:    remaining.filter(p => p.tier === 'mid').length,
    phase3:    remaining.filter(p => p.tier === 'low').length,
  }

  const soldCount = auctioned.filter(a => a.soldTo).length
  const unsoldCount = auctioned.filter(a => a.status === 'unsold').length

  const testMode = isTestMode()

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {/* Test mode banner */}
      {testMode && (
        <div className="bg-orange-600 text-white text-sm font-bold flex items-center justify-between px-6 py-2 shrink-0">
          <span>🧪 TEST MODE — nothing is being saved.</span>
          <button onClick={exitTestMode} className="underline hover:no-underline text-white/90">
            Exit Test Mode (returns to real data)
          </button>
        </div>
      )}

      {/* Top bar */}
      <div className="bg-[#0d0d15] border-b border-white/10 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-[#d4a017] font-black text-lg">DFL S2</span>
            <span className="text-gray-500 text-sm ml-2">AUCTION</span>
          </div>
          <div className="flex gap-3 text-sm text-gray-400">
            <span>🎯 Remaining: <b className="text-white">{remaining.length}</b></span>
            <span>✅ Sold: <b className="text-green-400">{soldCount}</b></span>
            <span>❌ Unsold: <b className="text-red-400">{unsoldCount}</b></span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex rounded-lg border border-white/10 overflow-hidden text-xs font-semibold">
            <button
              onClick={() => setView('auction')}
              className={`px-3 py-1.5 transition-colors ${view === 'auction' ? 'bg-[#d4a017] text-black' : 'bg-transparent text-gray-400 hover:text-white'}`}
            >
              Auction
            </button>
            <button
              onClick={() => setView('squads')}
              className={`px-3 py-1.5 transition-colors ${view === 'squads' ? 'bg-[#d4a017] text-black' : 'bg-transparent text-gray-400 hover:text-white'}`}
            >
              📋 Squads
            </button>
            <button
              onClick={() => setView('excluded')}
              className={`px-3 py-1.5 transition-colors ${view === 'excluded' ? 'bg-[#d4a017] text-black' : 'bg-transparent text-gray-400 hover:text-white'}`}
            >
              🚫 Not Auctioned
            </button>
          </div>
          <button
            onClick={() => { if (window.confirm('Reset everything?')) hardReset() }}
            className="text-xs text-gray-600 hover:text-red-400 transition-colors px-2 py-1 rounded border border-white/5 hover:border-red-700"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Squads database view */}
      {view === 'squads' && <SquadsDatabase teams={teams} />}

      {/* Not auctioned view */}
      {view === 'excluded' && <NotAuctioned teams={teams} />}

      <div className={`flex flex-1 overflow-hidden ${view !== 'auction' ? 'hidden' : ''}`}>
        {/* LEFT — Team Grid */}
        <div className="w-72 border-r border-white/10 p-3 overflow-y-auto bg-[#0d0d15] flex-shrink-0">
          <div className="text-gray-500 text-xs uppercase tracking-widest mb-3">Teams</div>
          <div className="space-y-2">
            {teamList.map(team => (
              <TeamCard
                key={team.id}
                team={team}
                isLeader={currentBidder === team.id}
                onSelect={setBidder}
                currentPlayer={currentPlayer}
              />
            ))}
          </div>
        </div>

        {/* CENTER — Player Spotlight */}
        <div className="flex-1 flex flex-col">
          {/* Filters */}
          <div className="relative border-b border-white/10 px-4 pt-2 pb-2 space-y-2">
            {/* Phase buttons */}
            <div className="flex gap-2">
              {Object.entries(PHASE_LABELS).map(([key, { label, color, dot }]) => (
                <button
                  key={key}
                  onClick={() => {
                    setCategoryFilter(key)
                    setShowPoolList(prev => categoryFilter === key ? !prev : true)
                  }}
                  className={`flex-1 text-sm py-1.5 rounded-lg font-bold transition-all border
                    ${categoryFilter === key
                      ? `${color} text-white border-white/30 shadow-lg`
                      : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'
                    }`}
                >
                  {dot} {label} ({catCounts[key] ?? 0}) {categoryFilter === key ? (showPoolList ? '▲' : '▼') : ''}
                </button>
              ))}
            </div>
            {/* Category buttons */}
            <div className="flex gap-2 flex-wrap">
              {Object.entries(CATEGORY_LABELS).map(([key, { label, color }]) => (
                <button
                  key={key}
                  onClick={() => {
                    setCategoryFilter(key)
                    setShowPoolList(prev => categoryFilter === key ? !prev : true)
                  }}
                  className={`text-xs px-3 py-1 rounded-full font-semibold transition-all border
                    ${categoryFilter === key
                      ? `${color} text-white border-white/30`
                      : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'
                    }`}
                >
                  {label} ({catCounts[key] ?? 0}) {categoryFilter === key ? (showPoolList ? '▲' : '▼') : ''}
                </button>
              ))}
            </div>

            {/* Pool list dropdown — floats over content below */}
            {showPoolList && (() => {
              const listed =
                categoryFilter === 'all'    ? remaining :
                categoryFilter === 'phase1' ? remaining.filter(p => p.tier === 'top') :
                categoryFilter === 'phase2' ? remaining.filter(p => p.tier === 'mid') :
                categoryFilter === 'phase3' ? remaining.filter(p => p.tier === 'low') :
                remaining.filter(p => p.category === categoryFilter)
              return (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 mx-2 rounded-xl border border-white/20 backdrop-blur-md bg-black/70 shadow-2xl shadow-black/80 max-h-96 overflow-y-auto">
                  <div className="sticky top-0 px-4 py-2 border-b border-white/10 bg-black/50 backdrop-blur-sm flex items-center justify-between rounded-t-xl">
                    <span className="text-xs text-gray-300 font-semibold uppercase tracking-widest">
                      {(PHASE_LABELS[categoryFilter] ?? CATEGORY_LABELS[categoryFilter])?.label} — {listed.length} remaining
                    </span>
                    <button onClick={() => setShowPoolList(false)} className="text-gray-500 hover:text-white text-sm leading-none">✕</button>
                  </div>
                  {listed.length === 0 ? (
                    <div className="px-4 py-6 text-gray-500 text-sm italic text-center">No players remaining in this category</div>
                  ) : (
                    <div className="grid grid-cols-2 gap-px p-2">
                      {listed.map(p => (
                        <div key={p.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 font-medium ${ROLE_COLORS[p.role]?.bg} ${ROLE_COLORS[p.role]?.text}`}>
                              {p.role === 'Allrounder' ? 'AR' : p.role === 'Batter' ? 'BAT' : p.role}
                            </span>
                            <span className="text-white text-sm truncate">{p.name}</span>
                            <span className="text-gray-500 text-xs shrink-0">{p.iplTeam}</span>
                          </div>
                          <span className="text-[#d4a017] text-xs font-semibold shrink-0 ml-2">{fmt(p.basePrice)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })()}
          </div>

          {/* Main spotlight area */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
            <AnimatePresence mode="wait">
              {!currentPlayer ? (
                <motion.div
                  key="draw"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-center"
                >
                  <div className="text-7xl mb-4">🏏</div>
                  <div className="text-gray-500 text-lg mb-6">
                    {remaining.length > 0
                      ? `${remaining.length} players remaining in pool`
                      : '🎉 All players have been auctioned!'}
                  </div>
                  {remaining.length > 0 && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={drawPlayer}
                      className="px-12 py-5 rounded-2xl bg-gradient-to-r from-[#d4a017] to-[#f0c040] text-black font-black text-2xl shadow-2xl shadow-yellow-900/40"
                    >
                      DRAW NEXT PLAYER
                    </motion.button>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key={currentPlayer.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full flex flex-col"
                >
                  <PlayerSpotlight
                    player={currentPlayer}
                    isRevealed={isRevealed}
                    onReveal={revealPlayer}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom — bid console (shown when player revealed) */}
          {currentPlayer && isRevealed && (
            <div className="border-t border-white/10 p-4">
              <BidConsole />
            </div>
          )}

          {/* Skip button when player drawn but not yet sold/unsold */}
          {currentPlayer && (
            <div className="px-4 pb-3 flex justify-end">
              <button
                onClick={resetCurrentPlayer}
                className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
              >
                ← Put back / Skip
              </button>
            </div>
          )}
        </div>

        {/* RIGHT — Auction Log */}
        <div className="w-64 border-l border-white/10 p-3 overflow-y-auto bg-[#0d0d15] flex-shrink-0">
          <div className="text-gray-500 text-xs uppercase tracking-widest mb-3">
            Auction Log ({auctioned.length})
          </div>
          <AuctionLog auctioned={auctioned} teams={teams} />
        </div>
      </div>
    </div>
  )
}
