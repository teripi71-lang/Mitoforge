const STORAGE_KEY_HIIT_TEMPLATES = "mf_hiit_templates";
function HIITTab({
  machines,
  onLog,
  onManage,
  profile,
  log
}) {
  const age = profile?.age || 50;
  const hrTargets = calcHRTargets(age);
  const draftKey = `mf_draft_hiit_${profile?.id || "default"}`;
  const {
    draft,
    saveDraft,
    clearDraft,
    draftAge
  } = useDraft(draftKey);
  const [showDraftBanner, setShowDraftBanner] = useState(!!draft?.intervals?.some(i => i.peakHR));
  const [hrSet, setHrSet] = useState(() => loadHRSet(profile?.id));
  const lastH = [...(log || [])].filter(e => e.type === "hiit").sort((x, y) => new Date(y.date) - new Date(x.date) || (y.id || 0) - (x.id || 0))[0] || null;
  const defBoosts = Math.min(20, Math.max(1, Number(hrSet.boosts) || lastH?.intervals?.length || 6));
  const blankIvs = n => Array.from({
    length: n
  }, (_, i) => newInterval(i + 1));
  const [date, setDate] = useState(() => mfDraftDate(draft));
  mfUseFreshDate(date, setDate);
  const [machine, setMachine] = useState(draft?.machine || machines[0] || "Rowing Machine");
  const [intervals, setIntervals] = useState(() => draft?.intervals || blankIvs(defBoosts));
  const [workSec, setWorkSec] = useState(draft?.workSec || String(hrSet.holdSec || lastH?.workSec || 40));
  const [totalMin, setTotalMin] = useState(draft?.totalMin || "18");
  const [targetPeak, setTargetPeak] = useState(draft?.targetPeak || String(hrSet.boostStart || lastH?.targetPeakHR || hrTargets.hiitTarget));
  const [targetRecov, setTargetRecov] = useState(draft?.targetRecov || String(hrSet.recoverTo || lastH?.targetRecovHR || hrTargets.recovTarget));
  const [lactateMin, setLactateMin] = useState(draft?.lactateMin || "20");
  const [notes, setNotes] = useState(draft?.notes || "");
  const [distance, setDistance] = useState(draft?.distance || "");
  const [distUnit, setDistUnit] = useState(draft?.distUnit || "meters");
  const [error, setError] = useState("");
  const [showLibrary, setShowLibrary] = useState(false);
  const [showMyPkgs, setShowMyPkgs] = useState(false);
  const [templates, setTemplates] = useState(() => loadLS(STORAGE_KEY_HIIT_TEMPLATES, []));
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [tplName, setTplName] = useState("");
  useEffect(() => {
    if (!machine && machines.length) setMachine(machines[0]);
  }, [machines]);
  useEffect(() => {
    saveLS(STORAGE_KEY_HIIT_TEMPLATES, templates);
  }, [templates]);
  useEffect(() => {
    if (intervals.some(i => i.peakHR || i.recovHR)) saveDraft({
      date,
      machine,
      intervals,
      workSec,
      totalMin,
      targetPeak,
      targetRecov,
      lactateMin,
      notes,
      distance,
      distUnit
    });
  }, [intervals, date, machine, workSec, totalMin, targetPeak, targetRecov, lactateMin, notes, distance, distUnit]);
  const [bt, setBt] = useState(() => window.__mfBoost || null);
  const [, setTick] = useState(0);
  // Re-draw on every heart-rate reading so the strap state and the ready cue are always current.
  useEffect(() => mfHr.subscribe(() => setTick(x => x + 1)), []);
  useEffect(() => {
    window.__mfBoost = bt;
    window.__mfHiitOn = !!bt;
    try { window.dispatchEvent(new Event("mf-workout")); } catch (e) {}
    if (!bt) return;
    const t = setInterval(() => setTick(x => x + 1), 250);
    return () => { clearInterval(t); window.__mfHiitOn = false; };
  }, [bt]);
  useEffect(() => {
    if (bt && !bt.waiting && !bt.beeped && Date.now() - bt.t0 >= bt.holdMs) {
      try {
        playBeep(880, 0.5, 0.5);
        setTimeout(() => playBeep(660, 0.5, 0.5), 350);
      } catch {}
      try {
        navigator.vibrate && navigator.vibrate([300, 120, 300]);
      } catch {}
      if (window.mfHrEndBoost) window.mfHrEndBoost();
      setBt(x => x ? {
        ...x,
        beeped: true
      } : x);
    }
  });
  const saveHr = (f, v) => {
    const n = {
      ...hrSet,
      [f]: v
    };
    if (v === "" || v == null) delete n[f];
    setHrSet(n);
    if (profile?.id) saveLS(HR_SET_KEY(profile.id), n);
    if (f === "boostStart") setTargetPeak(String(v || hrTargets.hiitTarget));
    if (f === "recoverTo") setTargetRecov(String(v || hrTargets.recovTarget));
    if (f === "holdSec") setWorkSec(String(v || 40));
  };
  const setBoostCount = v => {
    const n = Math.min(20, Math.max(1, Number(v) || 1));
    setIntervals(s => {
      if (n >= s.length) return [...s, ...Array.from({
        length: n - s.length
      }, (_, i) => newInterval(Date.now() + i))];
      const lastFilled = s.reduce((acc, r, i) => r.peakHR || r.recovHR || r.recovSec ? i : acc, -1);
      return s.slice(0, Math.max(n, lastFilled + 1));
    });
  };
  const addInterval = () => setIntervals(s => [...s, newInterval(Date.now())]);
  const removeInterval = i => setIntervals(s => s.filter((_, idx) => idx !== i));
  const updateInterval = (i, f, v) => setIntervals(s => s.map((r, idx) => idx === i ? {
    ...r,
    [f]: v
  } : r));
  const loadPackage = pkg => {
    const tp = Math.round(hrTargets.maxHR * pkg.peakPct);
    const tr = Math.round(hrTargets.maxHR * pkg.recovPct);
    setMachine(machines.includes(pkg.machine) ? pkg.machine : machines[0] || pkg.machine);
    setWorkSec(String(pkg.workSec));
    setTotalMin(String(pkg.totalMin));
    setTargetPeak(String(tp));
    setTargetRecov(String(tr));
    setIntervals(Array.from({
      length: pkg.intervals
    }, (_, i) => newInterval(i + 1)));
    setNotes(pkg.notes || "");
    setShowLibrary(false);
    setShowMyPkgs(false);
  };
  const saveTemplate = () => {
    if (!tplName.trim()) return;
    const tpl = {
      id: Date.now(),
      name: tplName.trim(),
      machine,
      workSec,
      totalMin,
      targetPeak,
      targetRecov,
      intervalCount: intervals.length,
      notes
    };
    setTemplates(t => [...t.filter(x => x.name !== tpl.name), tpl]);
    setTplName("");
    setShowSaveTpl(false);
  };
  const deleteTemplate = id => setTemplates(t => t.filter(x => x.id !== id));
  const loadTemplate = tpl => {
    setMachine(machines.includes(tpl.machine) ? tpl.machine : machines[0] || tpl.machine);
    setWorkSec(tpl.workSec);
    setTotalMin(tpl.totalMin);
    setTargetPeak(tpl.targetPeak);
    setTargetRecov(tpl.targetRecov);
    setIntervals(Array.from({
      length: tpl.intervalCount || 6
    }, (_, i) => newInterval(i + 1)));
    setNotes(tpl.notes || "");
    setShowMyPkgs(false);
  };
  const [hiitHold, setHiitHold] = useState("");
  const handleSubmit = () => {
    if (mfHr.resting) mfHrFinishRest();
    const rows = mfHr.boostRows.slice();
    const merged = intervals.map((iv, i) => {
      const row = rows.find(r => r.n === i + 1);
      if (!row) return iv;
      return {
        ...iv,
        peakHR: row.peak ? String(Math.max(Number(iv.peakHR) || 0, row.peak)) : iv.peakHR,
        recovHR: row.restEndHr ? String(row.restEndHr) : iv.recovHR,
        recovSec: row.restSec != null ? row.restSec : iv.recovSec,
        timeToPeak: row.timeToPeak,
        drop60: row.drop60
      };
    });
    const valid = merged.filter(i => i.peakHR || i.recovHR || i.recovSec);
    setBt(null);
    if (!valid.length) {
      setError("Log at least one interval with HR data.");
      return;
    }
    const msgs = [];
    merged.forEach((iv, idx) => {
      const peak = Number(iv.peakHR),
        rec = Number(iv.recovHR);
      if (rec && peak && rec > peak) msgs.push(`Boost ${idx + 1}: recovery heart rate is higher than the peak.`);
      if (rec && rec < 60) msgs.push(`Boost ${idx + 1}: recovery heart rate under 60 looks too low.`);
    });
    if (Number(distance) > 0 && !(Number(totalMin) > 0)) msgs.push("Distance is filled in, but total time is 0.");
    const key = msgs.join("|");
    if (msgs.length && hiitHold !== key) {
      setHiitHold(key);
      setError(msgs.join(" ") + " Fix it, or tap Log HIIT again to save anyway.");
      return;
    }
    setHiitHold("");
    setError("");
    const summaryRows = merged.map((iv, i) => {
      const row = rows.find(r => r.n === i + 1);
      if (row) return row;
      if (!(iv.peakHR || iv.recovHR || iv.recovSec)) return null;
      return {
        n: i + 1,
        peak: Number(iv.peakHR) || 0,
        timeToPeak: iv.timeToPeak != null ? iv.timeToPeak : null,
        restEndHr: Number(iv.recovHR) || 0,
        drop60: iv.drop60 != null && iv.drop60 !== "" ? Number(iv.drop60) : null,
        restSec: iv.recovSec != null && iv.recovSec !== "" ? Number(iv.recovSec) : null
      };
    }).filter(Boolean);
    onLog(mfApplyLiveHr({
      type: "hiit",
      date,
      exercise: machine,
      machine,
      intervals: valid,
      workSec: Number(workSec),
      totalMin: Number(totalMin),
      targetPeakHR: Number(targetPeak),
      targetRecovHR: Number(targetRecov),
      hiitSummary: mfHiitSummary(summaryRows, mfHr.zoneMs),
      lactateMin: Number(lactateMin),
      notes,
      distance: distance || null,
      distUnit,
      isZ2: false,
      sets: []
    }));
    setIntervals(blankIvs(defBoosts));
    mfHr.boostRows = [];
    mfHr.spans = [];
    mfHr.trace = [];
    mfHr.openBoost = null;
    mfHr.resting = null;
    mfHr.armed = null;
    setNotes("");
    setDistance("");
    clearDraft();
    setShowDraftBanner(false);
  };
  const peaks = intervals.filter(i => i.peakHR).map(i => Number(i.peakHR));
  const recovs = intervals.filter(i => i.recovHR).map(i => Number(i.recovHR));
  const avgPeak = peaks.length ? Math.round(peaks.reduce((a, b) => a + b, 0) / peaks.length) : null;
  const avgRecov = recovs.length ? Math.round(recovs.reduce((a, b) => a + b, 0) / recovs.length) : null;
  const tp = Number(targetPeak),
    tr = Number(targetRecov);
  const nextIdx = intervals.findIndex(i => !i.peakHR && !i.recovHR && !i.recovSec);
  const btEl = bt ? Date.now() - bt.t0 : 0;
  const btWait = !!(bt && bt.waiting);
  const btHold = !!(bt && !btWait && btEl < bt.holdMs);
  const btRest = !!(bt && !btWait && !btHold);
  const btRemain = bt && !btWait ? Math.max(0, Math.ceil((bt.holdMs - btEl) / 1000)) : 0;
  const restNow = mfHr.resting;
  const btRec = btRest ? (restNow && restNow.readyAt ? Math.max(0, Math.floor((restNow.readyAt - restNow.restT0) / 1000)) : Math.max(0, Math.floor((btEl - bt.holdMs) / 1000))) : 0;
  const hrLiveNow = () => mfHr.status === "live" && !!mfHr.bpm && Date.now() - (mfHr.lastSample || 0) < 15000;
  const hrLive = hrLiveNow();
  const recoverMode = hrSet.recoverMode === "drop" ? "drop" : "under";
  const recoverUnder = Number(hrSet.recoverUnder) || Number(targetRecov) || Math.round((hrTargets.maxHR || 170) * 0.7);
  const recoverDrop = Number(hrSet.recoverDrop) || 20;
  mfHr.recoverRule = { mode: recoverMode, under: recoverUnder, drop: recoverDrop };
  const applyBoostRow = (idx, row) => {
    if (!row) return;
    setIntervals(s => s.map((r, i) => i === idx ? {
      ...r,
      peakHR: row.peak ? String(Math.max(Number(r.peakHR) || 0, row.peak)) : r.peakHR,
      recovHR: row.restEndHr ? String(row.restEndHr) : r.recovHR,
      recovSec: row.restSec,
      timeToPeak: row.timeToPeak,
      drop60: row.drop60
    } : r));
  };
  // Tap on the first boost with a strap connected: wait for the heart rate to reach the boost target, then the hold starts by itself.
  const armBoost = () => {
    if (nextIdx < 0) return;
    if (!hrLiveNow() || !(tp > 0)) { beginBoostNow(); return; }
    setBt({ idx: nextIdx, waiting: true, t0: Date.now(), holdMs: 0, beeped: true });
    mfHrArm(nextIdx, tp);
  };
  const startBoost = () => beginBoostNow();
  const beginBoostNow = () => {
    mfHrDisarm();
    let idx = nextIdx;
    if (bt && !bt.waiting && Date.now() - bt.t0 >= bt.holdMs) {
      const row = mfHrFinishRest();
      applyBoostRow(bt.idx, row);
      idx = bt.idx + 1;
    }
    if (idx < 0 || idx >= intervals.length) {
      setBt(null);
      return;
    }
    const hold = Number(workSec) || 40;
    try { playBeep(880, 0.15, 0.4); } catch {}
    updateInterval(idx, "holdSec", hold);
    mfHrBeginBoost(idx);
    setBt({ idx, t0: Date.now(), holdMs: hold * 1000, beeped: false });
  };
  const recovered = () => {
    if (!bt) return;
    const row = mfHrFinishRest();
    const sec = row ? row.restSec : Math.max(0, Math.round((Date.now() - bt.t0 - bt.holdMs) / 1000));
    setIntervals(s => s.map((r, i) => i === bt.idx ? {
      ...r,
      recovSec: sec,
      recovHR: row && row.restEndHr ? String(row.restEndHr) : r.recovHR || String(targetRecov),
      peakHR: row && row.peak ? String(Math.max(Number(r.peakHR) || 0, row.peak)) : r.peakHR,
      timeToPeak: row ? row.timeToPeak : r.timeToPeak,
      drop60: row ? row.drop60 : r.drop60
    } : r));
    setBt(null);
  };
  mfHr.onCross = beginBoostNow;
  useEffect(() => () => { if (mfHr.onCross === beginBoostNow) mfHr.onCross = null; mfHrDisarm(); }, []);
  useEffect(() => {
    const r = mfHr.resting;
    if (btRest && r && r.readyAt && !mfHr.armed && bt.idx + 1 < intervals.length && hrLive && tp > 0) mfHrArm(bt.idx + 1, tp);
  });
  const cancelBoost = () => {
    mfHr.armed = null;
    if (mfHr.openSpan) mfHr.spans = mfHr.spans.filter(s => s !== mfHr.openSpan);
    mfHr.openSpan = null;
    mfHr.openBoost = null;
    mfHr.resting = null;
    mfHr.recovery = null;
    setBt(null);
    mfHrEmit();
  };
  const recSecs = intervals.filter(i => i.recovSec !== undefined && i.recovSec !== "").map(i => Number(i.recovSec));
  const peakMet = peaks.length && peaks.every(p => p >= tp);
  const recovMet = recovs.length && recovs.every(r => r <= tr);
  return React.createElement("div", null, React.createElement("div", {
    className: "section-head",
    style: {
      color: "var(--yellow)",
      borderLeftColor: "var(--yellow)"
    }
  }, "HIIT Session"), React.createElement("div", {
    "data-testid": "hiit-top",
    style: { display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }
  }, React.createElement(LiveHrCard, {
    profile: profile,
    mode: "hiit",
    compact: true
  }), React.createElement("div", {
    className: "card",
    "data-testid": "hiit-boost-top",
    style: { marginBottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }
  }, !bt && nextIdx >= 0 && React.createElement("button", {
    type: "button",
    className: "btn btn-yellow",
    "data-testid": "hiit-start",
    style: { width: "100%", minHeight: 72, fontSize: 22 },
    onClick: armBoost
  }, "Start boost ", nextIdx + 1), !bt && nextIdx >= 0 && React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)", textAlign: "center" }
  }, hrLive ? "timer starts by itself at " + tp + " bpm · " + (Number(workSec) || 40) + "s hold" : "at " + tp + " bpm · " + (Number(workSec) || 40) + "s hold · no strap, so tap when you reach it"), btWait && React.createElement("div", {
    "data-testid": "hiit-waiting",
    style: { textAlign: "center" }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--yellow)", letterSpacing: 1, textTransform: "uppercase" }
  }, "Boost ", bt.idx + 1, " · waiting for ", tp, " bpm"), React.createElement("div", {
    style: { fontFamily: "var(--font-head)", fontSize: 52, fontWeight: 900, color: "var(--yellow)", lineHeight: 1.05 }
  }, mfHr.bpm || "--"), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginBottom: 8 }
  }, "the ", Number(workSec) || 40, "s hold starts the moment you reach it"), React.createElement("div", {
    style: { display: "flex", gap: 8 }
  }, React.createElement("button", {
    type: "button",
    className: "btn btn-yellow",
    style: { flex: 1, minHeight: 44 },
    onClick: beginBoostNow
  }, "Start now"), React.createElement("button", {
    type: "button",
    className: "btn btn-ghost btn-sm",
    onClick: cancelBoost
  }, "Cancel"))), bt && btHold && React.createElement("div", {
    "data-testid": "hiit-hold",
    style: { textAlign: "center", fontFamily: "var(--font-head)", fontSize: 56, fontWeight: 900, color: "var(--yellow)", lineHeight: 1 }
  }, btRemain), btRest && React.createElement("div", {
    "data-testid": "hiit-ready-top",
    style: { textAlign: "center", fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700, color: mfHrIsReady() ? "var(--green)" : "var(--teal)" }
  }, mfHrIsReady() ? (mfHr.armed ? "Ready · timer starts at " + tp + " bpm" : "Ready for the next boost") : "Resting " + Math.floor(btRec / 60) + ":" + String(btRec % 60).padStart(2, "0")), btRest && React.createElement("button", {
    type: "button",
    className: "btn btn-yellow",
    style: { width: "100%", minHeight: 48 },
    onClick: bt.idx + 1 < intervals.length ? startBoost : recovered
  }, bt.idx + 1 < intervals.length ? (hrLive ? "Start now" : "Start next") : "Rest done"))), React.createElement(LiveHrCard, {
    profile: profile,
    mode: "hiit",
    graphOnly: true
  }), showDraftBanner && intervals.some(i => i.peakHR || i.recovHR) && React.createElement(DraftBanner, {
    msg: `Draft restored — ${intervals.filter(i => i.peakHR || i.recovHR).length} interval${intervals.filter(i => i.peakHR || i.recovHR).length !== 1 ? "s" : ""} logged · saved ${draftAge}`,
    onRestore: () => setShowDraftBanner(false),
    onDiscard: () => {
      clearDraft();
      setIntervals(blankIvs(defBoosts));
      setNotes("");
      setDate(todayStr());
      setShowDraftBanner(false);
    }
  }), React.createElement(HRTargetsCard, {
    profile: profile,
    hrSet: hrSet,
    onSave: saveHr
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Load Protocol"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 16,
      flexWrap: "wrap"
    }
  }, [["library", "Protocol Library", "var(--yellow)", showLibrary, () => {
    setShowLibrary(s => !s);
    setShowMyPkgs(false);
  }], ["myPkgs", "My Packages", "var(--accent)", showMyPkgs, () => {
    setShowMyPkgs(s => !s);
    setShowLibrary(false);
  }]].map(([key, label, color, active, handler]) => React.createElement("button", {
    key: key,
    onClick: handler,
    className: "btn btn-sm",
    style: {
      flex: 1,
      background: "var(--surface)",
      border: `1px solid ${active ? color : "var(--border)"}`,
      color: active ? color : "var(--muted)"
    }
  }, active ? "▲" : "▼", " ", label, " ", key === "myPkgs" ? `(${templates.length})` : "", key === "library" ? `(${HIIT_LIBRARY.length})` : ""))), showLibrary && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, HIIT_LIBRARY.map(pkg => React.createElement("div", {
    key: pkg.id,
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: "10px 14px",
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      color: "var(--text)"
    }
  }, pkg.name), React.createElement("button", {
    onClick: () => loadPackage(pkg),
    className: "btn btn-sm",
    style: {
      background: "var(--yellow)",
      color: "#111318",
      padding: "4px 12px"
    }
  }, "Load")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 6
    }
  }, pkg.desc), React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      fontFamily: "var(--font-mono)",
      fontSize: 10
    }
  }, React.createElement("span", {
    style: {
      color: "var(--teal)"
    }
  }, pkg.machine), React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, pkg.intervals, " intervals"), React.createElement("span", {
    style: {
      color: "var(--yellow)"
    }
  }, pkg.workSec, "s work"), React.createElement("span", {
    style: {
      color: "var(--green)"
    }
  }, "Peak ≥", Math.round(hrTargets.maxHR * pkg.peakPct), " · Recov ≤", Math.round(hrTargets.maxHR * pkg.recovPct)))))), showMyPkgs && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, templates.length === 0 ? React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)",
      padding: "8px 0"
    }
  }, "No packages saved yet. Set up a session below and save it.") : templates.map(t => React.createElement("div", {
    key: t.id,
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: "10px 14px",
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      color: "var(--text)"
    }
  }, t.name), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, React.createElement("button", {
    onClick: () => loadTemplate(t),
    className: "btn btn-sm",
    style: {
      background: "var(--accent)",
      color: "#fff",
      padding: "4px 12px"
    }
  }, "Load"), React.createElement("button", {
    onClick: () => deleteTemplate(t.id),
    className: "btn btn-ghost btn-sm"
  }, React.createElement(IconTrash, null)))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, t.machine, " · ", t.intervalCount, " intervals · ", t.workSec, "s work · Peak ≥", t.targetPeak, " · Recov ≤", t.targetRecov))))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, React.createElement(IconHIIT, null), " Session Setup"), React.createElement("div", {
    className: "form-row form-row-3"
  }, React.createElement("div", null, React.createElement("label", null, "Date"), React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Machine"), React.createElement("select", {
    value: machine,
    onChange: e => setMachine(e.target.value)
  }, machines.map(m => React.createElement("option", {
    key: m
  }, m)))), React.createElement("div", null, React.createElement("label", null, "Total Session (min)"), React.createElement("input", {
    "data-testid": "hiit-minutes",
    type: "number",
    min: "1",
    placeholder: "18",
    value: totalMin,
    onChange: e => setTotalMin(e.target.value)
  }))), React.createElement("div", {
    className: "form-row"
  }, React.createElement("div", null, React.createElement("label", null, "Boosts Planned"), React.createElement("input", {
    type: "number",
    min: "1",
    max: "20",
    value: intervals.length,
    onChange: e => setBoostCount(e.target.value)
  }))), React.createElement("div", {
    className: "form-row form-row-4"
  }, React.createElement("div", null, React.createElement("label", null, "Boost Hold (sec)"), React.createElement("input", {
    type: "number",
    min: "10",
    placeholder: "40",
    value: workSec,
    onChange: e => setWorkSec(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Boost Starts At (bpm)"), React.createElement("input", {
    type: "number",
    min: "100",
    placeholder: hrTargets.hiitTarget,
    value: targetPeak,
    onChange: e => setTargetPeak(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Recover Down To (bpm)"), React.createElement("input", {
    type: "number",
    min: "80",
    placeholder: hrTargets.recovTarget,
    value: targetRecov,
    onChange: e => setTargetRecov(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Lactate Clear (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "20",
    value: lactateMin,
    onChange: e => setLactateMin(e.target.value)
  }))), React.createElement("div", {
    className: "form-row form-row-3",
    style: { marginTop: 8 }
  }, React.createElement("div", null, React.createElement("label", null, "Next boost when"), React.createElement("select", {
    "data-testid": "hiit-recover-mode",
    value: recoverMode,
    onChange: e => saveHr("recoverMode", e.target.value)
  }, React.createElement("option", { value: "under" }, "Heart rate under a number"), React.createElement("option", { value: "drop" }, "A drop from the peak"))), React.createElement("div", null, React.createElement("label", null, recoverMode === "drop" ? "Drop (bpm)" : "Under (bpm)"), React.createElement("input", {
    "data-testid": "hiit-recover-target",
    type: "number",
    min: "5",
    max: "220",
    value: recoverMode === "drop" ? recoverDrop : recoverUnder,
    onChange: e => saveHr(recoverMode === "drop" ? "recoverDrop" : "recoverUnder", Number(e.target.value) || "")
  })), React.createElement("div", null, React.createElement("label", null, "Fixed hold still runs"), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)", paddingTop: 10 }
  }, (Number(workSec) || 40) + "s, then rest until you are ready"))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 4
    }
  }, "These start from your saved targets, or your last session. Ready for the next boost defaults to under about 70% of max heart rate, or a 20 bpm drop if you switch it.")), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Boost Timer", React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 400,
      color: "var(--muted)",
      fontFamily: "var(--font-mono)"
    }
  }, hrLive ? " — starts by itself at " + tp + " bpm" : " — two taps per boost")), btWait && React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--yellow)", textAlign: "center" }
  }, "Waiting for ", tp, " bpm to start boost ", bt.idx + 1, "…"), false && !bt && nextIdx >= 0 && React.createElement("div", null, React.createElement("button", {
    className: "btn btn-yellow",
    style: {
      width: "100%",
      padding: "18px 12px",
      fontSize: 18
    },
    onClick: startBoost
  }, "Boost ", nextIdx + 1, " of ", intervals.length, " is also at the top"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 8
    }
  }, "Tap when your heart rate reaches ", tp, ". Change the hold time in Session Setup at any point; each boost records the hold it used.")), !bt && nextIdx < 0 && React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--green)"
    }
  }, "All ", intervals.length, " boosts logged."), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: addInterval
  }, React.createElement(IconPlus, null), " Add a boost")), bt && btHold && React.createElement("div", {
    style: {
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--yellow)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, "Hold · boost ", bt.idx + 1), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 84,
      fontWeight: 900,
      color: "var(--yellow)",
      lineHeight: 1.05,
      fontVariantNumeric: "tabular-nums"
    }
  }, btRemain), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: cancelBoost
  }, "Cancel this boost")), btRest && React.createElement("div", null, React.createElement("div", {
    style: {
      textAlign: "center",
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, "Hold done · ease off · boost ", bt.idx + 1), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 64,
      fontWeight: 900,
      color: "var(--teal)",
      lineHeight: 1.05,
      fontVariantNumeric: "tabular-nums"
    }
  }, Math.floor(btRec / 60), ":", String(btRec % 60).padStart(2, "0")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "recovery time so far")), React.createElement("div", {
    "data-testid": "hiit-ready",
    style: {
      margin: "10px 0",
      padding: "14px 12px",
      borderRadius: 8,
      textAlign: "center",
      background: mfHrIsReady() ? "rgba(34,197,94,0.2)" : "rgba(20,184,166,0.08)",
      border: mfHrIsReady() ? "2px solid var(--green)" : "1px solid var(--border)",
      color: mfHrIsReady() ? "var(--green)" : "var(--text)",
      fontFamily: "var(--font-head)",
      fontSize: 20,
      fontWeight: 700
    }
  }, mfHrIsReady() ? "Ready for the next boost" : recoverMode === "drop" ? "Resting · drop " + recoverDrop + "+ bpm from the peak" : "Resting · get under " + recoverUnder + " bpm", React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 400, color: "var(--muted)", marginTop: 6 }
  }, (() => {
    const r = mfHr.resting;
    if (!r) return "Elapsed rest is the clock above.";
    const dropNow = mfHr.bpm ? Math.max(0, (r.peak || 0) - mfHr.bpm) : null;
    return "Peak " + (r.peak || "—") + " bpm · reached in " + Math.max(0, Math.round(((r.peakAt || r.t0) - r.t0) / 1000)) + "s" + (dropNow != null ? " · down " + dropNow + " so far" : "") + (r.drop60 != null ? " · 60s drop " + r.drop60 : "");
  })())), React.createElement("div", {
    className: "form-row",
    style: {
      alignItems: "end"
    }
  }, React.createElement("div", null, React.createElement("label", null, "Peak HR this boost"), React.createElement("input", {
    id: "hiit-peak-now",
    type: "number",
    min: "80",
    max: "220",
    placeholder: String(tp),
    value: intervals[bt.idx]?.peakHR || "",
    onChange: e => updateInterval(bt.idx, "peakHR", e.target.value)
  }))), React.createElement("button", {
    className: "btn btn-yellow",
    style: {
      width: "100%",
      padding: "18px 12px",
      fontSize: 18,
      marginTop: 10
    },
    onClick: bt.idx + 1 < intervals.length ? startBoost : recovered
  }, bt.idx + 1 < intervals.length ? "Start next boost" : "Rest done · log this boost"), React.createElement("div", {
    style: {
      textAlign: "center",
      marginTop: 8
    }
  }, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: cancelBoost
  }, "Cancel this boost")))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Interval Log", React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 400,
      color: "var(--muted)",
      fontFamily: "var(--font-mono)"
    }
  }, "— ", intervals.length, " interval", intervals.length !== 1 ? "s" : "", avgPeak ? ` · avg peak ${avgPeak} bpm` : "", avgRecov ? ` · avg recov ${avgRecov} bpm` : "")), React.createElement("table", {
    className: "interval-table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "#"), React.createElement("th", null, "Peak HR"), React.createElement("th", null, "Recov HR"), React.createElement("th", null, "Recov time (s)"), React.createElement("th", null))), React.createElement("tbody", null, intervals.map((iv, i) => {
    const pk = Number(iv.peakHR),
      rv = Number(iv.recovHR);
    const pkOk = pk && pk >= tp,
      rvOk = rv && rv <= tr;
    return React.createElement("tr", {
      key: iv.id
    }, React.createElement("td", null, React.createElement("span", {
      className: "set-num"
    }, "#", i + 1)), React.createElement("td", null, React.createElement("input", {
      "data-testid": i === 0 ? "hiit-peak" : undefined,
      type: "number",
      min: "80",
      max: "220",
      placeholder: "160",
      value: iv.peakHR,
      onChange: e => updateInterval(i, "peakHR", e.target.value),
      style: pk ? {
        borderColor: pkOk ? "var(--green)" : "var(--accent)"
      } : {}
    })), React.createElement("td", null, React.createElement("input", {
      "data-testid": i === 0 ? "hiit-recov" : undefined,
      type: "number",
      min: "40",
      max: "200",
      placeholder: "135",
      value: iv.recovHR,
      onChange: e => updateInterval(i, "recovHR", e.target.value),
      style: rv ? {
        borderColor: rvOk ? "var(--green)" : "var(--yellow)"
      } : {}
    })), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "—",
      style: {
        width: 72
      },
      value: iv.recovSec ?? "",
      onChange: e => updateInterval(i, "recovSec", e.target.value === "" ? "" : Number(e.target.value))
    })), React.createElement("td", null, intervals.length > 1 && React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => removeInterval(i)
    }, React.createElement(IconTrash, null))));
  }))), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: addInterval
  }, React.createElement(IconPlus, null), " Add Boost"), peaks.length > 0 && React.createElement("div", {
    style: {
      marginTop: 14,
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 6
    }
  }, "Live Quality"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: peakMet ? "var(--green)" : "var(--accent)",
      marginBottom: 4
    }
  }, "Boosts: ", peakMet ? `✓ all ${peaks.length} finished at or above ${tp} bpm` : `${peaks.filter(p => p >= tp).length} of ${peaks.length} finished at or above ${tp} bpm`), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--label)",
      marginBottom: 4
    }
  }, "Peaks: ", peaks.join(", "), " bpm"), recovs.length > 0 && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: recovMet ? "var(--green)" : "var(--yellow)"
    }
  }, "Recovery: ", recovMet ? `✓ all back to ${tr} bpm or lower` : `${recovs.filter(r => r <= tr).length} of ${recovs.length} back to ${tr} bpm or lower`), recSecs.length > 0 && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--teal)",
      marginTop: 4
    }
  }, "Recovery time: ", recSecs.map(x => x + "s").join(", "), recSecs.length > 1 ? ` · first ${recSecs[0]}s, last ${recSecs[recSecs.length - 1]}s` : ""))), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    className: "card-head"
  }, "Session Distance"), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement("input", {
    "data-testid": "hiit-distance",
    type: "number",
    min: "0",
    step: "0.01",
    placeholder: "0.0",
    value: distance,
    onChange: e => setDistance(e.target.value),
    style: {
      flex: 1,
      fontSize: 16,
      fontWeight: 700,
      fontFamily: "var(--font-mono)",
      color: "var(--teal)"
    }
  }), React.createElement("select", {
    value: distUnit,
    onChange: e => setDistUnit(e.target.value),
    style: {
      width: 90,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      background: "var(--surface)",
      color: "var(--label)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: "8px 6px"
    }
  }, React.createElement("option", {
    value: "miles"
  }, "miles"), React.createElement("option", {
    value: "meters"
  }, "meters"))), distance && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, distUnit === "miles" ? `${(Number(distance) * 1609.34).toFixed(0)}m · ${(Number(distance) * 5280).toFixed(0)} ft` : `${(Number(distance) / 1609.34).toFixed(2)} miles · ${(Number(distance) * 3.28084).toFixed(0)} ft`)), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Notes"), React.createElement("input", {
    type: "text",
    placeholder: "RPE, machine resistance, fatigue, anomalies...",
    value: notes,
    onChange: e => setNotes(e.target.value)
  }), React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, !showSaveTpl ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowSaveTpl(true)
  }, "💾 Save as Package") : React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "Package name (e.g. My Rowing Protocol)",
    value: tplName,
    onChange: e => setTplName(e.target.value),
    onKeyDown: e => e.key === "Enter" && saveTemplate(),
    style: {
      flex: 1
    }
  }), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: saveTemplate
  }, React.createElement(IconCheck, null), " Save"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setShowSaveTpl(false)
  }, "✕")))), React.createElement("div", {
    className: "card",
    "data-testid": "hiit-summary"
  }, React.createElement("div", {
    className: "card-head"
  }, "This session"), React.createElement("table", {
    className: "interval-table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "#"), React.createElement("th", null, "Peak"), React.createElement("th", null, "60s drop"), React.createElement("th", null, "Rest"))), React.createElement("tbody", null, intervals.map((iv, i) => React.createElement("tr", {
    key: "sum-" + iv.id
  }, React.createElement("td", null, i + 1), React.createElement("td", null, iv.peakHR || "—"), React.createElement("td", null, iv.drop60 != null ? iv.drop60 : "—"), React.createElement("td", null, iv.recovSec != null && iv.recovSec !== "" ? iv.recovSec + "s" : "—")))), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--label)", marginTop: 8, lineHeight: 1.5 }
  }, "Average peak ", avgPeak || "—", " · best 60s drop ", (() => {
    const drops = intervals.map(iv => iv.drop60).filter(n => n != null && n !== "" && !isNaN(Number(n))).map(Number);
    return drops.length ? Math.max(...drops) + " bpm" : "—";
  })(), " · time in zones 4–5 ", (() => {
    const z = mfHr.zoneMs || {};
    const sec = Math.round(((z[4] || 0) + (z[5] || 0)) / 1000);
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  })())), React.createElement("div", {
    className: "submit-section",
    style: {
      borderColor: "var(--yellow)"
    }
  }, React.createElement("div", null, React.createElement("div", {
    className: "submit-info"
  }, React.createElement("strong", null, machine), " · ", intervals.length, " boosts · ", workSec, "s hold · ", fmtDate(date)), error && React.createElement("div", {
    "data-testid": "hiit-error",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--accent)",
      marginTop: 4
    }
  }, "⚠ ", error)), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      color: "var(--muted)"
    },
    onClick: () => {
      clearDraft();
      setIntervals(blankIvs(defBoosts));
      setNotes("");
      setShowDraftBanner(false);
    }
  }, "Discard Draft"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onManage
  }, React.createElement(IconSettings, null), " Manage"), React.createElement("button", {
    className: "btn btn-yellow",
    onClick: handleSubmit
  }, React.createElement(IconCheck, null), " Log HIIT")))));
}
