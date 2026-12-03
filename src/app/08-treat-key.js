const TREAT_KEY = id => `mf_${id}_treat_days`;
function mfHM(m) {
  if (m == null || isNaN(m)) return "—";
  const h = Math.floor(m / 60),
    r = Math.round(m % 60);
  return h ? `${h} h ${String(r).padStart(2, "0")} m` : `${r} m`;
}
function mfClock(m) {
  if (m == null) return "";
  const h = Math.floor(m / 60) % 24,
    r = m % 60;
  return `${h % 12 || 12}:${String(r).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
function mfDayShift(d, n) {
  const x = new Date(d + "T12:00:00");
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
function mfInsulinDay(foodLog, date) {
  const mins = t => {
    const p = String(t || "").split(":");
    if (p.length < 2) return null;
    const v = (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
    return isNaN(v) ? null : v;
  };
  const es = (foodLog || []).filter(e => e && e.date === date);
  const times = es.map(e => mins(e.time)).filter(v => v !== null).sort((a, b) => a - b);
  const sum = k => Math.round(es.reduce((s, e) => s + (Number(e[k]) || 0), 0));
  const src = {};
  es.forEach(e => {
    const n = (e.name || "").trim();
    if (n) src[n] = (src[n] || 0) + (Number(e.netCarbs) || 0);
  });
  const top = Object.entries(src).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([n, v]) => ({
    name: n,
    g: Math.round(v)
  }));
  const prev = (foodLog || []).filter(e => e && e.date === mfDayShift(date, -1)).map(e => mins(e.time)).filter(v => v !== null).sort((a, b) => a - b);
  const first = times.length ? times[0] : null,
    last = times.length ? times[times.length - 1] : null,
    prevLast = prev.length ? prev[prev.length - 1] : null;
  return {
    n: es.length,
    netCarbs: sum("netCarbs"),
    protein: sum("protein"),
    fat: sum("fat"),
    calories: sum("calories"),
    first,
    last,
    prevLast,
    window: first !== null ? last - first : null,
    fast: first !== null && prevLast !== null ? 1440 - prevLast + first : null,
    top
  };
}
function mfCarbCap(profile, st) {
  if (Number(st && st.netCarbCap) > 0) return Math.round(Number(st.netCarbCap));
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const mode = GOAL_MODES.find(m => m.key === (st && st.goalMode)) || GOAL_MODES[1];
  return glp1 ? mode.carbsGlp1 : mode.carbsStd;
}
function mfWindowHours(st) {
  const w = st && st.eatingWindow;
  return w === "16_8" ? 8 : w === "18_6" ? 6 : w === "20_4" ? 4 : w === "omad" ? 1 : null;
}
function mfInsulinLine(id, profile) {
  if (!id) return "";
  const log = loadLS(pk(id, "nutri_log"), []),
    st = loadLS(pk(id, "nutri_settings"), {}),
    cap = mfCarbCap(profile, st),
    treats = loadLS(TREAT_KEY(id), []);
  const days = [...new Set(log.map(e => e.date))].sort().slice(-7);
  if (!days.length) return "";
  return `\nINSULIN CONTROL, last ${days.length} logged days (net carb ceiling ${cap}g; the athlete steers by these inputs, not by calories): ` + days.map(d => {
    const x = mfInsulinDay(log, d);
    return `${d}: net carbs ${x.netCarbs}g${x.netCarbs > cap ? ` (+${x.netCarbs - cap})` : ""}${treats.includes(d) ? " [planned treat]" : ""}, eating window ${x.window !== null ? Math.round(x.window / 6) / 10 + "h" : "?"}${x.fast !== null ? `, overnight fast ${Math.round(x.fast / 6) / 10}h` : ""}${x.top[0] ? `, top carb ${x.top[0].name} ${x.top[0].g}g` : ""}`;
  }).join(" | ");
}
function InsulinCard({
  profileId,
  profile
}) {
  const [treats, setTreats] = useState(() => loadLS(TREAT_KEY(profileId), []));
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(x => x + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const today = todayStr();
  const log = loadLS(pk(profileId, "nutri_log"), []),
    st = loadLS(pk(profileId, "nutri_settings"), {});
  const cap = mfCarbCap(profile, st),
    winH = mfWindowHours(st),
    d = mfInsulinDay(log, today);
  const now = new Date(),
    nowM = now.getHours() * 60 + now.getMinutes();
  const isTreat = treats.includes(today);
  const toggleTreat = () => {
    const n = isTreat ? treats.filter(x => x !== today) : [...treats, today];
    setTreats(n);
    saveLS(TREAT_KEY(profileId), n);
  };
  const over = d.netCarbs > cap,
    pct = Math.min(100, Math.round(d.netCarbs / (cap || 1) * 100));
  const col = over ? isTreat ? "var(--yellow)" : "var(--accent)" : "var(--green)";
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)",
    lineHeight: 1.6
  };
  const lab = {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    color: "var(--muted)",
    letterSpacing: 1,
    textTransform: "uppercase"
  };
  const fastNow = d.first === null && d.prevLast !== null ? 1440 - d.prevLast + nowM : null;
  return React.createElement("div", {
    className: "today-checkin-card",
    style: {
      borderColor: col
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      marginBottom: 10
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--teal)",
      letterSpacing: 1.5,
      textTransform: "uppercase"
    }
  }, "Insulin control"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    "aria-pressed": isTreat,
    onClick: toggleTreat,
    style: {
      padding: "3px 8px",
      fontSize: 9,
      color: isTreat ? "var(--yellow)" : "var(--muted)",
      borderColor: isTreat ? "var(--yellow)" : "var(--border)"
    }
  }, isTreat ? "✓ Planned treat day" : "Mark a planned treat")), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 8
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 30,
      fontWeight: 900,
      color: col,
      lineHeight: 1,
      fontVariantNumeric: "tabular-nums"
    }
  }, d.netCarbs, React.createElement("span", {
    style: {
      fontSize: 14,
      color: "var(--muted)",
      fontWeight: 700
    }
  }, " / ", cap, " g")), React.createElement("div", {
    style: {
      ...mono,
      color: col
    }
  }, over ? `${d.netCarbs - cap} g over your ceiling${isTreat ? " (planned)" : ""}` : `net carbs · ${cap - d.netCarbs} g left`)), React.createElement("div", {
    style: {
      height: 4,
      borderRadius: 2,
      background: "var(--surface)",
      margin: "8px 0 10px"
    }
  }, React.createElement("div", {
    style: {
      height: 4,
      borderRadius: 2,
      width: `${pct}%`,
      background: col
    }
  })), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 10
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: lab
  }, fastNow !== null ? "Fasting now" : "Overnight fast"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 17,
      fontWeight: 700
    }
  }, fastNow !== null ? mfHM(fastNow) : mfHM(d.fast)), React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)"
    }
  }, fastNow !== null ? `since your last logged food, ${mfClock(d.prevLast)} yesterday` : d.fast !== null ? `${mfClock(d.prevLast)} → ${mfClock(d.first)}` : d.first !== null ? "nothing logged yesterday" : "no food logged yesterday or today")), React.createElement("div", null, React.createElement("div", {
    style: lab
  }, "Eating window today"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 17,
      fontWeight: 700,
      color: winH && d.window !== null && d.window > winH * 60 ? "var(--yellow)" : "var(--text)"
    }
  }, d.first === null ? "not opened" : d.window === 0 ? "one sitting" : mfHM(d.window)), React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)"
    }
  }, d.first === null ? winH ? `your window is ${winH} h` : "no window set" : `${mfClock(d.first)} – ${mfClock(d.last)}${winH ? ` · window ${winH} h` : ""}`))), d.top.length > 0 && React.createElement("div", {
    style: {
      ...mono,
      marginTop: 10
    }
  }, React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, "Carbs today from: "), d.top.slice(0, 3).map(x => `${x.name} ${x.g} g`).join(" · ")), React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "Result so far: ", d.calories.toLocaleString(), " calories · ", d.protein, " g protein · ", d.fat, " g fat"));
}
function InsulinWeek({
  profileId,
  profile,
  ws,
  we
}) {
  const log = loadLS(pk(profileId, "nutri_log"), []),
    st = loadLS(pk(profileId, "nutri_settings"), {});
  const cap = mfCarbCap(profile, st),
    winH = mfWindowHours(st),
    treats = loadLS(TREAT_KEY(profileId), []);
  const days = [...new Set(log.filter(e => e.date >= ws && e.date <= we).map(e => e.date))].sort();
  const rows = days.map(dt => ({
    date: dt,
    ...mfInsulinDay(log, dt),
    treat: treats.includes(dt)
  }));
  const under = rows.filter(r => r.netCarbs <= cap).length,
    tr = rows.filter(r => r.treat && r.netCarbs > cap).length;
  const src = {};
  rows.forEach(r => r.top.forEach(x => {
    src[x.name] = (src[x.name] || 0) + x.g;
  }));
  const top = Object.entries(src).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const short = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)",
    lineHeight: 1.6
  };
  if (!rows.length) return {
    sub: "no food logged",
    body: React.createElement("div", {
      style: {
        ...mono,
        color: "var(--muted)"
      }
    }, "No food logged this week.")
  };
  return {
    sub: `${under} of ${rows.length} days at or under ${cap} g${tr ? ` · ${tr} planned treat${tr === 1 ? "" : "s"}` : ""}`,
    body: React.createElement("div", null, rows.map(r => {
      const over = r.netCarbs > cap,
        c = over ? r.treat ? "var(--yellow)" : "var(--accent)" : "var(--green)";
      return React.createElement("div", {
        key: r.date,
        style: {
          padding: "8px 0",
          borderTop: "1px solid var(--border)"
        }
      }, React.createElement("div", {
        style: {
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          alignItems: "baseline"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 14,
          fontWeight: 700,
          whiteSpace: "nowrap"
        }
      }, short(r.date)), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: c,
          textAlign: "right"
        }
      }, r.netCarbs, " g net carbs", over ? ` · ${r.netCarbs - cap} over${r.treat ? " (planned treat)" : ""}` : " · within ceiling")), React.createElement("div", {
        style: mono
      }, "Eating window ", r.window === 0 ? "one sitting" : mfHM(r.window), r.first !== null ? ` (${mfClock(r.first)} – ${mfClock(r.last)})` : "", winH && r.window !== null && r.window > winH * 60 ? React.createElement("span", {
        style: {
          color: "var(--yellow)"
        }
      }, " · past your ", winH, " h window") : null, r.fast !== null ? ` · overnight fast ${mfHM(r.fast)}` : ""), React.createElement("div", {
        style: {
          ...mono,
          color: "var(--muted)"
        }
      }, r.top.length ? `Carbs from: ${r.top.slice(0, 3).map(x => `${x.name} ${x.g} g`).join(" · ")}` : "No carbs logged"), React.createElement("div", {
        style: {
          ...mono,
          fontSize: 10,
          color: "var(--muted)"
        }
      }, "Result: ", r.calories.toLocaleString(), " cal · ", r.protein, " g protein · ", r.fat, " g fat"));
    }), top.length > 0 && React.createElement("div", {
      style: {
        ...mono,
        padding: "8px 0",
        borderTop: "1px solid var(--border)"
      }
    }, React.createElement("span", {
      style: {
        color: "var(--text)",
        fontWeight: 700
      }
    }, "Week's biggest carb sources: "), top.map(([n, g]) => `${n} ${g} g`).join(" · ")))
  };
}
const TODAY_SECTIONS = {
  session: "Today's session and week",
  deload: "Deload flag",
  stats: "Zone 2 and protein",
  insulin: "Insulin control",
  readiness: "Readiness and morning check-in",
  fasting: "Fasting",
  protein: "Protein target",
  injection: "GLP-1 injections",
  coach: "Coach insight",
  weekly: "Weekly summary",
  streaks: "Consistency",
  evening: "Evening check-in",
  body: "Body, plan and shortcuts"
};
const TODAY_SECTION_NOTES = {
  protein: "GLP-1 support mode only",
  injection: "GLP-1 support mode only",
  evening: "Appears in the evening",
  weekly: "Appears on Monday and Tuesday (weeks run Monday–Sunday)"
};
const TODAY_DEFAULT_ORDER = ["session", "deload", "stats", "insulin", "readiness", "fasting", "protein", "injection", "coach", "weekly", "streaks", "evening", "body"];
function mfTodayLayout(id) {
  const st = id ? loadLS(pk(id, "today_layout"), null) : null;
  const order = (st && Array.isArray(st.order) ? st.order : []).filter(k => TODAY_SECTIONS[k]);
  TODAY_DEFAULT_ORDER.forEach((k, i) => {
    if (order.includes(k)) return;
    const at = i > 0 ? order.indexOf(TODAY_DEFAULT_ORDER[i - 1]) : -1;
    if (at >= 0) order.splice(at + 1, 0, k);else order.push(k);
  });
  return {
    order,
    hidden: st && st.hidden || {}
  };
}

function MfMacroMeter({
  protein,
  proteinTarget,
  netCarbs,
  carbCap
}) {
  const rows = [];
  if (proteinTarget > 0) {
    const pct = Math.min(100, Math.round((protein || 0) / proteinTarget * 100));
    const left = Math.max(0, Math.round(proteinTarget - (protein || 0)));
    rows.push(["Protein", `${Math.round(protein || 0)} / ${proteinTarget} g`, left ? `${left} g to go` : "Target hit", pct, "#ec4899"]);
  }
  if (carbCap > 0) {
    const over = (netCarbs || 0) > carbCap;
    const pct = Math.min(100, Math.round((netCarbs || 0) / carbCap * 100));
    rows.push(["Net carbs", `${Math.round(netCarbs || 0)} / ${carbCap} g`, over ? `${Math.round((netCarbs || 0) - carbCap)} g over the cap` : `${Math.max(0, Math.round(carbCap - (netCarbs || 0)))} g under the cap`, pct, over ? "var(--accent)" : "var(--teal)"]);
  }
  if (!rows.length) return null;
  return React.createElement("div", {
    className: "mf-meter",
    "data-testid": "macro-meter"
  }, rows.map(([label, val, note, pct, color]) => React.createElement("div", {
    key: label,
    className: "mf-meter-row"
  }, React.createElement("div", {
    className: "mf-meter-top"
  }, React.createElement("span", null, label, " ", React.createElement("strong", {
    style: {
      color: "var(--text)"
    }
  }, val)), React.createElement("span", null, note)), React.createElement("div", {
    className: "mf-bar"
  }, React.createElement("div", {
    style: {
      width: `${pct}%`,
      background: color
    }
  })))));
}
function MfPlanCard({ session }) {
  const key = session && session.plan;
  const d = key && PLAN_DAYS[key];
  if (!d) return null;
  const ramp = todayStr() >= PLAN_START && todayStr() < "2026-11-15";
  const mono = { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", lineHeight: 1.5 };
  return React.createElement("div", { className: "card mf-plan-card", style: { marginTop: 10, marginBottom: 14, borderColor: "#3a2e00" } },
    React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: 1.5, color: "var(--yellow)", textTransform: "uppercase", marginBottom: 6 } }, "📋 Today's plan · ", d.title),
    d.lift > 0 && d.z2 > 0 && React.createElement("div", { style: { background: "#10221a", border: "1px solid #1f4d36", borderRadius: 4, padding: "8px 10px", marginBottom: 8, fontSize: 14, color: "var(--green)" } }, "➜ Lift first, then Zone 2: ", d.lift, " min lifting → ", d.z2, " min ", d.z2how, " @ ", d.z2hr, " bpm"),
    d.hiit && React.createElement("div", { style: { ...mono, color: "var(--yellow)", marginBottom: 6 } }, "⚡ ", d.hiit, " (then ", d.z2, " min ", d.z2how, ")"),
    key === "sat" && React.createElement("div", { style: { ...mono, color: "var(--green)", marginBottom: 6 } }, "🎒 Pack walk ", d.z2how, " @ ", d.z2hr, " bpm — log it in Cardio as Zone 2."),
    d.items.map(([n, rx, rule]) => React.createElement("div", { key: n, style: { display: "flex", gap: 8, padding: "5px 0", borderBottom: "1px solid var(--border)" } },
      React.createElement("div", { style: { flex: 1, minWidth: 0 } }, React.createElement("div", { style: { fontSize: 14, color: "var(--text)" } }, n, mfAvoidTag(n)), rule && React.createElement("div", { style: mono }, rule)),
      React.createElement("div", { style: { ...mono, color: "var(--label)", textAlign: "right", flexShrink: 0, maxWidth: "45%" } }, rx))),
    (d.notes || []).map((t, i) => React.createElement("div", { key: i, style: { ...mono, marginTop: 4 } }, "• ", t)),
    ramp && d.items.length > 0 && React.createElement("div", { style: { ...mono, color: "var(--yellow)", marginTop: 6 } }, "Ramp week: 2–3 sets per lift, stop 3 reps short. Pack walk 45–60 min @ 15 lb."),
    d.total > 0 && React.createElement("div", { style: { ...mono, marginTop: 6 } }, "Total ≈ ", d.total, " min · Pain rule: ≤ 3/10 is OK if it settles within 24 h."));
}
function TodayScreen({
  profile,
  profileId,
  log,
  onNavigate,
  onAskDelete,
  onOpenSync
}) {
  const [coachInsight, setCoachInsight] = useState(null);
  const [coachErr, setCoachErr] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [backupTick, setBackupTick] = useState(0);
  const [checkinData, setCheckinData] = useState(() => {
    try {
      const d = mfStore.getItem(CHECKIN_KEY(profileId));
      return d ? JSON.parse(d) : {};
    } catch {
      return {};
    }
  });
  const [checkinDone, setCheckinDone] = useState(() => {
    try {
      const d = mfStore.getItem(CHECKIN_KEY(profileId));
      if (!d) return false;
      const p = JSON.parse(d);
      return p.date === todayStr() && p.complete;
    } catch {
      return false;
    }
  });
  const [amCheckin, setAmCheckin] = useState(() => {
    const carry = () => {
      const last = loadLS(CHECKIN_LOG_KEY(profileId), []).slice(-1)[0];
      const a = {};
      Object.keys(last?.areas || {}).forEach(k => {
        a[k] = "";
      });
      return Object.keys(a).length ? {
        areas: a
      } : {};
    };
    try {
      const d = mfStore.getItem(CHECKIN_AM_KEY(profileId));
      if (!d) return carry();
      const p = JSON.parse(d);
      return p.date === todayStr() ? p : carry();
    } catch {
      return {};
    }
  });
  const [amForce, setAmForce] = useState(false);
  const [todayLayout, setTodayLayout] = useState(() => mfTodayLayout(profileId));
  const [showCustomize, setShowCustomize] = useState(false);
  const [planRev, setPlanRev] = useState(0);
  const [nudgeOff, setNudgeOff] = useState(() => {
    const o = profileId ? loadLS(`mf_${profileId}_protein_nudge`, null) : null;
    return !!(o && o.date === todayStr());
  });
  const saveTodayLayout = l => {
    setTodayLayout(l);
    if (profileId) saveLS(pk(profileId, "today_layout"), l);
  };
  const moveTodaySection = (k, dir) => {
    const o = [...todayLayout.order],
      i = o.indexOf(k),
      j = i + dir;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    saveTodayLayout({
      ...todayLayout,
      order: o
    });
  };
  const [ownAreas, setOwnAreas] = useState(() => loadLS(pk(profileId, "sore_areas"), []));
  const [newArea, setNewArea] = useState("");
  const addOwnArea = () => {
    const nm = newArea.trim();
    if (!nm) return;
    if (![...SORE_AREAS, ...ownAreas].some(x => x.toLowerCase() === nm.toLowerCase())) {
      const next = [...ownAreas, nm];
      setOwnAreas(next);
      saveLS(pk(profileId, "sore_areas"), next);
    }
    saveAMCheckin({
      areas: {
        ...(amCheckin.areas || {}),
        [nm]: ""
      }
    });
    setNewArea("");
  };
  const [amDone, setAmDone] = useState(() => {
    try {
      const d = mfStore.getItem(CHECKIN_AM_KEY(profileId));
      if (!d) return false;
      const p = JSON.parse(d);
      return p.date === todayStr() && p.complete;
    } catch {
      return false;
    }
  });
  const [pmCheckin, setPmCheckin] = useState(() => {
    try {
      const d = mfStore.getItem(CHECKIN_PM_KEY(profileId));
      if (!d) return {};
      const p = JSON.parse(d);
      return p.date === todayStr() ? p : {};
    } catch {
      return {};
    }
  });
  const [pmDone, setPmDone] = useState(() => {
    try {
      const d = mfStore.getItem(CHECKIN_PM_KEY(profileId));
      if (!d) return false;
      const p = JSON.parse(d);
      return p.date === todayStr() && p.complete;
    } catch {
      return false;
    }
  });
  const saveAMCheckin = updates => {
    const data = {
      ...amCheckin,
      ...updates,
      date: today
    };
    setAmCheckin(data);
    try {
      mfStore.setItem(CHECKIN_AM_KEY(profileId), JSON.stringify(data));
    } catch {}
  };
  const savePMCheckin = updates => {
    const data = {
      ...pmCheckin,
      ...updates,
      date: today
    };
    setPmCheckin(data);
    try {
      mfStore.setItem(CHECKIN_PM_KEY(profileId), JSON.stringify(data));
    } catch {}
  };
  const [injections, setInjections] = useState(() => loadInjections(profileId));
  const [showInjForm, setShowInjForm] = useState(false);
  const getDisplayDose = p => p?.glp1Dose === "other_dose" ? p?.glp1DoseCustom || "" : p?.glp1Dose || "";
  const [injForm, setInjForm] = useState({
    date: todayStr(),
    site: "",
    dose: getDisplayDose(profile),
    medication: profile?.glp1Med || "",
    notes: "",
    sideEffects: []
  });
  const injStatus = getInjectionStatus(profile, injections);
  const logInjection = () => {
    if (!injForm.date) return;
    const entry = {
      ...injForm,
      id: Date.now()
    };
    const updated = [...injections, entry].sort((a, b) => new Date(b.date) - new Date(a.date));
    setInjections(updated);
    saveInjections(profileId, updated);
    setShowInjForm(false);
    setInjForm({
      date: todayStr(),
      site: injStatus.suggestedSite || "",
      dose: getDisplayDose(profile),
      medication: profile?.glp1Med || "",
      notes: "",
      sideEffects: [],
      weight: ""
    });
  };
  const deleteInjection = id => {
    const updated = injections.filter(e => e.id !== id);
    setInjections(updated);
    saveInjections(profileId, updated);
  };
  const mesoData = useState(() => loadMeso(profileId))[0];
  const mesoPhase = LFT_PHASES[mesoData.currentPhaseIdx] || LFT_PHASES[0];
  const mesoColor = mesoData.currentPhaseIdx === 0 ? "var(--accent)" : mesoData.currentPhaseIdx === 1 ? "var(--teal)" : "var(--purple)";
  const mesoProgress = computeMesoProgress(mesoData, log);
  const [fastDay, setFastDay] = useState(() => {
    try {
      const d = mfStore.getItem(FAST_DAY_KEY(profileId));
      if (!d) return null;
      const p = JSON.parse(d);
      return p.date === todayStr() ? p : null;
    } catch {
      return null;
    }
  });
  const isFastDay = !!fastDay;
  const startFast = fastType => {
    const data = {
      date: todayStr(),
      type: fastType,
      startTime: currentTimeStr(),
      active: true
    };
    setFastDay(data);
    try {
      mfStore.setItem(FAST_DAY_KEY(profileId), JSON.stringify(data));
    } catch {}
  };
  const endFast = eatTime => {
    const data = {
      ...fastDay,
      endTime: eatTime || currentTimeStr(),
      active: false,
      complete: true
    };
    setFastDay(data);
    try {
      mfStore.setItem(FAST_DAY_KEY(profileId), JSON.stringify(data));
    } catch {}
    const history = (() => {
      try {
        const d = mfStore.getItem(FAST_LOG_KEY(profileId));
        return d ? JSON.parse(d) : [];
      } catch {
        return [];
      }
    })();
    const updated = [data, ...history].slice(0, 60);
    try {
      mfStore.setItem(FAST_LOG_KEY(profileId), JSON.stringify(updated));
    } catch {}
  };
  const cancelFast = () => {
    setFastDay(null);
    try {
      mfStore.removeItem(FAST_DAY_KEY(profileId));
    } catch {}
  };
  const now = new Date();
  const hour = now.getHours();
  const dayNum = now.getDay();
  const today = todayStr();
  const schedule = (planRev >= 0 && loadSchedule(profileId)) || DEFAULT_SCHEDULE;
  const todaySession = schedule[dayNum] || DEFAULT_SCHEDULE[dayNum];
  const todayLogged = log.find(e => e.date === today && !mfIsSauna(e));
  const sessionDone = !!todayLogged;
  const weekDays = Array.from({
    length: 7
  }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - ((now.getDay() + 6) % 7) + i);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dow = d.getDay();
    const sched = schedule[dow] || DEFAULT_SCHEDULE[dow];
    const logged = log.find(e => e.date === ds && !mfIsSauna(e));
    const isToday = ds === today;
    const isPast = ds < today;
    return {
      dayNum: dow,
      ds,
      sched,
      logged,
      isToday,
      isPast,
      label: ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][dow]
    };
  });
  const ws = weekDays[0].ds;
  const we = weekDays[6].ds;
  const thisWeekLog = log.filter(e => e.date >= ws && e.date <= we);
  const z2Min = thisWeekLog.filter(e => e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
  const z2Pct = Math.min(100, Math.round(z2Min / mfZ2Goal() * 100));
  const weekDistanceMi = Math.round(thisWeekLog.filter(e => e.type === "cardio" && e.distance && e.distanceUnit !== "m").reduce((a, e) => a + (Number(e.distance) || 0), 0) * 100) / 100;
  const weekDistanceM = Math.round(thisWeekLog.filter(e => e.type === "cardio" && e.distance && e.distanceUnit === "m").reduce((a, e) => a + (Number(e.distance) || 0), 0));
  const foodLog = profileId ? loadLS(pk(profileId, "nutri_log"), []) : [];
  const nutriSet = profileId ? loadLS(pk(profileId, "nutri_settings"), {}) : {};
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const proteinToday = foodLog.filter(e => e.date === today).reduce((a, e) => a + (e.protein || 0), 0);
  const carbsToday = foodLog.filter(e => e.date === today).reduce((a, e) => a + (Number(e.netCarbs) || 0), 0);
  const nutriTargets = nutriSet.goalWeight ? calcTargets(parseFloat(nutriSet.goalWeight), nutriSet.proteinMultiplier || 0.9, nutriSet.goalMode || "recomp", glp1, nutriSet) : null;
  const proteinTarget = nutriTargets?.protein || 0;
  const proteinPct = proteinTarget > 0 ? Math.min(100, Math.round(proteinToday / proteinTarget * 100)) : 0;
  const proteinColor = isFastDay ? "var(--muted)" : proteinPct >= 90 ? "var(--green)" : proteinPct >= 60 ? "var(--yellow)" : glp1 ? "#f87171" : "var(--muted)";
  const [showFastMenu, setShowFastMenu] = useState(false);
  const greetingWord = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (profile?.name || "").split(" ")[0] || "Athlete";
  const fetchInsight = async () => {
    setInsightLoading(true);
    setCoachErr(null);
    try {
      const recentSessions = [...log].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
      const sessionSummary = recentSessions.map(e => `${e.date} ${e.type}: ${e.exercise || "circuit"}`).join(", ");
      const proteinLine = proteinTarget > 0 ? `Today's protein: ${Math.round(proteinToday)}/${proteinTarget}g.` : "";
      const res = await mfAI({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 120,
          system: `You are MitoForge Coach. Write EXACTLY one sentence (under 25 words) of specific, actionable coaching insight for ${firstName} based on their recent data. Be direct. No preamble. No greeting. Just the insight.`,
          messages: [{
            role: "user",
            content: `Profile: ${profile?.age || 50}yo, goal: ${profile?.goal || "health"}, GLP-1: ${glp1 ? "yes" : "no"}. Recent sessions: ${sessionSummary}. ${proteinLine} Today is ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dayNum]}, scheduled: ${todaySession.label}.${isFastDay ? " NOTE: User is on an intentional fast today — do not reference protein targets or food in your insight." : ""}`
          }]
        })
      });
      const data = await window.mfReadCoach(res);
      const text = data.content?.map(c => c.text || "").join("") || "";
      if (text) setCoachInsight(text.trim());
      else setCoachErr(mfExplainAIError({ code: "upstream_error", detail: "empty reply" }));
    } catch (e) {
      setCoachErr(e && e.coach || mfExplainAIError(e));
    }
    setInsightLoading(false);
  };
  useEffect(() => {
    if (!log.length || coachInsight !== null) return;
    if (window.mfAIState && window.mfAIState() === "off") return;
    fetchInsight();
  }, []);
  useEffect(() => {
    const on = () => setBackupTick(n => n + 1);
    window.addEventListener("mf-sync-changed", on);
    return () => window.removeEventListener("mf-sync-changed", on);
  }, []);
  const saveCheckin = updates => {
    const data = {
      ...checkinData,
      ...updates,
      date: today
    };
    setCheckinData(data);
    try {
      mfStore.setItem(CHECKIN_KEY(profileId), JSON.stringify(data));
    } catch {}
  };
  const completeCheckin = () => {
    const data = {
      ...checkinData,
      date: today,
      complete: true
    };
    setCheckinData(data);
    try {
      mfStore.setItem(CHECKIN_KEY(profileId), JSON.stringify(data));
    } catch {}
    setCheckinDone(true);
  };
  const showAMCheckin = hour >= 4 && hour < 12;
  const showPMCheckin = hour >= 16;
  const proteinGap = Math.max(0, Math.round(proteinTarget - proteinToday));
  const postWorkoutKey = `mf_pwprompt_dismissed_${profileId}_${today}`;
  const [promptDismissed, setPromptDismissed] = useState(() => !!mfStore.getItem(postWorkoutKey));
  const sessionLoggedAt = todayLogged ? new Date(todayLogged.id) : null;
  const minutesSinceSession = sessionLoggedAt ? Math.round((now - sessionLoggedAt) / 60000) : null;
  const showPostWorkoutPrompt = sessionDone && proteinTarget > 0 && proteinPct < 90 && !promptDismissed && !isFastDay && minutesSinceSession !== null && minutesSinceSession < 180;
  const getPromptMessage = () => {
    const sessionType = todayLogged?.type;
    const isHeavy = sessionType === "strength" || sessionType === "kb";
    const mins = minutesSinceSession || 0;
    if (mins <= 30) {
      return glp1 ? `You just finished your session. Your anabolic window is open — you need ${proteinGap}g more protein today. On GLP-1, this is non-negotiable: muscle preservation depends on hitting this floor.` : `${isHeavy ? "Your muscles are primed for repair right now." : "Your session is done."} You need ${proteinGap}g more protein today. The next 60 minutes are your highest-leverage window.`;
    }
    if (mins <= 90) {
      return glp1 ? `You're ${mins} minutes post-workout and still ${proteinGap}g short on protein. GLP-1 suppresses appetite but doesn't reduce your muscle's protein requirement — prioritize this now.` : `${mins} minutes post-session. You're ${proteinGap}g short on protein today. Don't let the window close — recovery happens now or not at all.`;
    }
    return glp1 ? `You trained today and you're still ${proteinGap}g short on protein. Your body can't distinguish effort from damage without adequate protein. Hit your floor before end of day.` : `You trained today but you're ${proteinGap}g short on protein. Muscle repair requires raw material — make sure you close this gap before you sleep.`;
  };
  const getProteinSuggestions = () => {
    if (proteinGap <= 0) return [];
    if (proteinGap <= 30) return ["2 eggs + Greek yogurt (~28g)", "Cottage cheese 1 cup (~25g)", "Protein shake (~25g)"];
    if (proteinGap <= 60) return ["Chicken breast 6oz (~50g)", "Ground beef 6oz (~45g)", "Tuna can + eggs (~50g)"];
    return ["Chicken breast 8oz + Greek yogurt (~80g)", "Ground beef 8oz + cottage cheese (~75g)", "Double protein shake + eggs (~70g)"];
  };
  return React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      letterSpacing: 2,
      textTransform: "uppercase"
    }
  }, "Mito", React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, "Forge"), glp1 && React.createElement("span", {
    style: {
      marginLeft: 8,
      background: "var(--green)",
      color: "#111318",
      borderRadius: 10,
      padding: "1px 7px",
      fontSize: 8,
      fontWeight: 700,
      letterSpacing: .5
    }
  }, "GLP-1")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      letterSpacing: .5
    }
  }, new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  }))), React.createElement("div", {
    className: "today-greeting"
  }, greetingWord, ",", React.createElement("br", null), React.createElement("span", null, firstName)), React.createElement("div", {
    className: "today-date"
  }, now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  })), React.createElement("button", {
    type: "button",
    "data-testid": "drive-backup",
    onClick: () => onOpenSync && onOpenSync(),
    style: (() => {
      const b = mfBackupStatus();
      void backupTick;
      const color = b.tone === "bad" ? "#f87171" : b.tone === "old" ? "#f0d090" : "var(--muted)";
      return { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "2px 0 8px", fontFamily: "var(--font-mono)", fontSize: 12, color, cursor: "pointer" };
    })()
  }, mfBackupStatus().text), showPostWorkoutPrompt && React.createElement("div", {
    style: {
      background: glp1 ? "#1a0a0a" : "#0d1210",
      border: `2px solid ${glp1 ? "#f87171" : "#ec4899"}`,
      borderRadius: 10,
      padding: "18px 18px 16px",
      marginBottom: 16,
      position: "relative"
    }
  }, React.createElement("button", {
    onClick: () => {
      mfStore.setItem(postWorkoutKey, "1");
      setPromptDismissed(true);
    },
    style: {
      position: "absolute",
      top: 10,
      right: 12,
      background: "none",
      border: "none",
      color: "var(--muted)",
      cursor: "pointer",
      fontSize: 16,
      lineHeight: 1
    }
  }, "✕"), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      fontSize: 24
    }
  }, "🥩"), React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: glp1 ? "#f87171" : "#ec4899",
      textTransform: "uppercase",
      letterSpacing: 1.5,
      marginBottom: 2
    }
  }, glp1 ? "⚠ GLP-1 Protein Alert" : "Post-Workout Window"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 20,
      fontWeight: 900,
      letterSpacing: 1.5,
      color: "var(--text)"
    }
  }, proteinGap, "g Protein To Go")), React.createElement("div", {
    style: {
      marginLeft: "auto",
      textAlign: "center"
    }
  }, React.createElement("svg", {
    width: "52",
    height: "52",
    viewBox: "0 0 52 52"
  }, React.createElement("circle", {
    cx: "26",
    cy: "26",
    r: "20",
    fill: "none",
    stroke: "var(--border)",
    strokeWidth: "4"
  }), React.createElement("circle", {
    cx: "26",
    cy: "26",
    r: "20",
    fill: "none",
    stroke: glp1 ? "#f87171" : "#ec4899",
    strokeWidth: "4",
    strokeDasharray: `${2 * Math.PI * 20}`,
    strokeDashoffset: `${2 * Math.PI * 20 * (1 - Math.min(1, proteinPct / 100))}`,
    strokeLinecap: "round",
    transform: "rotate(-90 26 26)"
  }), React.createElement("text", {
    x: "26",
    y: "30",
    textAnchor: "middle",
    fill: "var(--text)",
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 900
    }
  }, proteinPct, "%")))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.8,
      marginBottom: 14,
      paddingBottom: 12,
      borderBottom: "1px solid var(--border)"
    }
  }, getPromptMessage()), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 8
    }
  }, "Suggested to close the gap"), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, getProteinSuggestions().map((s, i) => React.createElement("div", {
    key: i,
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      padding: "6px 10px",
      background: "var(--surface)",
      borderRadius: 4,
      borderLeft: `2px solid ${glp1 ? "#f87171" : "#ec4899"}`
    }
  }, s)))), React.createElement("button", {
    className: "today-cta",
    style: {
      width: "100%",
      justifyContent: "center",
      background: glp1 ? "#f87171" : "#ec4899",
      color: "#fff"
    },
    onClick: () => onNavigate("nutrition")
  }, "🥩 Log Food — quick add, saved meals & history →")), (() => {
    const S = {};
    S.insulin = React.createElement(InsulinCard, {
      profileId: profileId,
      profile: profile
    });
    S.deload = React.createElement(React.Fragment, null, React.createElement(CycleStrip, {
      profileId: profileId,
      log: log
    }), React.createElement(DeloadCard, {
      profileId: profileId,
      log: log
    }), React.createElement(ArmLogCard, {
      profileId: profileId,
      log: log
    }));
    S.protein = React.createElement(React.Fragment, null, glp1 && proteinTarget > 0 && React.createElement("div", {
      style: {
        marginBottom: 14,
        padding: "16px 18px",
        background: proteinPct >= 90 ? "#0f1d12" : proteinPct >= 50 ? "#1a1400" : "#1a0a0a",
        border: `2px solid ${proteinPct >= 90 ? "var(--green)" : proteinPct >= 50 ? "var(--yellow)" : "#f87171"}`,
        borderRadius: 10,
        cursor: "pointer"
      },
      onClick: () => onNavigate("nutrition")
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 14
      }
    }, React.createElement("div", {
      style: {
        flexShrink: 0,
        position: "relative",
        width: 72,
        height: 72
      }
    }, React.createElement("svg", {
      width: 72,
      height: 72,
      viewBox: "0 0 72 72"
    }, React.createElement("circle", {
      cx: 36,
      cy: 36,
      r: 28,
      fill: "none",
      stroke: "var(--border)",
      strokeWidth: 6
    }), React.createElement("circle", {
      cx: 36,
      cy: 36,
      r: 28,
      fill: "none",
      stroke: proteinPct >= 90 ? "var(--green)" : proteinPct >= 50 ? "var(--yellow)" : "#f87171",
      strokeWidth: 6,
      strokeLinecap: "round",
      strokeDasharray: `${2 * Math.PI * 28}`,
      strokeDashoffset: `${2 * Math.PI * 28 * (1 - Math.min(1, proteinPct / 100))}`,
      transform: "rotate(-90 36 36)",
      style: {
        transition: "stroke-dashoffset .6s ease"
      }
    }), React.createElement("text", {
      x: 36,
      y: 34,
      textAnchor: "middle",
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 900,
        fill: proteinPct >= 90 ? "var(--green)" : proteinPct >= 50 ? "var(--yellow)" : "#f87171"
      }
    }, proteinPct, "%"), React.createElement("text", {
      x: 36,
      y: 46,
      textAnchor: "middle",
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 7,
        fill: "var(--muted)"
      }
    }, "PROTEIN"))), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: proteinPct >= 90 ? "var(--green)" : "#f87171",
        textTransform: "uppercase",
        letterSpacing: 1.5,
        marginBottom: 4
      }
    }, proteinPct >= 90 ? "✓ Protein Floor Met" : proteinPct >= 50 ? "⚠ Protein Floor at Risk" : "🚨 Muscle Preservation Critical"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 28,
        fontWeight: 900,
        color: "var(--text)",
        lineHeight: 1,
        marginBottom: 4
      }
    }, Math.round(proteinToday), React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 400,
        color: "var(--muted)"
      }
    }, "/", proteinTarget, "g")), proteinPct < 90 && React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 12,
        color: "var(--label)",
        lineHeight: 1.5
      }
    }, Math.round(proteinTarget - proteinToday), "g remaining — ", proteinPct < 50 ? "your muscles are under-fueled right now" : "prioritize protein in your next meal"), proteinPct >= 90 && React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 12,
        color: "var(--green)",
        lineHeight: 1.5
      }
    }, "Floor hit. Your muscles have what they need today.")))));
    S.injection = React.createElement(React.Fragment, null, (glp1 || profile?.glp1 === "maintaining") && React.createElement("div", {
      style: {
        marginBottom: 14,
        background: profile?.glp1 === "maintaining" ? "var(--card)" : "#0f1d12",
        border: `1px solid ${profile?.glp1 === "maintaining" ? "var(--teal)" : injStatus.isOverdue ? "#f87171" : injStatus.isDueToday ? "var(--green)" : "var(--border)"}`,
        borderRadius: 8,
        overflow: "hidden"
      }
    }, React.createElement("div", {
      onClick: () => setShowInjForm(s => !s),
      style: {
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        cursor: "pointer"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 10
      }
    }, React.createElement("div", {
      style: {
        fontSize: 20
      }
    }, profile?.glp1 === "maintaining" ? "🎯" : "💊"), React.createElement("div", null, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: profile?.glp1 === "maintaining" ? "var(--teal)" : injStatus.isOverdue ? "#f87171" : injStatus.isDueToday ? "var(--green)" : "var(--teal)",
        textTransform: "uppercase",
        letterSpacing: 1.5
      }
    }, profile?.glp1 === "maintaining" ? "GLP-1 History — Maintaining Without Medication" : injStatus.isOverdue ? "⚠ Injection Overdue" : injStatus.isDueToday ? "💉 Injection Day" : injStatus.isDueSoon ? "Tomorrow is injection day" : "Medication Tracker"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color: "var(--text)",
        letterSpacing: .5,
        marginTop: 2
      }
    }, profile?.glp1 === "maintaining" ? injections.length ? `${injections.length} injections logged during your journey` : "No injection history recorded" : injections.length === 0 ? "Log your first injection" : injStatus.isOverdue || injStatus.isDueToday ? `Due now — ${injStatus.suggestedSite || "rotate site"}` : `Next: ${fmtDate(injStatus.nextDate)} · ${injStatus.daysSinceLast}d since last`))), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        flexShrink: 0
      }
    }, showInjForm ? "▲" : "▼")), showInjForm && React.createElement("div", {
      style: {
        padding: "0 16px 16px",
        borderTop: "1px solid var(--border)"
      }
    }, injections.length > 0 && React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        marginTop: 12,
        marginBottom: 12,
        flexWrap: "wrap"
      }
    }, [{
      label: `${injStatus.daysSinceLast}d ago`,
      sub: "Last injection",
      color: "var(--teal)"
    }, {
      label: injStatus.lastSite || "—",
      sub: "Last site",
      color: "var(--muted)"
    }, {
      label: injStatus.lastDose || profile?.glp1Dose || "—",
      sub: "Last dose",
      color: "var(--label)"
    }].map(({
      label,
      sub,
      color
    }, i) => React.createElement("div", {
      key: i,
      style: {
        flex: 1,
        minWidth: 80,
        padding: "8px 10px",
        background: "var(--surface)",
        borderRadius: 4,
        textAlign: "center"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color,
        lineHeight: 1
      }
    }, label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        color: "var(--muted)",
        marginTop: 3,
        textTransform: "uppercase",
        letterSpacing: .5
      }
    }, sub)))), profile?.glp1 === "yes" && React.createElement("div", {
      style: {
        background: "var(--surface)",
        borderRadius: 6,
        padding: "14px 16px",
        marginBottom: 10
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--green)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 10
      }
    }, "Log Injection"), React.createElement("div", {
      className: "form-row form-row-2",
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", null, React.createElement("label", null, "Date"), React.createElement("input", {
      type: "date",
      value: injForm.date,
      onChange: e => setInjForm(f => ({
        ...f,
        date: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Injection Site"), React.createElement("select", {
      value: injForm.site,
      onChange: e => setInjForm(f => ({
        ...f,
        site: e.target.value
      }))
    }, React.createElement("option", {
      value: ""
    }, injStatus.suggestedSite ? `Suggested: ${injStatus.suggestedSite}` : "Select site..."), INJECTION_SITES.map(s => React.createElement("option", {
      key: s,
      value: s
    }, s, s === injStatus.lastSite ? " (last used)" : ""))))), React.createElement("div", {
      className: "form-row form-row-2",
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", null, React.createElement("label", null, "Dose"), React.createElement("input", {
      type: "text",
      placeholder: profile?.glp1Dose === "other_dose" ? profile?.glp1DoseCustom || "e.g. 0.4 mg" : profile?.glp1Dose || "e.g. 1.0 mg",
      value: injForm.dose,
      onChange: e => setInjForm(f => ({
        ...f,
        dose: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Weight at Injection (lbs)"), React.createElement("input", {
      type: "number",
      min: "0",
      step: "0.1",
      placeholder: "e.g. 195.4",
      value: injForm.weight || "",
      onChange: e => setInjForm(f => ({
        ...f,
        weight: e.target.value
      }))
    }))), React.createElement("div", {
      className: "form-row form-row-2",
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", null, React.createElement("label", null, "Side Effects Today"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 4,
        flexWrap: "wrap",
        marginTop: 4
      }
    }, ["Nausea", "Fatigue", "Constipation", "Headache", "Dizziness"].map(se => React.createElement("button", {
      key: se,
      onClick: () => setInjForm(f => ({
        ...f,
        sideEffects: f.sideEffects.includes(se) ? f.sideEffects.filter(x => x !== se) : [...f.sideEffects, se]
      })),
      style: {
        padding: "3px 8px",
        borderRadius: 3,
        border: `1px solid ${injForm.sideEffects.includes(se) ? "var(--yellow)" : "var(--border)"}`,
        background: injForm.sideEffects.includes(se) ? "#1a1400" : "transparent",
        color: injForm.sideEffects.includes(se) ? "var(--yellow)" : "var(--muted)",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        cursor: "pointer"
      }
    }, se))))), React.createElement("div", {
      style: {
        marginBottom: 10
      }
    }, React.createElement("label", null, "Notes (optional)"), React.createElement("input", {
      type: "text",
      placeholder: "How you're feeling, anything notable...",
      value: injForm.notes,
      onChange: e => setInjForm(f => ({
        ...f,
        notes: e.target.value
      }))
    })), React.createElement("button", {
      className: "btn btn-sm btn-green",
      style: {
        width: "100%",
        justifyContent: "center"
      },
      onClick: logInjection
    }, React.createElement(IconCheck, null), " Log Injection")), injections.length > 0 && React.createElement("div", null, (() => {
      const withWeight = [...injections].sort((a, b) => new Date(a.date) - new Date(b.date)).filter(i => i.weight);
      if (withWeight.length < 2) return null;
      const first = withWeight[0];
      const last = withWeight[withWeight.length - 1];
      const change = (Number(last.weight) - Number(first.weight)).toFixed(1);
      const weeks = Math.round((new Date(last.date) - new Date(first.date)) / (7 * 24 * 3600 * 1000));
      return React.createElement("div", {
        style: {
          background: "#0f1d12",
          border: "1px solid var(--green)",
          borderRadius: 6,
          padding: "10px 12px",
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--green)",
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 4
        }
      }, "Weight on GLP-1"), React.createElement("div", {
        style: {
          display: "flex",
          gap: 16,
          flexWrap: "wrap"
        }
      }, React.createElement("div", {
        style: {
          textAlign: "center"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 18,
          fontWeight: 900,
          color: "var(--green)"
        }
      }, change > 0 ? "+" : "", change), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)"
        }
      }, "lbs total")), React.createElement("div", {
        style: {
          textAlign: "center"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 18,
          fontWeight: 900,
          color: "var(--teal)"
        }
      }, weeks), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)"
        }
      }, "weeks")), weeks > 0 && React.createElement("div", {
        style: {
          textAlign: "center"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 18,
          fontWeight: 900,
          color: "var(--label)"
        }
      }, (Number(change) / weeks).toFixed(1)), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)"
        }
      }, "lbs/week")), React.createElement("div", {
        style: {
          textAlign: "center"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 16,
          fontWeight: 700,
          color: "var(--muted)"
        }
      }, first.weight, " → ", last.weight), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)"
        }
      }, "start → current"))));
    })(), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 6
      }
    }, "Recent Injections (", Math.min(5, injections.length), ")"), [...injections].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5).map(inj => React.createElement("div", {
      key: inj.id,
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "7px 10px",
        borderBottom: "1px solid #1c1f26",
        gap: 8,
        flexWrap: "wrap"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        gap: 10,
        alignItems: "center",
        flex: 1,
        flexWrap: "wrap"
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)"
      }
    }, fmtDate(inj.date)), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--teal)"
      }
    }, inj.site || "—"), inj.dose && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, inj.dose), inj.weight && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--green)",
        fontWeight: 700
      }
    }, inj.weight, " lbs")), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        alignItems: "center"
      }
    }, (inj.sideEffects || []).length > 0 && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--yellow)"
      }
    }, inj.sideEffects.join(", ")), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        padding: "2px 6px"
      },
      onClick: () => deleteInjection(inj.id)
    }, React.createElement(IconTrash, null)))))))), glp1 && (() => {
      const injs = profileId ? loadInjections(profileId) : [];
      const st = getInjectionStatus(profile, injs);
      const hasData = injs.length > 0;
      const statusColor = st.isOverdue ? "var(--accent)" : st.isDueToday ? "var(--yellow)" : st.isDueSoon ? "var(--yellow)" : "var(--green)";
      const statusText = !hasData ? "💉 Log your first GLP-1 injection" : st.isOverdue ? "⚠ Injection overdue" : st.isDueToday ? "💉 Injection due today" : st.isDueSoon ? "Tomorrow is injection day" : st.nextDate ? `Next injection: ${fmtDate(st.nextDate)}` : "Tap to view injection log";
      const subText = !hasData ? "Track dose, schedule & history — tap to get started →" : st.daysSinceLast != null ? `${st.daysSinceLast}d since last · ${st.lastDose || ""}${st.lastMed ? " · " + st.lastMed : ""}` : "Tap to view injection log";
      return React.createElement("div", {
        onClick: () => onNavigate("glpguide"),
        style: {
          marginTop: 8,
          background: "#0f1d12",
          border: `1px solid ${hasData ? statusColor : "var(--green)"}`,
          borderRadius: 6,
          padding: "12px 14px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 10,
          transition: "opacity .15s"
        },
        onMouseEnter: e => e.currentTarget.style.opacity = ".85",
        onMouseLeave: e => e.currentTarget.style.opacity = "1"
      }, React.createElement("span", {
        style: {
          fontSize: 20
        }
      }, "💉"), React.createElement("div", {
        style: {
          flex: 1
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1,
          color: hasData ? statusColor : "var(--green)"
        }
      }, statusText), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          marginTop: 1
        }
      }, subText)), React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)"
        }
      }, "→"));
    })(), React.createElement("div", {
      style: {
        height: 14
      }
    }));
    S.readiness = React.createElement(React.Fragment, null, (() => {
      const {
        score,
        zone,
        hasCheckin,
        checkinLabel
      } = computeReadiness(log, profileId, profile);
      const needsAMCheckin = (showAMCheckin || amForce) && !amDone;
      return React.createElement("div", {
        style: {
          marginBottom: 14
        }
      }, React.createElement("div", {
        onClick: () => onNavigate("dashboard"),
        style: {
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 16px",
          background: zone.bg,
          border: `2px solid ${zone.color}`,
          borderRadius: needsAMCheckin ? "8px 8px 0 0" : "8px",
          cursor: "pointer",
          transition: "opacity .15s"
        },
        onMouseEnter: e => e.currentTarget.style.opacity = ".85",
        onMouseLeave: e => e.currentTarget.style.opacity = "1"
      }, React.createElement("svg", {
        width: 48,
        height: 48,
        viewBox: "0 0 56 56",
        style: {
          flexShrink: 0
        }
      }, React.createElement("circle", {
        cx: 28,
        cy: 28,
        r: 22,
        fill: "none",
        stroke: "var(--border)",
        strokeWidth: 5,
        strokeDasharray: `${2 * Math.PI * 22 * 0.75} ${2 * Math.PI * 22}`,
        strokeLinecap: "round",
        transform: "rotate(135 28 28)"
      }), React.createElement("circle", {
        cx: 28,
        cy: 28,
        r: 22,
        fill: "none",
        stroke: zone.color,
        strokeWidth: 5,
        strokeDasharray: `${2 * Math.PI * 22 * 0.75} ${2 * Math.PI * 22}`,
        strokeDashoffset: 2 * Math.PI * 22 * 0.75 * (1 - score / 100),
        strokeLinecap: "round",
        transform: "rotate(135 28 28)",
        style: {
          transition: "stroke-dashoffset .8s ease"
        }
      }), React.createElement("text", {
        x: 28,
        y: 33,
        textAnchor: "middle",
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 14,
          fontWeight: 900,
          fill: zone.color
        }
      }, zone.noData ? "—" : score)), React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, React.createElement("div", {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 2,
          flexWrap: "wrap"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 17,
          fontWeight: 900,
          letterSpacing: 1.5,
          color: zone.color,
          lineHeight: 1
        }
      }, zone.label.toUpperCase()), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: "1px 6px",
          flexShrink: 0
        }
      }, checkinLabel)), React.createElement("div", {
        style: {
          fontFamily: "var(--font-body)",
          fontSize: 12,
          color: "var(--label)",
          lineHeight: 1.4,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }
      }, zone.desc)), needsAMCheckin ? React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: zone.color,
          flexShrink: 0,
          textAlign: "right",
          lineHeight: 1.4
        }
      }, "☀️ Check", React.createElement("br", null), "in ↓") : React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)",
          flexShrink: 0
        }
      }, "→")), !needsAMCheckin && !amDone && React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          marginTop: 6
        },
        onClick: () => setAmForce(true)
      }, "☀️ Add this morning's check-in"), needsAMCheckin && React.createElement("div", {
        className: "today-checkin-card",
        style: {
          borderColor: zone.color,
          borderTop: "none",
          borderRadius: "0 0 8px 8px",
          marginBottom: 0
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--blue)",
          letterSpacing: 1.5,
          textTransform: "uppercase",
          marginBottom: 10
        }
      }, "☀️ Morning Check-In — adds real data to your score"), React.createElement("div", {
        style: {
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "Sleep last night"), React.createElement("div", {
        style: {
          display: "flex",
          gap: 5,
          flexWrap: "wrap"
        }
      }, ["Poor", "Fair", "Good", "Great"].map(v => React.createElement("button", {
        key: v,
        className: `checkin-btn${amCheckin.sleep === v ? " selected" : ""}`,
        style: {
          borderColor: amCheckin.sleep === v ? "var(--blue)" : undefined,
          background: amCheckin.sleep === v ? "var(--blue)" : undefined,
          color: amCheckin.sleep === v ? "#fff" : undefined,
          fontSize: 11
        },
        onClick: () => saveAMCheckin({
          sleep: v
        })
      }, v)))), React.createElement("div", {
        style: {
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "Morning soreness"), React.createElement("div", {
        style: {
          display: "flex",
          gap: 5,
          flexWrap: "wrap"
        }
      }, ["None", "Mild", "Notable", "Significant"].map(v => React.createElement("button", {
        key: v,
        className: `checkin-btn${amCheckin.soreness === v ? " selected" : ""}`,
        style: {
          borderColor: amCheckin.soreness === v ? "var(--blue)" : undefined,
          background: amCheckin.soreness === v ? "var(--blue)" : undefined,
          color: amCheckin.soreness === v ? "#fff" : undefined,
          fontSize: 11
        },
        onClick: () => saveAMCheckin({
          soreness: v
        })
      }, v)))), React.createElement("div", {
        style: {
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "Soreness by area — tap an area, then rate it 0 to 10"), React.createElement("div", {
        style: {
          display: "flex",
          gap: 5,
          flexWrap: "wrap"
        }
      }, [...new Set([...SORE_AREAS, ...ownAreas, ...Object.keys(amCheckin.areas || {})])].map(ar => {
        const on = amCheckin.areas && Object.prototype.hasOwnProperty.call(amCheckin.areas, ar);
        return React.createElement("button", {
          key: ar,
          className: `checkin-btn${on ? " selected" : ""}`,
          style: {
            flex: "0 0 auto",
            padding: "7px 9px",
            fontSize: 10
          },
          onClick: () => {
            const a = {
              ...(amCheckin.areas || {})
            };
            if (on) delete a[ar];else a[ar] = "";
            saveAMCheckin({
              areas: a
            });
          }
        }, ar);
      })), React.createElement("div", {
        style: {
          display: "flex",
          gap: 6,
          marginTop: 6
        }
      }, React.createElement("input", {
        type: "text",
        placeholder: "Add another area (e.g. left forearm)",
        "aria-label": "Add another body area",
        value: newArea,
        onChange: e => setNewArea(e.target.value),
        onKeyDown: e => e.key === "Enter" && addOwnArea(),
        style: {
          flex: 1,
          padding: "6px 8px",
          fontSize: 11
        }
      }), React.createElement("button", {
        className: "btn btn-secondary btn-sm",
        onClick: addOwnArea
      }, "Add")), Object.keys(amCheckin.areas || {}).length > 0 && React.createElement("div", {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(2,1fr)",
          gap: 8,
          marginTop: 8
        }
      }, Object.keys(amCheckin.areas).map(ar => React.createElement("div", {
        key: ar,
        style: {
          display: "flex",
          alignItems: "center",
          gap: 6
        }
      }, React.createElement("span", {
        style: {
          flex: 1,
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--text)"
        }
      }, ar), React.createElement("input", {
        type: "number",
        min: "0",
        max: "10",
        placeholder: "0-10",
        value: amCheckin.areas[ar],
        style: {
          width: 64,
          padding: "6px 6px",
          textAlign: "center"
        },
        onChange: e => saveAMCheckin({
          areas: {
            ...amCheckin.areas,
            [ar]: e.target.value === "" ? "" : Math.min(10, Math.max(0, Number(e.target.value)))
          }
        })
      }))))), React.createElement("div", {
        style: {
          marginBottom: 10
        }
      }, (() => {
        const w = mfWatchDay(profileId, today);
        return w ? React.createElement("div", {
          style: {
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--teal)",
            marginBottom: 6,
            lineHeight: 1.6
          }
        }, "⌚ Synced from your watch: ", w.restHR ? `resting HR ${w.restHR}` : "", w.hrv ? ` · HRV ${w.hrv} ms` : "", w.sleepMin ? ` · sleep ${mfHrsTxt(w.sleepMin)}` : "", w.sleepScore ? `, score ${w.sleepScore}` : "", ". These are used in place of anything typed below.") : null;
      })(), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "From your watch (optional)"), React.createElement("div", {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 8
        }
      }, React.createElement("input", {
        type: "number",
        min: "20",
        max: "150",
        placeholder: "Resting HR",
        "aria-label": "Resting heart rate",
        value: amCheckin.restHR || "",
        onChange: e => saveAMCheckin({
          restHR: e.target.value
        }),
        style: {
          padding: "8px 6px",
          textAlign: "center"
        }
      }), React.createElement("input", {
        type: "number",
        min: "0",
        max: "300",
        placeholder: "HRV (ms)",
        "aria-label": "Heart rate variability in milliseconds",
        value: amCheckin.hrv || "",
        onChange: e => saveAMCheckin({
          hrv: e.target.value
        }),
        style: {
          padding: "8px 6px",
          textAlign: "center"
        }
      }), React.createElement("input", {
        type: "number",
        min: "0",
        max: "16",
        step: "0.1",
        placeholder: "Sleep (h)",
        "aria-label": "Hours slept",
        value: amCheckin.sleepHrs || "",
        onChange: e => saveAMCheckin({
          sleepHrs: e.target.value
        }),
        style: {
          padding: "8px 6px",
          textAlign: "center"
        }
      }))), React.createElement("div", {
        style: {
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "Body (optional) — saved to your Progress chart"), React.createElement("div", {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 8
        }
      }, React.createElement("input", {
        type: "number",
        min: "50",
        max: "600",
        step: "0.1",
        placeholder: "Weight",
        "aria-label": "Weight in pounds",
        value: amCheckin.weight || "",
        onChange: e => saveAMCheckin({
          weight: e.target.value
        }),
        style: {
          padding: "8px 4px",
          textAlign: "center"
        }
      }), React.createElement("input", {
        type: "number",
        min: "10",
        max: "100",
        step: "0.1",
        placeholder: "Waist",
        "aria-label": "Waist in inches",
        value: amCheckin.waist || "",
        onChange: e => saveAMCheckin({
          waist: e.target.value
        }),
        style: {
          padding: "8px 4px",
          textAlign: "center"
        }
      }), React.createElement("input", {
        type: "number",
        min: "60",
        max: "260",
        placeholder: "BP top",
        "aria-label": "Blood pressure, top number",
        value: amCheckin.bpSys || "",
        onChange: e => saveAMCheckin({
          bpSys: e.target.value
        }),
        style: {
          padding: "8px 4px",
          textAlign: "center"
        }
      }), React.createElement("input", {
        type: "number",
        min: "30",
        max: "160",
        placeholder: "BP bottom",
        "aria-label": "Blood pressure, bottom number",
        value: amCheckin.bpDia || "",
        onChange: e => saveAMCheckin({
          bpDia: e.target.value
        }),
        style: {
          padding: "8px 4px",
          textAlign: "center"
        }
      }))), React.createElement("div", {
        style: {
          marginBottom: 12
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--label)",
          marginBottom: 5
        }
      }, "How do you feel heading in?"), React.createElement("div", {
        style: {
          display: "flex",
          gap: 5,
          flexWrap: "wrap"
        }
      }, ["Not Ready", "Low", "Moderate", "Ready", "Strong"].map(v => React.createElement("button", {
        key: v,
        className: `checkin-btn${amCheckin.readiness === v ? " selected" : ""}`,
        style: {
          borderColor: amCheckin.readiness === v ? "var(--blue)" : undefined,
          background: amCheckin.readiness === v ? "var(--blue)" : undefined,
          color: amCheckin.readiness === v ? "#fff" : undefined,
          fontSize: 10
        },
        onClick: () => saveAMCheckin({
          readiness: v
        })
      }, v)))), React.createElement("button", {
        className: "today-cta",
        style: {
          width: "100%",
          justifyContent: "center",
          background: "var(--blue)",
          opacity: amCheckin.sleep && amCheckin.soreness && amCheckin.readiness ? 1 : .4
        },
        onClick: () => {
          if (!amCheckin.sleep || !amCheckin.soreness || !amCheckin.readiness) return;
          const note = amCheckin.sleep === "Poor" || amCheckin.readiness === "Not Ready" ? "Low readiness flagged. Consider reducing today's target intensity — showing up matters more than the numbers today." : amCheckin.sleep === "Fair" || amCheckin.readiness === "Low" ? "Moderate readiness. Warm up thoroughly and let the session tell you what it has today." : amCheckin.soreness === "Significant" ? "Significant soreness noted. Prioritize movement quality over load — active recovery beats grinding." : amCheckin.soreness === "Notable" ? "Some soreness present. Warm up well and monitor how it responds to movement." : "Solid readiness. Good sleep, low soreness — conditions are right. Execute your plan.";
          const data = {
            ...amCheckin,
            coachNote: note,
            date: today,
            complete: true
          };
          setAmCheckin(data);
          try {
            mfStore.setItem(CHECKIN_AM_KEY(profileId), JSON.stringify(data));
          } catch {}
          saveCheckinLog(profileId, data);
          mfSaveBodyFromCheckin(profileId, data);
          setAmDone(true);
        }
      }, React.createElement(IconCheck, null), " Submit Morning Check-In"), amDone && amCheckin.coachNote && React.createElement("div", {
        style: {
          fontFamily: "var(--font-body)",
          fontSize: 12,
          color: "var(--label)",
          lineHeight: 1.7,
          marginTop: 8
        }
      }, amCheckin.coachNote)), amDone && React.createElement("div", {
        style: {
          padding: "7px 14px",
          background: "var(--surface)",
          borderRadius: "0 0 6px 6px",
          marginTop: -2,
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          alignItems: "center",
          borderLeft: `1px solid ${zone.color}`,
          borderRight: `1px solid ${zone.color}`,
          borderBottom: `1px solid ${zone.color}`
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--green)",
          marginRight: 2
        }
      }, "☀️ ✓"), amCheckin.sleep && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, "Sleep: ", amCheckin.sleep), amCheckin.soreness && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, "Soreness: ", amCheckin.soreness), amCheckin.readiness && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, "Feeling: ", amCheckin.readiness), Object.entries(amCheckin.areas || {}).filter(([, v]) => v !== "" && v != null).map(([k, v]) => React.createElement("span", {
        key: k,
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: Number(v) >= 5 ? "var(--accent)" : "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, k, ": ", v, "/10")), (() => {
        const w = mfWatchDay(profileId, today),
          chip = {
            fontFamily: "var(--font-mono)",
            fontSize: 9,
            background: "var(--card)",
            borderRadius: 3,
            padding: "1px 6px"
          };
        const rhr = w && w.restHR || amCheckin.restHR,
          hrv = w && w.hrv || amCheckin.hrv,
          sl = w && w.sleepMin ? mfHrsTxt(w.sleepMin) : amCheckin.sleepHrs ? `${amCheckin.sleepHrs}h` : "";
        return React.createElement(React.Fragment, null, rhr && React.createElement("span", {
          style: {
            ...chip,
            color: w && w.restHR ? "var(--teal)" : "var(--muted)"
          }
        }, w && w.restHR ? "⌚ " : "", "Resting HR: ", rhr), hrv && React.createElement("span", {
          style: {
            ...chip,
            color: w && w.hrv ? "var(--teal)" : "var(--muted)"
          }
        }, w && w.hrv ? "⌚ " : "", "HRV: ", hrv), sl && React.createElement("span", {
          style: {
            ...chip,
            color: w && w.sleepMin ? "var(--teal)" : "var(--muted)"
          }
        }, w && w.sleepMin ? "⌚ " : "", "Slept: ", sl, w && w.sleepScore ? ` (score ${w.sleepScore})` : ""));
      })(), amCheckin.waist && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, "Waist: ", amCheckin.waist), amCheckin.bpSys && amCheckin.bpDia && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          background: "var(--card)",
          borderRadius: 3,
          padding: "1px 6px"
        }
      }, "BP: ", amCheckin.bpSys, "/", amCheckin.bpDia), React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          marginLeft: "auto",
          padding: "2px 8px",
          fontSize: 9
        },
        onClick: () => {
          setAmForce(true);
          setAmDone(false);
        }
      }, "Edit"), (() => {
        const t = mfWeightTrend(profileId);
        if (!t) return null;
        return React.createElement("div", {
          style: {
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--label)",
            width: "100%",
            marginTop: 4
          }
        }, "Weight: last ", t.last.w, " lb (", fmtDate(t.last.date), ")", t.nowN ? ` · 7-day average ${t.now} from ${t.nowN} weigh-in${t.nowN === 1 ? "" : "s"}` : " · no weigh-in in the last 7 days", t.prevN && t.nowN ? ` · week before ${t.prev}` : "");
      })(), amCheckin.coachNote && React.createElement("div", {
        style: {
          fontFamily: "var(--font-body)",
          fontSize: 11,
          color: "var(--label)",
          lineHeight: 1.6,
          width: "100%",
          marginTop: 4
        }
      }, amCheckin.coachNote)));
    })());
    S.fasting = React.createElement(React.Fragment, null, (() => {
      if (isFastDay) {
        const ft = FAST_TYPES.find(t => t.key === fastDay.type) || FAST_TYPES[0];
        return React.createElement("div", {
          style: {
            background: "#12101f",
            border: `2px solid ${ft.color}`,
            borderRadius: 8,
            padding: "14px 16px",
            marginBottom: 14
          }
        }, React.createElement("div", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 10
          }
        }, React.createElement("span", {
          style: {
            fontSize: 22
          }
        }, ft.icon), React.createElement("div", {
          style: {
            flex: 1
          }
        }, React.createElement("div", {
          style: {
            fontFamily: "var(--font-head)",
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: 1,
            color: ft.color,
            textTransform: "uppercase"
          }
        }, ft.label, " — Active"), React.createElement("div", {
          style: {
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--muted)"
          }
        }, "Started ", fmtTime(fastDay.startTime), " · protein targets suspended")), React.createElement("div", {
          style: {
            fontFamily: "var(--font-mono)",
            fontSize: 9,
            color: ft.color,
            textAlign: "right",
            lineHeight: 1.5
          }
        }, "Intentional", React.createElement("br", null), "fast ✓")), React.createElement("div", {
          style: {
            fontFamily: "var(--font-body)",
            fontSize: 12,
            color: "var(--muted)",
            lineHeight: 1.6,
            marginBottom: 10,
            padding: "8px 10px",
            background: "var(--surface)",
            borderRadius: 4
          }
        }, glp1 ? "GLP-1 + fasting compounds appetite suppression. Hydrate well and prioritize protein the moment your eating window opens." : "Recovery nutrition is paused for today. When you break your fast, prioritize protein to protect muscle and restore glycogen."), React.createElement("div", {
          style: {
            display: "flex",
            gap: 8
          }
        }, React.createElement("button", {
          className: "btn btn-sm",
          style: {
            background: ft.color,
            color: "#111318",
            flex: 1,
            justifyContent: "center"
          },
          onClick: () => endFast(currentTimeStr())
        }, React.createElement(IconCheck, null), " Break Fast — ", currentTimeStr()), React.createElement("button", {
          className: "btn btn-ghost btn-sm",
          style: {
            color: "var(--muted)"
          },
          onClick: cancelFast
        }, "Cancel")));
      }
      return React.createElement("div", {
        style: {
          marginBottom: 14
        }
      }, !showFastMenu ? React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          width: "100%",
          justifyContent: "center",
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          padding: "7px 0"
        },
        onClick: () => setShowFastMenu(true)
      }, "🌙 Fasting today? Log a fast day") : React.createElement("div", {
        style: {
          background: "var(--card)",
          border: "1px solid var(--purple)",
          borderRadius: 8,
          padding: "14px 16px"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1,
          color: "var(--purple)",
          textTransform: "uppercase",
          marginBottom: 10
        }
      }, "What kind of fast?"), React.createElement("div", {
        style: {
          display: "flex",
          flexDirection: "column",
          gap: 6,
          marginBottom: 10
        }
      }, FAST_TYPES.map(ft => React.createElement("button", {
        key: ft.key,
        onClick: () => {
          startFast(ft.key);
          setShowFastMenu(false);
        },
        style: {
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 12px",
          background: "var(--surface)",
          border: `1px solid ${ft.color}22`,
          borderRadius: 5,
          cursor: "pointer",
          textAlign: "left",
          transition: "border-color .12s"
        },
        onMouseEnter: e => e.currentTarget.style.borderColor = ft.color,
        onMouseLeave: e => e.currentTarget.style.borderColor = `${ft.color}22`
      }, React.createElement("span", {
        style: {
          fontSize: 18,
          flexShrink: 0
        }
      }, ft.icon), React.createElement("div", null, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          color: "var(--text)",
          fontWeight: 600
        }
      }, ft.label), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)"
        }
      }, ft.desc))))), React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          color: "var(--muted)"
        },
        onClick: () => setShowFastMenu(false)
      }, "Cancel")));
    })());
    S.session = React.createElement(React.Fragment, null, React.createElement("div", {
      className: `today-session-card${todaySession.type === "rest" ? " rest" : sessionDone ? " done" : ""}`,
      onClick: () => todaySession.tab && !sessionDone && onNavigate(todaySession.tab)
    }, React.createElement("div", {
      className: "today-session-label"
    }, sessionDone ? "✓ Completed" : "Today's Session"), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "flex-start",
        gap: 14
      }
    }, React.createElement("div", {
      style: {
        fontSize: 36,
        lineHeight: 1,
        marginTop: 2
      }
    }, todaySession.icon), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      className: "today-session-name",
      style: {
        color: sessionDone ? "var(--green)" : todaySession.type === "rest" ? "var(--muted)" : "var(--text)"
      }
    }, todaySession.label), React.createElement("div", {
      className: "today-session-sub"
    }, todaySession.sub), sessionDone && todayLogged && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 13,
        lineHeight: 1.55,
        color: "var(--green)",
        marginTop: 8
      }
    }, todayLogged.type === "cardio" ? React.createElement(React.Fragment, null, mfCardioSummary(todayLogged).map((l, i) => React.createElement("div", {
      key: i
    }, l))) : todayLogged.type === "hiit" ? `${todayLogged.intervals?.length || 0} intervals logged` : todayLogged.type === "strength" ? `${todayLogged.circuitItems?.length || 0} exercises logged` : todayLogged.type === "kb" ? `${todayLogged.circuitItems?.length || 0} exercises logged` : "Session logged"), sessionDone && todayLogged && onAskDelete && React.createElement("button", {
      type: "button",
      className: "btn btn-ghost",
      "data-testid": "today-delete",
      style: { marginTop: 10, minHeight: 48 },
      onClick: e => {
        e.stopPropagation();
        onAskDelete(todayLogged);
      }
    }, "Delete this workout"), !sessionDone && todaySession.tab && React.createElement("button", {
      className: "today-cta",
      onClick: e => {
        e.stopPropagation();
        onNavigate(todaySession.tab);
      }
    }, "Start Session →")))), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
        padding: "7px 12px",
        background: "var(--surface)",
        borderRadius: 6,
        border: "1px solid var(--border)"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, "📅 ", [1, 2, 3, 4, 5, 6, 0].map(i => React.createElement("span", {
      key: i,
      style: {
        marginRight: 3,
        color: i === dayNum ? "var(--accent)" : "var(--border)"
      }
    }, schedule[i]?.icon || "·"))), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        padding: "2px 8px"
      },
      onClick: () => onNavigate("editprofile")
    }, "Edit schedule →")), React.createElement("div", {
      className: "today-week-strip"
    }, weekDays.map(({
      dayNum: dn,
      sched,
      logged,
      isToday,
      isPast,
      label
    }) => React.createElement("div", {
      key: dn,
      className: `today-week-day${isToday ? " today" : logged ? " done" : sched.type === "rest" ? " rest-day" : ""}`
    }, React.createElement("div", {
      className: "today-day-label",
      style: {
        color: isToday ? "var(--accent)" : "var(--muted)"
      }
    }, label), React.createElement("div", {
      className: "today-day-icon"
    }, logged ? "✓" : sched.type === "rest" ? "—" : isPast ? "·" : sched.icon), logged && React.createElement("div", {
      style: {
        width: 6,
        height: 6,
        borderRadius: "50%",
        background: "var(--green)"
      }
    })))));
    const proteinLeft = Math.max(0, Math.round(proteinTarget - proteinToday));
    const showProteinNudge = hour >= 18 && !nudgeOff && !isFastDay && proteinTarget > 0 && proteinToday < proteinTarget * 0.75 && proteinLeft >= 20;
    S.session = React.createElement(React.Fragment, null, React.createElement(PlanUpdateBanner, {
      profileId: profileId,
      onChanged: () => setPlanRev(n => n + 1)
    }), React.createElement(MfMacroMeter, {
      protein: proteinToday,
      proteinTarget: proteinTarget,
      netCarbs: carbsToday,
      carbCap: nutriTargets ? nutriTargets.netCarbs : 0
    }), showProteinNudge && React.createElement("div", {
      className: "card",
      "data-testid": "protein-nudge",
      style: {
        borderColor: "#ec4899",
        marginBottom: 12
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 700,
        marginBottom: 4
      }
    }, "Protein is still short tonight"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 14,
        color: "var(--label)",
        lineHeight: 1.5
      }
    }, "About ", proteinLeft, " g of protein left to reach today's target. Eggs, meat, fish, or a shake at dinner would close most of it."), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        marginTop: 8,
        minHeight: 48
      },
      onClick: () => {
        if (profileId) saveLS(`mf_${profileId}_protein_nudge`, {
          date: today
        });
        setNudgeOff(true);
      }
    }, "Got it")), React.createElement(WatchFreshness, {
      profileId: profileId
    }), React.createElement(WeighPrompt, {
      profileId: profileId
    }), React.createElement(TripBoard, {
      profileId: profileId,
      log: log
    }), S.session, React.createElement(MfPlanCard, {
      session: todaySession
    }));
    S.stats = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "today-stat-row"
    }, React.createElement("div", {
      className: "today-stat",
      style: {
        borderColor: z2Pct >= 100 ? "var(--green)" : z2Pct >= 60 ? "var(--blue)" : "var(--border)"
      }
    }, React.createElement("div", {
      className: "today-stat-label"
    }, "Zone 2 This Week"), React.createElement("div", {
      className: "today-stat-value",
      style: {
        color: z2Pct >= 100 ? "var(--green)" : z2Pct >= 60 ? "var(--blue)" : "var(--label)"
      }
    }, z2Min, React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 400
      }
    }, " min")), React.createElement("div", {
      className: "today-stat-sub"
    }, z2Pct, "% of ", mfZ2Goal(), " min goal"), React.createElement("div", {
      className: "today-bar"
    }, React.createElement("div", {
      className: "today-bar-fill",
      style: {
        width: `${z2Pct}%`,
        background: z2Pct >= 100 ? "var(--green)" : "var(--blue)"
      }
    }))), React.createElement("div", {
      className: "today-stat",
      style: {
        borderColor: proteinPct >= 90 ? "var(--green)" : proteinPct >= 60 ? "var(--yellow)" : glp1 && proteinToday > 0 ? "#f87171" : "var(--border)"
      }
    }, React.createElement("div", {
      className: "today-stat-label"
    }, "Protein Today"), React.createElement("div", {
      className: "today-stat-value",
      style: {
        color: proteinColor
      }
    }, Math.round(proteinToday), React.createElement("span", {
      style: {
        fontSize: 14,
        fontWeight: 400
      }
    }, "g")), React.createElement("div", {
      className: "today-stat-sub"
    }, proteinTarget > 0 ? glp1 && proteinPct < 50 ? `🚨 ${Math.round(proteinTarget - proteinToday)}g protein remaining — protect your muscle` : glp1 && proteinPct < 90 ? `⚠ ${Math.round(proteinTarget - proteinToday)}g to floor — muscle preservation at risk` : `${proteinPct}% of ${proteinTarget}g ${glp1 ? "floor" : "target"}` : "Set up nutrition targets"), proteinTarget > 0 && React.createElement("div", {
      className: "today-bar"
    }, React.createElement("div", {
      className: "today-bar-fill",
      style: {
        width: `${proteinPct}%`,
        background: proteinColor
      }
    })))), (weekDistanceMi > 0 || weekDistanceM > 0) && React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        marginBottom: 12,
        flexWrap: "wrap"
      }
    }, weekDistanceMi > 0 && React.createElement("div", {
      style: {
        flex: 1,
        padding: "8px 12px",
        background: "var(--card)",
        border: "1px solid var(--teal)",
        borderRadius: 6,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: .5
      }
    }, "Distance This Week"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 18,
        fontWeight: 900,
        color: "var(--teal)",
        lineHeight: 1
      }
    }, weekDistanceMi, React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 400
      }
    }, " mi"))), weekDistanceM > 0 && React.createElement("div", {
      style: {
        flex: 1,
        padding: "8px 12px",
        background: "var(--card)",
        border: "1px solid var(--teal)",
        borderRadius: 6,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: .5
      }
    }, "Rowing This Week"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 18,
        fontWeight: 900,
        color: "var(--teal)",
        lineHeight: 1
      }
    }, weekDistanceM.toLocaleString(), React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 400
      }
    }, " m")))));
    S.streaks = React.createElement(React.Fragment, null, (() => {
      const {
        adherencePct,
        z2Streak,
        activeStreak
      } = computeConsistency(log, profileId, profile);
      if (!log.length) return null;
      const chips = [{
        label: `${adherencePct}% adherence`,
        color: adherencePct >= 85 ? "var(--green)" : adherencePct >= 70 ? "var(--yellow)" : "#f87171",
        icon: "📋"
      }, {
        label: `${z2Streak}W Z2 streak`,
        color: z2Streak >= 4 ? "var(--green)" : z2Streak >= 2 ? "var(--teal)" : "var(--muted)",
        icon: "🫀"
      }, {
        label: `${activeStreak}D active`,
        color: activeStreak >= 5 ? "var(--green)" : activeStreak >= 3 ? "var(--accent)" : "var(--muted)",
        icon: "🔥"
      }];
      return React.createElement("div", {
        style: {
          display: "flex",
          gap: 6,
          marginBottom: 16,
          cursor: "pointer"
        },
        onClick: () => onNavigate("dashboard")
      }, chips.map((c, i) => React.createElement("div", {
        key: i,
        style: {
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: 5,
          padding: "8px 10px",
          background: "var(--card)",
          border: `1px solid ${c.color}44`,
          borderRadius: 6
        }
      }, React.createElement("span", {
        style: {
          fontSize: 13
        }
      }, c.icon), React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: c.color,
          lineHeight: 1.3
        }
      }, c.label))));
    })());
    S.weekly = React.createElement(React.Fragment, null, (() => {
      const dayOfWeek = now.getDay();
      const showWeeklySummary = (dayOfWeek === 1 || dayOfWeek === 2) && log.length >= 3;
      if (!showWeeklySummary) return null;
      const lastWeekStart = new Date(now);
      lastWeekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 7);
      const lastWeekEnd = new Date(lastWeekStart);
      lastWeekEnd.setDate(lastWeekStart.getDate() + 6);
      const lwsStr = `${lastWeekStart.getFullYear()}-${String(lastWeekStart.getMonth() + 1).padStart(2, "0")}-${String(lastWeekStart.getDate()).padStart(2, "0")}`;
      const lweStr = `${lastWeekEnd.getFullYear()}-${String(lastWeekEnd.getMonth() + 1).padStart(2, "0")}-${String(lastWeekEnd.getDate()).padStart(2, "0")}`;
      const lwLog = log.filter(e => e.date >= lwsStr && e.date <= lweStr);
      if (!lwLog.length) return null;
      const lwZ2 = lwLog.filter(e => e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
      const lwStr = lwLog.filter(e => e.type === "strength" || e.type === "kb").length;
      const lwHiit = lwLog.filter(e => e.type === "hiit").length;
      const lwTotal = lwLog.length;
      const lwFoodLog = foodLog.filter(e => e.date >= lwsStr && e.date <= lweStr);
      let proteinHitDays = 0,
        proteinLoggedDays = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(lastWeekStart);
        d.setDate(lastWeekStart.getDate() + i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dayP = foodLog.filter(e => e.date === ds).reduce((a, e) => a + (e.protein || 0), 0);
        if (foodLog.some(e => e.date === ds)) {
          proteinLoggedDays++;
          if (proteinTarget > 0 && dayP >= proteinTarget * 0.9) proteinHitDays++;
        }
      }
      const schedule_ = loadSchedule(profileId) || DEFAULT_SCHEDULE;
      let sched_ = 0,
        logged_ = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(lastWeekStart);
        d.setDate(lastWeekStart.getDate() + i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dow = d.getDay();
        const s = schedule_[dow] || DEFAULT_SCHEDULE[dow];
        if (s.type === "rest") continue;
        sched_++;
        if (log.find(e => e.date === ds && !mfIsSauna(e))) logged_++;
      }
      const adherPct = sched_ > 0 ? Math.round(logged_ / sched_ * 100) : 0;
      const SUMMARY_DISMISS_KEY = `mf_weekly_dismiss_${profileId}_${lwsStr}`;
      const dismissed = !!mfStore.getItem(SUMMARY_DISMISS_KEY);
      if (dismissed) return null;
      return React.createElement("div", {
        style: {
          marginBottom: 16,
          background: "var(--card)",
          border: "1px solid var(--teal)",
          borderRadius: 8,
          padding: "14px 16px",
          position: "relative"
        }
      }, React.createElement("button", {
        onClick: () => mfStore.setItem(SUMMARY_DISMISS_KEY, "1"),
        style: {
          position: "absolute",
          top: 8,
          right: 10,
          background: "none",
          border: "none",
          color: "var(--muted)",
          cursor: "pointer",
          fontSize: 14
        }
      }, "✕"), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--teal)",
          textTransform: "uppercase",
          letterSpacing: 1.5,
          marginBottom: 10
        }
      }, "📊 Last Week Summary — ", fmtDate(lwsStr), " to ", fmtDate(lweStr)), React.createElement("div", {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 8,
          marginBottom: 12
        }
      }, [{
        label: "Sessions",
        val: lwTotal,
        target: sched_ || 5,
        color: adherPct >= 80 ? "var(--green)" : "var(--yellow)"
      }, {
        label: "Zone 2",
        val: `${lwZ2}m`,
        target: `${mfZ2Goal()}m`,
        color: lwZ2 >= 160 ? "var(--green)" : lwZ2 >= 100 ? "var(--blue)" : "var(--muted)"
      }, {
        label: "Strength",
        val: lwStr,
        target: "4",
        color: lwStr >= 4 ? "var(--green)" : "var(--muted)"
      }, {
        label: "HIIT",
        val: lwHiit,
        target: "1",
        color: lwHiit >= 1 ? "var(--green)" : "var(--muted)"
      }].map(({
        label,
        val,
        target,
        color
      }) => React.createElement("div", {
        key: label,
        style: {
          textAlign: "center",
          padding: "6px 4px",
          background: "var(--surface)",
          borderRadius: 4
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 18,
          fontWeight: 900,
          color,
          lineHeight: 1
        }
      }, val), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 7,
          color: "var(--muted)",
          textTransform: "uppercase",
          letterSpacing: .5,
          marginTop: 3
        }
      }, label)))), React.createElement("div", {
        style: {
          display: "flex",
          gap: 8,
          marginBottom: 8
        }
      }, React.createElement("div", {
        style: {
          flex: 1,
          padding: "6px 10px",
          background: "var(--surface)",
          borderRadius: 4,
          borderLeft: `2px solid ${adherPct >= 80 ? "var(--green)" : "var(--yellow)"}`
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: adherPct >= 80 ? "var(--green)" : "var(--yellow)"
        }
      }, adherPct, "% schedule adherence")), proteinLoggedDays > 0 && proteinTarget > 0 && React.createElement("div", {
        style: {
          flex: 1,
          padding: "6px 10px",
          background: "var(--surface)",
          borderRadius: 4,
          borderLeft: `2px solid ${proteinHitDays >= 5 ? "var(--green)" : glp1 ? "#f87171" : "var(--yellow)"}`
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: proteinHitDays >= 5 ? "var(--green)" : glp1 ? "#f87171" : "var(--yellow)"
        }
      }, "Protein floor: ", proteinHitDays, "/", proteinLoggedDays, "d"))), React.createElement("div", {
        style: {
          fontFamily: "var(--font-body)",
          fontSize: 12,
          color: "var(--label)",
          lineHeight: 1.6
        }
      }, adherPct >= 85 && lwZ2 >= 160 ? "Strong week. Consistency is compounding — keep this pace." : adherPct >= 70 ? "Solid effort. Focus this week on the sessions you missed — consistency beats intensity." : "Below target. Every session counts. Start this week with one commitment you know you can keep."));
    })());
    S.coach = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "today-coach-card"
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "#7c3aed",
        letterSpacing: 1.5,
        textTransform: "uppercase",
        marginBottom: 8
      }
    }, "✦ Coach Insight"), coachErr ? React.createElement(MfCoachFail, { info: coachErr, onRetry: fetchInsight }) : insightLoading ? React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--muted)",
        animation: "pulse 1.5s infinite"
      }
    }, "Reading your data...") : coachInsight ? React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 15,
        color: "var(--label)",
        lineHeight: 1.7
      }
    }, coachInsight) : React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--muted)"
      }
    }, window.mfAIState && window.mfAIState() === "off" ? "AI coach available when run inside Claude or with your own API key (profile menu → 🤖 AI Coach)." : "Log your first session to unlock personalized coaching insights.")));
    S.evening = React.createElement(React.Fragment, null, showPMCheckin && React.createElement("div", {
      className: "today-checkin-card",
      style: {
        borderColor: "var(--purple)"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--purple)",
        letterSpacing: 1.5,
        textTransform: "uppercase"
      }
    }, "🌙 Evening Check-In"), pmDone && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--green)"
      }
    }, "✓ Complete")), pmDone ? React.createElement("div", null, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--green)",
        marginBottom: 6
      }
    }, "✓ Evening data logged"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        flexWrap: "wrap"
      }
    }, pmCheckin.energy && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        background: "var(--surface)",
        borderRadius: 4,
        padding: "2px 8px"
      }
    }, "Energy: ", pmCheckin.energy), pmCheckin.sessionFeel && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        background: "var(--surface)",
        borderRadius: 4,
        padding: "2px 8px"
      }
    }, "Session: ", pmCheckin.sessionFeel), pmCheckin.recoveryConf && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        background: "var(--surface)",
        borderRadius: 4,
        padding: "2px 8px"
      }
    }, "Recovery: ", pmCheckin.recoveryConf)), pmCheckin.coachNote && React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 13,
        color: "var(--label)",
        lineHeight: 1.7,
        marginTop: 8
      }
    }, pmCheckin.coachNote)) : React.createElement(React.Fragment, null, React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 12,
        color: "var(--muted)",
        marginBottom: 12,
        lineHeight: 1.6
      }
    }, "End of day — close the loop on how it went."), React.createElement("div", {
      style: {
        marginBottom: 12
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)",
        marginBottom: 6
      }
    }, "Energy today"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap"
      }
    }, ["Low", "Moderate", "High"].map(v => React.createElement("button", {
      key: v,
      className: `checkin-btn${pmCheckin.energy === v ? " selected" : ""}`,
      style: {
        borderColor: pmCheckin.energy === v ? "var(--purple)" : undefined,
        background: pmCheckin.energy === v ? "var(--purple)" : undefined
      },
      onClick: () => savePMCheckin({
        energy: v
      })
    }, v)))), React.createElement("div", {
      style: {
        marginBottom: 12
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)",
        marginBottom: 6
      }
    }, "How did the session feel?"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap"
      }
    }, ["Rest Day", "Struggled", "Got Through It", "Solid", "Strong", "Best Session"].map(v => React.createElement("button", {
      key: v,
      className: `checkin-btn${pmCheckin.sessionFeel === v ? " selected" : ""}`,
      style: {
        borderColor: pmCheckin.sessionFeel === v ? "var(--purple)" : undefined,
        background: pmCheckin.sessionFeel === v ? "var(--purple)" : undefined,
        fontSize: 10
      },
      onClick: () => savePMCheckin({
        sessionFeel: v
      })
    }, v)))), React.createElement("div", {
      style: {
        marginBottom: 14
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)",
        marginBottom: 6
      }
    }, "Recovery confidence for tomorrow"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap"
      }
    }, ["Low", "Moderate", "High"].map(v => React.createElement("button", {
      key: v,
      className: `checkin-btn${pmCheckin.recoveryConf === v ? " selected" : ""}`,
      style: {
        borderColor: pmCheckin.recoveryConf === v ? "var(--purple)" : undefined,
        background: pmCheckin.recoveryConf === v ? "var(--purple)" : undefined
      },
      onClick: () => savePMCheckin({
        recoveryConf: v
      })
    }, v)))), React.createElement("button", {
      className: "today-cta",
      style: {
        width: "100%",
        justifyContent: "center",
        background: "var(--purple)",
        opacity: pmCheckin.energy && pmCheckin.sessionFeel && pmCheckin.recoveryConf ? 1 : .4
      },
      onClick: () => {
        if (!pmCheckin.energy || !pmCheckin.sessionFeel || !pmCheckin.recoveryConf) return;
        const note = pmCheckin.sessionFeel === "Best Session" || pmCheckin.sessionFeel === "Strong" ? "Strong session logged. That's what consistent work builds toward. Protect your sleep tonight — that's where the adaptation happens." : pmCheckin.sessionFeel === "Struggled" ? "Hard sessions have value too. Note what was off and make sure sleep and protein are dialed in tonight." : pmCheckin.energy === "Low" && pmCheckin.recoveryConf === "Low" ? "Low energy and low recovery confidence. Prioritize sleep, hit your protein, and let tomorrow's morning check-in tell you what the session should look like." : pmCheckin.recoveryConf === "High" ? "Good recovery confidence. Come in tomorrow with a plan and execute it." : "Solid day. Rest well tonight — sleep is where the work pays off.";
        const data = {
          ...pmCheckin,
          coachNote: note,
          date: today,
          complete: true
        };
        setPmCheckin(data);
        try {
          mfStore.setItem(CHECKIN_PM_KEY(profileId), JSON.stringify(data));
        } catch {}
        setPmDone(true);
      }
    }, React.createElement(IconCheck, null), " Submit Evening Check-In"))));
    S.body = React.createElement(React.Fragment, null, (() => {
      const bodyKey = profileId ? pk(profileId, "body_entries") : "mf_body_entries";
      const bodyEntries = loadLS(bodyKey, []);
      if (bodyEntries.length < 2) return null;
      const analysis = analyzeBodyMetrics(bodyEntries, profile);
      if (!analysis || !analysis.signals.length) return null;
      const top = analysis.signals[0];
      return React.createElement("div", {
        onClick: () => onNavigate("body"),
        style: {
          padding: "12px 16px",
          background: "var(--card)",
          border: `1px solid ${top.color}`,
          borderRadius: 8,
          marginBottom: 16,
          cursor: "pointer",
          display: "flex",
          gap: 12,
          alignItems: "flex-start"
        }
      }, React.createElement("div", {
        style: {
          fontSize: 20,
          flexShrink: 0
        }
      }, top.icon), React.createElement("div", {
        style: {
          flex: 1
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1,
          color: top.color,
          textTransform: "uppercase",
          marginBottom: 3
        }
      }, top.title), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)"
        }
      }, "Tap to view body metrics analysis →")));
    })(), React.createElement("div", {
      onClick: () => onNavigate("dashboard"),
      style: {
        padding: "12px 16px",
        background: "var(--card)",
        border: `1px solid ${mesoColor}44`,
        borderRadius: 8,
        marginBottom: 16,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: 12,
        transition: "border-color .15s"
      },
      onMouseEnter: e => e.currentTarget.style.borderColor = mesoColor,
      onMouseLeave: e => e.currentTarget.style.borderColor = `${mesoColor}44`
    }, React.createElement("div", {
      style: {
        flexShrink: 0,
        width: 36,
        height: 36,
        borderRadius: 4,
        background: mesoColor,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 900,
        color: "#111318"
      }
    }, mesoData.currentPhaseIdx + 1), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 6,
        marginBottom: 2
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        letterSpacing: 1,
        color: mesoColor,
        textTransform: "uppercase"
      }
    }, mesoPhase.name), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "1px 5px"
      }
    }, mesoPhase.weekLabel)), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, "Cycle ", mesoData.cycleCount, " · ", mesoProgress?.daysRemaining || 0, "d remaining · Rep range ", mesoPhase.repRange)), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        flexShrink: 0
      }
    }, "→")), React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 8,
        marginTop: 4
      }
    }, [{
      label: "Log Nutrition",
      sub: "Track today's food",
      tab: "nutrition",
      color: "#ec4899"
    }, {
      label: "Dashboard",
      sub: "Weekly stats & progress",
      tab: "dashboard",
      color: "var(--teal)"
    }, {
      label: "Session Log",
      sub: "Full history",
      tab: "log",
      color: "var(--blue)"
    }, {
      label: "Why It Works",
      sub: "The science",
      tab: "why",
      color: "var(--purple)"
    }].map(({
      label,
      sub,
      tab: t,
      color
    }) => React.createElement("div", {
      key: t,
      onClick: () => onNavigate(t),
      style: {
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "12px 14px",
        cursor: "pointer",
        transition: "border-color .15s"
      },
      onMouseEnter: e => e.currentTarget.style.borderColor = color,
      onMouseLeave: e => e.currentTarget.style.borderColor = "var(--border)"
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        letterSpacing: 1,
        color: "var(--text)",
        marginBottom: 2
      }
    }, label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, sub)))));
    return todayLayout.order.filter(k => S[k] && !todayLayout.hidden[k]).map(k => React.createElement(MfGuard, {
      key: k,
      name: TODAY_SECTIONS[k]
    }, S[k]));
  })(), React.createElement("div", {
    style: {
      marginTop: 16
    }
  }, React.createElement("div", {
    style: {
      textAlign: "center",
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginBottom: 8
    }
  }, MF_BUILD_LABEL), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      width: "100%",
      justifyContent: "center"
    },
    onClick: () => setShowCustomize(v => !v)
  }, showCustomize ? "▲ Done" : "⚙ Customize this screen"), showCustomize && React.createElement("div", {
    className: "card",
    style: {
      marginTop: 8
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      lineHeight: 1.6,
      marginBottom: 10
    }
  }, "Move sections up or down, or hide the ones you don't use. Some only appear when they apply (shown in grey)."), todayLayout.order.map((k, i) => {
    const hid = !!todayLayout.hidden[k];
    return React.createElement("div", {
      key: k,
      style: {
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 0",
        borderTop: i ? "1px solid var(--border)" : "none"
      }
    }, React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color: hid ? "var(--muted)" : "var(--text)",
        textDecoration: hid ? "line-through" : "none"
      }
    }, TODAY_SECTIONS[k]), TODAY_SECTION_NOTES[k] && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, TODAY_SECTION_NOTES[k])), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      "aria-label": `Move ${TODAY_SECTIONS[k]} up`,
      disabled: i === 0,
      style: {
        opacity: i === 0 ? .3 : 1
      },
      onClick: () => moveTodaySection(k, -1)
    }, "▲"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      "aria-label": `Move ${TODAY_SECTIONS[k]} down`,
      disabled: i === todayLayout.order.length - 1,
      style: {
        opacity: i === todayLayout.order.length - 1 ? .3 : 1
      },
      onClick: () => moveTodaySection(k, 1)
    }, "▼"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      style: {
        minWidth: 58,
        justifyContent: "center",
        color: hid ? "var(--teal)" : "var(--label)"
      },
      onClick: () => saveTodayLayout({
        ...todayLayout,
        hidden: {
          ...todayLayout.hidden,
          [k]: !hid
        }
      })
    }, hid ? "Show" : "Hide"));
  }), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      marginTop: 8
    },
    onClick: () => saveTodayLayout({
      order: [...TODAY_DEFAULT_ORDER],
      hidden: {}
    })
  }, "Reset to the standard order"))));
}

