import { useAuctionStore } from './store/auctionStore'
import SetupPhase from './components/SetupPhase'
import AuctionPhase from './components/AuctionPhase'

export default function App() {
  const phase = useAuctionStore(s => s.phase)
  return phase === 'setup' ? <SetupPhase /> : <AuctionPhase />
}
