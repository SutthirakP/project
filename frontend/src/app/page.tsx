"use client";
import { useEffect, useState } from "react";

type Counter = { id: number; name: string; value: number };

type History = {
  id: number;
  createdAt: string;
  eventType: string;
  value: number;
};

export default function Home() {
  const [counter, setCounter] = useState<Counter | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [history, setHistory] = useState<History[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  // combo / effect
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastClickAt, setLastClickAt] = useState<number | null>(null);
  const [crit, setCrit] = useState(false);
  const [pop, setPop] = useState(false);

  const [auto, setAuto] = useState(false);
  const [totalClicks, setTotalClicks] = useState(0);
  const [showCelebrate, setShowCelebrate] = useState(false);

  const API = process.env.NEXT_PUBLIC_API_URL!;

  const fetchCounter = async () => {
    setLoading(true);
    const res = await fetch(`${API}/counter`, { cache: "no-store" });
    const data = await res.json();
    setCounter(data);
    setLoading(false);
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    const res = await fetch(`${API}/history`, { cache: "no-store" });
    const data = await res.json();
    setHistory(data);
    setHistoryLoading(false);
  };

  // ---- helper: common click effect ----
  const handleClickCommon = (isCrit: boolean) => {
    setCrit(isCrit);

    const now = Date.now();
    const COMBO_WINDOW = 1500;
    setCombo((prev) => {
      let next = 1;
      if (lastClickAt && now - lastClickAt < COMBO_WINDOW) {
        next = prev + 1;
      }
      setMaxCombo((m) => Math.max(m, next));
      return next;
    });
    setLastClickAt(now);

    setPop(true);
    setTimeout(() => setPop(false), 180);

    setTotalClicks((prev) => {
      const next = prev + 1;
      if (next % 50 === 0) {
        setShowCelebrate(true);
        setTimeout(() => setShowCelebrate(false), 1200);
      }
      return next;
    });
  };

  // ⭐ helper: อัปเดต history แบบ optimistic
  const pushHistoryOptimistic = (eventType: string, value: number) => {
    const fakeId = Date.now();
    const createdAt = new Date().toISOString();
    setHistory((prev) => [
      { id: fakeId, createdAt, eventType, value },
      ...prev,
    ]);
  };

  // ---- ACTIONS ----
  const increment = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const isCrit = Math.random() < 0.15;
      const amount = isCrit ? 5 : 1;

      const res = await fetch(
        `${API}/counter/increment?amount=${amount}`,
        { method: "POST" }
      );
      const data = await res.json();
      setCounter(data);

      // เขียน DB เสร็จแล้ว → ดึง history ใหม่ได้เลย
      await fetchHistory();

      handleClickCommon(isCrit);
    } finally {
      setBusy(false);
    }
  };

  const decrement = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/counter/decrement`, {
        method: "POST",
      });
      const data = await res.json();
      setCounter(data);
      await fetchHistory();

      setCombo(0);
      setLastClickAt(null);
      setCrit(false);
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/counter/reset`, { method: "POST" });
      const data = await res.json();
      setCounter(data);
      await fetchHistory();

      setCombo(0);
      setLastClickAt(null);
      setCrit(false);
    } finally {
      setBusy(false);
    }
  };

  // ---- EFFECTS ----
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => {
      if (!busy) increment();
    }, 800);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, busy]);

  useEffect(() => {
    if (combo === 0 || !lastClickAt) return;
    const timer = setTimeout(() => {
      const diff = Date.now() - lastClickAt;
      if (diff >= 5000) {
        setCombo(0);
        setCrit(false);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [combo, lastClickAt]);

  // โหลดครั้งแรก → sync counter + history จาก DB
  useEffect(() => {
    (async () => {
      await Promise.all([fetchCounter(), fetchHistory()]);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-black text-white text-xl">
        Loading…
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-neutral-900 to-neutral-800 text-white flex items-center justify-center relative overflow-hidden">
      {/* Celebration overlay */}
      {showCelebrate && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="text-6xl font-extrabold text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.9)] animate-[floatUp_1.2s_ease-out_forwards]">
            ✨ x50!
          </div>
        </div>
      )}

      {/* History drawer button */}
      <button
        onClick={() => setShowHistory(true)}
        className="fixed top-6 right-6 z-30 w-11 h-11 rounded-full border border-white/30 bg-white/5 flex flex-col items-center justify-center gap-1 hover:bg-white/10 transition"
      >
        <span className="w-5 h-[2px] bg-white rounded-full" />
        <span className="w-5 h-[2px] bg-white rounded-full" />
        <span className="w-5 h-[2px] bg-white rounded-full" />
      </button>

      {/* History drawer */}
      <div
        className={`fixed inset-y-0 right-0 w-80 bg-neutral-950/95 border-l border-white/10 z-40 transform transition-transform duration-300 ${
          showHistory ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h2 className="text-lg font-semibold">History</h2>
          <button
            onClick={() => setShowHistory(false)}
            className="text-sm text-gray-300 hover:text-white"
          >
            ✕
          </button>
        </div>
        <div className="p-4">
          {historyLoading ? (
            <p className="text-sm text-gray-400">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-400">No history yet.</p>
          ) : (
            <ul className="max-h-[calc(100vh-90px)] overflow-y-auto space-y-1 text-sm">
              {history.map((h) => {
                const color =
                  h.eventType.includes("Critical")
                    ? "text-yellow-300"
                    : h.eventType.includes("Decrease")
                    ? "text-red-300"
                    : h.eventType.includes("Reset")
                    ? "text-gray-300"
                    : "text-emerald-300";

                return (
                  <li
                    key={h.id}
                    className="flex justify-between border-b border-white/10 pb-1"
                  >
                    <span className={color}>{h.eventType}</span>
                    <span>→ {h.value}</span>
                    <span className="text-[10px] text-gray-400">
                      {new Date(h.createdAt).toLocaleTimeString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Main card */}
      <div className="relative bg-neutral-950/70 border border-white/15 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.8)] px-10 py-10 w-full max-w-md">
        {combo > 1 && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2">
            <div className="px-4 py-1 rounded-full bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 text-white text-xs font-bold shadow-lg">
              COMBO x{combo}
            </div>
          </div>
        )}

        <h1 className="text-center text-3xl font-semibold tracking-wide mb-6">
          Click Counter
        </h1>

        <div className="flex flex-col items-center gap-2 mb-6">
          <p
            className={`text-6xl font-extrabold transition-all duration-150 ${
              pop
                ? "scale-125 text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.9)]"
                : "scale-100 text-white"
            }`}
          >
            {counter?.value ?? 0}
          </p>

          {crit && (
            <p className="text-xs font-semibold text-yellow-300 animate-pulse">
              ⭐ CRITICAL HIT +5
            </p>
          )}

          {combo > 1 && (
            <div className="mt-3 flex flex-col items-center gap-1 w-full">
              <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-yellow-300 via-orange-500 to-red-600 transition-all duration-300"
                  style={{ width: `${Math.min(combo * 12, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-400">
                Max Combo: {maxCombo}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-4 mb-5">
          <button
            onClick={decrement}
            disabled={busy}
            className="px-5 py-3 rounded-2xl border border-white/40 text-white/90 hover:bg-white/10 disabled:opacity-40 transition"
          >
            -1
          </button>

          <button
            onClick={increment}
            disabled={busy}
            className={`px-8 py-3 rounded-2xl bg-white text-black font-semibold shadow-[0_12px_35px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(255,255,255,0.35)] disabled:opacity-40 transition transform ${
              pop ? "scale-105" : "scale-100"
            }`}
          >
            Click Me!
          </button>

          <button
            onClick={reset}
            disabled={busy}
            className="px-5 py-3 rounded-2xl border border-white/40 text-white/90 hover:bg-white/10 disabled:opacity-40 transition"
          >
            Reset
          </button>
        </div>

        <div className="flex justify-center">
          <button
            onClick={() => setAuto((prev) => !prev)}
            className={`px-5 py-2 rounded-full text-xs font-semibold tracking-wide transition ${
              auto
                ? "bg-red-500 text-white shadow-[0_0_20px_rgba(248,113,113,0.7)] animate-pulse"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {auto ? "Stop Auto Click" : "Start Auto Click"}
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes floatUp {
          0% {
            transform: translateY(0) scale(0.8);
            opacity: 1;
          }
          100% {
            transform: translateY(-60px) scale(1.4);
            opacity: 0;
          }
        }
      `}</style>
    </main>
  );
}
