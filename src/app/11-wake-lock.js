let _wakeLock = null;
async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      _wakeLock = await navigator.wakeLock.request("screen");
      return true;
    }
  } catch (e) {}
  return false;
}
function releaseWakeLock() {
  try {
    if (_wakeLock) {
      _wakeLock.release();
      _wakeLock = null;
    }
  } catch (e) {}
}
function playBeep(freq = 880, duration = 0.15, vol = 0.4) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), (duration + 0.1) * 1000);
  } catch (e) {}
}
function beepDone() {
  playBeep(660, 0.12, 0.4);
  setTimeout(() => playBeep(880, 0.2, 0.5), 150);
}
function beepWarning() {
  playBeep(440, 0.1, 0.3);
}
function vibrateAlert(pattern = [200, 100, 200]) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
}
function alertDone() {
  beepDone();
  vibrateAlert([300, 100, 300]);
}
function alertWarning() {
  beepWarning();
  vibrateAlert([100]);
}
function WorkoutTimers({
  timerProps
}) {
  const {
    sessionSec,
    setSessionSec,
    sessionOn,
    setSessionOn,
    restSec,
    setRestSec,
    restInput,
    setRestInput,
    restOn,
    setRestOn,
    restDone,
    setRestDone,
    restWarnedRef
  } = timerProps;
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const startRest = () => {
    const m = parseFloat(restInput) || 2;
    setRestSec(Math.round(m * 60));
    setRestDone(false);
    setRestOn(true);
    if (restWarnedRef) restWarnedRef.current = false;
  };
  const resetRest = () => {
    setRestOn(false);
    setRestSec(Math.round((parseFloat(restInput) || 2) * 60));
    setRestDone(false);
    if (restWarnedRef) restWarnedRef.current = false;
  };
  const restPct = () => {
    const total = Math.round((parseFloat(restInput) || 2) * 60);
    return total > 0 ? Math.round(restSec / total * 100) : 0;
  };
  return React.createElement("div", {
    className: "mf-timers",
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    className: "card",
    style: {
      padding: "14px 16px",
      marginBottom: 0
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1.5,
      textTransform: "uppercase",
      marginBottom: 8
    }
  }, "Session Timer"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 42,
      fontWeight: 900,
      color: sessionOn ? "var(--green)" : "var(--label)",
      lineHeight: 1,
      marginBottom: 10
    }
  }, fmt(sessionSec)), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setSessionOn(o => !o)
  }, sessionOn ? "⏸ Pause" : "▶ Start"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => {
      setSessionOn(false);
      setSessionSec(0);
    }
  }, "Reset"))), React.createElement("div", {
    className: "card",
    style: {
      padding: "14px 16px",
      marginBottom: 0,
      background: restDone ? "#0f1d12" : restOn && restSec <= 10 ? "#1a0d0d" : "var(--card)",
      borderColor: restDone ? "var(--green)" : restOn && restSec <= 3 ? "var(--accent)" : "var(--border)",
      transition: "all .3s"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1.5,
      textTransform: "uppercase",
      marginBottom: 8
    }
  }, "Rest Timer"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 42,
      fontWeight: 900,
      lineHeight: 1,
      marginBottom: 6,
      color: restDone ? "var(--green)" : restOn && restSec <= 10 ? "var(--accent)" : "var(--label)"
    }
  }, fmt(restSec)), React.createElement("div", {
    style: {
      background: "var(--surface)",
      borderRadius: 2,
      height: 3,
      marginBottom: 10
    }
  }, React.createElement("div", {
    style: {
      height: 3,
      borderRadius: 2,
      background: restDone ? "var(--green)" : "var(--accent)",
      width: `${restPct()}%`,
      transition: "width .9s"
    }
  })), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, React.createElement("input", {
    type: "number",
    min: "0.5",
    max: "30",
    step: "0.5",
    value: restInput,
    onChange: e => {
      setRestInput(e.target.value);
      if (!restOn) {
        setRestSec(Math.round((parseFloat(e.target.value) || 2) * 60));
        setRestDone(false);
      }
    },
    style: {
      width: 54,
      padding: "4px 8px",
      fontSize: 12
    }
  }), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, "min"), !restOn ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: startRest
  }, "▶ Go") : React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setRestOn(false)
  }, "⏸"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: resetRest
  }, "Reset"), restDone && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--green)"
    }
  }, "✓ Rest done")), React.createElement(MfRestPresets, {
    timerProps: timerProps
  })));
}
const STORAGE_KEY_KB_TEMPLATES = "mf_kb_templates";
function TrainingTab({
  profile,
  renderStrength,
  renderKb
}) {
  const kbProps = renderKb;
  const pid = profile?.id;
  // Hybrid button hidden on purpose (Dec 3): the code and saved data stay. To bring it back, add ["hybrid", "Hybrid"] before "circuit".
  const modes = [["strength", "Strength"], ...(kbProps ? [["circuit", "KB Circuit"]] : [])];
  const [mode, setMode] = useState(() => {
    const m = loadLS(pid ? pk(pid, "train_mode") : "_train_mode", "strength");
    return modes.some(x => x[0] === m) ? m : "strength";
  });
  const pick = m => {
    setMode(m);
    saveLS(pid ? pk(pid, "train_mode") : "_train_mode", m);
  };
  return React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 16
    }
  }, modes.map(([k, l]) => React.createElement("button", {
    key: k,
    className: "btn btn-sm",
    onClick: () => pick(k),
    style: {
      flex: 1,
      background: mode === k ? "var(--accent2)" : "var(--surface)",
      border: `1px solid ${mode === k ? "var(--accent2)" : "var(--border)"}`,
      color: mode === k ? "#111318" : "var(--muted)"
    }
  }, l))), mode === "strength" && renderStrength(), mode === "hybrid" && renderKb && renderKb("hybrid"), mode === "circuit" && renderKb && renderKb("circuit"));
}
function KBTab({
  exercises,
  onLog,
  onManage,
  onNewExercise,
  log,
  profile,
  timerProps,
  forceLayout
}) {
  const draftKey = `mf_draft_kb_${profile?.id || "default"}`;
  const {
    draft,
    saveDraft,
    clearDraft,
    draftAge
  } = useDraft(draftKey);
  const [showDraftBanner, setShowDraftBanner] = useState(!!draft?.circuit?.length);
  const [date, setDate] = useState(() => mfDraftDate(draft));
  mfUseFreshDate(date, setDate);
  const [notes, setNotes] = useState(draft?.notes || "");
  const [templates, setTemplates] = useState(() => loadLS(STORAGE_KEY_KB_TEMPLATES, []));
  const [templateName, setTemplateName] = useState("");
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showMyPkgs, setShowMyPkgs] = useState(false);
  const [warmupOn, setWarmupOn] = useState(draft?.warmupOn || false);
  const [warmupMachine, setWarmupMachine] = useState(draft?.warmupMachine || WARMUP_MACHINES[0]);
  const [warmupMin, setWarmupMin] = useState(draft?.warmupMin || "5");
  const [startHR, setStartHR] = useState(draft?.startHR || "");
  const [roundHRs, setRoundHRs] = useState(() => {
    const saved = draft?.roundHRs || [];
    return saved.map(r => typeof r === "object" ? r : {
      start: r,
      end: ""
    });
  });
  const [error, setError] = useState("");
  const [kbLayoutState, setKbLayout] = useState(() => mfKbLayoutDefault(profile?.id));
  const kbLayout = forceLayout || kbLayoutState;
  const pickLayout = v => {
    setKbLayout(v);
    if (profile?.id) saveLS(pk(profile.id, "kb_layout"), v);
  };
  const makeCircuitItem = (exercise, weight = "", reps = "", sets = "3", armMode = "single", idx = 0) => {
    const count = Math.max(1, parseInt(sets) || 3);
    const setsArr = Array.from({
      length: count
    }, (_, i) => ({
      id: i + 1,
      weight: weight || "",
      reps: reps || ""
    }));
    return {
      id: Date.now() + idx * 1000 + Math.random(),
      exercise,
      armMode,
      sets: setsArr
    };
  };
  const [circuit, setCircuit] = useState(() => draft?.circuit || []);
  const [addExer, setAddExer] = useState(exercises[0] || "");
  useEffect(() => {
    saveLS(STORAGE_KEY_KB_TEMPLATES, templates);
  }, [templates]);
  useEffect(() => {
    if (!addExer && exercises.length) setAddExer(exercises[0]);
  }, [exercises]);
  useEffect(() => {
    if (circuit.length || notes) saveDraft({
      date,
      circuit,
      notes,
      warmupOn,
      warmupMachine,
      warmupMin,
      startHR,
      roundHRs
    });
  }, [circuit, date, notes, warmupOn, warmupMachine, warmupMin, startHR, roundHRs]);
  const getLastValues = exName => {
    const prev = [...(log || [])].filter(e => e.type === "kb" && e.circuitItems).sort((a, b) => new Date(b.date) - new Date(a.date));
    for (const session of prev) {
      const item = session.circuitItems.find(i => i.exercise === exName);
      if (item) {
        if (Array.isArray(item.sets) && item.sets.length && typeof item.sets[0] === "object") {
          return {
            sets: item.sets.map((s, i) => ({
              id: i + 1,
              weight: s.weight || "",
              reps: s.reps || ""
            })),
            armMode: item.armMode || "single"
          };
        }
        const count = Math.max(1, parseInt(item.sets) || 3);
        return {
          sets: Array.from({
            length: count
          }, (_, i) => ({
            id: i + 1,
            weight: item.weight || "",
            reps: item.reps || ""
          })),
          armMode: item.armMode || "single"
        };
      }
    }
    return {
      sets: [{
        id: 1,
        weight: "",
        reps: ""
      }, {
        id: 2,
        weight: "",
        reps: ""
      }, {
        id: 3,
        weight: "",
        reps: ""
      }],
      armMode: guessArmMode(exName)
    };
  };
  const addToCircuit = exName => {
    if (!exName) return;
    const last = getLastValues(exName);
    setCircuit(c => [...c, {
      id: Date.now() + c.length * 1000 + Math.random(),
      exercise: exName,
      armMode: last.armMode,
      sets: last.sets
    }]);
  };
  const removeFromCircuit = id => setCircuit(c => c.filter(i => i.id !== id));
  const updateCircuitItem = (id, field, val) => setCircuit(c => c.map(i => i.id === id ? {
    ...i,
    [field]: val
  } : i));
  const {
    getDragProps: getCircuitDragProps
  } = useDragSort(circuit, setCircuit, i => String(i.id));
  const addSetToItem = id => setCircuit(c => c.map(i => {
    if (i.id !== id) return i;
    const prev = i.sets[i.sets.length - 1];
    const newId = (prev?.id || 0) + 1;
    return {
      ...i,
      sets: [...i.sets, {
        id: newId,
        weight: prev?.weight || "",
        reps: prev?.reps || ""
      }]
    };
  }));
  const removeSetFromItem = (id, setId) => setCircuit(c => c.map(i => i.id === id ? {
    ...i,
    sets: i.sets.filter(s => s.id !== setId)
  } : i));
  const updateSetInItem = (id, setId, field, val) => setCircuit(c => c.map(i => i.id === id ? {
    ...i,
    sets: i.sets.map(s => s.id === setId ? {
      ...s,
      [field]: val
    } : s)
  } : i));
  const moveCircuitItem = (id, dir) => setCircuit(c => {
    const idx = c.findIndex(i => i.id === id);
    if (idx < 0) return c;
    const ni = idx + dir;
    if (ni < 0 || ni >= c.length) return c;
    const arr = [...c];
    [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
    return arr;
  });
  const loadTemplate = tpl => {
    const items = tpl.exercises.map((exName, i) => {
      const last = getLastValues(exName);
      return makeCircuitItem(exName, last.weight, last.reps, last.sets, last.armMode, i);
    });
    setCircuit(items);
    setShowLibrary(false);
    setShowMyPkgs(false);
  };
  const saveTemplate = () => {
    if (!templateName.trim() || !circuit.length) return;
    const tpl = {
      id: Date.now(),
      name: templateName.trim(),
      exercises: circuit.map(i => i.exercise)
    };
    setTemplates(t => [...t.filter(x => x.name !== tpl.name), tpl]);
    setTemplateName("");
    setShowSaveTemplate(false);
  };
  const deleteTemplate = id => setTemplates(t => t.filter(x => x.id !== id));
  const handleSubmit = () => {
    if (!circuit.length) {
      setError("Add at least one exercise.");
      return;
    }
    const hasData = circuit.some(i => {
      if (Array.isArray(i.sets) && typeof i.sets[0] === "object") {
        return i.sets.some(s => s.weight || s.reps);
      }
      return i.weight || i.reps;
    });
    if (!hasData) {
      setError("Fill in weight and reps for at least one exercise.");
      return;
    }
    setError("");
    onLog({
      type: "kb",
      date,
      exercise: "KB Circuit",
      circuitItems: circuit.map(i => ({
        ...i
      })),
      warmup: warmupOn ? {
        machine: warmupMachine,
        duration: Number(warmupMin)
      } : null,
      notes,
      isZ2: false,
      sets: [],
      startHR: startHR || null,
      roundHRs: roundHRs.filter(r => r.start || r.end)
    });
    setCircuit([]);
    setNotes("");
    setWarmupOn(false);
    setStartHR("");
    setRoundHRs([]);
    clearDraft();
    setShowDraftBanner(false);
  };
  return React.createElement("div", null, React.createElement("div", {
    className: "section-head"
  }, kbLayout === "hybrid" ? "Hybrid Session" : "KB Circuit"), !forceLayout && React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 16
    }
  }, [["circuit", "Circuit"], ["hybrid", "Hybrid (paired blocks)"]].map(([key, label]) => React.createElement("button", {
    key: key,
    className: "btn btn-sm",
    onClick: () => pickLayout(key),
    style: {
      flex: 1,
      background: kbLayout === key ? "var(--purple)" : "var(--surface)",
      border: `1px solid ${kbLayout === key ? "var(--purple)" : "var(--border)"}`,
      color: kbLayout === key ? "#111318" : "var(--muted)"
    }
  }, label))), kbLayout === "hybrid" ? React.createElement(HybridSession, {
    profile: profile,
    log: log,
    exercises: exercises,
    onLog: onLog,
    onNewExercise: onNewExercise
  }) : React.createElement(React.Fragment, null, React.createElement(CreateNextWorkout, {
    profile: profile,
    log: log,
    tabType: "kb",
    onLoadWorkout: tpl => {
      const items = (tpl.exercises || []).map((exName, i) => {
        const last = getLastValues(exName);
        const recW = tpl.recWeights?.[exName] || last.weight;
        return {
          id: Date.now() + i * 1000 + Math.random(),
          exercise: exName,
          armMode: last.armMode,
          sets: last.sets.map(s => ({
            ...s,
            weight: recW ? String(recW) : s.weight
          }))
        };
      });
      setCircuit(items);
    }
  }), showDraftBanner && draft?.circuit?.length > 0 && React.createElement(DraftBanner, {
    msg: `Draft restored — ${draft.circuit.length} exercise${draft.circuit.length !== 1 ? "s" : ""} · saved ${draftAge}`,
    onRestore: () => {
      setDate(draft.date || todayStr());
      setCircuit(draft.circuit);
      setNotes(draft.notes || "");
      setWarmupOn(draft.warmupOn || false);
      setWarmupMachine(draft.warmupMachine || WARMUP_MACHINES[0]);
      setWarmupMin(draft.warmupMin || "5");
      setShowDraftBanner(false);
    },
    onDiscard: () => {
      clearDraft();
      setCircuit([]);
      setDate(todayStr());
      setNotes("");
      setWarmupOn(false);
      setShowDraftBanner(false);
    }
  }), React.createElement(WorkoutTimers, {
    timerProps: timerProps
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, React.createElement(IconKB, null), " Session Info"), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Date"), React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value)
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      paddingBottom: 2
    }
  }, React.createElement("label", {
    className: "z2-toggle",
    style: {
      gap: 10
    }
  }, React.createElement("input", {
    type: "checkbox",
    checked: warmupOn,
    onChange: e => setWarmupOn(e.target.checked)
  }), React.createElement("span", null, "Warm-up included")))), warmupOn && React.createElement("div", {
    className: "form-row form-row-3",
    style: {
      marginTop: 4
    }
  }, React.createElement("div", {
    style: {
      gridColumn: "1/3"
    }
  }, React.createElement("label", null, "Warm-up Machine"), React.createElement("select", {
    value: warmupMachine,
    onChange: e => setWarmupMachine(e.target.value)
  }, WARMUP_MACHINES.map(m => React.createElement("option", {
    key: m
  }, m)))), React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
    type: "number",
    min: "1",
    max: "60",
    placeholder: "5",
    value: warmupMin,
    onChange: e => setWarmupMin(e.target.value)
  })))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Load Circuit"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 16,
      flexWrap: "wrap"
    }
  }, [["library", "KB Library", "var(--purple)", showLibrary, () => {
    setShowLibrary(s => !s);
    setShowMyPkgs(false);
  }], ["myPkgs", "My Packages", "var(--accent2)", showMyPkgs, () => {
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
  }, active ? "▲" : "▼", " ", label, " ", key === "myPkgs" ? `(${templates.length})` : "", key === "library" ? `(${KB_LIBRARY.length})` : ""))), showLibrary && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--purple)",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 10
    }
  }, "KB Circuit Library"), KB_LIBRARY.map(pkg => React.createElement("div", {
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
    onClick: () => loadTemplate(pkg),
    className: "btn btn-sm",
    style: {
      background: "var(--purple)",
      color: "#fff",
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
      flexWrap: "wrap",
      gap: 4
    }
  }, pkg.exercises.map(ex => React.createElement("span", {
    key: ex,
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 3,
      padding: "2px 8px",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--label)"
    }
  }, ex, mfAvoidFlag(ex) ? " ⚠" : "")))))), showMyPkgs && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--accent2)",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 10
    }
  }, "My Saved Packages"), templates.length === 0 ? React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)",
      padding: "8px 0"
    }
  }, "No packages yet. Build a circuit and save it.") : templates.map(t => React.createElement("div", {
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
      background: "var(--accent2)",
      color: "#111318",
      padding: "4px 12px"
    }
  }, "Load"), React.createElement("button", {
    onClick: () => deleteTemplate(t.id),
    className: "btn btn-ghost btn-sm"
  }, React.createElement(IconTrash, null)))), React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 4
    }
  }, t.exercises.map(ex => React.createElement("span", {
    key: ex,
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 3,
      padding: "2px 8px",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--label)"
    }
  }, ex)))))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 6
    }
  }, "Add Exercise to Circuit"), React.createElement(ExerciseSearch, {
    exercises: exercises,
    onAdd: addToCircuit,
    onNewExercise: onNewExercise,
    placeholder: "Search or type new exercise..."
  })), circuit.length === 0 ? React.createElement("div", {
    className: "card",
    style: {
      textAlign: "center",
      padding: "28px 20px"
    }
  }, React.createElement("div", {
    style: {
      fontSize: 28,
      opacity: .3,
      marginBottom: 8
    }
  }, "⛓"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, "Load a template or add exercises above.")) : React.createElement("div", null, circuit.map((item, idx) => {
    const cdp = getCircuitDragProps(item);
    return React.createElement("div", {
      key: item.id,
      ...cdp,
      className: "card",
      style: {
        ...cdp.style,
        marginBottom: 10,
        borderLeft: "3px solid var(--purple)"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("span", {
      style: {
        fontSize: 18,
        color: "var(--muted)",
        cursor: "grab",
        touchAction: "none",
        flexShrink: 0
      }
    }, "☰"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 700,
        letterSpacing: 1
      }
    }, React.createElement("span", {
      style: {
        color: "var(--muted)",
        marginRight: 8,
        fontSize: 13
      }
    }, "#", idx + 1), item.exercise, mfAvoidTag(item.exercise), (() => {
      const beat = mfPrBeat(log, item.exercise, item.sets);
      return beat ? React.createElement("span", {
        className: "mf-pr",
        "data-testid": "pr-badge",
        title: beat.beatsW ? "Best weight" : "Best estimated 1RM"
      }, "PR!") : null;
    })())), React.createElement("div", {
      style: {
        display: "flex",
        gap: 4,
        alignItems: "center"
      }
    }, React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => removeFromCircuit(item.id)
    }, React.createElement(IconTrash, null)))), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        marginBottom: 12
      }
    }, ["single", "double"].map(mode => React.createElement("button", {
      key: mode,
      onClick: () => updateCircuitItem(item.id, "armMode", mode),
      className: "btn btn-sm",
      style: {
        background: item.armMode === mode ? "var(--purple)" : "var(--surface)",
        color: item.armMode === mode ? "#fff" : "var(--muted)",
        border: `1px solid ${item.armMode === mode ? "var(--purple)" : "var(--border)"}`,
        textTransform: "uppercase",
        letterSpacing: 1
      }
    }, mode === "single" ? "Single" : "Double")), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        alignSelf: "center"
      }
    }, item.armMode === "single" ? "single" : "double")), React.createElement("table", {
      className: "sets-table",
      style: {
        marginBottom: 8
      }
    }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Set"), React.createElement("th", null, "Weight (lbs)"), React.createElement("th", null, "Reps ", item.armMode === "single" ? "(single)" : "(double)"), React.createElement("th", {
      title: "Reps in reserve: clean reps you had left"
    }, "RIR"), React.createElement("th", null))), React.createElement("tbody", null, (Array.isArray(item.sets) ? item.sets : []).map((s, si) => React.createElement("tr", {
      key: s.id
    }, React.createElement("td", null, React.createElement("span", {
      className: "set-num"
    }, "#", si + 1)), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "0",
      value: s.weight,
      onChange: e => updateSetInItem(item.id, s.id, "weight", e.target.value)
    })), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "0",
      value: s.reps,
      onChange: e => updateSetInItem(item.id, s.id, "reps", e.target.value)
    })), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "0",
      max: "10",
      placeholder: "–",
      value: s.rir ?? "",
      style: {
        width: 52
      },
      onChange: e => updateSetInItem(item.id, s.id, "rir", e.target.value)
    })), React.createElement("td", null, (Array.isArray(item.sets) ? item.sets : []).length > 1 && React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => removeSetFromItem(item.id, s.id)
    }, React.createElement(IconTrash, null))))))), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        marginBottom: 8
      }
    }, React.createElement("button", {
      className: "btn btn-sm",
      onClick: () => addSetToItem(item.id),
      style: {
        background: "var(--surface)",
        border: "1px solid var(--purple)",
        color: "var(--purple)",
        fontSize: 11
      }
    }, React.createElement(IconPlus, null), " Add Set"), (Array.isArray(item.sets) ? item.sets : []).length > 1 && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, (Array.isArray(item.sets) ? item.sets : []).length, " sets", (Array.isArray(item.sets) ? item.sets : []).some(s => s.weight) && ` · ${Math.min(...(Array.isArray(item.sets) ? item.sets : []).filter(s => s.weight).map(s => Number(s.weight) || 0))}–${Math.max(...(Array.isArray(item.sets) ? item.sets : []).filter(s => s.weight).map(s => Number(s.weight) || 0))} lbs`)));
  }), React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, !showSaveTemplate ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowSaveTemplate(true)
  }, "💾 Save as Template") : React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "Template name (e.g. Thursday KB Circuit)",
    value: templateName,
    onChange: e => setTemplateName(e.target.value),
    onKeyDown: e => e.key === "Enter" && saveTemplate(),
    style: {
      flex: 1
    }
  }), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: saveTemplate
  }, React.createElement(IconCheck, null), " Save"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setShowSaveTemplate(false)
  }, "✕")))), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    className: "card-head"
  }, "Heart Rate"), React.createElement("div", {
    style: {
      marginBottom: 12,
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, React.createElement("label", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      flexShrink: 0,
      minWidth: 60
    }
  }, "Before R1"), React.createElement("input", {
    type: "number",
    min: "0",
    max: "250",
    placeholder: "bpm",
    value: startHR,
    onChange: e => setStartHR(e.target.value),
    style: {
      width: 90
    }
  }), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "bpm")), roundHRs.length > 0 && React.createElement("div", {
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 4,
      marginBottom: 6,
      paddingLeft: 60
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      width: 80,
      textAlign: "center"
    }
  }, "Start"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      width: 80,
      textAlign: "center"
    }
  }, "End"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      width: 60,
      textAlign: "center"
    }
  }, "Recovery")), roundHRs.map((r, i) => {
    const recovery = r.start && r.end ? Number(r.start) - Number(r.end) : null;
    return React.createElement("div", {
      key: i,
      style: {
        display: "flex",
        alignItems: "center",
        gap: 4,
        marginBottom: 6
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--purple)",
        flexShrink: 0,
        width: 56,
        textAlign: "right"
      }
    }, "R", i + 1), React.createElement("input", {
      type: "number",
      min: "0",
      max: "250",
      placeholder: "bpm",
      value: r.start,
      onChange: e => setRoundHRs(prev => prev.map((x, idx) => idx === i ? {
        ...x,
        start: e.target.value
      } : x)),
      style: {
        width: 76,
        textAlign: "center",
        fontFamily: "var(--font-mono)",
        fontSize: 13,
        fontWeight: 700,
        color: "var(--accent2)"
      }
    }), React.createElement("input", {
      type: "number",
      min: "0",
      max: "250",
      placeholder: "bpm",
      value: r.end,
      onChange: e => setRoundHRs(prev => prev.map((x, idx) => idx === i ? {
        ...x,
        end: e.target.value
      } : x)),
      style: {
        width: 76,
        textAlign: "center",
        fontFamily: "var(--font-mono)",
        fontSize: 13,
        fontWeight: 700,
        color: "var(--teal)"
      }
    }), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        width: 60,
        textAlign: "center",
        color: recovery !== null ? recovery > 20 ? "var(--green)" : recovery > 10 ? "var(--yellow)" : "var(--muted)" : "var(--muted)"
      }
    }, recovery !== null ? `-${recovery}` : "-"), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        padding: "0 4px",
        color: "var(--muted)",
        fontSize: 10
      },
      onClick: () => setRoundHRs(prev => prev.filter((_, idx) => idx !== i))
    }, "✕"));
  }), (() => {
    const ends = roundHRs.filter(r => r.end).map(r => Number(r.end));
    const starts = roundHRs.filter(r => r.start).map(r => Number(r.start));
    if (!ends.length && !starts.length) return null;
    const allVals = [...ends, ...starts].filter(Boolean);
    const lo = Math.min(...allVals),
      hi = Math.max(...allVals);
    const avgEnd = ends.length ? Math.round(ends.reduce((a, b) => a + b, 0) / ends.length) : null;
    return React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--purple)",
        marginTop: 4,
        padding: "6px 8px",
        background: "var(--surface)",
        borderRadius: 4
      }
    }, "Peak: ", hi, " bpm · ", avgEnd ? `Avg end: ${avgEnd} bpm · ` : "", "Range: ", lo, "–", hi, startHR && ends.length ? React.createElement("span", {
      style: {
        color: "var(--muted)",
        marginLeft: 6
      }
    }, "· Total drift: +", hi - Number(startHR), " bpm") : null);
  })()), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--surface)",
      border: "1px solid var(--purple)",
      color: "var(--purple)",
      fontSize: 11,
      marginTop: 4
    },
    onClick: () => setRoundHRs(prev => [...prev, {
      start: "",
      end: ""
    }])
  }, React.createElement(IconPlus, null), " Add Round ", roundHRs.length + 1)), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Session Notes"), React.createElement("input", {
    type: "text",
    placeholder: "Overall feel, energy, form observations...",
    value: notes,
    onChange: e => setNotes(e.target.value)
  })), React.createElement("div", {
    className: "submit-section"
  }, React.createElement("div", null, React.createElement("div", {
    className: "submit-info"
  }, React.createElement("strong", null, circuit.length, " exercise", circuit.length !== 1 ? "s" : ""), " in circuit", warmupOn && React.createElement(React.Fragment, null, " · WU: ", warmupMachine, " ", warmupMin, "min"), " · ", fmtDate(date)), error && React.createElement("div", {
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
  }, circuit.length > 0 && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      color: "var(--muted)"
    },
    onClick: () => {
      clearDraft();
      setCircuit([]);
      setDate(todayStr());
      setNotes("");
      setWarmupOn(false);
      setShowDraftBanner(false);
    }
  }, "Discard Draft"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onManage
  }, React.createElement(IconSettings, null), " Manage"), React.createElement("button", {
    className: "btn btn-green",
    onClick: handleSubmit
  }, React.createElement(IconCheck, null), " Log Circuit")))));
}
