function WhyItWorks({
  profile,
  log,
  onOpenCoach
}) {
  const [open, setOpen] = useState({});
  const [aiOpen, setAiOpen] = useState({});
  const toggle = id => setOpen(o => ({
    ...o,
    [id]: !o[id]
  }));
  const toggleAI = id => setAiOpen(o => ({
    ...o,
    [id]: !o[id]
  }));
  return React.createElement("div", null, React.createElement("div", {
    className: "section-head",
    style: {
      color: "var(--teal)",
      borderLeftColor: "var(--teal)"
    }
  }, "Why It Works"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)",
      marginBottom: 20,
      lineHeight: 1.7,
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, "The science behind the MitoForge system — personalized for ", React.createElement("strong", {
    style: {
      color: "var(--text)"
    }
  }, profile?.name || "you"), ". Each section includes an AI coach you can ask follow-up questions."), WHY_SECTIONS.map(section => React.createElement("div", {
    key: section.id,
    className: "why-section"
  }, React.createElement("div", {
    className: "why-section-head",
    onClick: () => toggle(section.id)
  }, React.createElement("div", {
    className: "why-section-title",
    style: {
      color: section.color
    }
  }, React.createElement("span", null, section.emoji), section.title), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 14,
      color: "var(--muted)"
    }
  }, open[section.id] ? "▲" : "▼")), open[section.id] && React.createElement("div", {
    className: "why-section-body"
  }, React.createElement("div", {
    className: "why-content"
  }, section.content(profile))))));
}
function CreateNextWorkout({
  profile,
  log,
  tabType,
  onLoadWorkout,
  profileId
}) {
  const [open, setOpen] = useState(false);
  const [window, setWindow] = useState(14);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const typeLabel = tabType === "kb" ? "KB Circuit" : "Strength";
  const typeColor = tabType === "kb" ? "var(--purple)" : "var(--accent2)";
  const buildContext = () => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - window);
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
    const relevant = log.filter(e => e.date >= cutoffStr && (tabType === "kb" ? e.type === "kb" : e.type === "strength")).sort((a, b) => new Date(b.date) - new Date(a.date));
    if (!relevant.length) return null;
    return relevant.map(s => {
      const d = fmtDate(s.date);
      if (s.circuitItems) {
        const ex = s.circuitItems.map(item => {
          const et = item.equipType || guessEquipType(item.exercise);
          const tm = item.trackingMode || "reps";
          const setStr = (Array.isArray(item.sets) ? item.sets : []).map(set => {
            if (tm === "time") return `${set.reps || 0}s`;
            if (et === "band") {
              const bl = BAND_LEVELS.find(b => b.key === set.weight);
              return `${bl ? bl.label : "?"}×${set.reps}`;
            }
            if (et === "bodyweight") return `×${set.reps}`;
            return `${set.weight || 0}×${set.reps || 0}`;
          }).join(", ");
          return `${item.exercise}(${et}): ${setStr}`;
        }).join(" | ");
        return `${d}: ${ex}`;
      }
      return `${d}: ${s.exercise}`;
    }).join("\n");
  };
  const generate = async () => {
    const ctx = buildContext();
    setLoading(true);
    setError("");
    setResult(null);
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    const age = profile?.age || 45;
    const goal = profile?.goal || "longevity";
    const name = profile?.name || "the user";
    const system = `You are a world-class strength and conditioning coach with 30+ years of experience training athletes from complete beginners through Olympic and professional competitors — male and female across all ages, sports, and ability levels. You specialize in metabolic health, longevity training, and functional strength.
Your job is to design the single best next ${typeLabel} session based on this person's actual recent training history. This is not a generic workout — it is the logical, periodized next session for this specific individual given what they have done recently.
Coaching principles you always apply:
- Progressive overload is earned, not assumed. Match or modestly increase load/volume only where the data supports it.
- Warm-up recommendations are always included.
- If recent sessions show fatigue signals (high volume, back-to-back heavy days, reported soreness), deload or active recovery takes priority.
- Exercise selection reflects the person's actual equipment and movement patterns from their history.
- For GLP-1 users: muscle preservation is the highest priority — never reduce volume carelessly.
- Rep ranges, sets, and loading are age-appropriate (this person is ${age} years old).
Return ONLY valid JSON in this exact structure:
{
  "title": "session name (e.g. LFT Hinge/Pull — Week 2)",
  "rationale": "2-3 sentences explaining WHY this is the right next session — what you saw in the data, what this session targets, what the goal is",
  "warmup": "brief warm-up recommendation",
  "exercises": [
  {
  "name": "Exercise Name",
  "sets": 3,
  "reps": "6-8",
  "load": "55 lbs",
  "notes": "coaching cue or progression note"
  }
  ],
  "coachNote": "1-2 sentences of closing coaching guidance for this session"
}`;
    const userMsg = `Athlete profile: ${name}, ${age}yo, goal: ${goal}, GLP-1: ${glp1 ? "yes" : "no"}.
Last ${window} days of ${typeLabel} sessions:
${ctx || "No sessions logged in this window — design an appropriate starting session."}
Design the optimal next ${typeLabel} session.`;
    try {
      const res = await mfAI({
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system,
          messages: [{
            role: "user",
            content: userMsg
          }]
        })
      });
      const data = await window.mfReadCoach(res);
      const raw = data.content?.map(c => c.text || "").join("") || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
    } catch (e) {
      setError(e && e.coach || mfExplainAIError(e));
    }
    setLoading(false);
  };
  const loadWorkout = () => {
    if (!result || !onLoadWorkout) return;
    onLoadWorkout({
      name: result.title,
      exercises: result.exercises.map(e => e.name),
      recWeights: Object.fromEntries(result.exercises.map(e => [e.name, parseFloat(e.load) || ""])),
      aiNotes: Object.fromEntries(result.exercises.map(e => [e.name, e.notes || ""]))
    });
    setOpen(false);
    setResult(null);
  };
  return React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: `${typeColor}22`,
      border: `1px solid ${typeColor}`,
      color: typeColor,
      width: "100%",
      justifyContent: "center",
      fontFamily: "var(--font-head)",
      letterSpacing: 1
    },
    onClick: () => {
      setOpen(s => !s);
      setResult(null);
      setError("");
    }
  }, "🧠 Create Next Workout"), open && React.createElement("div", {
    style: {
      background: "var(--card)",
      border: `1px solid ${typeColor}`,
      borderRadius: 8,
      padding: 16,
      marginTop: 8
    }
  }, React.createElement("div", {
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
  }, "Review window — how many days of history to analyse"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, [7, 14, 21].map(d => React.createElement("button", {
    key: d,
    className: "btn btn-sm",
    style: {
      flex: 1,
      justifyContent: "center",
      background: window === d ? typeColor : "var(--surface)",
      color: window === d ? "#111318" : "var(--muted)",
      border: `1px solid ${window === d ? typeColor : "var(--border)"}`
    },
    onClick: () => setWindow(d)
  }, d, " days"))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "7 days → next session in sequence · 14 days → pattern & gaps · 21 days → full mesocycle view")), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      width: "100%",
      justifyContent: "center",
      background: typeColor,
      color: "#111318",
      marginBottom: 12,
      opacity: loading ? .6 : 1
    },
    onClick: generate,
    disabled: loading
  }, loading ? "🧠 Analysing your training history..." : "⚡ Generate Workout Plan"), error && React.createElement(MfCoachFail, {
    info: typeof error === "string" ? { message: error, next: "Tap Retry.", detail: "" } : error,
    onRetry: generate
  }), result && React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 18,
      fontWeight: 900,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: typeColor,
      marginBottom: 6
    }
  }, result.title), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.8,
      marginBottom: 12,
      padding: "10px 12px",
      background: "var(--surface)",
      borderRadius: 6,
      borderLeft: `3px solid ${typeColor}`
    }
  }, result.rationale), result.warmup && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 12
    }
  }, "🔥 Warm-up: ", result.warmup), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6,
      marginBottom: 12
    }
  }, (result.exercises || []).map((ex, i) => React.createElement("div", {
    key: i,
    style: {
      background: "var(--surface)",
      borderRadius: 4,
      padding: "10px 12px",
      borderLeft: `2px solid ${typeColor}`
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 2
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      color: "var(--text)",
      letterSpacing: .5
    }
  }, ex.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: typeColor,
      fontWeight: 600
    }
  }, ex.sets, "×", ex.reps, " ", ex.load && `@ ${ex.load}`)), ex.notes && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      lineHeight: 1.5
    }
  }, "→ ", ex.notes)))), result.coachNote && React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.7,
      marginBottom: 14,
      padding: "8px 12px",
      background: "#0f1d12",
      borderRadius: 4,
      border: "1px solid var(--green)"
    }
  }, "💬 ", result.coachNote), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      flex: 1,
      justifyContent: "center",
      background: typeColor,
      color: "#111318"
    },
    onClick: loadWorkout
  }, React.createElement(IconCheck, null), " Load as Template →"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => {
      setResult(null);
    }
  }, "Regenerate")))));
}
function ExerciseSearch({
  exercises,
  onAdd,
  onNewExercise,
  placeholder = "Search or add exercise..."
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const trimmed = query.trim();
  const filtered = trimmed ? exercises.filter(e => e.toLowerCase().includes(trimmed.toLowerCase())) : exercises;
  const exactMatch = exercises.some(e => e.toLowerCase() === trimmed.toLowerCase());
  const showNew = trimmed && !exactMatch;
  const showList = focused && (filtered.length > 0 || showNew);
  const handleSelect = ex => {
    onAdd(ex);
    setQuery("");
    setFocused(false);
  };
  const handleAddNew = () => {
    if (!trimmed) return;
    onNewExercise(trimmed);
    onAdd(trimmed);
    setQuery("");
    setFocused(false);
  };
  const handleKeyDown = e => {
    if (e.key === "Enter") {
      if (filtered.length === 1) handleSelect(filtered[0]);else if (showNew) handleAddNew();
    }
    if (e.key === "Escape") {
      setFocused(false);
      setQuery("");
    }
  };
  useEffect(() => {
    const handler = e => {
      if (inputRef.current && !inputRef.current.contains(e.target) && listRef.current && !listRef.current.contains(e.target)) setFocused(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  return React.createElement("div", {
    style: {
      position: "relative",
      flex: 1
    }
  }, React.createElement("input", {
    ref: inputRef,
    type: "text",
    placeholder: placeholder,
    value: query,
    onChange: e => {
      setQuery(e.target.value);
      setFocused(true);
    },
    onFocus: () => setFocused(true),
    onKeyDown: handleKeyDown,
    style: {
      width: "100%"
    }
  }), showList && React.createElement("div", {
    ref: listRef,
    style: {
      position: "absolute",
      top: "calc(100% + 4px)",
      left: 0,
      right: 0,
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      zIndex: 200,
      maxHeight: 220,
      overflowY: "auto",
      boxShadow: "0 8px 24px rgba(0,0,0,.4)"
    }
  }, filtered.map(ex => React.createElement("div", {
    key: ex,
    onMouseDown: () => handleSelect(ex),
    style: {
      padding: "9px 14px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--label)",
      borderBottom: "1px solid #1f2228",
      transition: "background .1s"
    },
    onMouseEnter: e => e.currentTarget.style.background = "#1f2228",
    onMouseLeave: e => e.currentTarget.style.background = "transparent"
  }, ex, mfAvoidTag(ex))), showNew && React.createElement("div", {
    onMouseDown: handleAddNew,
    style: {
      padding: "9px 14px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--teal)",
      borderTop: filtered.length ? "1px solid var(--border)" : "none",
      display: "flex",
      alignItems: "center",
      gap: 6
    },
    onMouseEnter: e => e.currentTarget.style.background = "#0d1520",
    onMouseLeave: e => e.currentTarget.style.background = "transparent"
  }, React.createElement(IconPlus, null), " Add \"", trimmed, "\" to list"), !filtered.length && !showNew && React.createElement("div", {
    style: {
      padding: "9px 14px",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, "No exercises found.")));
}
const STORAGE_KEY_STR_TEMPLATES = "mf_str_templates";
const STORAGE_KEY_STR_PACKAGES = "mf_str_packages";
function MfRestPresets({
  timerProps
}) {
  if (!timerProps) return null;
  const cur = Math.round((parseFloat(timerProps.restInput) || 2) * 60);
  return React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 8,
      width: "100%"
    }
  }, [[60, "60s"], [90, "90s"], [120, "2m"], [180, "3m"]].map(([s, label]) => React.createElement("button", {
    key: s,
    type: "button",
    className: "btn rest-preset",
    "data-testid": "rest-" + s,
    style: {
      background: cur === s ? "var(--accent)" : "var(--surface)",
      color: cur === s ? "#fff" : "var(--text)",
      border: "1px solid var(--border)"
    },
    onClick: () => mfStartRest(timerProps, s)
  }, label)));
}
function MfGymSets({
  item,
  fine,
  setFine,
  warn,
  setWarn,
  updateSet,
  addSet,
  removeSet,
  timerProps
}) {
  const numeric = item.equipType === "weight" || item.equipType === "cable" || !item.equipType;
  const step = fine ? 2.5 : 5;
  const bump = (s, field, delta) => {
    const cur = Number(s[field]) || 0;
    const next = Math.max(0, Math.round((cur + delta) * 10) / 10);
    updateSet(item.id, s.id, field, next ? String(next) : "");
  };
  const save = s => {
    const w = String(s.weight || "").trim();
    const r = String(s.reps || "").trim();
    if ((item.equipType !== "bodyweight" && w || item.equipType === "bodyweight") && !r || w && !r) {
      setWarn(item.id + ":" + s.id);
      return;
    }
    if (!r) {
      setWarn(item.id + ":" + s.id);
      return;
    }
    updateSet(item.id, s.id, "saved", true);
    setWarn("");
    mfStartRest(timerProps);
  };
  return React.createElement("div", {
    "data-testid": "gym-sets"
  }, (Array.isArray(item.sets) ? item.sets : []).map((s, si) => React.createElement("div", {
    key: s.id,
    style: {
      padding: "10px 0",
      borderBottom: "1px solid #1f2228"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }
  }, React.createElement("span", {
    className: "set-num",
    style: {
      fontSize: 14
    }
  }, "Set ", si + 1, s.saved ? " · saved" : ""), (item.sets || []).length > 1 && React.createElement("button", {
    type: "button",
    className: "btn btn-ghost",
    style: {
      minHeight: 48
    },
    onClick: () => removeSet(item.id, s.id)
  }, "Remove")), item.equipType === "band" && React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      marginTop: 8
    }
  }, BAND_LEVELS.map(bl => React.createElement("button", {
    key: bl.key,
    type: "button",
    onClick: () => updateSet(item.id, s.id, "weight", bl.key),
    style: {
      minHeight: 48,
      padding: "8px 12px",
      fontSize: 14,
      fontFamily: "var(--font-mono)",
      border: `1px solid ${s.weight === bl.key ? "var(--teal)" : "var(--border)"}`,
      borderRadius: 8,
      cursor: "pointer",
      background: s.weight === bl.key ? "var(--teal)" : "var(--surface)",
      color: s.weight === bl.key ? "#111318" : "var(--text)"
    }
  }, bl.label))), numeric && React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, React.createElement("label", null, "Weight (lb)"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("button", {
    type: "button",
    className: "gym-step",
    "data-testid": "w-minus",
    onClick: () => bump(s, "weight", -step)
  }, "−"), React.createElement("input", {
    className: "gym-num",
    "data-testid": "weight-input",
    type: "number",
    inputMode: "decimal",
    min: "0",
    step: String(step),
    value: s.weight,
    onChange: e => updateSet(item.id, s.id, "weight", e.target.value)
  }), React.createElement("button", {
    type: "button",
    className: "gym-step",
    "data-testid": "w-plus",
    onClick: () => bump(s, "weight", step)
  }, "+"), React.createElement("button", {
    type: "button",
    className: "btn btn-secondary",
    "data-testid": "lb-step",
    style: {
      minHeight: 48
    },
    onClick: () => setFine(!fine)
  }, fine ? "±2.5" : "±5"))), React.createElement("label", {
    style: {
      marginTop: 8
    }
  }, item.trackingMode === "time" ? "Seconds" : "Reps"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("button", {
    type: "button",
    className: "gym-step",
    "data-testid": "r-minus",
    onClick: () => bump(s, "reps", -1)
  }, "−"), React.createElement("input", {
    className: "gym-num",
    "data-testid": "reps-input",
    type: "number",
    inputMode: "numeric",
    min: "0",
    value: s.reps,
    onChange: e => updateSet(item.id, s.id, "reps", e.target.value)
  }), React.createElement("button", {
    type: "button",
    className: "gym-step",
    "data-testid": "r-plus",
    onClick: () => bump(s, "reps", 1)
  }, "+"), item.trackingMode === "time" && s.reps ? React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, fmtSeconds(s.reps)) : null), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      marginTop: 8
    }
  }, React.createElement("label", {
    style: {
      margin: 0
    }
  }, "Left in the tank"), React.createElement("input", {
    type: "number",
    inputMode: "numeric",
    min: "0",
    max: "10",
    placeholder: "–",
    "aria-label": "Reps in reserve",
    value: s.rir ?? "",
    style: {
      width: 72,
      minHeight: 48
    },
    onChange: e => updateSet(item.id, s.id, "rir", e.target.value)
  })), React.createElement("button", {
    type: "button",
    className: "btn btn-teal gym-save",
    "data-testid": "save-set",
    style: {
      width: "100%",
      justifyContent: "center",
      marginTop: 8
    },
    onClick: () => save(s)
  }, s.saved ? "Saved · rest again" : "Save set"), warn === item.id + ":" + s.id && React.createElement("div", {
    "data-testid": "set-warn",
    style: {
      color: "var(--accent)",
      fontFamily: "var(--font-mono)",
      fontSize: 13,
      marginTop: 6
    }
  }, "Add the reps before saving this set."))), React.createElement("button", {
    type: "button",
    className: "btn btn-secondary",
    style: {
      minHeight: 48,
      marginTop: 10
    },
    onClick: () => addSet(item.id)
  }, "Add set"));
}
function StrengthTab({
  exercises,
  onLog,
  onManage,
  onNewExercise,
  profile,
  log,
  profileId,
  timerProps
}) {
  const draftKey = profileId ? `mf_draft_strength_${profileId}` : "mf_draft_strength";
  const {
    draft,
    saveDraft,
    clearDraft,
    draftAge
  } = useDraft(draftKey);
  const [date, setDate] = useState(() => mfDraftDate(draft));
  mfUseFreshDate(date, setDate);
  const [sessionNotes, setSessionNotes] = useState(draft?.sessionNotes || "");
  const [error, setError] = useState("");
  const [templates, setTemplates] = useState(() => loadLS(STORAGE_KEY_STR_TEMPLATES, []));
  const [templateName, setTemplateName] = useState("");
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showMyPkgs, setShowMyPkgs] = useState(false);
  const [showDraftBanner, setShowDraftBanner] = useState(!!draft?.circuit?.length);
  const [ranges, setRanges] = useState(() => loadLS(REP_RANGE_KEY(profileId), {}) || {});
  const [rangeOpen, setRangeOpen] = useState(null);
  const dlSet = mfDeloadSet(profileId),
    inDeload = dlSet.weeks.includes(mfWeekOf(date || todayStr()));
  const saveRange = (name, patch) => {
    const n = {
      ...ranges
    };
    if (patch === null) delete n[name];else n[name] = {
      ...(n[name] || {}),
      ...patch
    };
    setRanges(n);
    saveLS(REP_RANGE_KEY(profileId), n);
  };
  const makeStrItem = (exercise, armMode = "double", sets = [{
    id: 1,
    weight: "",
    reps: ""
  }], notes = "", equipType = null, trackingMode = null) => ({
    id: Date.now() + Math.random(),
    exercise,
    armMode: armMode || guessArmMode(exercise),
    sets: Array.isArray(sets) && sets.length === 1 && !sets[0].weight && !sets[0].reps && PLAN_RX[exercise] && PLAN_RX[exercise].sets > 1 ? Array.from({
      length: PLAN_RX[exercise].sets
    }, (_, k) => ({
      id: k + 1,
      weight: "",
      reps: ""
    })) : sets,
    notes: notes || mfRxNote(exercise),
    equipType: equipType || guessEquipType(exercise),
    trackingMode: trackingMode || guessTrackingMode(exercise)
  });
  const buildPlanned = d => {
    if ((log || []).some(e => e && e.date === d && e.type === "strength" && Array.isArray(e.circuitItems) && e.circuitItems.length)) return [];
    return mfPlannedNames(profileId, d).map(name => {
      const last = mfLastLiftValues(log, name, dlSet.weeks);
      return last ? makeStrItem(name, last.armMode, last.sets, "", last.equipType, last.trackingMode) : makeStrItem(name);
    });
  };
  const [circuit, setCircuit] = useState(() => draft?.circuit?.length ? draft.circuit : buildPlanned(mfDraftDate(draft)));
  const [fineLb, setFineLb] = useState({});
  const [setWarn, setSetWarn] = useState("");
  const [prep, setPrep] = useState(() => {
    const p = loadLS(profileId ? pk(profileId, "str_prep") : "_str_prep", null) || {};
    return {
      warmup: Array.isArray(p.warmup) ? p.warmup : [],
      cooldown: Array.isArray(p.cooldown) ? p.cooldown : []
    };
  });
  const [prepFin, setPrepFin] = useState(() => draft?.prepFin || {});
  const [edWarm, setEdWarm] = useState(false);
  const [edCool, setEdCool] = useState(false);
  const savePrep = (w, arr) => {
    const n = {
      ...prep,
      [w]: arr
    };
    setPrep(n);
    saveLS(profileId ? pk(profileId, "str_prep") : "_str_prep", n);
  };
  const prepMove = (w, id, t) => {
    const it = prep[w].find(f => f.id === id);
    if (!it || t === w) return;
    const n = {
      ...prep,
      [w]: prep[w].filter(f => f.id !== id),
      [t]: [...prep[t], it]
    };
    setPrep(n);
    saveLS(profileId ? pk(profileId, "str_prep") : "_str_prep", n);
  };
  useEffect(() => {
    saveLS(STORAGE_KEY_STR_TEMPLATES, templates);
  }, [templates]);
  useEffect(() => {
    if (circuit.length || sessionNotes || Object.keys(prepFin).length) saveDraft({
      date,
      circuit,
      sessionNotes,
      prepFin
    });
  }, [circuit, date, sessionNotes, prepFin]);
  const getLastValues = exName => {
    const prev = [...(log || [])].filter(e => e.type === "strength" && e.circuitItems && !dlSet.weeks.includes(mfWeekOf(e.date))).sort((a, b) => new Date(b.date) - new Date(a.date));
    for (const session of prev) {
      const item = session.circuitItems.find(i => i.exercise === exName);
      if (item) return {
        armMode: item.armMode || guessArmMode(exName),
        sets: Array.isArray(item.sets) && item.sets.length ? item.sets.map((s, i) => ({
          id: i + 1,
          weight: s.weight || "",
          reps: s.reps || ""
        })) : [{
          id: 1,
          weight: "",
          reps: ""
        }],
        notes: item.notes || "",
        equipType: item.equipType || guessEquipType(exName),
        trackingMode: item.trackingMode || guessTrackingMode(exName)
      };
    }
    return {
      armMode: guessArmMode(exName),
      sets: [{
        id: 1,
        weight: "",
        reps: ""
      }],
      notes: "",
      equipType: guessEquipType(exName),
      trackingMode: guessTrackingMode(exName)
    };
  };
  const getInlineOverload = exName => {
    const sessions = [];
    const sorted = [...(log || [])].filter(e => e.type === "strength" && e.circuitItems && !dlSet.weeks.includes(mfWeekOf(e.date))).sort((a, b) => new Date(b.date) - new Date(a.date));
    let itemEquipType = guessEquipType(exName);
    for (const entry of sorted) {
      const item = entry.circuitItems.find(i => i.exercise === exName);
      if (item && Array.isArray(item.sets) && item.sets.length) {
        if (item.equipType) itemEquipType = item.equipType;
        sessions.push({
          date: entry.date,
          sets: item.sets,
          equipType: item.equipType || itemEquipType
        });
      }
      if (sessions.length >= 2) break;
    }
    if (!sessions.length) return null;
    const last = sessions[0];
    const prev = sessions[1];
    const bandVal = w => {
      const bl = BAND_LEVELS.find(b => b.key === w);
      return bl ? bl.value : 0;
    };
    const getW = s => {
      if (itemEquipType === "band") return bandVal(s.sets[0]?.weight);
      if (itemEquipType === "bodyweight") return 0;
      return s.sets.length ? Math.max(...s.sets.map(x => Number(x.weight) || 0)) : 0;
    };
    const maxR = s => {
      const top = getW(s);
      const ws = itemEquipType === "weight" || itemEquipType === "cable" ? s.sets.filter(x => (Number(x.weight) || 0) === top) : s.sets;
      return ws.length ? Math.max(...ws.map(x => Number(x.reps) || 0)) : 0;
    };
    const setStr = s => {
      if (itemEquipType === "bodyweight") return s.sets.filter(x => x.reps).map(x => `×${x.reps}`).join(", ");
      if (itemEquipType === "band") return s.sets.filter(x => x.reps).map(x => `${BAND_LEVELS.find(b => b.key === x.weight)?.label || x.weight}×${x.reps}`).join(", ");
      return s.sets.filter(x => x.weight && x.reps).map(x => `${x.weight}×${x.reps}`).join(", ");
    };
    const repThresh = itemEquipType === "bodyweight" ? 15 : 8;
    const ready = prev && getW(last) === getW(prev) && maxR(last) >= repThresh && maxR(prev) >= repThresh;
    return {
      date: last.date,
      setStr: setStr(last),
      maxW: getW(last),
      ready,
      equipType: itemEquipType
    };
  };
  const addToCircuit = exName => {
    if (!exName) return;
    const last = getLastValues(exName);
    setCircuit(c => [...c, makeStrItem(exName, last.armMode, last.sets, last.notes, last.equipType, last.trackingMode)]);
  };
  const removeFromCircuit = id => setCircuit(c => c.filter(i => i.id !== id));
  const updateItem = (id, field, val) => setCircuit(c => c.map(i => i.id === id ? {
    ...i,
    [field]: val
  } : i));
  const moveItem = (id, dir) => setCircuit(c => {
    const idx = c.findIndex(i => i.id === id);
    if (idx < 0) return c;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= c.length) return c;
    const arr = [...c];
    [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
    return arr;
  });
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
  const removeSetFromItem = (id, setId) => setCircuit(c => c.map(i => {
    if (i.id !== id) return i;
    return {
      ...i,
      sets: i.sets.filter(s => s.id !== setId)
    };
  }));
  const updateSetInItem = (id, setId, field, val) => setCircuit(c => c.map(i => {
    if (i.id !== id) return i;
    return {
      ...i,
      sets: i.sets.map(s => s.id === setId ? {
        ...s,
        [field]: val
      } : s)
    };
  }));
  const loadTemplate = tpl => {
    const items = tpl.exercises.map(exName => {
      const last = getLastValues(exName);
      if (tpl.recWeights && tpl.recWeights[exName]) {
        const recW = String(tpl.recWeights[exName]);
        const sets = last.sets.map(s => ({
          ...s,
          weight: recW
        }));
        return makeStrItem(exName, last.armMode, sets, last.notes, last.equipType, last.trackingMode);
      }
      return makeStrItem(exName, last.armMode, last.sets, last.notes, last.equipType, last.trackingMode);
    });
    setCircuit(items);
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
    setShowSaveTpl(false);
  };
  const deleteTemplate = id => setTemplates(t => t.filter(x => x.id !== id));
  const handleSubmit = () => {
    if (!circuit.length) {
      setError("Add at least one exercise.");
      return;
    }
    const missingReps = circuit.some(i => (Array.isArray(i.sets) ? i.sets : []).some(s => String(s.weight || "").trim() && !String(s.reps || "").trim()));
    if (missingReps) {
      setError("A set has weight but no reps. Add the reps, or clear the weight.");
      return;
    }
    const hasData = circuit.some(i => (Array.isArray(i.sets) ? i.sets : []).some(s => s.weight && s.reps || i.equipType === "bodyweight" && s.reps));
    if (!hasData) {
      setError("Fill in weight and reps for at least one set.");
      return;
    }
    setError("");
    const warmItems = hybMkItems(prep.warmup, prepFin),
      coolItems = hybMkItems(prep.cooldown, prepFin);
    const also = [...hybZ2Entries(prep.warmup, prepFin, date, "warm-up in a Strength session"), ...hybZ2Entries(prep.cooldown, prepFin, date, "cool-down in a Strength session")];
    onLog(mfApplyLiveHr({
      type: "strength",
      date,
      exercise: "Strength Circuit",
      circuitItems: circuit.map(i => ({
        ...i,
        sets: i.sets.filter(s => s.weight || s.reps)
      })),
      ...(warmItems.length ? {
        hybWarmup: {
          items: warmItems
        }
      } : {}),
      ...(coolItems.length ? {
        hybCooldown: {
          items: coolItems
        }
      } : {}),
      ...(also.length ? {
        __also: also
      } : {}),
      notes: sessionNotes,
      isZ2: false,
      sets: []
    }));
    setCircuit([]);
    setSessionNotes("");
    setPrepFin({});
    clearDraft();
    setShowDraftBanner(false);
  };
  const totalSets = circuit.reduce((a, i) => a + i.sets.filter(s => s.weight && s.reps).length, 0);
  return React.createElement("div", null, React.createElement("div", {
    className: "section-head"
  }, "Strength Session"), React.createElement(HybSectionCard, {
    title: "Warm-up",
    sub: "before your lifts",
    items: prep.warmup,
    setItems: arr => savePrep("warmup", arr),
    fin: prepFin,
    setFin: setPrepFin,
    ed: edWarm,
    setEd: setEdWarm,
    moveTargets: [["cooldown", "→ Cool-down"]],
    onMoveTo: (id, t) => prepMove("warmup", id, t),
    empty: "No warm-up items yet. Pick one below: rowing, carries, walking, a Zone 2 block and more."
  }), React.createElement(CreateNextWorkout, {
    profile: profile,
    log: log,
    tabType: "strength",
    profileId: profileId,
    onLoadWorkout: tpl => {
      const items = (tpl.exercises || []).map(exName => {
        const last = getLastValues(exName);
        const recW = tpl.recWeights?.[exName];
        const sets = recW ? last.sets.map(s => ({
          ...s,
          weight: String(recW)
        })) : last.sets;
        return makeStrItem(exName, last.armMode, sets, tpl.aiNotes?.[exName] || last.notes, last.equipType, last.trackingMode);
      });
      setCircuit(items);
    }
  }), inDeload && React.createElement("div", {
    style: {
      border: "1px solid var(--teal)",
      borderRadius: 6,
      padding: "10px 14px",
      marginBottom: 12,
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      lineHeight: 1.6
    }
  }, React.createElement("div", {
    style: {
      fontSize: 9,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: "var(--teal)",
      marginBottom: 4
    }
  }, "Deload week · ", mfWeekLabel(mfWeekOf(date || todayStr()))), mfDeloadRules(profileId, dlSet)[0], " Each exercise below shows its own numbers."), showDraftBanner && draft?.circuit?.length > 0 && React.createElement(DraftBanner, {
    msg: `Draft restored — ${draft.circuit.length} exercise${draft.circuit.length !== 1 ? "s" : ""} · saved ${draftAge}`,
    onRestore: () => {
      setDate(draft.date || todayStr());
      setCircuit(draft.circuit);
      setSessionNotes(draft.sessionNotes || "");
      setShowDraftBanner(false);
    },
    onDiscard: () => {
      clearDraft();
      setCircuit([]);
      setDate(todayStr());
      setSessionNotes("");
      setShowDraftBanner(false);
    }
  }), React.createElement(WorkoutTimers, {
    timerProps: timerProps
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, React.createElement(IconDumbbell, null), " Session Info"), React.createElement("div", {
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
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, circuit.length, " exercise", circuit.length !== 1 ? "s" : "", " · ", totalSets, " set", totalSets !== 1 ? "s" : "", " logged")))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Load Workout"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 16,
      flexWrap: "wrap"
    }
  }, [["library", "MitoForge Library", "var(--teal)", showLibrary, () => {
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
      background: "var(--surface)",
      border: `1px solid ${active ? color : "var(--border)"}`,
      color: active ? color : "var(--muted)",
      flex: 1
    }
  }, active ? "▲" : "▼", " ", label, " ", key === "myPkgs" ? `(${templates.length})` : "", key === "library" ? `(${MITOFORGE_LIBRARY.length})` : ""))), showLibrary && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--teal)",
      letterSpacing: 1,
      textTransform: "uppercase",
      marginBottom: 10
    }
  }, "MitoForge Workout Library"), MITOFORGE_LIBRARY.map(pkg => React.createElement("div", {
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
      fontSize: 15,
      fontWeight: 700,
      color: "var(--text)",
      letterSpacing: .5
    }
  }, pkg.name), React.createElement("button", {
    onClick: () => loadTemplate(pkg),
    className: "btn btn-sm",
    style: {
      background: "var(--teal)",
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
      fontSize: 15,
      fontWeight: 700,
      color: "var(--text)",
      letterSpacing: .5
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
  }), mfPlannedNames(profileId, date).length > 0 && React.createElement("button", {
    className: "btn btn-teal",
    "data-testid": "load-today",
    style: {
      width: "100%",
      justifyContent: "center",
      minHeight: 48,
      marginTop: 10
    },
    onClick: () => {
      const names = mfPlannedNames(profileId, date);
      if (!names.length) return;
      if (circuit.length && !window.confirm("Replace the exercises on screen with today's plan?")) return;
      setCircuit(names.map(name => {
        const last = mfLastLiftValues(log, name, dlSet.weeks);
        return last ? makeStrItem(name, last.armMode, last.sets, "", last.equipType, last.trackingMode) : makeStrItem(name);
      }));
    }
  }, "Load today's lifts")), circuit.length === 0 ? React.createElement("div", {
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
  }, "🏋️"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, "Load a template or add exercises above to build your workout.")) : React.createElement("div", null, circuit.map((item, idx) => {
    const cdp = getCircuitDragProps(item);
    return React.createElement("div", {
      key: item.id,
      ...cdp,
      className: "card",
      style: {
        ...cdp.style,
        marginBottom: 10,
        borderLeft: "3px solid var(--accent2)"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 8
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
    }, React.createElement(IconTrash, null)))), (() => {
      const ol = getInlineOverload(item.exercise);
      const g = mfGymCue(log, item.exercise, profileId, item.equipType);
      const p = mfProgCue(log, item.exercise, profileId, item.equipType, item.trackingMode);
      const dl = inDeload ? mfDeloadPlan(p, dlSet) : null;
      const rOpen = rangeOpen === item.id,
        raw = ranges[item.exercise] || {},
        unit = item.trackingMode === "time" ? " s" : "";
      const rIn = (k, label, ph) => React.createElement("label", {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 4,
          fontSize: 10,
          margin: 0
        }
      }, label, React.createElement("input", {
        type: "number",
        inputMode: "numeric",
        min: "0",
        value: raw[k] ?? "",
        placeholder: String(ph ?? ""),
        "aria-label": `${item.exercise} ${label}`,
        onChange: e => saveRange(item.exercise, {
          [k]: e.target.value
        }),
        style: {
          width: 58,
          padding: "4px 6px",
          fontSize: 12
        }
      }));
      return React.createElement("div", {
        className: "last-session-line"
      }, g.last && g.setsLine && React.createElement("div", {
        "data-testid": "last-sets"
      }, React.createElement("span", {
        style: {
          color: "var(--muted)"
        }
      }, "Last (", fmtDate(g.last.date), "): "), React.createElement("span", {
        style: {
          color: "var(--label)"
        }
      }, g.setsLine)), !inDeload && g.line && React.createElement("div", {
        "data-testid": "gym-cue",
        style: {
          color: "var(--text)",
          fontWeight: 700
        }
      }, g.line), !inDeload && g.regress && React.createElement("div", {
        "data-testid": "regress-note",
        style: {
          color: "var(--yellow)",
          marginTop: 4
        }
      }, g.regress), inDeload ? React.createElement("div", {
        style: {
          color: "var(--teal)"
        }
      }, dl ? dl.t : `Deload week: ${dlSet.setsPct}% of your usual sets, 3 or more reps in reserve.`, dl && React.createElement("button", {
        className: "btn btn-secondary btn-sm",
        style: {
          marginLeft: 8,
          padding: "2px 8px",
          fontSize: 9
        },
        onClick: () => updateItem(item.id, "sets", dl.sets)
      }, "Apply to these sets")) : null, React.createElement("div", null, React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          padding: "1px 6px",
          fontSize: 9,
          marginLeft: -6
        },
        "aria-expanded": rOpen,
        onClick: () => setRangeOpen(rOpen ? null : item.id)
      }, `Range ${g.range.lo}–${g.range.hi}${unit}${g.range.src === "plan" ? " · plan" : g.range.src === "default" ? " · usual" : ""}`, " · ", rOpen ? "done" : "change")), rOpen && React.createElement("div", {
        style: {
          padding: "4px 0 2px"
        }
      }, p.range.src === "none" && React.createElement("div", {
        style: {
          color: "var(--muted)",
          fontSize: 10,
          marginBottom: 4
        }
      }, "When every working set hits the top, add weight next time. Until then, keep the weight and add a rep.", p.usual ? ` Last time your working sets were mostly ${p.usual}${unit}.` : ""), React.createElement("div", {
        style: {
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          alignItems: "center"
        }
      }, p.choices.map(([a, b, tag, ceil]) => React.createElement("button", {
        key: a + "-" + b,
        className: "btn btn-secondary btn-sm",
        style: {
          padding: "3px 8px",
          fontSize: 10
        },
        onClick: () => saveRange(item.exercise, {
          lo: String(a),
          hi: String(b),
          ...(ceil ? {
            ceiling: String(ceil)
          } : {})
        })
      }, a === b ? `${a}${unit} every set` : `${a}–${b}${unit}`, tag ? ` (${tag}${ceil ? `, ceiling ${ceil} lb` : ""})` : "")), rIn("lo", "Bottom", p.range.lo ?? ""), rIn("hi", "Top", p.range.hi ?? ""), (item.equipType === "weight" || item.equipType === "cable") && rIn("ceiling", "Load ceiling (lb)", "none"), ranges[item.exercise] && React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          padding: "2px 8px",
          fontSize: 9
        },
        onClick: () => saveRange(item.exercise, null)
      }, "Remove range"))));
    })(), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        marginBottom: 10,
        flexWrap: "wrap"
      }
    }, EQUIP_TYPES.map(et => React.createElement("button", {
      key: et.key,
      onClick: () => updateItem(item.id, "equipType", et.key),
      className: "btn btn-sm",
      style: {
        background: item.equipType === et.key ? "var(--teal)" : "var(--surface)",
        color: item.equipType === et.key ? "#111318" : "var(--muted)",
        border: `1px solid ${item.equipType === et.key ? "var(--teal)" : "var(--border)"}`,
        fontSize: 11,
        letterSpacing: .5
      }
    }, et.icon, " ", et.label))), item.equipType !== "bodyweight" && React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        marginBottom: 10,
        flexWrap: "wrap",
        alignItems: "center"
      }
    }, ["single", "double"].map(mode => React.createElement("button", {
      key: mode,
      onClick: () => updateItem(item.id, "armMode", mode),
      className: "btn btn-sm",
      style: {
        background: item.armMode === mode ? "var(--accent2)" : "var(--surface)",
        color: item.armMode === mode ? "#111318" : "var(--muted)",
        border: `1px solid ${item.armMode === mode ? "var(--accent2)" : "var(--border)"}`,
        textTransform: "uppercase",
        letterSpacing: 1
      }
    }, mode === "single" ? "Single" : "Double")), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, item.armMode === "single" ? "→ single" : "→ double")), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        marginBottom: 10,
        alignItems: "center"
      }
    }, ["reps", "time"].map(mode => React.createElement("button", {
      key: mode,
      onClick: () => updateItem(item.id, "trackingMode", mode),
      className: "btn btn-sm",
      style: {
        background: item.trackingMode === mode ? "var(--yellow)" : "var(--surface)",
        color: item.trackingMode === mode ? "#111318" : "var(--muted)",
        border: `1px solid ${item.trackingMode === mode ? "var(--yellow)" : "var(--border)"}`,
        fontSize: 11
      }
    }, mode === "reps" ? "🔢 Reps" : "⏱ Time")), item.trackingMode === "time" && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, "→ enter seconds per set")), React.createElement(MfGymSets, {
        item: item,
        fine: !!fineLb[item.id],
        setFine: v => setFineLb(m => ({
          ...m,
          [item.id]: v
        })),
        warn: setWarn,
        setWarn: setSetWarn,
        updateSet: updateSetInItem,
        addSet: addSetToItem,
        removeSet: removeSetFromItem,
        timerProps: timerProps
      }), React.createElement("div", null, React.createElement("label", null, "Exercise Notes (optional)"), React.createElement("input", {
      type: "text",
      placeholder: "Form cues, feel, adjustments...",
      value: item.notes,
      onChange: e => updateItem(item.id, "notes", e.target.value)
    })));
  }), React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, !showSaveTpl ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowSaveTpl(true)
  }, "💾 Save as Template") : React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "Template name (e.g. LFT Hinge/Pull Cycle)",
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
    onClick: () => setShowSaveTpl(false)
  }, "✕")))), React.createElement(HybSectionCard, {
    title: "Cool-down",
    sub: "after your lifts",
    items: prep.cooldown,
    setItems: arr => savePrep("cooldown", arr),
    fin: prepFin,
    setFin: setPrepFin,
    ed: edCool,
    setEd: setEdCool,
    moveTargets: [["warmup", "→ Warm-up"]],
    onMoveTo: (id, t) => prepMove("cooldown", id, t),
    empty: "No cool-down items yet. Pick one below: sauna, massage chair, a Zone 2 block, stretching and more."
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Session Notes"), React.createElement("input", {
    type: "text",
    placeholder: "Overall feel, energy, coach feedback...",
    value: sessionNotes,
    onChange: e => setSessionNotes(e.target.value)
  })), React.createElement("div", {
    className: "submit-section"
  }, React.createElement("div", null, React.createElement("div", {
    className: "submit-info"
  }, React.createElement("strong", null, circuit.length, " exercise", circuit.length !== 1 ? "s" : ""), " · ", totalSets, " set", totalSets !== 1 ? "s" : "", " completed · ", fmtDate(date)), error && React.createElement("div", {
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
      setSessionNotes("");
      setShowDraftBanner(false);
    }
  }, "Discard Draft"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onManage
  }, React.createElement(IconSettings, null), " Manage"), React.createElement("button", {
    className: "btn btn-green",
    onClick: handleSubmit
  }, React.createElement(IconCheck, null), " Log Workout"))), React.createElement(MfPrList, {
    log: log
  }), timerProps && (timerProps.restOn || timerProps.restDone) && React.createElement("div", {
    className: "mf-rest-dock",
    "data-testid": "rest-dock"
  }, React.createElement("div", {
    className: "mf-rest-dock-inner"
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--muted)"
    }
  }, timerProps.restDone ? "Rest done" : "Rest"), React.createElement("div", {
    "data-testid": "rest-readout",
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 36,
      fontWeight: 900,
      color: timerProps.restDone ? "var(--green)" : "var(--text)"
    }
  }, String(Math.floor((timerProps.restSec || 0) / 60)).padStart(2, "0"), ":", String((timerProps.restSec || 0) % 60).padStart(2, "0"))), React.createElement(MfRestPresets, {
    timerProps: timerProps
  }))), React.createElement("div", {
    style: {
      height: timerProps && (timerProps.restOn || timerProps.restDone) ? 150 : 0
    }
  }), React.createElement(TabCoach, {
    profile: profile,
    log: log,
    tabType: "strength",
    exercises: exercises,
    profileId: profileId,
    onNewExercise: onNewExercise,
    onLoadWorkout: suggestion => {
      const tpl = {
        id: Date.now(),
        name: suggestion.templateName,
        exercises: suggestion.exercises
      };
      setTemplates(t => {
        const updated = [...t.filter(x => x.name !== tpl.name), tpl];
        saveLS(STORAGE_KEY_STR_TEMPLATES, updated);
        return updated;
      });
      const items = suggestion.exercises.map(exName => {
        const last = getLastValues(exName);
        return makeStrItem(exName, last.armMode, last.sets, last.notes);
      });
      setCircuit(items);
      suggestion.exercises.forEach(ex => {
        if (onNewExercise) onNewExercise(ex);
      });
    }
  }));
}
