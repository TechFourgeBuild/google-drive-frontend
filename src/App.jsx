import { useEffect, useState } from 'react'
import Auth from './Auth'
import Drive from './Drive'
import { refresh } from './api'
import { useAuth } from './store'

export default function App() {
  const token = useAuth((s) => s.token)
  const [booting, setBooting] = useState(true)

  // On first load, try to restore the session from the refresh cookie.
  useEffect(() => {
    refresh().finally(() => setBooting(false))
  }, [])

  if (booting) return <p className="p-6 text-sm text-stone-400">Loading…</p>
  return token ? <Drive /> : <Auth />
}