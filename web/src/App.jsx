import { useEffect, useState } from "react"

function App() {
  const [visits, setVisits] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:42000";

  const fetchVisits = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${apiBase}/visits`, { credentials: "include" })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setVisits(json.visits ?? json.visits)
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisits()
  }, [])

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4 font-mono">
      <div className="w-full max-w-lg">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-green-400 mb-1">$ visit-counter</h1>
          <p className="text-zinc-500 text-sm">→ tracking page visits</p>
        </div>

        <div className="bg-zinc-900 border-2 border-zinc-800 rounded-lg p-6">
          {loading ? (
            <div className="py-8">
              <p className="text-zinc-400">[loading...]</p>
            </div>
          ) : error ? (
            <div className="py-8">
              <p className="text-red-400">✗ error: {error}</p>
            </div>
          ) : (
            <div className="py-8">
              <p className="text-zinc-500 text-sm mb-2">visits:</p>
              <p className="text-6xl font-bold text-green-400 tabular-nums">
                {visits ?? "—"}
              </p>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-zinc-800">
            <button
              onClick={fetchVisits}
              disabled={loading}
              className="w-full px-4 py-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 rounded font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "[refreshing...]" : "[refresh]"}
            </button>
          </div>

          <div className="mt-4 p-3 bg-zinc-800/50 border border-zinc-800 rounded">
            <p className="text-xs text-zinc-400">
              <span className="text-green-400">*</span> GET /visits increments counter
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App