import { useState, useMemo } from "react";

const BASE = "https://api.taiwanlottery.com/TLCAPIWeB/Lottery/SuperLotto638Result";

function generatePeriods() {
    const periods = [];
    const now = new Date();
    const endYear = now.getFullYear();
    const endMonth = now.getMonth() + 1;

    let year = endYear - 5;
    let month = endMonth;

    while (true) {
        const startStr = `${year}-${String(month).padStart(2, "0")}`;

        let eYear = year;
        let eMonth = month + 5;
        if (eMonth > 12) { eMonth -= 12; eYear += 1; }

        if (eYear > endYear || (eYear === endYear && eMonth > endMonth)) {
            eYear = endYear;
            eMonth = endMonth;
        }

        const endStr = `${eYear}-${String(eMonth).padStart(2, "0")}`;
        periods.push({ month: startStr, endMonth: endStr });

        if (eYear === endYear && eMonth === endMonth) break;

        month = eMonth + 1;
        if (month > 12) { month -= 12; eYear += 1; }
        year = eYear;
        if (month <= eMonth && year === eYear) year = eYear;
    }

    return periods;
}

export default function App() {
    const PERIODS = useMemo(() => generatePeriods(), []);

    const [phase, setPhase] = useState("idle");
    const [progress, setProgress] = useState(0);
    const [currentPeriod, setCurrentPeriod] = useState("");
    const [currentBatch, setCurrentBatch] = useState(0);
    const [mainFreq, setMainFreq] = useState({});
    const [specialFreq, setSpecialFreq] = useState({});
    const [totalDraws, setTotalDraws] = useState(0);
    const [recommended, setRecommended] = useState({ main: [], special: null });
    const [errors, setErrors] = useState([]);
    const [hoveredMain, setHoveredMain] = useState(null);
    const [hoveredSpecial, setHoveredSpecial] = useState(null);
    const [completedBatches, setCompletedBatches] = useState([]);

    async function fetchAll() {
        setPhase("loading");
        setErrors([]);
        setCompletedBatches([]);
        const mf = {}, sf = {};
        let draws = 0;
        const errs = [];

        for (let i = 0; i < PERIODS.length; i++) {
            const { month, endMonth } = PERIODS[i];
            setCurrentBatch(i + 1);
            setCurrentPeriod(`${month} ～ ${endMonth}`);
            setProgress(Math.round((i / PERIODS.length) * 100));
            try {
                const url = `${BASE}?period&month=${month}&endMonth=${endMonth}&pageNum=1&pageSize=200`;
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const results = data?.content?.superLotto638Res || [];
                draws += results.length;
                for (const { drawNumberSize } of results) {
                    if (!drawNumberSize || drawNumberSize.length < 7) continue;
                    for (let j = 0; j < 6; j++) {
                        const n = drawNumberSize[j];
                        mf[n] = (mf[n] || 0) + 1;
                    }
                    const sp = drawNumberSize[6];
                    sf[sp] = (sf[sp] || 0) + 1;
                }
                setCompletedBatches(prev => [...prev, { month, endMonth, count: results.length, ok: true }]);
            } catch (e) {
                errs.push(`${month}~${endMonth}`);
                setCompletedBatches(prev => [...prev, { month, endMonth, count: 0, ok: false }]);
            }
            await new Promise(r => setTimeout(r, 180));
        }

        setProgress(100);
        setMainFreq(mf);
        setSpecialFreq(sf);
        setTotalDraws(draws);
        setErrors(errs);

        const topMain = Object.entries(mf)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([n]) => Number(n))
            .sort((a, b) => a - b);
        const topSpecial = Object.entries(sf).sort((a, b) => b[1] - a[1])[0];
        setRecommended({ main: topMain, special: topSpecial ? Number(topSpecial[0]) : null });

        await new Promise(r => setTimeout(r, 400));
        setPhase("done");
    }

    const maxMain = Math.max(...Object.values(mainFreq), 1);
    const maxSpecial = Math.max(...Object.values(specialFreq), 1);
    const allMainSorted = Object.entries(mainFreq).map(([n, c]) => ({ n: Number(n), c })).sort((a, b) => b.c - a.c);
    const rank = {};
    allMainSorted.forEach(({ n }, i) => { rank[n] = i + 1; });

    const now = new Date();
    const fiveYearsAgo = new Date(now);
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
    const formatDate = d => `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}`;

    return (
        <div style={{
            minHeight: "100vh",
            background: "#070709",
            color: "#ddd8cc",
            fontFamily: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
            padding: "2.5rem 1.5rem",
            position: "relative",
            overflow: "hidden",
        }}>
            <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes ballIn {
          from { opacity: 0; transform: scale(0.4) translateY(30px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes batchPop {
          0%   { opacity: 0; transform: scale(0.7); }
          60%  { transform: scale(1.15); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes shimmer {
          0%   { background-position: -400px 0; }
          100% { background-position: 400px 0; }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 8px rgba(201,168,76,0.3); }
          50%       { box-shadow: 0 0 24px rgba(201,168,76,0.7); }
        }
        @keyframes barGrow {
          from { transform: scaleY(0); transform-origin: bottom; }
          to   { transform: scaleY(1); transform-origin: bottom; }
        }
      `}</style>

            <div style={{
                position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
                background: "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(180,140,30,0.06) 0%, transparent 65%), radial-gradient(ellipse 50% 40% at 85% 100%, rgba(120,60,160,0.05) 0%, transparent 60%)",
            }} />

            <div style={{ maxWidth: 880, margin: "0 auto", position: "relative", zIndex: 1 }}>

                {/* HEADER */}
                <header style={{ textAlign: "center", marginBottom: "3rem", animation: "fadeSlideUp 0.7s ease both" }}>
                    <div style={{
                        display: "inline-flex", alignItems: "center", gap: "0.75rem",
                        border: "1px solid rgba(201,168,76,0.25)",
                        padding: "0.3rem 1.4rem",
                        fontSize: "0.62rem", letterSpacing: "0.38em",
                        color: "#9a7830", marginBottom: "1.2rem", textTransform: "uppercase",
                    }}>
                        <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c9a84c", display: "inline-block" }} />
                        Taiwan SuperLotto 638
                        <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c9a84c", display: "inline-block" }} />
                    </div>
                    <h1 style={{
                        fontSize: "clamp(2rem, 5.5vw, 3.8rem)",
                        fontWeight: 400, margin: "0 0 0.6rem",
                        lineHeight: 1.05, color: "#f0ead8", letterSpacing: "-0.01em",
                    }}>
                        威力彩號碼分析
                    </h1>
                    <p style={{ color: "#5a5040", fontSize: "0.88rem", margin: 0, letterSpacing: "0.08em" }}>
                        {formatDate(fiveYearsAgo)} — {formatDate(now)}
                        <span style={{ margin: "0 0.6rem", opacity: 0.4 }}>·</span>
                        動態五年區間
                        <span style={{ margin: "0 0.6rem", opacity: 0.4 }}>·</span>
                        {PERIODS.length} 批次
                    </p>
                </header>

                {/* IDLE */}
                {phase === "idle" && (
                    <div style={{ textAlign: "center", padding: "2.5rem 0", animation: "fadeSlideUp 0.6s 0.2s ease both" }}>
                        {/* Period preview */}
                        <div style={{
                            display: "flex", gap: "0.4rem", justifyContent: "center",
                            flexWrap: "wrap", marginBottom: "2.5rem",
                            maxWidth: 620, margin: "0 auto 2.5rem",
                        }}>
                            {PERIODS.map(({ month, endMonth }, i) => (
                                <div key={i} style={{
                                    padding: "0.25rem 0.6rem",
                                    background: "rgba(255,255,255,0.03)",
                                    border: "1px solid rgba(255,255,255,0.07)",
                                    fontSize: "0.62rem", color: "#4a4438",
                                    letterSpacing: "0.05em",
                                    animation: `fadeSlideUp 0.4s ${i * 0.04}s ease both`,
                                }}>
                                    {month}
                                </div>
                            ))}
                        </div>
                        <div style={{
                            width: 100, height: 100, borderRadius: "50%",
                            border: "1px solid rgba(201,168,76,0.2)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            margin: "0 auto 2rem",
                            fontSize: "2.5rem",
                            background: "radial-gradient(circle, rgba(201,168,76,0.06), transparent)",
                        }}>🎱</div>
                        <p style={{ color: "#4a4438", marginBottom: "2.2rem", lineHeight: 2, fontSize: "0.88rem" }}>
                            自動計算 <strong style={{ color: "#9a7830" }}>五年前至今</strong> 的批次區間<br />
                            每 6 個月為一批，共 <strong style={{ color: "#c9a84c" }}>{PERIODS.length} 批次</strong>
                        </p>
                        <button
                            onClick={fetchAll}
                            style={{
                                background: "linear-gradient(135deg, #a87830 0%, #d4aa4a 50%, #a87830 100%)",
                                backgroundSize: "200% 100%",
                                color: "#070709", border: "none",
                                padding: "0.9rem 3.5rem",
                                fontSize: "0.95rem", fontFamily: "inherit",
                                cursor: "pointer", letterSpacing: "0.22em",
                                fontWeight: 700, textTransform: "uppercase",
                                transition: "transform 0.15s, box-shadow 0.15s, background-position 0.4s",
                                boxShadow: "0 4px 28px rgba(168,120,30,0.3)",
                            }}
                            onMouseOver={e => {
                                e.currentTarget.style.transform = "translateY(-2px)";
                                e.currentTarget.style.boxShadow = "0 8px 40px rgba(168,120,30,0.45)";
                                e.currentTarget.style.backgroundPosition = "100% 0";
                            }}
                            onMouseOut={e => {
                                e.currentTarget.style.transform = "";
                                e.currentTarget.style.boxShadow = "0 4px 28px rgba(168,120,30,0.3)";
                                e.currentTarget.style.backgroundPosition = "0% 0";
                            }}
                        >
                            ✦ 開始分析
                        </button>
                    </div>
                )}

                {/* LOADING */}
                {phase === "loading" && (
                    <div style={{ padding: "2rem 0" }}>
                        {/* Progress header */}
                        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
                            <div style={{
                                width: 56, height: 56, borderRadius: "50%",
                                border: "2px solid rgba(201,168,76,0.15)",
                                borderTopColor: "#c9a84c",
                                margin: "0 auto 1.2rem",
                                animation: "spin 1.1s linear infinite",
                            }} />
                            <div style={{ color: "#c9a84c", fontSize: "1.05rem", marginBottom: "0.3rem" }}>
                                批次 {currentBatch} / {PERIODS.length}
                            </div>
                            <div style={{ color: "#4a4438", fontSize: "0.78rem", marginBottom: "1.2rem" }}>
                                {currentPeriod}
                            </div>
                            <div style={{ width: 260, height: 3, background: "rgba(255,255,255,0.05)", margin: "0 auto", borderRadius: 2, overflow: "hidden" }}>
                                <div style={{
                                    height: "100%", width: `${progress}%`,
                                    background: "linear-gradient(90deg, #8a6020, #c9a84c, #8a6020)",
                                    backgroundSize: "200% 100%",
                                    animation: "shimmer 1.5s infinite",
                                    transition: "width 0.3s ease", borderRadius: 2,
                                }} />
                            </div>
                            <div style={{ color: "#3a3028", fontSize: "0.7rem", marginTop: "0.6rem" }}>{progress}%</div>
                        </div>

                        {/* Batch grid */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: `repeat(auto-fill, minmax(90px, 1fr))`,
                            gap: "0.4rem",
                        }}>
                            {PERIODS.map(({ month }, i) => {
                                const completed = completedBatches[i];
                                const isCurrent = i === completedBatches.length;
                                const isPending = i > completedBatches.length;
                                return (
                                    <div key={i} style={{
                                        padding: "0.4rem 0.5rem",
                                        border: `1px solid ${
                                            completed?.ok ? "rgba(201,168,76,0.35)" :
                                                completed && !completed.ok ? "rgba(180,60,60,0.3)" :
                                                    isCurrent ? "rgba(201,168,76,0.2)" :
                                                        "rgba(255,255,255,0.04)"
                                        }`,
                                        background: completed?.ok
                                            ? "rgba(201,168,76,0.07)"
                                            : completed && !completed.ok
                                                ? "rgba(180,60,60,0.06)"
                                                : isCurrent
                                                    ? "rgba(201,168,76,0.03)"
                                                    : "transparent",
                                        textAlign: "center",
                                        animation: completed ? `batchPop 0.35s ease both` : "none",
                                        transition: "all 0.3s",
                                    }}>
                                        <div style={{
                                            fontSize: "0.6rem",
                                            color: completed?.ok ? "#c9a84c" : completed ? "#8a4040" : isCurrent ? "#6a5a30" : "#2a2820",
                                            letterSpacing: "0.05em",
                                        }}>{month}</div>
                                        <div style={{ fontSize: "0.65rem", marginTop: 2, color: "#3a3428" }}>
                                            {completed?.ok ? `✓ ${completed.count}期` : completed ? "✗" : isCurrent ? "⟳" : "·"}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* DONE */}
                {phase === "done" && (
                    <div style={{ animation: "fadeSlideUp 0.5s ease both" }}>

                        {/* Stats */}
                        <div style={{
                            display: "flex", justifyContent: "center", gap: "2.5rem",
                            borderTop: "1px solid rgba(255,255,255,0.06)",
                            borderBottom: "1px solid rgba(255,255,255,0.06)",
                            padding: "1.2rem 0", marginBottom: "3rem", flexWrap: "wrap",
                        }}>
                            {[
                                { label: "分析期數", value: totalDraws },
                                { label: "批次數量", value: PERIODS.length },
                                { label: "統計區間", value: `${formatDate(fiveYearsAgo)} – ${formatDate(now)}` },
                            ].map(({ label, value }) => (
                                <div key={label} style={{ textAlign: "center" }}>
                                    <div style={{ fontSize: "1.5rem", color: "#c9a84c" }}>{value}</div>
                                    <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "#4a4438", textTransform: "uppercase" }}>{label}</div>
                                </div>
                            ))}
                        </div>

                        {/* RECOMMENDED */}
                        <section style={{ marginBottom: "4rem" }}>
                            <SectionTitle>✦ 推薦號碼組合</SectionTitle>
                            <p style={{ textAlign: "center", fontSize: "0.78rem", color: "#4a4438", marginBottom: "2rem" }}>
                                出現頻率最高的 6 個主號碼 ＋ 1 個特別號
                            </p>
                            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "clamp(0.5rem, 2vw, 1rem)", flexWrap: "wrap" }}>
                                {recommended.main.map((n, i) => (
                                    <div key={n} style={{ textAlign: "center" }}>
                                        <div style={{
                                            width: "clamp(52px, 8vw, 66px)", height: "clamp(52px, 8vw, 66px)",
                                            borderRadius: "50%",
                                            background: "radial-gradient(circle at 35% 30%, #e8c96a, #8a5818)",
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                            fontSize: "clamp(1rem, 3vw, 1.4rem)", fontWeight: 700, color: "#070709",
                                            boxShadow: "0 4px 20px rgba(168,120,30,0.4), inset 0 1px 0 rgba(255,255,255,0.35)",
                                            animation: `ballIn 0.5s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.1}s both`,
                                        }}>{n}</div>
                                        <div style={{ fontSize: "0.58rem", color: "#6a5a38", marginTop: 5 }}>#{rank[n]} 頻</div>
                                    </div>
                                ))}
                                <div style={{ color: "#2a2820", fontSize: "1.6rem", margin: "0 0.2rem" }}>＋</div>
                                {recommended.special !== null && (
                                    <div style={{ textAlign: "center" }}>
                                        <div style={{
                                            width: "clamp(52px, 8vw, 66px)", height: "clamp(52px, 8vw, 66px)",
                                            borderRadius: "50%",
                                            background: "radial-gradient(circle at 35% 30%, #d890e8, #6018a0)",
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                            fontSize: "clamp(1rem, 3vw, 1.4rem)", fontWeight: 700, color: "#fff",
                                            boxShadow: "0 4px 20px rgba(140,40,180,0.45), inset 0 1px 0 rgba(255,255,255,0.2)",
                                            animation: `ballIn 0.5s cubic-bezier(0.34,1.56,0.64,1) ${recommended.main.length * 0.1}s both`,
                                        }}>{recommended.special}</div>
                                        <div style={{ fontSize: "0.58rem", color: "#9050c0", marginTop: 5 }}>特別號</div>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* MAIN FREQ */}
                        <section style={{ marginBottom: "4rem" }}>
                            <SectionTitle color="#c9a84c">主號碼出現頻率（1 – 38）</SectionTitle>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(40px, 1fr))",
                                gap: "0.4rem 0.3rem", alignItems: "end",
                                marginBottom: "1.5rem",
                            }}>
                                {Array.from({ length: 38 }, (_, i) => i + 1).map(n => {
                                    const count = mainFreq[n] || 0;
                                    const pct = (count / maxMain) * 100;
                                    const isTop6 = recommended.main.includes(n);
                                    const isHov = hoveredMain === n;
                                    return (
                                        <div
                                            key={n}
                                            onMouseEnter={() => setHoveredMain(n)}
                                            onMouseLeave={() => setHoveredMain(null)}
                                            style={{ textAlign: "center", cursor: "default" }}
                                        >
                                            <div style={{
                                                fontSize: "0.6rem", marginBottom: 2,
                                                color: isHov ? "#c9a84c" : "transparent",
                                                transition: "color 0.15s",
                                            }}>{count}</div>
                                            <div style={{ height: 88, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                                                <div style={{
                                                    width: "72%",
                                                    height: `${Math.max(pct, 2)}%`,
                                                    background: isTop6
                                                        ? "linear-gradient(180deg, #e8c96a 0%, #9a6820 100%)"
                                                        : isHov
                                                            ? "linear-gradient(180deg, #2a3a5a 0%, #162030 100%)"
                                                            : "linear-gradient(180deg, #161e2e 0%, #0a1018 100%)",
                                                    borderRadius: "2px 2px 0 0",
                                                    transition: "background 0.2s",
                                                    boxShadow: isTop6 ? "0 0 10px rgba(200,160,50,0.35)" : "none",
                                                    minHeight: 3,
                                                    position: "relative",
                                                    animation: `barGrow 0.6s ${n * 0.012}s ease both`,
                                                }}>
                                                    {isTop6 && !isHov && (
                                                        <div style={{
                                                            position: "absolute", top: -13, left: "50%",
                                                            transform: "translateX(-50%)",
                                                            color: "#c9a84c", fontSize: "0.5rem",
                                                            animation: "pulseGlow 2s infinite",
                                                        }}>★</div>
                                                    )}
                                                </div>
                                            </div>
                                            <div style={{
                                                fontSize: "0.66rem",
                                                color: isTop6 ? "#c9a84c" : isHov ? "#ddd8cc" : "#3a3428",
                                                fontWeight: isTop6 ? 700 : 400,
                                                marginTop: 3, transition: "color 0.15s",
                                            }}>{n}</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", justifyContent: "center" }}>
                                {allMainSorted.slice(0, 10).map(({ n, c }, i) => (
                                    <div key={n} style={{
                                        padding: "0.28rem 0.65rem",
                                        background: i < 6 ? "rgba(180,140,30,0.1)" : "rgba(255,255,255,0.03)",
                                        border: `1px solid ${i < 6 ? "rgba(180,140,30,0.28)" : "rgba(255,255,255,0.05)"}`,
                                        fontSize: "0.72rem",
                                        color: i < 6 ? "#c9a84c" : "#4a4438",
                                        animation: `fadeSlideUp 0.4s ${i * 0.04}s ease both`,
                                    }}>
                                        #{i + 1} <strong>{n}</strong> <span style={{ opacity: 0.6 }}>({c}次)</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* SPECIAL FREQ */}
                        <section style={{ marginBottom: "4rem" }}>
                            <SectionTitle color="#c07ad8">特別號出現頻率（Power Ball 1 – 8）</SectionTitle>
                            <div style={{
                                display: "flex", gap: "clamp(0.6rem, 2vw, 1.8rem)",
                                alignItems: "flex-end", height: 150,
                                justifyContent: "center", marginBottom: "1.5rem",
                            }}>
                                {Array.from({ length: 8 }, (_, i) => i + 1).map(n => {
                                    const count = specialFreq[n] || 0;
                                    const pct = (count / maxSpecial) * 100;
                                    const isTop = recommended.special === n;
                                    const isHov = hoveredSpecial === n;
                                    return (
                                        <div
                                            key={n}
                                            onMouseEnter={() => setHoveredSpecial(n)}
                                            onMouseLeave={() => setHoveredSpecial(null)}
                                            style={{
                                                flex: 1, maxWidth: 80,
                                                display: "flex", flexDirection: "column",
                                                alignItems: "center", justifyContent: "flex-end",
                                                height: "100%", cursor: "default",
                                            }}
                                        >
                                            <div style={{ fontSize: "0.68rem", color: isHov ? "#c07ad8" : "#3a2a48", marginBottom: 4 }}>
                                                {count}
                                            </div>
                                            <div style={{
                                                width: "55%",
                                                height: `${Math.max(pct, 4)}%`,
                                                background: isTop
                                                    ? "linear-gradient(180deg, #e090f0 0%, #7020a8 100%)"
                                                    : isHov
                                                        ? "linear-gradient(180deg, #3a2050, #200e30)"
                                                        : "linear-gradient(180deg, #180d22, #0c0818)",
                                                borderRadius: "3px 3px 0 0",
                                                transition: "background 0.2s",
                                                boxShadow: isTop ? "0 0 14px rgba(180,80,210,0.45)" : "none",
                                                minHeight: 5,
                                                animation: `barGrow 0.6s ${n * 0.08}s ease both`,
                                            }} />
                                            <div style={{
                                                width: "clamp(34px, 5vw, 46px)", height: "clamp(34px, 5vw, 46px)",
                                                borderRadius: "50%",
                                                background: isTop
                                                    ? "radial-gradient(circle at 35% 30%, #d890e8, #6018a0)"
                                                    : "rgba(255,255,255,0.03)",
                                                border: `1px solid ${isTop ? "rgba(200,120,230,0.45)" : "rgba(255,255,255,0.06)"}`,
                                                display: "flex", alignItems: "center", justifyContent: "center",
                                                fontSize: "0.85rem", fontWeight: 700,
                                                color: isTop ? "#fff" : "#3a2848",
                                                marginTop: 6,
                                                transition: "all 0.2s",
                                                boxShadow: isTop ? "0 2px 14px rgba(160,50,190,0.4)" : "none",
                                                animation: isTop ? "pulseGlow 2s 1s infinite" : "none",
                                            }}>{n}</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", justifyContent: "center" }}>
                                {Object.entries(specialFreq).sort((a, b) => b[1] - a[1]).map(([n, c], i) => (
                                    <div key={n} style={{
                                        padding: "0.28rem 0.65rem",
                                        background: i === 0 ? "rgba(170,70,200,0.1)" : "rgba(255,255,255,0.03)",
                                        border: `1px solid ${i === 0 ? "rgba(170,70,200,0.28)" : "rgba(255,255,255,0.05)"}`,
                                        fontSize: "0.72rem",
                                        color: i === 0 ? "#c07ad8" : "#4a4438",
                                    }}>
                                        #{i + 1} <strong>{n}</strong> <span style={{ opacity: 0.6 }}>({c}次)</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {errors.length > 0 && (
                            <div style={{ fontSize: "0.72rem", color: "#5a3030", marginBottom: "1.5rem", textAlign: "center" }}>
                                ⚠ 抓取失敗：{errors.join("、")}
                            </div>
                        )}

                        <div style={{
                            borderTop: "1px solid rgba(255,255,255,0.05)",
                            paddingTop: "1.5rem", fontSize: "0.7rem",
                            color: "#2e2820", textAlign: "center", lineHeight: 2,
                        }}>
                            ⚠ 此分析純屬娛樂參考。樂透為完全隨機事件，歷史頻率不影響未來結果。<br />
                            請理性購彩，量力而為。未滿 18 歲請勿購買彩券。
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function SectionTitle({ children, color = "#c9a84c" }) {
    return (
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <div style={{
                display: "inline-block", fontSize: "0.68rem",
                letterSpacing: "0.25em", color, textTransform: "uppercase",
                padding: "0 1rem", position: "relative",
            }}>
        <span style={{
            position: "absolute", top: "50%", right: "100%",
            width: 36, height: 1,
            background: `linear-gradient(90deg, transparent, ${color}50)`,
            transform: "translateY(-50%)",
        }} />
                {children}
                <span style={{
                    position: "absolute", top: "50%", left: "100%",
                    width: 36, height: 1,
                    background: `linear-gradient(90deg, ${color}50, transparent)`,
                    transform: "translateY(-50%)",
                }} />
            </div>
        </div>
    );
}