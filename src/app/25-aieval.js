function AIEval({
  profile,
  foodLog,
  targets,
  glp1
}) {
  const [step, setStep] = useState("checkin");
  const [window_, setWindow_] = useState("7");
  const [checkin, setCheckin] = useState({
    weight: "",
    energy: 7,
    sleep: 7,
    stress: 5,
    notes: ""
  });
  const [result, setResult] = useState("");
  const [coachErr, setCoachErr] = useState(null);
  const bottomRef = useRef(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [result]);
  const WINDOWS = {
    "7": "7-Day (This Week)",
    "30": "30-Day (This Month)",
    "90": "90-Day (Quarterly)"
  };
  const buildSummary = days => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - parseInt(days));
    const byDay = {};
    foodLog.filter(e => new Date(e.date) >= cutoff).forEach(e => {
      if (!byDay[e.date]) byDay[e.date] = {
        protein: 0,
        fat: 0,
        netCarbs: 0,
        calories: 0
      };
      byDay[e.date].protein += e.protein || 0;
      byDay[e.date].fat += e.fat || 0;
      byDay[e.date].netCarbs += e.netCarbs || 0;
      byDay[e.date].calories += e.calories || 0;
    });
    const dc = Object.keys(byDay).length;
    if (dc === 0) return `No nutrition data logged in the last ${days} days.`;
    const avg = k => Math.round(Object.values(byDay).reduce((a, d) => a + d[k], 0) / dc);
    const proteinHit = targets ? Object.values(byDay).filter(d => d.protein >= targets.protein * 0.9).length : 0;
    const fatHit = targets ? Object.values(byDay).filter(d => d.fat >= targets.fat * 0.85).length : 0;
    const carbsOk = targets ? Object.values(byDay).filter(d => d.netCarbs <= targets.netCarbs * 1.1).length : 0;
    return `${days}-day period: ${dc} days logged. Avg daily — protein: ${avg("protein")}g (target ${targets?.protein || "?"}g, hit ${proteinHit}/${dc} days), fat: ${avg("fat")}g (target ${targets?.fat || "?"}g, hit ${fatHit}/${dc} days), net carbs: ${avg("netCarbs")}g (ceiling ${targets?.netCarbs || "?"}g, on target ${carbsOk}/${dc} days), avg calories: ${avg("calories")}kcal.`;
  };
  const runEval = async () => {
    setStep("loading");
    const summary = buildSummary(window_);
    const periodLabel = WINDOWS[window_];
    const sys = `You are MitoForge Coach conducting a personalized ${periodLabel} nutrition evaluation. Be specific, data-driven, warm, and actionable. Use ## section headers. Keep under 500 words. Reference actual numbers.${parseInt(window_) >= 30 ? " Look for trends across the longer window, not just single-week snapshots." : ""}`;
    const msg = `${periodLabel} MitoForge Evaluation.\n\nPROFILE: ${profile?.name || "User"}, ${profile?.gender || ""}, ${profile?.age || ""}, Goal: ${profile?.goal || "longevity"}, GLP-1: ${glp1 ? "Active — muscle preservation is #1 priority" : "Not active"}\nTARGETS: Protein ${targets?.protein || "?"}g ${glp1 ? "(floor)" : "(target)"} · Fat ${targets?.fat || "?"}g · Net Carbs ≤${targets?.netCarbs || "?"}g · Calories ${targets?.calories || "?"} (result)\nWT:${checkin.weight || "?"} Notes:${checkin.notes || "none"}\nNUTRITION DATA:\n${summary}\nProvide: ## Overall Assessment, ## Nutrition Analysis${glp1 ? " (flag protein floor compliance)" : ""}, ## Priority Focus (2-3 actions for next ${window_ === "7" ? "week" : window_ === "30" ? "month" : "quarter"}), ## One Personalized Insight.`;
    try {
      const res = await mfAI({
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: sys,
          messages: [{
            role: "user",
            content: msg
          }]
        })
      });
      const data = await window.mfReadCoach(res);
      setCoachErr(null);
      setResult(data.content?.map(c => c.text || "").join("") || "Unable to generate. Try again.");
      setStep("result");
    } catch (e) {
      setCoachErr(e && e.coach || mfExplainAIError(e));
      setStep("checkin");
    }
  };
  return React.createElement("div", {
    className: "eval-panel",
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    className: "eval-head"
  }, React.createElement(IconEval, null), " AI Eval"), step === "checkin" && React.createElement("div", {
    className: "eval-checkin"
  }, React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", null, "Evaluation Window"), React.createElement("select", {
    value: window_,
    onChange: e => setWindow_(e.target.value)
  }, React.createElement("option", {
    value: "7"
  }, "7 Days — This Week"), React.createElement("option", {
    value: "30"
  }, "30 Days — This Month"), React.createElement("option", {
    value: "90"
  }, "90 Days — Quarterly"))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 14,
      lineHeight: 1.7,
      padding: "8px 12px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, window_ === "7" && "Weekly snapshot — immediate feedback, course correct now.", window_ === "30" && "Monthly view — consistency patterns and habit formation trends.", window_ === "90" && "Quarterly assessment — real metabolic adaptation and long-term system effectiveness.", glp1 && React.createElement("span", {
    style: {
      color: "#f87171"
    }
  }, " GLP-1 protein floor compliance specifically assessed.")), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", null, "Current Weight (lbs)"), React.createElement("input", {
    type: "number",
    min: "80",
    max: "500",
    placeholder: "Recommended for progress tracking",
    value: checkin.weight,
    onChange: e => setCheckin(s => ({
      ...s,
      weight: e.target.value
    }))
  })), [["Energy Level", "energy"], ["Sleep Quality", "sleep"], ["Stress Level", "stress"]].map(([l, f]) => React.createElement("div", {
    key: f,
    style: {
      marginBottom: 14
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      marginBottom: 6
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 0
    }
  }, l), React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 20,
      fontWeight: 900,
      color: "#c084fc"
    }
  }, checkin[f])), React.createElement("input", {
    type: "range",
    min: "1",
    max: "10",
    value: checkin[f],
    onChange: e => setCheckin(s => ({
      ...s,
      [f]: parseInt(e.target.value)
    })),
    style: {
      width: "100%",
      accentColor: "#c084fc"
    }
  }), React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 2
    }
  }, React.createElement("span", null, "1"), React.createElement("span", null, "10")))), React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("label", null, "Notes (optional)"), React.createElement("textarea", {
    placeholder: "Travel, illness, schedule changes, how workouts felt...",
    value: checkin.notes,
    onChange: e => setCheckin(s => ({
      ...s,
      notes: e.target.value
    })),
    style: {
      minHeight: 70
    }
  })), React.createElement("button", {
    className: "btn",
    style: {
      background: "#7c3aed",
      color: "#fff",
      width: "100%",
      justifyContent: "center"
    },
    onClick: runEval
  }, React.createElement(IconEval, null), " Generate ", WINDOWS[window_], " Eval")), coachErr && React.createElement(MfCoachFail, { info: coachErr, onRetry: runEval }), step === "loading" && React.createElement("div", {
    style: {
      padding: "32px 20px",
      textAlign: "center",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "#c084fc",
      animation: "pulse 1.5s infinite"
    }
  }, "Analyzing your ", window_, "-day window..."), step === "result" && React.createElement("div", {
    style: {
      padding: "20px"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.9,
      whiteSpace: "pre-wrap"
    }
  }, result), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      marginTop: 16
    },
    onClick: () => {
      setStep("checkin");
      setResult("");
    }
  }, "Run Another Eval"), React.createElement("div", {
    ref: bottomRef
  })));
}
function ExTag({
  ex,
  count,
  canRename,
  exists,
  onRemove,
  onRename
}) {
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(ex);
  const clean = val.replace(/\s+/g, " ").trim();
  const isMerge = clean && clean !== ex && exists(clean);
  if (!edit) return React.createElement("div", {
    className: "ex-tag"
  }, React.createElement("span", null, ex), count !== null && React.createElement("span", {
    style: {
      fontSize: 10,
      color: count ? "var(--teal)" : "var(--muted)"
    }
  }, count ? `×${count}` : "never logged"), canRename && React.createElement("button", {
    "aria-label": `Rename ${ex}`,
    title: "Rename or merge",
    onClick: () => {
      setVal(ex);
      setEdit(true);
    },
    style: {
      fontSize: 12
    }
  }, "✎"), React.createElement("button", {
    "aria-label": `Remove ${ex} from the list`,
    onClick: onRemove
  }, React.createElement(IconTrash, null)));
  return React.createElement("div", {
    className: "ex-tag",
    style: {
      flexBasis: "100%",
      flexWrap: "wrap",
      borderColor: "var(--teal)"
    }
  }, React.createElement("input", {
    type: "text",
    value: val,
    "aria-label": `New name for ${ex}`,
    onChange: e => setVal(e.target.value),
    style: {
      flex: 1,
      minWidth: 160,
      padding: "6px 8px"
    }
  }), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--teal)",
      color: "#111318",
      padding: "5px 10px"
    },
    onClick: () => {
      if (clean && clean !== ex) onRename(ex, clean);
      setEdit(false);
    }
  }, isMerge ? "Merge" : "Rename"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setEdit(false)
  }, "Cancel"), React.createElement("div", {
    style: {
      flexBasis: "100%",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, isMerge ? `"${clean}" already exists. Merging moves the ${count || 0} logged session${count === 1 ? "" : "s"} of "${ex}" under it.` : "Renaming also updates your history, templates and hybrid plans."));
}
function ManageExercises({
  strEx,
  setStrEx,
  kbEx,
  setKbEx,
  crdEx,
  setCrdEx,
  hiitMx,
  setHiitMx,
  log,
  onRename,
  onClose
}) {
  const [newStr, setNewStr] = useState("");
  const [newKb, setNewKb] = useState("");
  const [newCrd, setNewCrd] = useState("");
  const [newHiit, setNewHiit] = useState("");
  const [rare, setRare] = useState(false);
  const addTo = (list, setList, val, setVal) => {
    const t = val.trim();
    if (!t || list.includes(t)) return;
    setList([...list, t]);
    setVal("");
  };
  const removeFrom = (list, setList, ex) => setList(list.filter(e => e !== ex));
  const counts = {};
  (log || []).forEach(e => {
    const seen = new Set();
    (e.circuitItems || []).forEach(i => {
      if (i && i.exercise && !seen.has(i.exercise)) {
        seen.add(i.exercise);
        counts[i.exercise] = (counts[i.exercise] || 0) + 1;
      }
    });
  });
  const exists = n => strEx.includes(n) || kbEx.includes(n);
  const section = ({
    title,
    list,
    setList,
    newVal,
    setNewVal,
    color,
    lifts
  }) => React.createElement("div", {
    className: "card",
    key: title
  }, React.createElement("div", {
    className: "card-head",
    style: {
      color
    }
  }, title, " ", React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 400,
      color: "var(--muted)",
      fontFamily: "var(--font-mono)"
    }
  }, "· ", list.length)), React.createElement("div", {
    className: "ex-list"
  }, list.filter(ex => !lifts || !rare || (counts[ex] || 0) <= 1).map(ex => React.createElement(ExTag, {
    key: ex,
    ex: ex,
    count: lifts ? counts[ex] || 0 : null,
    canRename: !!lifts && !!onRename,
    exists: exists,
    onRemove: () => removeFrom(list, setList, ex),
    onRename: onRename
  }))), React.createElement("div", {
    className: "add-ex-row"
  }, React.createElement("input", {
    type: "text",
    placeholder: "Add...",
    "aria-label": `Add to ${title}`,
    value: newVal,
    onChange: e => setNewVal(e.target.value),
    onKeyDown: e => e.key === "Enter" && addTo(list, setList, newVal, setNewVal)
  }), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => addTo(list, setList, newVal, setNewVal)
  }, React.createElement(IconPlus, null), " Add")));
  return React.createElement("div", {
    style: {
      marginBottom: 24
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0
    }
  }, "Manage Exercise Lists"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onClose
  }, "✕ Close")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      lineHeight: 1.6,
      marginBottom: 12
    }
  }, "✎ renames an exercise everywhere. Type a name that already exists to merge two entries into one history. The bin only takes a name off the list; logged sessions are kept.", React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setRare(r => !r)
  }, rare ? "Show all exercises" : "Show only those logged once or never"))), section({
    title: "Strength Exercises",
    list: strEx,
    setList: setStrEx,
    newVal: newStr,
    setNewVal: setNewStr,
    color: "var(--accent2)",
    lifts: true
  }), section({
    title: "Kettlebell Exercises",
    list: kbEx,
    setList: setKbEx,
    newVal: newKb,
    setNewVal: setNewKb,
    color: "var(--purple)",
    lifts: true
  }), section({
    title: "Cardio Exercises",
    list: crdEx,
    setList: setCrdEx,
    newVal: newCrd,
    setNewVal: setNewCrd,
    color: "var(--blue)"
  }), section({
    title: "HIIT Machines",
    list: hiitMx,
    setList: setHiitMx,
    newVal: newHiit,
    setNewVal: setNewHiit,
    color: "var(--yellow)"
  }));
}
// One-time repair of saved strength packages (flag mf_pkg_repair_v2_done). Runs before the first render so the screen loads the fixed list.
function mfRepairStrPackages() {
  try {
    if (loadLS("mf_pkg_repair_v2_done", false)) return false;
    const cur = loadLS("mf_str_templates", null);
    if (!Array.isArray(cur)) return false;
    const starts = (t, p) => t && typeof t.name === "string" && t.name.startsWith(p);
    const lowerB = cur.find(t => starts(t, "Lower B"));
    const upperB = cur.find(t => starts(t, "Upper B"));
    if (!lowerB && !upperB) return false; // nothing to fix yet; try again next time
    // 1) back up the untouched array first
    saveLS("mf_str_templates_backup_pkgfix2", cur);
    const renameEx = {
      "Neutral-Grip Lat Pulldown": "Neutral-Grip Pulldown",
      "Rear Delt Raise": "Rear-Delt Raise"
    };
    let next = cur.map(t => {
      if (t === lowerB) return {
        ...t,
        name: "Lower B · hinge (from Nov 8)",
        exercises: ["Barbell RDL", "Step-Up (Slow Step-Down)", "Step Down", "Pallof Press", "Single-Arm KB RDL", "KB Snatch", "KB Swing"]
      };
      if (t === upperB && Array.isArray(t.exercises)) return {
        ...t,
        exercises: t.exercises.map(n => renameEx[n] || n)
      };
      return t;
    });
    // 2) order: Lower A, Upper A, Lower B, Upper B, then the rest as they were
    const pick = p => next.find(t => starts(t, p));
    const head = ["Lower A", "Upper A", "Lower B", "Upper B"].map(pick).filter((t, i, a) => t && a.indexOf(t) === i);
    next = [...head, ...next.filter(t => !head.includes(t))];
    saveLS("mf_str_templates", next);
    saveLS("mf_pkg_repair_v2_done", true);
    window.__mfPkgRepaired = true;
    return true;
  } catch (e) {
    return false;
  }
}
window.mfRepairStrPackages = mfRepairStrPackages;
// Repair v3 (Build 47). The v2 repair was undone by Drive sync: same id + same number of filled fields = Drive's old copy wins.
// This adds a "fixedAt" field so the repaired copy is the more complete one and survives the merge. Order is not touched.
function mfRepairStrPackagesV3() {
  try {
    if (loadLS("mf_pkg_repair_v3_done", false)) return false;
    const cur = loadLS("mf_str_templates", null);
    if (!Array.isArray(cur)) return false;
    const starts = (t, p) => t && typeof t.name === "string" && t.name.startsWith(p);
    const lowerB = cur.find(t => starts(t, "Lower B"));
    const upperB = cur.find(t => starts(t, "Upper B"));
    if (!lowerB && !upperB) return false;
    saveLS("mf_str_templates_backup_pkgfix3", cur);
    const renameEx = { "Neutral-Grip Lat Pulldown": "Neutral-Grip Pulldown", "Rear Delt Raise": "Rear-Delt Raise" };
    const now = Date.now();
    const next = cur.map(t => {
      if (t === lowerB) return {
        ...t,
        name: "Lower B · hinge (from Nov 8)",
        exercises: ["Barbell RDL", "Step-Up (Slow Step-Down)", "Step Down", "Pallof Press", "Single-Arm KB RDL", "KB Snatch", "KB Swing"],
        fixedAt: now
      };
      if (t === upperB && Array.isArray(t.exercises)) return {
        ...t,
        exercises: t.exercises.map(n => renameEx[n] || n),
        fixedAt: now
      };
      return t;
    });
    saveLS("mf_str_templates", next);
    saveLS("mf_pkg_repair_v3_done", true);
    window.__mfPkgRepaired = true;
    return true;
  } catch (e) {
    return false;
  }
}
window.mfRepairStrPackagesV3 = mfRepairStrPackagesV3;
let mfRoot = null;
mfBoot(function () {
  mfRepairStrPackages();
  mfRepairStrPackagesV3();
  if (mfRoot) mfRoot.unmount();
  mfRoot = ReactDOM.createRoot(document.getElementById('root'));
  mfRoot.render(React.createElement(MfGuard, {
    name: "MitoForge",
    top: true
  }, React.createElement(App)));
});
