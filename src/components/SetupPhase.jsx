import { useState } from 'react'
import { useAuctionStore, isTestMode, enterTestMode, exitTestMode } from '../store/auctionStore'

const ROLE_COLORS = {
  Batter: 'bg-blue-900 text-blue-200',
  WK: 'bg-purple-900 text-purple-200',
  Allrounder: 'bg-green-900 text-green-200',
  Bowler: 'bg-red-900 text-red-200',
}

function formatPrice(cr) {
  if (cr >= 1) return `₹${cr.toFixed(cr % 1 === 0 ? 0 : 2)} CR`
  return `₹${Math.round(cr * 100)}L`
}

function TeamReleaseCard({ team, isExpanded, onToggle }) {
  const toggleRelease = useAuctionStore(s => s.toggleRelease)

  const releaseCount = team.releases.length
  const releasedValue = team.releases.reduce((sum, id) => {
    const p = team.retainedPlayers.find(rp => rp.id === id)
    return sum + (p ? p.price : 0)
  }, 0)

  return (
    <div className="relative rounded-xl border border-white/10 bg-[#13131a]">
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center justify-between cursor-pointer rounded-xl"
        style={{ backgroundColor: team.color }}
        onClick={onToggle}
      >
        <div>
          <div className="font-bold text-white text-lg">{team.name}</div>
          <div className="text-white/70 text-sm">
            Base purse: {formatPrice(team.basePurse)} &nbsp;|&nbsp;
            Releases: {releaseCount}/6 (+{formatPrice(releasedValue)}) &nbsp;|&nbsp;
            <span className="font-semibold text-white">Final: {formatPrice(team.purse)}</span>
          </div>
        </div>
        <span className="text-white text-xl">{isExpanded ? '▲' : '▼'}</span>
      </div>

      {/* Player list — floats over content below */}
      {isExpanded && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border border-white/20 bg-[#1a1a2a] shadow-2xl shadow-black/60 p-3 grid grid-cols-1 gap-1 max-h-80 overflow-y-auto">
          {['Batter', 'WK', 'Allrounder', 'Bowler'].map(role => {
            const players = team.retainedPlayers.filter(p => p.role === role)
            if (!players.length) return null
            return (
              <div key={role}>
                <div className="text-xs text-gray-500 uppercase tracking-widest mb-1 mt-2">{role}s</div>
                {players.map(player => {
                  const isReleased = team.releases.includes(player.id)
                  const canRelease = !player.isReplacement
                  return (
                    <div
                      key={player.id}
                      onClick={() => canRelease && toggleRelease(team.id, player.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg mb-1 transition-all
                        ${canRelease ? 'cursor-pointer hover:brightness-110' : 'cursor-not-allowed opacity-50'}
                        ${isReleased ? 'bg-red-900/60 border border-red-500' : 'bg-white/5 border border-white/10'}
                      `}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ROLE_COLORS[player.role]}`}>
                          {player.role === 'Allrounder' ? 'AR' : player.role}
                        </span>
                        <span className="text-white font-medium">{player.name}</span>
                        {player.isReplacement && (
                          <span className="text-xs bg-yellow-900 text-yellow-300 px-1.5 rounded">REPL</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-gray-400 text-sm">{player.iplTeam}</span>
                        <span className="text-yellow-400 font-semibold text-sm">{formatPrice(player.price)}</span>
                        {canRelease && (
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${isReleased ? 'bg-red-500 text-white' : 'bg-white/10 text-gray-400'}`}>
                            {isReleased ? 'RELEASE ✓' : 'KEEP'}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
          {releaseCount >= 6 && (
            <div className="text-center text-red-400 text-xs mt-2 font-medium">Max 6 releases reached</div>
          )}
          {releaseCount === 0 && (
            <div className="text-center text-gray-500 text-xs mt-2">Click players to release them (max 6)</div>
          )}
        </div>
      )}
    </div>
  )
}

export default function SetupPhase() {
  const teams = useAuctionStore(s => s.teams)
  const startAuction = useAuctionStore(s => s.startAuction)
  const hardReset = useAuctionStore(s => s.hardReset)

  const [expandedTeamId, setExpandedTeamId] = useState(null)

  const teamList = Object.values(teams)
  const totalReleases = teamList.reduce((sum, t) => sum + t.releases.length, 0)

  const testMode = isTestMode()

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Test mode banner */}
      {testMode && (
        <div className="bg-orange-600 text-white text-sm font-bold flex items-center justify-between px-6 py-2">
          <span>🧪 TEST MODE — nothing is being saved. Your real data is safe.</span>
          <button onClick={exitTestMode} className="underline hover:no-underline text-white/90">
            Exit Test Mode
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-[#0a0a0f] via-[#1a1a2e] to-[#0a0a0f] border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="w-24 shrink-0" />
        <div className="text-center flex-1">
          <div className="text-[#d4a017] text-4xl font-bold tracking-wide uppercase" style={{ fontFamily: "'Cinzel Decorative', serif" }}>Delulu Fantasy League</div>
          <h1 className="text-3xl font-bold text-white">Season 2 — Pre-Auction Setup</h1>
          <p className="text-gray-400 text-sm mt-1">
            Each team can release up to 6 non-replacement players. Released players go into the auction pool and their price is added to the team's purse.
          </p>
        </div>
        <div className="text-right w-24 shrink-0">
          <div className="text-gray-400 text-sm">Total releases so far</div>
          <div className="text-4xl font-bold text-[#d4a017]">{totalReleases}</div>
        </div>
      </div>

      {/* Team cards */}
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8 items-start" style={{ zIndex: 0 }}>
          {teamList.map(team => (
            <TeamReleaseCard
              key={team.id}
              team={team}
              isExpanded={expandedTeamId === team.id}
              onToggle={() => setExpandedTeamId(expandedTeamId === team.id ? null : team.id)}
            />
          ))}
        </div>

        {/* Summary bar */}
        <div className="bg-[#13131a] rounded-xl border border-white/10 p-4 mb-6">
          <div className="text-gray-400 text-sm mb-3 font-semibold uppercase tracking-widest">Purse Summary</div>

          {/* Column headers */}
          <div className="grid grid-cols-5 gap-2 mb-2 px-1">
            <div className="text-gray-600 text-xs uppercase tracking-wider">Team</div>
            <div className="text-gray-600 text-xs uppercase tracking-wider text-center">Last Season</div>
            <div className="text-gray-600 text-xs uppercase tracking-wider text-center">BLR Bonus</div>
            <div className="text-gray-600 text-xs uppercase tracking-wider text-center">Releases</div>
            <div className="text-gray-600 text-xs uppercase tracking-wider text-center">Total Purse</div>
          </div>

          <div className="space-y-1.5">
            {teamList.map(team => {
              const BENGALURU_BONUS = 11.3
              const lastSeasonBalance = parseFloat((team.basePurse - BENGALURU_BONUS).toFixed(2))
              const releasedMoney = team.releases.reduce((s, id) => {
                const p = team.retainedPlayers.find(rp => rp.id === id)
                return s + (p ? p.price : 0)
              }, 0)
              const total = parseFloat((lastSeasonBalance + BENGALURU_BONUS + releasedMoney).toFixed(2))

              return (
                <div key={team.id} className="grid grid-cols-5 gap-2 items-center rounded-lg overflow-hidden">
                  {/* Team name */}
                  <div className="text-xs text-white font-bold px-3 py-2 rounded-lg" style={{ backgroundColor: team.color }}>
                    {team.shortName}
                  </div>
                  {/* Last season */}
                  <div className="bg-black/30 px-3 py-2 rounded-lg text-center">
                    <div className="text-blue-300 font-semibold text-sm">{formatPrice(lastSeasonBalance)}</div>
                  </div>
                  {/* Bengaluru bonus */}
                  <div className="bg-black/30 px-3 py-2 rounded-lg text-center">
                    <div className="text-yellow-400 font-semibold text-sm">+{formatPrice(BENGALURU_BONUS)}</div>
                  </div>
                  {/* Releases */}
                  <div className={`px-3 py-2 rounded-lg text-center transition-colors ${releasedMoney > 0 ? 'bg-green-900/40 border border-green-700/50' : 'bg-black/30'}`}>
                    <div className={`font-semibold text-sm ${releasedMoney > 0 ? 'text-green-400' : 'text-gray-600'}`}>
                      {releasedMoney > 0 ? `+${formatPrice(releasedMoney)}` : '—'}
                    </div>
                    {team.releases.length > 0 && (
                      <div className="text-gray-500 text-xs">{team.releases.length} player{team.releases.length > 1 ? 's' : ''}</div>
                    )}
                  </div>
                  {/* Total */}
                  <div className="bg-black/40 border border-white/10 px-3 py-2 rounded-lg text-center">
                    <div className="text-[#d4a017] font-bold text-sm">{formatPrice(total)}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Released Players Section */}
        <div className="bg-[#13131a] rounded-xl border border-white/10 p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-gray-400 text-sm font-semibold uppercase tracking-widest">Released Players</div>
            <div className="text-gray-500 text-xs">{totalReleases} player{totalReleases !== 1 ? 's' : ''} released across all teams</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {teamList.map(team => {
              const releasedPlayers = team.releases.map(id =>
                team.retainedPlayers.find(p => p.id === id)
              ).filter(Boolean)

              return (
                <div key={team.id} className="rounded-lg overflow-hidden border border-white/5">
                  {/* Team header */}
                  <div className="px-3 py-2 flex items-center justify-between" style={{ backgroundColor: team.color }}>
                    <span className="text-white font-bold text-sm">{team.shortName}</span>
                    <span className="text-white/70 text-xs">{releasedPlayers.length}/6</span>
                  </div>

                  {/* Player rows */}
                  <div className="divide-y divide-white/5">
                    {releasedPlayers.length === 0 ? (
                      <div className="px-3 py-3 text-gray-600 text-xs italic text-center">No releases</div>
                    ) : (
                      releasedPlayers.map(player => (
                        <div key={player.id} className="px-3 py-2 flex items-center justify-between bg-black/20 hover:bg-black/30 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 font-medium ${ROLE_COLORS[player.role]}`}>
                              {player.role === 'Allrounder' ? 'AR' : player.role === 'Batter' ? 'BAT' : player.role}
                            </span>
                            <span className="text-white text-sm truncate">{player.name}</span>
                          </div>
                          <span className="text-red-400 font-semibold text-xs shrink-0 ml-2">
                            {formatPrice(player.price)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Team release total */}
                  {releasedPlayers.length > 0 && (
                    <div className="px-3 py-1.5 bg-black/40 flex justify-between items-center border-t border-white/5">
                      <span className="text-gray-500 text-xs">Release purse</span>
                      <span className="text-green-400 font-bold text-xs">
                        +{formatPrice(releasedPlayers.reduce((s, p) => s + p.price, 0))}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={hardReset}
              className="px-4 py-2 rounded-lg bg-red-900/40 border border-red-700 text-red-300 hover:bg-red-900/70 transition-colors text-sm"
            >
              Reset All
            </button>
            {!testMode ? (
              <button
                onClick={enterTestMode}
                className="px-4 py-2 rounded-lg bg-orange-900/40 border border-orange-700 text-orange-300 hover:bg-orange-900/70 transition-colors text-sm"
              >
                🧪 Test Mode
              </button>
            ) : (
              <button
                onClick={exitTestMode}
                className="px-4 py-2 rounded-lg bg-orange-600 border border-orange-500 text-white hover:bg-orange-500 transition-colors text-sm font-bold"
              >
                Exit Test Mode
              </button>
            )}
          </div>
          <button
            onClick={startAuction}
            className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#d4a017] to-[#f0c040] text-black font-bold text-lg hover:brightness-110 transition-all shadow-lg shadow-yellow-900/30"
          >
            Start Auction →
          </button>
        </div>
      </div>
    </div>
  )
}
