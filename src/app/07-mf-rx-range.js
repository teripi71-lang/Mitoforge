function mfRxRange(name) {
  const rx = PLAN_RX[name] && PLAN_RX[name].rx;
  if (!rx) return null;
  const m = String(rx).match(/(\d+)\s*[–\-]\s*(\d+)/);
  if (!m) return null;
  const lo = Number(m[1]),
    hi = Number(m[2]);
  if (!(hi > 0)) return null;
  return {
    lo: Math.min(lo, hi),
    hi: Math.max(lo, hi),
    src: "plan"
  };
}
function mfLiftRange(id, name) {
  const plan = mfRxRange(name);
  if (plan) return plan;
  const saved = mfRepRange(id, name);
  if (saved && Number(saved.hi) > 0) return {
    lo: saved.lo,
    hi: saved.hi,
    src: "yours"
  };
  return {
    lo: 8,
    hi: 12,
    src: "default"
  };
}
function mfIsLowerLift(name) {
  return /squat|rdl|lunge|step-?up|deadlift|hinge|split|swing|leg press|hip thrust|calf|hamstring|good morning/i.test(String(name || ""));
}
function mfIsDumbbellLift(name) {
  return /dumbbell|\bdb\b/i.test(String(name || ""));
}
function mfEpley(w, r) {
  w = Number(w);
  r = Number(r);
  if (!(w > 0) || !(r > 0)) return 0;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}
function mfBestSet(sets) {
  let bestW = 0,
    bestR = 0,
    bestE = 0,
    eW = 0,
    eR = 0;
  (sets || []).forEach(s => {
    const w = Number(s && s.weight) || 0,
      r = Number(s && s.reps) || 0;
    if (!(r > 0)) return;
    if (w > bestW || w === bestW && r > bestR) {
      bestW = w;
      bestR = r;
    }
    const e = mfEpley(w, r);
    if (e > bestE) {
      bestE = e;
      eW = w;
      eR = r;
    }
  });
  return {
    bestW,
    bestR,
    bestE,
    eW,
    eR
  };
}
function mfPrBook(log) {
  const by = {};
  const sessions = [...(log || [])].filter(e => e && (e.type === "strength" || e.type === "kb") && Array.isArray(e.circuitItems) && e.date).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id || 0) - (b.id || 0));
  sessions.forEach(e => {
    e.circuitItems.forEach(it => {
      if (!it || !it.exercise) return;
      const b = mfBestSet(it.sets);
      if (!(b.bestR > 0)) return;
      const cur = by[it.exercise] || {
        name: it.exercise,
        bestW: 0,
        bestR: 0,
        bestE: 0,
        eW: 0,
        eR: 0,
        date: e.date,
        eDate: e.date
      };
      if (b.bestW > cur.bestW || b.bestW === cur.bestW && b.bestR > cur.bestR) {
        cur.bestW = b.bestW;
        cur.bestR = b.bestR;
        cur.date = e.date;
      }
      if (b.bestE > cur.bestE) {
        cur.bestE = b.bestE;
        cur.eW = b.eW;
        cur.eR = b.eR;
        cur.eDate = e.date;
      }
      by[it.exercise] = cur;
    });
  });
  return Object.values(by).sort((a, b) => b.bestE - a.bestE || a.name.localeCompare(b.name));
}
function mfPrBeat(log, name, sets) {
  const hist = mfPrBook(log).find(p => p.name === name) || null;
  const now = mfBestSet(sets);
  if (!(now.bestR > 0)) return null;
  const beatsW = now.bestW > 0 && (!hist || now.bestW > hist.bestW || now.bestW === hist.bestW && now.bestR > hist.bestR);
  const beatsE = now.bestE > 0 && (!hist || now.bestE > (hist.bestE || 0) + 0.05);
  if (!beatsW && !beatsE) return null;
  return {
    beatsW,
    beatsE,
    now,
    hist
  };
}
function mfSetLine(sets, equip) {
  const rows = (sets || []).filter(s => s && (s.reps || s.weight));
  if (!rows.length) return "";
  if (equip === "bodyweight") return rows.filter(s => s.reps).map(s => `×${s.reps}`).join(", ");
  if (equip === "band") return rows.filter(s => s.reps).map(s => `${s.weight || "band"}×${s.reps}`).join(", ");
  return rows.filter(s => s.weight && s.reps).map(s => `${s.weight}×${s.reps}`).join(", ");
}
function mfScoreSession(sess, equip) {
  const st = (sess.sets || []).filter(s => Number(s.reps) > 0);
  if (!st.length) return 0;
  if (equip === "bodyweight" || equip === "band") return st.reduce((a, s) => a + (Number(s.reps) || 0), 0);
  const w = Math.max(0, ...st.map(s => Number(s.weight) || 0));
  const reps = st.filter(s => (Number(s.weight) || 0) === w).reduce((a, s) => a + (Number(s.reps) || 0), 0);
  return w * 1000 + reps;
}
function mfGymCue(log, name, id, equipType) {
  const ss = mfLiftSessions(log, name, id, 4);
  const range = mfLiftRange(id, name);
  const eq = equipType || ss[0] && ss[0].equipType || guessEquipType(name);
  if (!ss.length) return {
    range,
    eq,
    last: null,
    setsLine: "",
    line: `Aim for ${range.lo}–${range.hi}.`,
    regress: ""
  };
  const last = ss[0];
  const sets = (last.sets || []).filter(s => Number(s.reps) > 0);
  const top = sets.length ? Math.max(...sets.map(s => Number(s.weight) || 0)) : 0;
  const work = eq === "bodyweight" || eq === "band" || !(top > 0) ? sets : sets.filter(s => (Number(s.weight) || 0) === top);
  const use = work.length ? work : sets;
  const allTop = use.length > 0 && use.every(s => Number(s.reps) >= range.hi);
  const minRep = use.length ? Math.min(...use.map(s => Number(s.reps) || 0)) : 0;
  const db = mfIsDumbbellLift(name);
  const lower = mfIsLowerLift(name);
  let line = "";
  if (eq === "bodyweight" || eq === "band" || !(top > 0)) {
    line = allTop ? `All working sets hit ${range.hi}. A harder version, or a little load, is the next step.` : `Keep this and aim for ${Math.min(range.hi, minRep + 1)}. Last time the shortest set was ${minRep}.`;
  } else if (allTop) {
    const jump = lower ? 5 : 2.5;
    const extra = lower ? "" : db ? " (or +5 lb if the next dumbbell jumps by 5)" : " (or +5 lb if that is the plate you have)";
    line = `All working sets hit ${range.hi}. Add ${jump} lb today${extra}.`;
  } else {
    const aim = Math.min(range.hi, minRep + 1);
    line = `Keep ${top} lb and aim for ${aim}. Last time a working set stopped at ${minRep}, short of ${range.hi}.`;
  }
  let regress = "";
  if (ss.length >= 3) {
    const a = mfScoreSession(ss[2], eq),
      b = mfScoreSession(ss[1], eq),
      c = mfScoreSession(ss[0], eq);
    if (b < a && c < b) regress = "Two sessions in a row came in lighter than the one before. A lighter week on this lift is worth a thought, only if you want it.";
  }
  return {
    range,
    eq,
    last,
    top,
    setsLine: mfSetLine(last.sets, eq),
    line,
    regress
  };
}
function mfDaySchedule(profileId, dateStr) {
  const d = new Date((dateStr || todayStr()) + "T12:00:00");
  const sched = profileId && loadSchedule(profileId) || DEFAULT_SCHEDULE;
  return sched[d.getDay()] || DEFAULT_SCHEDULE[d.getDay()] || {};
}
function mfPlannedNames(profileId, dateStr) {
  const day = mfDaySchedule(profileId, dateStr);
  if (!(day.type === "strength" || day.type === "str_cardio" || day.tab === "strength")) return [];
  const plan = day.plan && PLAN_DAYS[day.plan];
  if (!plan || !Array.isArray(plan.items)) return [];
  return plan.items.map(it => it[0]).filter(Boolean);
}
function mfLastLiftValues(log, exName, skipWeeks) {
  const prev = [...(log || [])].filter(e => e && e.type === "strength" && e.circuitItems && !(skipWeeks || []).includes(mfWeekOf(e.date))).sort((a, b) => new Date(b.date) - new Date(a.date));
  for (const session of prev) {
    const item = session.circuitItems.find(i => i && i.exercise === exName);
    if (!item) continue;
    return {
      armMode: item.armMode || guessArmMode(exName),
      sets: Array.isArray(item.sets) && item.sets.length ? item.sets.map((s, i) => ({
        id: i + 1,
        weight: s.weight || "",
        reps: ""
      })) : [{
        id: 1,
        weight: "",
        reps: ""
      }],
      notes: "",
      equipType: item.equipType || guessEquipType(exName),
      trackingMode: item.trackingMode || guessTrackingMode(exName)
    };
  }
  return null;
}
function mfStartRest(timerProps, sec) {
  if (!timerProps || !timerProps.setRestSec) return;
  const s = sec > 0 ? Math.round(sec) : Math.round((parseFloat(timerProps.restInput) || 2) * 60);
  timerProps.setRestInput(String(Math.round(s / 60 * 10) / 10));
  timerProps.setRestSec(s);
  timerProps.setRestDone(false);
  timerProps.setRestOn(true);
  if (timerProps.restWarnedRef) timerProps.restWarnedRef.current = false;
}
function mfParseServingGrams(text, servingSize, unit) {
  const u = String(unit || "").toLowerCase();
  const n = Number(servingSize);
  if (n > 0 && n < 5000 && (u === "" || u === "g" || u === "grm" || u === "gram" || u === "grams")) return Math.round(n * 10) / 10;
  const t = String(text || "");
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*g(?:rams)?\b/i);
  if (m) {
    const g = Number(m[1].replace(",", "."));
    if (g > 0 && g < 5000) return Math.round(g * 10) / 10;
  }
  return null;
}
function mfFoodFactor(food, qty, mode) {
  const s = parseFloat(qty);
  if (!(s > 0) || !food) return 0;
  const lookup = food.source === "usda" || food.source === "openfoodfacts";
  if (!lookup) return s;
  if (mode === "serving" && Number(food.servingGrams) > 0) return s * Number(food.servingGrams) / 100;
  return s / 100;
}
const MF_FOOD_LABEL_KEY = id => id ? `mf_${id}_food_labels` : "";
function mfNetCarbs(carbs, fiber, sugarAlc) {
  return Math.max(0, Math.round(((Number(carbs) || 0) - (Number(fiber) || 0) - (Number(sugarAlc) || 0)) * 10) / 10);
}
function mfFoodLabelKey(food) {
  if (!food) return "";
  const bc = String(food.barcode || "").replace(/\D/g, "").replace(/^0+/, "");
  if (bc.length >= 8) return "bc:" + bc;
  const name = String(food.name || "").toLowerCase().replace(/\s*\((usda|open food facts)[^)]*\)/gi, "").trim();
  return name ? "name:" + name : "";
}
function mfLoadFoodLabels(profileId) {
  const raw = profileId ? loadLS(MF_FOOD_LABEL_KEY(profileId), {}) : {};
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}
function mfMacrosOf(food) {
  return {
    protein: Number(food && (food.protein)) || 0,
    fat: Number(food && food.fat) || 0,
    carbs: Number(food && food.carbs) || 0,
    fiber: Number(food && food.fiber) || 0,
    sugarAlc: Number(food && food.sugarAlc) || 0,
    cal: Number(food && (food.cal != null ? food.cal : food.calories)) || 0
  };
}
function mfMacroBasis(food, mode) {
  const lookup = food && (food.source === "usda" || food.source === "openfoodfacts");
  if (lookup && mode === "serving" && Number(food.servingGrams) > 0) return "serving";
  if (lookup) return "100g";
  return "unit";
}
function mfMacroDraft(food, mode) {
  const basis = mfMacroBasis(food, mode);
  const native = mfMacrosOf(food);
  let per = native;
  if (basis === "serving") {
    const f = Number(food.servingGrams) / 100;
    per = {
      protein: native.protein * f,
      fat: native.fat * f,
      carbs: native.carbs * f,
      fiber: native.fiber * f,
      sugarAlc: native.sugarAlc * f,
      cal: native.cal * f
    };
  }
  return {
    basis,
    per,
    servingGrams: food.servingGrams || "",
    unit: basis === "unit" ? (food.unit || "serving") : "g"
  };
}
function mfDraftMultiplier(draft, qty) {
  const n = parseFloat(qty);
  const count = n > 0 ? n : 0;
  return draft && draft.basis === "100g" ? count / 100 : count;
}
function mfShownFromDraft(draft, qty) {
  const m = mfDraftMultiplier(draft, qty);
  const p = draft && draft.per || {};
  const carbs = Math.round((Number(p.carbs) || 0) * m * 10) / 10;
  const fiber = Math.round((Number(p.fiber) || 0) * m * 10) / 10;
  const sugarAlc = Math.round((Number(p.sugarAlc) || 0) * m * 10) / 10;
  return {
    protein: Math.round((Number(p.protein) || 0) * m * 10) / 10,
    fat: Math.round((Number(p.fat) || 0) * m * 10) / 10,
    carbs,
    fiber,
    sugarAlc,
    cal: Math.round((Number(p.cal) || 0) * m),
    net: mfNetCarbs(carbs, fiber, sugarAlc)
  };
}
function mfDraftEdit(draft, qty, key, raw) {
  const m = mfDraftMultiplier(draft, qty);
  const num = Math.max(0, parseFloat(raw) || 0);
  return { ...draft, per: { ...draft.per, [key]: m > 0 ? num / m : num } };
}
function mfNativeFromDraft(food, draft) {
  const per = draft.per || {};
  const grams = draft.servingGrams === "" || draft.servingGrams == null ? food.servingGrams : Number(draft.servingGrams);
  if (draft.basis === "serving" && grams > 0) {
    const f = 100 / grams;
    return {
      protein: per.protein * f, fat: per.fat * f, carbs: per.carbs * f, fiber: per.fiber * f,
      sugarAlc: per.sugarAlc * f, cal: per.cal * f, servingGrams: grams, unit: draft.unit || food.unit || "g"
    };
  }
  return { ...per, servingGrams: grams || null, unit: draft.unit || food.unit || "" };
}
function mfApplySavedLabel(profileId, food) {
  if (!food) return food;
  const db = mfMacrosOf(food);
  db.servingGrams = food.servingGrams || null;
  db.unit = food.unit || "";
  const saved = mfLoadFoodLabels(profileId)[mfFoodLabelKey(food)];
  if (!saved) return { ...food, db, fromLabel: false };
  return {
    ...food,
    protein: Number(saved.protein) || 0,
    fat: Number(saved.fat) || 0,
    carbs: Number(saved.carbs) || 0,
    fiber: Number(saved.fiber) || 0,
    sugarAlc: Number(saved.sugarAlc) || 0,
    cal: Number(saved.cal) || 0,
    servingGrams: saved.servingGrams != null ? saved.servingGrams : food.servingGrams,
    unit: saved.unit || food.unit,
    fromLabel: true,
    db: saved.db || db
  };
}
function mfSaveFoodLabel(profileId, food) {
  const key = mfFoodLabelKey(food);
  if (!profileId || !key) return;
  const all = mfLoadFoodLabels(profileId);
  const prev = all[key] || {};
  const m = mfMacrosOf(food);
  all[key] = {
    protein: m.protein, fat: m.fat, carbs: m.carbs, fiber: m.fiber, sugarAlc: m.sugarAlc, cal: m.cal,
    servingGrams: food.servingGrams != null ? food.servingGrams : prev.servingGrams || null,
    unit: food.unit || prev.unit || "",
    barcode: String(food.barcode || prev.barcode || "").replace(/\D/g, ""),
    name: food.name || prev.name || "",
    db: prev.db || food.db || null
  };
  saveLS(MF_FOOD_LABEL_KEY(profileId), all);
}
function mfForgetFoodLabel(profileId, food) {
  const key = mfFoodLabelKey(food);
  if (!profileId || !key) return;
  const all = mfLoadFoodLabels(profileId);
  delete all[key];
  saveLS(MF_FOOD_LABEL_KEY(profileId), all);
}
function mfEntryPer(entry, serving) {
  const s = Number(serving) || 1;
  const carbs = entry && entry.carbs != null ? Number(entry.carbs) : (Number(entry && entry.netCarbs) || 0) + (Number(entry && entry.fiber) || 0) + (Number(entry && entry.sugarAlc) || 0);
  return {
    protein: (Number(entry && entry.protein) || 0) / s,
    fat: (Number(entry && entry.fat) || 0) / s,
    carbs: carbs / s,
    fiber: (Number(entry && entry.fiber) || 0) / s,
    sugarAlc: (Number(entry && entry.sugarAlc) || 0) / s,
    cal: (Number(entry && entry.calories) || 0) / s
  };
}
function mfFoodDeleteLabel(entry) {
  const name = entry && entry.name || "Food";
  let date = "—";
  if (entry && entry.date) {
    const d = new Date(entry.date + "T12:00:00");
    const opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    date = d.toLocaleDateString("en-US", opts);
  }
  const qty = entry && (entry.serveQty || entry.serving);
  const unit = entry && entry.serveMode === "grams" ? "g" : entry && entry.unit || "";
  const amt = qty ? String(qty) + (unit ? " " + unit : "") : "";
  return [name, date, amt].filter(Boolean).join(" · ");
}
function MfFoodMacros({ draft, qty, onDraft }) {
  if (!draft) return null;
  const shown = mfShownFromDraft(draft, qty);
  const num = (key, label, tid) => React.createElement("div", null, React.createElement("label", null, label), React.createElement("input", {
    "data-testid": tid,
    type: "number",
    inputMode: "decimal",
    min: "0",
    step: "any",
    value: shown[key],
    onChange: e => onDraft(mfDraftEdit(draft, qty, key, e.target.value))
  }));
  return React.createElement("div", { "data-testid": "food-macros-edit" }, React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Serving size"), React.createElement("input", {
    "data-testid": "macro-serving-size",
    type: "number",
    min: "0",
    step: "any",
    value: draft.servingGrams,
    onChange: e => onDraft({ ...draft, servingGrams: e.target.value })
  })), React.createElement("div", null, React.createElement("label", null, "Unit"), React.createElement("input", {
    "data-testid": "macro-unit",
    type: "text",
    value: draft.unit || "",
    onChange: e => onDraft({ ...draft, unit: e.target.value })
  }))), React.createElement("div", {
    className: "form-row form-row-3"
  }, num("cal", "Calories", "macro-cal"), num("protein", "Protein (g)", "macro-protein"), num("fat", "Fat (g)", "macro-fat")), React.createElement("div", {
    className: "form-row form-row-3"
  }, num("carbs", "Total carbs (g)", "macro-carbs"), num("fiber", "Fiber (g)", "macro-fiber"), num("sugarAlc", "Sugar alcohols (g)", "macro-sugar")), React.createElement("div", {
    "data-testid": "macro-net",
    style: { fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--teal)", marginTop: 4 }
  }, "Net carbs ", shown.net, " g"));
}
window.mfApplySavedLabel = mfApplySavedLabel;
window.mfSaveFoodLabel = mfSaveFoodLabel;
window.mfForgetFoodLabel = mfForgetFoodLabel;
window.mfFoodLabelKey = mfFoodLabelKey;
window.mfShownFromDraft = mfShownFromDraft;
window.mfMacroDraft = mfMacroDraft;
window.mfNetCarbs = mfNetCarbs;
function mfMealBlock(time) {
  const m = String(time || "").match(/(\d{1,2}):(\d{2})/);
  if (!m) return "untimed";
  const mins = Number(m[1]) * 60 + Number(m[2]);
  if (mins < 11 * 60) return "morning";
  if (mins < 15 * 60) return "midday";
  if (mins < 17 * 60 + 30) return "afternoon";
  return "evening";
}
const MF_BLOCK_LABEL = {
  morning: "Morning",
  midday: "Midday",
  afternoon: "Afternoon",
  evening: "Evening",
  untimed: "Untimed"
};
function MfPrList({
  log
}) {
  const [open, setOpen] = useState(false);
  const rows = mfPrBook(log);
  return React.createElement("div", {
    className: "card",
    "data-testid": "pr-list",
    style: {
      marginBottom: 12
    }
  }, React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      width: "100%",
      justifyContent: "space-between",
      minHeight: 48
    },
    onClick: () => setOpen(o => !o)
  }, "Personal records", React.createElement("span", null, open ? "▲" : "▼")), open && (rows.length ? React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, rows.map(r => React.createElement("div", {
    key: r.name,
    style: {
      display: "flex",
      justifyContent: "space-between",
      gap: 8,
      padding: "8px 0",
      borderTop: "1px solid var(--border)",
      fontFamily: "var(--font-mono)",
      fontSize: 12
    }
  }, React.createElement("div", null, r.name, React.createElement("div", {
    style: {
      color: "var(--muted)",
      fontSize: 10
    }
  }, fmtDate(r.date))), React.createElement("div", {
    style: {
      textAlign: "right",
      color: "var(--label)"
    }
  }, r.bestW > 0 ? `${r.bestW} lb × ${r.bestR}` : `${r.bestR} reps`, r.bestE > 0 ? React.createElement("div", {
    style: {
      color: "var(--yellow)",
      fontSize: 10
    }
  }, "est. 1RM ", r.bestE, " lb") : null)))) : React.createElement("div", {
    style: {
      marginTop: 8,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, "Log a workout and your bests show up here.")));
}
function mfDeloadPlan(p, st) {
  if (!p || !p.last) return null;
  const n = Math.max(1, Math.round(p.nWork * st.setsPct / 100));
  const w = (p.eq === "weight" || p.eq === "cable") && p.top > 0 ? Math.max(5, Math.round(p.top * st.loadPct / 100 / 5) * 5) : null;
  const warm = w !== null ? p.warmSets.filter(s => (Number(s.weight) || 0) < w) : p.warmSets;
  const rr = r => {
    const x = Number(r);
    return p.tm === "time" || !(x > 0) ? r || "" : String(Math.max(3, Math.min(x, Math.round(x * st.repsPct / 100))));
  };
  const sets = [...warm.map(s => ({
    weight: s.weight || "",
    reps: s.reps || ""
  })), ...p.workSets.slice(0, n).map(s => ({
    weight: w !== null ? String(w) : s.weight || "",
    reps: rr(s.reps)
  }))].map((s, i) => ({
    id: i + 1,
    ...s
  }));
  const r0 = p.workSets[0] ? rr(p.workSets[0].reps) : "";
  return {
    n,
    w,
    sets,
    t: `Deload week: ${n} working set${n === 1 ? "" : "s"} (last time ${p.nWork})${w !== null ? ` at about ${w} lb (${st.loadPct}% of ${p.top})` : p.eq === "bodyweight" ? "" : " at an easier level"}${r0 && p.tm !== "time" ? `, about ${r0} reps (last time ${p.workSets[0].reps})` : ""}, 3 or more reps in reserve.`
  };
}
function mfDeloadLine(id, log) {
  if (!id) return "";
  const d = mfDeloadState(log, id);
  if (!d.hasLog) return "";
  const st = d.st;
  const names = [...new Set((log || []).filter(e => e && e.type === "strength" && Array.isArray(e.circuitItems) && e.date >= mfDayShift(todayStr(), -21)).flatMap(e => e.circuitItems.map(i => i.exercise)).filter(Boolean))];
  const cues = names.map(nm => ({
    nm,
    p: mfProgCue(log, nm, id)
  })).filter(x => x.p.last);
  const pick = s => cues.filter(x => x.p.status === s).map(x => `${x.nm} (${x.p.loadTxt}, range ${x.p.range.lo}-${x.p.range.hi})`).join("; ");
  const ranged = cues.filter(x => x.p.range.src !== "none").length;
  return `\nDELOAD: ${d.isDeload ? `THIS WEEK IS A DELOAD WEEK (${st.setsPct}% of usual sets at about ${st.loadPct}% load, 3+ reps in reserve; do not push progression)` : `${d.run} training weeks in a row before this week${d.reset ? ` (last ${d.reset.why === "deload" ? "deload" : "easy"} week: ${mfWeekLabel(d.reset.week)})` : ""}; the athlete's deload window opens after ${st.from} weeks and a deload is due by ${st.by}${d.nextDeload ? "; deload planned for next week" : d.level === "due" ? "; DELOAD DUE" : d.level === "open" ? "; window open" : ""}${d.skipped ? "; the athlete chose to skip it this week" : ""}`}.` + (ranged ? `\nPROGRESSION (double progression on the ${ranged} of ${cues.length} recent lifts that have a rep range set by the athlete: load goes up only after every working set reaches the top of the range two sessions in a row). Earned now: ${pick("earned") || "none"}. One session at the top, needs a repeat: ${pick("once") || "none"}.` : "");
}
function DeloadCard({
  profileId,
  log,
  compact
}) {
  const [, bump] = useState(0);
  const [open, setOpen] = useState(false);
  const d = mfDeloadState(log, profileId),
    st = d.st;
  if (!d.hasLog) return null;
  const save = patch => {
    saveLS(DELOAD_KEY(profileId), {
      ...(loadLS(DELOAD_KEY(profileId), {}) || {}),
      ...patch
    });
    bump(x => x + 1);
  };
  const mark = w => save({
    weeks: [...new Set([...st.weeks, w])].sort()
  });
  const unmark = w => save({
    weeks: st.weeks.filter(x => x !== w)
  });
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)",
    lineHeight: 1.6
  };
  const lab = {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    letterSpacing: 1.5,
    textTransform: "uppercase"
  };
  const since = d.reset ? `since your ${d.reset.why === "deload" ? "deload" : "easy"} week of ${mfWeekLabel(d.reset.week)}${d.reset.why === "easy" ? ` (${d.reset.days} training day${d.reset.days === 1 ? "" : "s"})` : ""}` : "since your first logged week";
  const col = d.level === "deload" ? "var(--teal)" : d.level === "due" ? "var(--accent)" : d.level === "open" ? "var(--yellow)" : "var(--border)";
  const trend = d.level === "open" || d.level === "due" ? mfRecoveryTrend(profileId) : [];
  const flag = (d.level === "open" || d.level === "due") && !d.skipped;
  const num = (k, label, lo, hi, suffix) => React.createElement("div", {
    style: {
      flex: "1 1 120px"
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, label), React.createElement("input", {
    type: "number",
    inputMode: "numeric",
    min: lo,
    max: hi,
    defaultValue: st[k],
    key: k + st[k],
    onBlur: e => {
      const v = Number(e.target.value);
      if (e.target.value !== "" && v >= lo && v <= hi && v !== st[k]) save({
        [k]: v
      });
    },
    "aria-label": label
  }), suffix && React.createElement("div", {
    style: {
      ...mono,
      fontSize: 9,
      color: "var(--muted)"
    }
  }, suffix));
  const settings = open && React.createElement("div", {
    style: {
      marginTop: 10,
      paddingTop: 10,
      borderTop: "1px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, num("from", "Window opens after (weeks)", 1, 20), num("by", "Deload due by (weeks)", 1, 30), num("loadPct", "Deload load (%)", 30, 100, "of your usual load"), num("setsPct", "Deload sets (%)", 10, 100, "of your usual working sets"), num("repsPct", "Deload reps (%)", 30, 100, "of your usual reps"), num("minDays", "Training week = at least (days)", 1, 7, "fewer days ends the run")), React.createElement("div", {
    style: {
      ...mono,
      marginTop: 10
    }
  }, React.createElement("div", {
    style: {
      ...lab,
      color: "var(--muted)",
      marginBottom: 4
    }
  }, "Deload weeks you have marked"), !st.weeks.length && React.createElement("div", {
    style: {
      color: "var(--muted)"
    }
  }, "None yet."), [...st.weeks].sort().reverse().map(w => React.createElement("div", {
    key: w,
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      padding: "3px 0"
    }
  }, React.createElement("span", null, mfWeekLabel(w), w === d.cur ? " (this week)" : w === d.next ? " (next week)" : ""), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      padding: "2px 8px",
      fontSize: 9
    },
    "aria-label": `Remove deload week ${mfWeekLabel(w)}`,
    onClick: () => unmark(w)
  }, "Remove"))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      marginTop: 8
    }
  }, !d.isDeload && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => mark(d.cur)
  }, "Mark this week"), !d.nextDeload && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => mark(d.next)
  }, "Mark next week"), !st.weeks.includes(mfDayShift(d.cur, -7)) && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => mark(mfDayShift(d.cur, -7))
  }, "Mark last week"))));
  const gear = React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      padding: "2px 8px",
      fontSize: 9,
      flexShrink: 0
    },
    "aria-expanded": open,
    onClick: () => setOpen(o => !o)
  }, open ? "Close" : "Deload settings");
  if (d.level === "deload") return React.createElement("div", {
    className: "today-checkin-card",
    style: {
      borderColor: col
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      ...lab,
      color: col
    }
  }, "Deload week · ", mfWeekLabel(d.cur)), !compact && gear), mfDeloadRules(profileId, st).map((r, i) => React.createElement("div", {
    key: i,
    style: mono
  }, r)), React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "This week's sessions are left out of \"last time\" and progression, so next week picks up from your normal loads."), !compact && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      marginTop: 8,
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => unmark(d.cur)
  }, "Cancel deload week"), !compact && settings);
  if (!flag) return React.createElement("div", {
    className: "today-checkin-card",
    style: {
      padding: "10px 14px"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement("div", {
    style: {
      ...mono,
      color: "var(--label)"
    }
  }, React.createElement("span", {
    style: {
      ...lab,
      color: "var(--teal)"
    }
  }, "Deload "), d.level === "planned" ? `planned for next week (${mfWeekLabel(d.next)}).` : d.skipped ? `${d.run} training weeks in a row. Skipped for this week.` : d.run === 0 ? d.reset ? `Run restarted after your ${d.reset.why === "deload" ? "deload" : "easy"} week of ${mfWeekLabel(d.reset.week)}. Window opens after ${st.from} training weeks.` : `First logged week. Window opens after ${st.from} training weeks.` : `${d.run} training week${d.run === 1 ? "" : "s"} in a row. Window opens after ${st.from}, due by ${st.by}.`), !compact && gear), !compact && d.level === "planned" && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      marginTop: 8,
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => unmark(d.next)
  }, "Cancel next week's deload"), !compact && d.skipped && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      marginTop: 8,
      fontSize: 9,
      padding: "4px 8px"
    },
    onClick: () => save({
      skip: st.skip.filter(x => x !== d.cur)
    })
  }, "Show the flag again"), !compact && settings);
  return React.createElement("div", {
    className: "today-checkin-card",
    style: {
      borderColor: col
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      ...lab,
      color: col
    }
  }, d.level === "due" ? "Deload due" : "Deload window open"), !compact && gear), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 17,
      fontWeight: 700,
      lineHeight: 1.25
    }
  }, d.run, " training weeks in a row"), React.createElement("div", {
    style: {
      ...mono,
      color: "var(--muted)"
    }
  }, mfWeekLabel(d.started).split(" – ")[0], " to ", mfWeekLabel(mfDayShift(d.cur, -7)).split(" – ")[1], ", ", since, "."), React.createElement("div", {
    style: {
      ...mono,
      marginTop: 6
    }
  }, d.level === "due" ? `A deload is due by week ${st.by}. Take it this week or next.` : `Your window opens after ${st.from} weeks and a deload is due by ${st.by}. Take it now if recovery is slipping, or keep building.`), trend.map((t, i) => React.createElement("div", {
    key: i,
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)"
    }
  }, t)), !compact && React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      marginTop: 10
    }
  }, React.createElement("button", {
    className: "btn btn-teal btn-sm",
    style: {
      fontSize: 10
    },
    onClick: () => mark(d.cur)
  }, "Make this week a deload"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      fontSize: 10
    },
    onClick: () => mark(d.next)
  }, "Make next week the deload"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontSize: 10
    },
    onClick: () => save({
      skip: [...new Set([...st.skip, d.cur])].slice(-12)
    })
  }, "Not this week")), !compact && d.curDays > 0 && React.createElement("div", {
    style: {
      ...mono,
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "You have already trained ", d.curDays, " day", d.curDays === 1 ? "" : "s", " this week."), !compact && settings);
}
