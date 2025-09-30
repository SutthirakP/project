"use client";
import { useEffect, useState } from "react";

type Counter = { id: number; name: string; value: number };

export default function Home() {
  const [counter, setCounter] = useState<Counter | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const API = process.env.NEXT_PUBLIC_API_URL!;

  const fetchCounter = async () => {
    setLoading(true);
    const res = await fetch(`${API}/counter`, { cache: "no-store" });
    const data = await res.json();
    setCounter(data);
    setLoading(false);
  };

  const increment = async () => {
    setBusy(true);
    const res = await fetch(`${API}/counter/increment`, { method: "POST" });
    const data = await res.json();
    setCounter(data);
    setBusy(false);
  };

  const reset = async () => {
    setBusy(true);
    const res = await fetch(`${API}/counter/reset`, { method: "POST" });
    const data = await res.json();
    setCounter(data);
    setBusy(false);
  };

  useEffect(() => {
    fetchCounter();
  }, []);

  if (loading) return <main className="p-8 text-xl">Loading…</main>;

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow p-8 text-center space-y-6 max-w-sm w-full">
        <h1 className="text-black text-3xl font-semibold">Counter</h1>
        <p className="text-black text-6xl font-bold">{counter?.value ?? 0}</p>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={increment}
            disabled={busy}
            className="px-6 py-3 rounded-xl bg-black text-white hover:opacity-90 disabled:opacity-50 transition"
          >
            Click Me!
          </button>

          <button
            onClick={reset}
            disabled={busy}
            className="px-4 py-3 rounded-xl border border-black text-black hover:bg-gray-100 disabled:opacity-50 transition"
          >
            Reset
          </button>
        </div>

        <button
          onClick={fetchCounter}
          className="text-black mt-4 text-sm underline opacity-70"
        >
          refresh
        </button>
      </div>
    </main>
  );
}
