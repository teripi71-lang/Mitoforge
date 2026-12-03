function WatchFreshness({ profileId }) {
  const info = mfWatchUpdated(profileId);
  if (!info) return null;
  const stale = info.age > 2;
  return React.createElement("div", { "data-testid": "watch-fresh" }, React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--teal)", margin: "0 0 8px" }
  }, "Watch data: updated ", fmtDate(info.last)), stale && React.createElement("div", {
    className: "card",
    "data-testid": "watch-stale",
    style: { borderColor: "var(--yellow)", marginBottom: 12 }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.5, color: "var(--label)" }
  }, "Watch data is from ", fmtDate(info.last), ", more than two days ago. Today's readiness is using the last night the watch sent.")));
}
function WeighPrompt({ profileId }) {
  const [rev, setRev] = useState(0);
  const [val, setVal] = useState("");
  const [hide, setHide] = useState(() => {
    const o = profileId ? loadLS(`mf_${profileId}_weigh_nudge`, null) : null;
    return !!(o && o.date === todayStr());
  });
  const last = mfWeights(profileId).slice(-1)[0];
  const age = last ? Math.round((new Date(todayStr() + "T12:00:00") - new Date(last.date + "T12:00:00")) / 86400000) : 99;
  if (hide || age < 7) return null;
  void rev;
  return React.createElement("div", {
    className: "card",
    "data-testid": "weigh-prompt",
    style: { borderColor: "var(--teal)", marginBottom: 12 }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700, marginBottom: 4 }
  }, "Weekly weigh-in"), React.createElement("div", {
    style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--label)", marginBottom: 8 }
  }, last ? `Last weigh-in was ${last.w} lb on ${fmtDate(last.date)}.` : "No weigh-in saved yet."), React.createElement("div", {
    style: { display: "flex", gap: 8 }
  }, React.createElement("input", {
    "data-testid": "weigh-input",
    type: "number",
    inputMode: "decimal",
    placeholder: "lb",
    value: val,
    onChange: e => setVal(e.target.value),
    style: { maxWidth: 120, minHeight: 48 }
  }), React.createElement("button", {
    className: "btn btn-teal",
    style: { minHeight: 48 },
    onClick: () => {
      const n = Number(val);
      if (!(n > 0)) return;
      mfSaveBodyFromCheckin(profileId, { date: todayStr(), weight: String(n) });
      setVal("");
      setRev(x => x + 1);
    }
  }, "Save"), React.createElement("button", {
    className: "btn btn-ghost",
    style: { minHeight: 48 },
    onClick: () => {
      if (profileId) saveLS(`mf_${profileId}_weigh_nudge`, { date: todayStr() });
      setHide(true);
    }
  }, "Not today")));
}
function TripBoard({ profileId, log }) {
  const [trips, setTrips] = useState(() => loadLS(TRIPS_KEY(profileId), []) || []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", date: "", packLb: "", miles: "", elevFt: "", maxAltFt: "" });
  const save = next => {
    setTrips(next);
    saveLS(TRIPS_KEY(profileId), next);
  };
  const add = () => {
    if (!form.name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return;
    save([{ id: Date.now(), ...form, name: form.name.trim() }, ...trips]);
    setForm({ name: "", date: "", packLb: "", miles: "", elevFt: "", maxAltFt: "" });
    setOpen(false);
  };
  const upcoming = [...trips].filter(t => t && t.date).sort((a, b) => a.date < b.date ? -1 : 1);
  const field = (k, label, testid) => React.createElement("div", null, React.createElement("label", null, label), React.createElement("input", {
    "data-testid": testid,
    value: form[k],
    type: k === "date" ? "date" : k === "name" ? "text" : "number",
    onChange: e => setForm(s => ({ ...s, [k]: e.target.value })),
    style: { minHeight: 48 }
  }));
  return React.createElement("div", { "data-testid": "trip-board", className: "card", style: { marginBottom: 12 } }, React.createElement("div", {
    style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }
  }, React.createElement("div", { style: { fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700 } }, "Backpacking"), React.createElement("button", {
    className: "btn btn-teal",
    "data-testid": "trip-add",
    style: { minHeight: 48 },
    onClick: () => setOpen(v => !v)
  }, open ? "Close" : "Add a trip")), open && React.createElement("div", { style: { marginTop: 10 } }, React.createElement("div", { className: "form-row form-row-2" }, field("name", "Trip name", "trip-name"), field("date", "Date", "trip-date")), React.createElement("div", { className: "form-row form-row-2" }, field("packLb", "Pack (lb)", "trip-pack"), field("miles", "Miles / day", "trip-miles")), React.createElement("div", { className: "form-row form-row-2" }, field("elevFt", "Climb / day (ft)", "trip-elev"), field("maxAltFt", "Max altitude (ft)", "trip-alt")), React.createElement("button", {
    className: "btn btn-teal",
    "data-testid": "trip-save",
    style: { minHeight: 48, width: "100%", justifyContent: "center" },
    onClick: add
  }, "Save trip")), upcoming.map(t => {
    const r = mfTripReadiness(t, log, profileId);
    return React.createElement("div", { key: t.id, "data-testid": "trip-card", style: { marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" } }, React.createElement("div", {
      style: { display: "flex", justifyContent: "space-between", gap: 8 }
    }, React.createElement("div", null, React.createElement("div", { style: { fontWeight: 700 } }, t.name), React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)" } }, fmtDate(t.date), t.packLb ? ` · ${t.packLb} lb pack` : "", t.miles ? ` · ${t.miles} mi/day` : "", t.elevFt ? ` · ${Number(t.elevFt).toLocaleString()} ft` : "", t.maxAltFt ? ` · up to ${Number(t.maxAltFt).toLocaleString()} ft` : "")), React.createElement("div", {
      "data-testid": "trip-score",
      style: { fontFamily: "var(--font-head)", fontSize: 28, fontWeight: 900, color: "var(--teal)" }
    }, r.score)), React.createElement("div", { style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--label)", lineHeight: 1.5, marginTop: 6 } }, r.bits.map((b, i) => React.createElement("div", { key: i }, b)), r.plan.map((b, i) => React.createElement("div", { key: "p" + i, style: { marginTop: 4 } }, b))), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: { marginTop: 6 },
      onClick: () => save(trips.filter(x => x.id !== t.id))
    }, "Remove"));
  }));
}
function ProgressOverview({ log, profile, profileId }) {
  const week = mfWeekOf(todayStr());
  const z2 = mfWeekZ2(log, week);
  const hiit = mfWeekHiit(log, week);
  const z2Goal = mfZ2Goal();
  const names = [...new Set((log || []).flatMap(e => (e && e.circuitItems || []).map(i => i.exercise)).filter(Boolean))];
  const prefer = ["Zercher Squat", "Barbell RDL", "Split Squat", "Neutral-Grip DB Bench", "Neutral-Grip Pulldown", "Step-Up (Slow Step-Down)", "Step-Up (Light)"];
  const lifts = prefer.filter(n => names.includes(n)).concat(names.filter(n => !prefer.includes(n))).slice(0, 6);
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const nutri = profileId ? loadLS(pk(profileId, "nutri_settings"), {}) : {};
  const targets = nutri.goalWeight ? calcTargets(parseFloat(nutri.goalWeight), nutri.proteinMultiplier || 0.9, nutri.goalMode || "recomp", glp1, nutri) : null;
  const food = profileId ? loadLS(pk(profileId, "nutri_log"), []) : [];
  const end = mfDayShift(week, 6);
  const days = {};
  food.filter(e => e && e.date >= week && e.date <= end).forEach(e => {
    days[e.date] = days[e.date] || { protein: 0, netCarbs: 0 };
    days[e.date].protein += Number(e.protein) || 0;
    days[e.date].netCarbs += Number(e.netCarbs) || 0;
  });
  const dayRows = Object.values(days);
  const proteinAvg = mfAvg(dayRows.map(d => d.protein));
  const carbAvg = dayRows.length ? Math.round(dayRows.reduce((a, d) => a + d.netCarbs, 0) / dayRows.length) : null;
  const weights = mfWeights(profileId);
  const waist = (profileId ? loadLS(pk(profileId, "body_entries"), []) : []).filter(e => e && e.waist && e.date).sort((a, b) => a.date < b.date ? -1 : 1);
  const wd = profileId ? loadLS(WATCH_DAILY_KEY(profileId), {}) || {} : {};
  const wDays = Object.keys(wd).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-14);
  const snap = mfLongevitySnapshot(log, profileId);
  const bar = (label, value, max, note, testid) => React.createElement("div", { style: { marginBottom: 10 }, "data-testid": testid }, React.createElement("div", {
    className: "mf-meter-top"
  }, React.createElement("span", null, label), React.createElement("span", null, note)), React.createElement("div", { className: "mf-bar" }, React.createElement("div", {
    style: { width: `${Math.min(100, Math.round(value / (max || 1) * 100))}%`, background: "var(--teal)" }
  })));
  return React.createElement("div", { "data-testid": "progress-overview" }, React.createElement("div", { className: "section-head" }, "Overview"), React.createElement("div", {
    className: "card",
    "data-testid": "longevity-snapshot"
  }, React.createElement("div", { className: "card-head" }, "This month"), React.createElement("div", {
    style: { fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.55, color: "var(--label)" }
  }, React.createElement("div", null, snap.strength), React.createElement("div", { style: { marginTop: 6 } }, snap.cardio), React.createElement("div", { style: { marginTop: 6 } }, snap.body))), React.createElement("div", { className: "card" }, React.createElement("div", { className: "card-head" }, "This week"), bar("Zone 2", z2, z2Goal, `${z2} / ${z2Goal} min`, "z2-week"), bar("HIIT", hiit, 1, `${hiit} session${hiit === 1 ? "" : "s"}`, "hiit-week"), targets && proteinAvg != null && bar("Protein", proteinAvg, targets.protein, `avg ${proteinAvg} g · target ${targets.protein} g`, "protein-week"), targets && carbAvg != null && bar("Net carbs", carbAvg, targets.netCarbs, `avg ${carbAvg} g · cap ${targets.netCarbs} g`, "carb-week")), React.createElement("div", { className: "card" }, React.createElement("div", { className: "card-head" }, "Strength"), lifts.length ? lifts.map(name => {
    const series = mfLiftSeries(log, name, profileId);
    if (series.length < 1) return null;
    return React.createElement("div", { key: name, style: { marginBottom: 12 } }, React.createElement("div", {
      style: { display: "flex", justifyContent: "space-between", fontFamily: "var(--font-mono)", fontSize: 12 }
    }, React.createElement("span", null, name), React.createElement("span", null, series[series.length - 1].e1, " est. 1RM")), mfSpark(series.map(p => p.e1), series.map(p => p.pr), "var(--accent2)"));
  }) : React.createElement("div", { style: { color: "var(--muted)", fontFamily: "var(--font-mono)", fontSize: 12 } }, "Log a couple of sessions and the lines show up here.")), React.createElement("div", { className: "card" }, React.createElement("div", { className: "card-head" }, "Body"), weights.length >= 2 ? React.createElement(React.Fragment, null, React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 12, marginBottom: 4 } }, "Weight ", weights[weights.length - 1].w, " lb", nutri.goalWeight ? ` · goal ${nutri.goalWeight} lb` : ""), mfSpark(weights.slice(-16).map(w => w.w), null, "var(--blue)")) : React.createElement("div", { style: { color: "var(--muted)", fontSize: 13 } }, "Two weigh-ins start the weight line."), waist.length >= 2 && React.createElement(React.Fragment, null, React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 12, margin: "8px 0 4px" } }, "Waist ", waist[waist.length - 1].waist), mfSpark(waist.slice(-16).map(w => Number(w.waist)), null, "var(--purple)"))), React.createElement("div", { className: "card" }, React.createElement("div", { className: "card-head" }, "Sleep and HRV"), wDays.length >= 2 ? React.createElement(React.Fragment, null, React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 12 } }, "Sleep hours"), mfSpark(wDays.map(d => (Number(wd[d].sleepMin) || 0) / 60), null, "var(--teal)"), React.createElement("div", { style: { fontFamily: "var(--font-mono)", fontSize: 12, marginTop: 8 } }, "HRV"), mfSpark(wDays.map(d => Number(wd[d].hrv) || 0), null, "var(--yellow)")) : React.createElement("div", { style: { color: "var(--muted)", fontSize: 13 } }, "Watch nights show up here after a couple of mornings.")), React.createElement(TripBoard, { profileId, log }));
}
window.mfAbsorbWatchInbox = mfAbsorbWatchInbox;
window.mfTripReadiness = mfTripReadiness;
window.mfMergeWatchLog = mfMergeWatchLog;

function WatchPending({
  profileId,
  log,
  onAddEntry
}) {
  const [, bump] = useState(0);
  const list = mfWatchPending(profileId, log);
  if (!list.length) return null;
  const dismiss = a => {
    const acts = loadLS(WATCH_ACTS_KEY(profileId), []);
    saveLS(WATCH_ACTS_KEY(profileId), acts.map(x => x.labelId === a.labelId ? {
      ...x,
      dismissed: true
    } : x));
    bump(n => n + 1);
  };
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)",
    lineHeight: 1.6
  };
  return React.createElement("div", {
    className: "card",
    style: {
      borderColor: "var(--teal)",
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: "var(--teal)",
      marginBottom: 6
    }
  }, "From your watch, not in your log"), React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 6
    }
  }, "A session you log the same day is matched to these automatically. Add one here only if you will not log it yourself."), list.map(a => React.createElement("div", {
    key: a.labelId,
    style: {
      padding: "8px 0",
      borderTop: "1px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700
    }
  }, a.sportName, " ", React.createElement("span", {
    style: {
      ...mono,
      fontSize: 10,
      fontWeight: 400,
      color: "var(--muted)"
    }
  }, fmtDate(a.date), " · ", a.start)), React.createElement("div", {
    style: mono
  }, Math.round((a.durSec || 0) / 60), " min", a.distM > 0 ? ` · ${(a.distM / 1609.344).toFixed(2)} mi` : "", a.avgHR ? ` · avg ${a.avgHR}` : "", a.maxHR ? ` · max ${a.maxHR}` : "", a.cal ? ` · ${a.cal} cal` : ""), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      marginTop: 6
    }
  }, React.createElement("button", {
    className: "btn btn-teal btn-sm",
    style: {
      fontSize: 10
    },
    onClick: () => onAddEntry && onAddEntry(mfEntryFromWatch(a))
  }, "Add to log"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontSize: 10
    },
    onClick: () => dismiss(a)
  }, "Ignore")))));
}
const DELOAD_KEY = id => `mf_${id}_deload`;
const REP_RANGE_KEY = id => `mf_${id}_rep_ranges`;
function mfWeekOf(d) {
  const x = new Date(d + "T12:00:00");
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
function mfWeekLabel(w) {
  const f = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
  return `${f(w)} – ${f(mfDayShift(w, 6))}`;
}
function mfDeloadSet(id) {
  const s = (id ? loadLS(DELOAD_KEY(id), {}) : {}) || {};
  const n = (v, d, lo, hi) => {
    const x = Number(v);
    return v !== "" && v != null && !isNaN(x) && x >= lo && x <= hi ? x : d;
  };
  const from = n(s.from, 4, 1, 20);
  return {
    from,
    by: Math.max(from, n(s.by, 6, 1, 30)),
    loadPct: n(s.loadPct, 80, 30, 100),
    setsPct: n(s.setsPct, 50, 10, 100),
    repsPct: n(s.repsPct, 67, 30, 100),
    minDays: n(s.minDays, 3, 1, 7),
    weeks: Array.isArray(s.weeks) ? [...new Set(s.weeks.filter(w => /^\d{4}-\d{2}-\d{2}$/.test(w)).map(mfWeekOf))].sort() : [],
    skip: Array.isArray(s.skip) ? s.skip : []
  };
}
function mfDeloadState(log, id, today) {
  today = today || todayStr();
  const st = mfDeloadSet(id),
    cur = mfWeekOf(today);
  const days = {};
  (log || []).forEach(e => {
    if (!e || !e.date || mfIsSauna(e)) return;
    const w = mfWeekOf(e.date);
    (days[w] = days[w] || new Set()).add(e.date);
  });
  const first = Object.keys(days).sort()[0];
  let run = 0,
    w = mfDayShift(cur, -7),
    reset = null;
  while (first && w >= first) {
    const n = days[w] ? days[w].size : 0;
    if (st.weeks.includes(w)) {
      reset = {
        week: w,
        why: "deload"
      };
      break;
    }
    if (n < st.minDays) {
      reset = {
        week: w,
        why: "easy",
        days: n
      };
      break;
    }
    run++;
    w = mfDayShift(w, -7);
  }
  const next = mfDayShift(cur, 7),
    isDeload = st.weeks.includes(cur),
    nextDeload = st.weeks.includes(next);
  const level = isDeload ? "deload" : nextDeload ? "planned" : run >= st.by ? "due" : run >= st.from ? "open" : "none";
  return {
    st,
    cur,
    next,
    run,
    reset,
    isDeload,
    nextDeload,
    skipped: st.skip.includes(cur),
    level,
    hasLog: !!first,
    curDays: days[cur] ? days[cur].size : 0,
    started: run ? mfDayShift(cur, -7 * run) : null
  };
}
function mfDeloadRules(id, st) {
  const hs = loadHRSet(id),
    boosts = Number(hs.boosts) > 0 ? Number(hs.boosts) : 6,
    half = Math.max(1, Math.round(boosts * st.setsPct / 100));
  return [`Strength and hybrid: ${st.setsPct}% of your usual working sets at about ${st.loadPct}% of your usual load and about ${st.repsPct}% of your usual reps, 3 or more reps in reserve.`, `HIIT: ${half} boost${half === 1 ? "" : "s"} in place of ${boosts}.`, `Zone 2 and walking as usual.`];
}
function mfRecoveryTrend(id, today) {
  today = today || todayStr();
  const recs = mfRecoveryRecords(id);
  const age = d => Math.round((new Date(today + "T12:00:00") - new Date(d + "T12:00:00")) / 86400000);
  const out = [];
  [["restHR", "Resting HR", 0], ["hrv", "HRV", 0], ["sleepHrs", "Sleep", 1]].forEach(([k, label, dec]) => {
    const v = recs.filter(r => r && r.date && r[k] !== undefined && r[k] !== "" && !isNaN(Number(r[k])));
    const a = v.filter(r => age(r.date) >= 0 && age(r.date) < 7).map(r => Number(r[k])),
      b = v.filter(r => age(r.date) >= 7 && age(r.date) < 35).map(r => Number(r[k]));
    if (a.length < 3 || b.length < 5) return;
    const m = x => x.reduce((p, q) => p + q, 0) / x.length,
      f = x => dec ? Math.round(x * 10) / 10 : Math.round(x),
      d = f(m(a)) - f(m(b));
    out.push(`${label} ${f(m(a))}${k === "sleepHrs" ? " h" : ""} over the last 7 days (${a.length} readings) against ${f(m(b))} over the 4 weeks before (${d > 0 ? "+" : ""}${dec ? Math.round(d * 10) / 10 : d})`);
  });
  return out;
}
function mfRepRange(id, name, equipType, trackingMode) {
  const saved = ((id ? loadLS(REP_RANGE_KEY(id), {}) : {}) || {})[name];
  const mk = (r, src) => {
    const hi = Number(r.hi),
      lo = Number(r.lo) > 0 ? Math.min(Number(r.lo), hi) : hi;
    return {
      lo,
      hi,
      ceiling: Number(r.ceiling) > 0 ? Number(r.ceiling) : "",
      src
    };
  };
  if (saved && Number(saved.hi) > 0) return mk(saved, "yours");
  return {
    lo: null,
    hi: null,
    ceiling: "",
    src: "none"
  };
}
function mfPlanRange(id, name) {
  const savedPlan = id ? hybPickPlan(loadLS(HYBRID_PLAN_KEY(id), null)) : null;
  const plan = savedPlan && Array.isArray(savedPlan.blocks) && savedPlan.blocks.length ? savedPlan : defaultHybridPlan(id ? loadLS(pk(id, "kb"), []) : []);
  for (const b of plan.blocks || []) for (const ex of b.ex || []) if (ex && ex.name === name && Number(ex.hi) > 0) return [Number(ex.lo) > 0 ? Math.min(Number(ex.lo), Number(ex.hi)) : Number(ex.hi), Number(ex.hi), "hybrid plan", Number(ex.ceiling) > 0 ? Number(ex.ceiling) : ""];
  return null;
}
function mfRangeChoices(r, time) {
  if (!(r > 0)) return [];
  const br = time ? [[20, 30], [30, 45], [45, 60], [60, 90], [90, 120]] : [[3, 5], [5, 8], [6, 8], [8, 10], [8, 12], [10, 12], [12, 15], [15, 20]];
  const out = [[r, r]];
  br.forEach(b => {
    if (b[0] <= r && r <= b[1] && out.length < 4) out.push(b);
  });
  return out;
}
function mfLiftSessions(log, name, id, n) {
  const dw = id ? mfDeloadSet(id).weeks : [],
    out = [];
  const sorted = [...(log || [])].filter(e => e && e.type === "strength" && Array.isArray(e.circuitItems) && e.date && !dw.includes(mfWeekOf(e.date))).sort((a, b) => new Date(b.date) - new Date(a.date) || (b.id || 0) - (a.id || 0));
  for (const e of sorted) {
    const it = e.circuitItems.find(i => i && i.exercise === name);
    if (it && Array.isArray(it.sets) && it.sets.some(s => s && Number(s.reps) > 0)) {
      out.push({
        date: e.date,
        sets: it.sets,
        equipType: it.equipType,
        trackingMode: it.trackingMode
      });
      if (out.length >= (n || 6)) break;
    }
  }
  return out;
}
function mfProgCue(log, name, id, equipType, trackingMode) {
  const ss = mfLiftSessions(log, name, id, 6);
  const eq = equipType || ss[0] && ss[0].equipType || guessEquipType(name),
    tm = trackingMode || ss[0] && ss[0].trackingMode || guessTrackingMode(name);
  const range = mfRepRange(id, name, eq, tm),
    unit = tm === "time" ? " s" : "";
  if (!ss.length) return {
    range,
    eq,
    tm,
    last: null,
    status: "new",
    c: "var(--muted)",
    t: "",
    choices: []
  };
  const bandVal = w => {
    const bl = BAND_LEVELS.find(b => b.key === w);
    return bl ? bl.value : 0;
  };
  const wOf = s => eq === "bodyweight" ? 0 : eq === "band" ? bandVal(s.weight) : Number(s.weight) || 0;
  const work = x => {
    const v = x.sets.filter(s => s && Number(s.reps) > 0);
    const top = v.length ? Math.max(...v.map(wOf)) : 0;
    return {
      top,
      sets: v.filter(s => wOf(s) === top),
      warm: v.filter(s => wOf(s) < top)
    };
  };
  const L = work(ss[0]),
    P = ss[1] ? work(ss[1]) : null;
  const loadTxt = eq === "bodyweight" ? "bodyweight" : eq === "band" ? `${(BAND_LEVELS.find(b => b.value === L.top) || {}).label || "this"} band` : `${L.top} lb`;
  const cnt = {};
  L.sets.forEach(s => {
    const r = Number(s.reps);
    cnt[r] = (cnt[r] || 0) + 1;
  });
  const usual = Number(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0]) || 0;
  const atTop = x => x.sets.length > 0 && x.sets.every(s => Number(s.reps) >= range.hi);
  const nTop = L.sets.filter(s => Number(s.reps) >= range.hi).length,
    n = L.sets.length;
  const rirs = L.sets.filter(s => s.rir !== undefined && s.rir !== "").map(s => Number(s.rir));
  const same = ss.filter(x => work(x).top === L.top).length;
  const add = tm === "time" ? "Add 5 to 10 seconds a set, or add load" : eq === "bodyweight" ? "Add load or move to a harder variation" : eq === "band" ? "Move up one band" : "Add your smallest jump (about 5 lb upper body, 10 lb lower body)";
  const back = tm === "time" ? "" : range.lo < range.hi ? ` and drop back to ${range.lo}` : ` and stay at ${range.hi}`;
  const base = {
    range,
    eq,
    tm,
    last: ss[0],
    top: L.top,
    loadTxt,
    nWork: n,
    workSets: L.sets,
    warmSets: L.warm,
    same,
    usual,
    choices: (() => {
      const pr = tm === "time" ? null : mfPlanRange(id, name),
        c = mfRangeChoices(usual, tm === "time").filter(x => !(pr && x[0] === pr[0] && x[1] === pr[1]));
      return pr ? [pr, ...c].slice(0, 4) : c;
    })()
  };
  if (range.src === "none") return {
    ...base,
    status: "norange",
    c: "var(--muted)",
    t: ""
  };
  const sets = k => `${k === 1 ? "the" : k === 2 ? "both" : `all ${k}`} working set${k === 1 ? "" : "s"}`;
  if (rirs.some(r => r < 1)) return {
    ...base,
    status: "rir0",
    c: "var(--accent)",
    t: `A set went to 0 in reserve last time. Keep ${loadTxt} and stop 1 to 3 clean reps short.`
  };
  if (atTop(L) && P && P.top === L.top && atTop(P)) {
    if (range.ceiling && L.top >= Number(range.ceiling)) return {
      ...base,
      status: "ceiling",
      c: "var(--yellow)",
      t: `Top of the range twice at your ${range.ceiling} lb ceiling. Progress with reps or a slower tempo, not load.`
    };
    return {
      ...base,
      status: "earned",
      c: "var(--green)",
      t: `Earned: ${sets(n)} at ${loadTxt} reached ${range.hi}${unit} two sessions in a row. ${add}${back}.`
    };
  }
  if (atTop(L)) return {
    ...base,
    status: "once",
    c: "var(--teal)",
    t: `${sets(n).replace(/^./, m => m.toUpperCase())} at ${loadTxt} reached ${range.hi}${unit} last time. Match it today to earn more load.`
  };
  return {
    ...base,
    status: "build",
    c: "var(--label)",
    t: `Same load (${loadTxt}). Build every working set to ${range.hi}${unit}: ${nTop} of ${n} there last time.${same >= 4 ? ` ${same} sessions at this load.` : ""}`
  };
}
