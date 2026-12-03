
const WHY_SECTIONS = [{
  id: "zone2",
  title: "Zone 2 Training",
  color: "var(--green)",
  emoji: "💚",
  content: profile => {
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    const female = profile?.gender === "female";
    return React.createElement(React.Fragment, null, React.createElement("p", null, "Zone 2 — a conversational pace you could hold for an hour (talk test first, heart-rate reserve as the fallback) — builds the aerobic base and the mitochondria. Your body burns fat preferentially, builds capillary density, and multiplies mitochondria. These adaptations compound over weeks."), React.createElement("div", {
      className: "why-callout"
    }, React.createElement("strong", null, "MitoForge Target:"), " ", mfZ2Goal(), "+ min Zone 2/week. Below this you maintain. Above it, you build. VO₂max is among the strongest predictors of all-cause mortality. Zone 2 builds the aerobic base and mitochondria; intervals are the most efficient way to raise VO₂max — so do both."), female && React.createElement("div", {
      className: "why-callout"
    }, React.createElement("strong", null, "For women:"), " Zone 2 is especially critical during perimenopause, when estrogen-driven mitochondrial protection decreases."), glp1 && React.createElement("div", {
      className: "why-glp1"
    }, React.createElement("strong", null, "GLP-1:"), " Zone 2 maintains fat oxidation capacity while appetite is suppressed. It counteracts metabolic slowdown from rapid weight loss."));
  }
}, {
  id: "hiit",
  title: "HIIT — Mitochondrial Power",
  color: "var(--yellow)",
  emoji: "⚡",
  content: profile => {
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    return React.createElement(React.Fragment, null, React.createElement("p", null, "HIIT builds mitochondrial ", React.createElement("strong", null, "power output"), " that Zone 2 alone cannot. Intervals are the most efficient way to raise VO₂max. One session/week at 85-92% max HR fits this plan alongside 4 lifts; recovery is where adaptation happens."), React.createElement("div", {
      className: "why-callout"
    }, React.createElement("strong", null, "Protocol:"), " 40 sec at 88%+ max HR, 90-120 sec recovery, 6-8 rounds. Track recovery speed — heart rate dropping 30+ beats in 90 sec signals a trained aerobic system."), glp1 && React.createElement("div", {
      className: "why-glp1"
    }, React.createElement("strong", null, "GLP-1:"), " One 18-minute HIIT session produces adaptations that would take hours of moderate exercise to approach. Quality over volume."));
  }
}, {
  id: "strength",
  title: "Strength Training & Muscle",
  color: "var(--accent2)",
  emoji: "💪",
  content: profile => {
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    return React.createElement(React.Fragment, null, React.createElement("p", null, "Muscle is your ", React.createElement("strong", null, "primary metabolic organ"), " — the largest consumer of glucose. More muscle means more insulin sensitivity, better blood sugar regulation, and dramatically lower metabolic disease risk. At rest, muscle burns about 3× more calories than fat (≈6 vs 2 kcal per lb per day) — its bigger payoff is glucose disposal and insulin sensitivity."), React.createElement("p", null, "MitoForge uses a 3-phase mesocycle (Hinge/Pull → Push/Quad → Full Body Power). Progressive overload is the mechanism — without it, training is maintenance at best."), glp1 && React.createElement("div", {
      className: "why-glp1"
    }, React.createElement("strong", null, "GLP-1 Critical:"), " 25-40% of weight lost on GLP-1 without resistance training is lean mass. Strength training is non-negotiable — it is protective, not supplementary."));
  }
}, {
  id: "nutrition",
  title: "Insulin-Focused Nutrition",
  color: "#ec4899",
  emoji: "🥩",
  content: profile => {
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    return React.createElement(React.Fragment, null, React.createElement("p", null, "MitoForge focuses on ", React.createElement("strong", null, "insulin management"), " — controlling which fuel your body burns. Net carbs drive insulin. Fat barely moves it. Protein raises insulin but also raises glucagon, so the insulin-to-glucagon balance stays very different from carbs. Hitting protein and fat floors while controlling net carbs creates a fat-oxidizing metabolic environment."), React.createElement("p", null, "Protein at 0.7–1.0 g/lb goal weight is a well-supported range for keeping muscle while losing fat. Daily protein total matters most; timing around training helps a little. In Bikman's model, calories are a result, not the target — when insulin is controlled and protein is high, appetite and calories tend to self-regulate."), glp1 && React.createElement("div", {
      className: "why-glp1"
    }, React.createElement("strong", null, "GLP-1:"), " The protein floor is the difference between losing fat and losing muscle. Hit it every day regardless of hunger signals."));
  }
}, {
  id: "mitochondria",
  title: "The Mitochondrial Framework",
  color: "var(--teal)",
  emoji: "🔬",
  content: () => React.createElement(React.Fragment, null, React.createElement("p", null, "Mitochondria convert food and oxygen into ATP. Their number increases with Zone 2 and HIIT training, decreases with inactivity and aging. This process — mitochondrial biogenesis — is directly trainable."), React.createElement("p", null, "Mitochondrial dysfunction is closely linked with insulin resistance, type 2 diabetes, cardiovascular disease, Alzheimer's, and the general phenotype of aging. Better mitochondrial function means sustained energy, faster recovery, improved fat burning, and dramatically lower chronic disease risk."), React.createElement("div", {
    className: "why-callout"
  }, React.createElement("strong", null, "The system:"), " Zone 2 for the aerobic base and mitochondrial quantity. Intervals for VO₂max and power output. Strength to expand the mitochondria-dense muscle mass."))
}, {
  id: "system",
  title: "Why the System Works Together",
  color: "var(--purple)",
  emoji: "⚙️",
  content: profile => {
    const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
    return React.createElement(React.Fragment, null, React.createElement("p", null, "Zone 2 builds the aerobic base. HIIT raises the ceiling. Strength provides the metabolic infrastructure. Insulin-focused nutrition removes the primary driver of metabolic dysfunction."), React.createElement("p", null, "Zone 2 and HIIT are partners: Zone 2 builds mitochondrial infrastructure, HIIT expresses it at max power output. This approach is especially powerful in your 40s-50s+ — the window for adaptation is open and the research backs it."), glp1 && React.createElement("div", {
      className: "why-glp1"
    }, React.createElement("strong", null, "GLP-1 + MitoForge:"), " GLP-1 creates the calorie deficit. MitoForge determines what you lose and what you build. Without training structure, GLP-1 tends toward muscle loss. With it, the medication becomes a tool in a system aimed at genuine metabolic health."));
  }
}];
const {
  useState,
  useEffect,
  useRef
} = React;
class MfGuard extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      err: null,
      backup: false
    };
  }
  static getDerivedStateFromError(err) {
    return {
      err
    };
  }
  componentDidCatch(err, info) {
    try {
      console.error("MitoForge screen error:", this.props.name, err, info);
    } catch (e) {}
  }
  render() {
    if (!this.state.err) return this.props.children;
    return React.createElement("div", {
      className: "card",
      style: {
        borderColor: "#f87171",
        margin: "16px 0"
      }
    }, React.createElement("div", {
      className: "card-head",
      style: {
        color: "#f87171"
      }
    }, this.props.name || "This screen", " could not be shown"), React.createElement("div", {
      style: {
        fontSize: 14,
        color: "var(--label)",
        lineHeight: 1.6,
        marginBottom: 10
      }
    }, this.props.top ? "The app hit an error while starting. Your saved data is not affected. You can back it up from here." : "Something on this screen hit an error. Your saved data is not affected, and the rest of the app still works."), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 4,
        padding: "8px 10px",
        marginBottom: 12,
        wordBreak: "break-word"
      }
    }, String(this.state.err && this.state.err.message || this.state.err)), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        flexWrap: "wrap"
      }
    }, React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => this.setState({
        err: null
      })
    }, "Try again"), this.props.top && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => this.setState(st => ({
        backup: !st.backup
      }))
    }, "Back Up My Data")), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        marginTop: 10
      }
    }, "If it keeps happening, send Claude the grey message above."), this.props.top && this.state.backup && React.createElement("div", {
      style: {
        marginTop: 12
      }
    }, React.createElement(BackupPanel, {
      onClose: () => this.setState({
        backup: false
      })
    })));
  }
}
function loadLS(key, fallback) {
  try {
    const v = mfStore.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}
function saveLS(key, val) {
  try {
    mfStore.setItem(key, JSON.stringify(val));
  } catch {}
}
const pk = (profileId, key) => `mf_${profileId}_${key}`;
const DEFAULT_PROFILES = [];
const WARMUP_MACHINES = ["SkiErg", "Rowing Machine", "Recumbent Bike", "Treadmill", "TRX Bands", "Elliptical", "Jump Rope"];
const guessEquipType = exName => {
  const name = exName.toLowerCase();
  if (name.includes("pallof") || name.includes(" band") || name.startsWith("band") || name.includes("face pull") || name.includes("pull-apart")) return "band";
  if (name.includes("pull-up") || name.includes("chin-up") || name.includes("push-up") || name.includes("dip") || name.includes("crunch") || name.includes("hanging") || name.includes("dead hang") || name.includes("inverted row") || name.includes("copenhagen") || name.includes("plank") || name.includes("hollow") || name.includes("l-sit") || name.includes("wall sit") || name.includes("burpee") || name.includes("mountain climb")) return "bodyweight";
  if (name.includes("cable") || name.includes("lat pull") || name.includes("tricep push")) return "cable";
  return "weight";
};
const guessTrackingMode = exName => {
  const name = exName.toLowerCase();
  if (name.includes("knee raise") || name.includes("leg raise") || name.includes("toes to bar") || name.includes("toes-to-bar")) return "reps";
  if (name.includes("copenhagen")) return "time";
  if (name.includes("hang") || name.includes("carr") || name.includes("hold") || name.includes("hollow") || name.includes("l-sit") || name.includes("wall sit") || name.includes("dead hang") || name.includes("side plank")) return "time";
  if (name === "plank" || name.includes("plank hold") || name.includes("plank walk")) return "time";
  return "reps";
};
const guessArmMode = exName => {
  const name = exName.toLowerCase();
  if (name.includes("copenhagen") || name.includes("single") || name.includes("one-arm") || name.includes("one arm") || name.includes("unilateral") || name.includes("side plank") || name.includes("split squat") || name.includes("lunge") || name.includes("single-leg") || name.includes("single leg") || name.includes("chainsaw") || name.includes("suitcase")) return "single";
  return "double";
};
const fmtSeconds = s => {
  const n = Number(s) || 0;
  return n >= 60 ? `${Math.floor(n / 60)}m ${String(n % 60).padStart(2, "0")}s` : `${n}s`;
};
const Icon = ({
  d,
  size = 16
}) => React.createElement("svg", {
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, React.createElement("path", {
  d: d
}));
const IconDumbbell = () => React.createElement(Icon, {
  size: 18,
  d: "M6 5v14M18 5v14M6 12h12M3 8h3M18 8h3M3 16h3M18 16h3"
});
const IconKB = () => React.createElement(Icon, {
  size: 18,
  d: "M12 3a4 4 0 0 1 4 4v1h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1v1a4 4 0 0 1-4 4 4 4 0 0 1-4-4v-1H6a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2h1V7a4 4 0 0 1 4-4z"
});
const IconCardio = () => React.createElement(Icon, {
  size: 18,
  d: "M3 12h4l3-9 4 18 3-9h4"
});
const IconHIIT = () => React.createElement(Icon, {
  size: 18,
  d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z"
});
const IconDash = () => React.createElement(Icon, {
  size: 18,
  d: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"
});
const IconLog = () => React.createElement(Icon, {
  size: 18,
  d: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 0 2-2h2a2 2 0 0 0 2 2m-6 7h6m-6 4h4"
});
const IconWhy = () => React.createElement(Icon, {
  size: 18,
  d: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 16v-4M12 8h.01"
});
const IconPlus = () => React.createElement(Icon, {
  size: 14,
  d: "M12 5v14M5 12h14"
});
const IconTrash = () => React.createElement(Icon, {
  size: 14,
  d: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"
});
const IconCheck = () => React.createElement(Icon, {
  size: 14,
  d: "M20 6L9 17l-5-5"
});
const IconSettings = () => React.createElement(Icon, {
  size: 16,
  d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
});
const IconUser = () => React.createElement(Icon, {
  size: 16,
  d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
});
const IconBot = () => React.createElement(Icon, {
  size: 16,
  d: "M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7H3a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM5 14v6h14v-6M9 18v2M15 18v2"
});
const IconNutrition = () => React.createElement(Icon, {
  size: 18,
  d: "M12 2a9 9 0 0 1 9 9c0 4.97-4.03 9-9 9S3 15.97 3 11a9 9 0 0 1 9-9zM8 11a4 4 0 0 0 8 0M12 7v2M8.5 9.5l1.5 1M15.5 9.5l-1.5 1"
});
const IconEval = () => React.createElement(Icon, {
  size: 18,
  d: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
});
const IconSend = () => React.createElement(Icon, {
  size: 14,
  d: "M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"
});
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function mfZ2Goal() {
  return 210;
}
function mfZ2Goal_old() {
  return todayStr() >= "2026-11-08" ? 210 : 200;
}
const fmtDate = d => d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric"
}) : "—";
const weekStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const newSet = i => ({
  id: i,
  reps: "",
  weight: ""
});
const newInterval = i => ({
  id: i,
  peakHR: "",
  recovHR: ""
});
function useDraft(key) {
  const load = () => {
    try {
      const d = mfStore.getItem(key);
      return d ? JSON.parse(d) : null;
    } catch {
      return null;
    }
  };
  const save = data => {
    try {
      mfStore.setItem(key, JSON.stringify({
        ...data,
        _savedAt: Date.now()
      }));
    } catch {}
  };
  const clear = () => {
    try {
      mfStore.removeItem(key);
    } catch {}
  };
  const draft = load();
  const draftAge = draft?._savedAt ? (() => {
    const secs = Math.round((Date.now() - draft._savedAt) / 1000);
    if (secs < 60) return `${secs}s ago`;
    if (secs < 3600) return `${Math.round(secs / 60)}m ago`;
    return `${Math.round(secs / 3600)}h ago`;
  })() : null;
  return {
    draft,
    saveDraft: save,
    clearDraft: clear,
    draftAge
  };
}
function DraftBanner({
  msg,
  onRestore,
  onDiscard
}) {
  return React.createElement("div", {
    style: {
      background: "#1a1400",
      border: "1px solid var(--yellow)",
      borderRadius: 6,
      padding: "10px 14px",
      marginBottom: 12,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      flexWrap: "wrap"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--yellow)",
      lineHeight: 1.5
    }
  }, "⚡ ", msg), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexShrink: 0
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--yellow)",
      color: "#111318",
      padding: "4px 12px"
    },
    onClick: onRestore
  }, "Restore"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: onDiscard
  }, "Discard")));
}
function analyzeOverload(log, exercise, pid) {
  const dlWeeks = pid ? mfDeloadSet(pid).weeks : [];
  let equipType = "weight";
  let trackingMode = guessTrackingMode(exercise);
  for (const entry of [...log].sort((a, b) => new Date(b.date) - new Date(a.date))) {
    if (entry.circuitItems) {
      const item = entry.circuitItems.find(i => i.exercise === exercise);
      if (item && item.equipType) {
        equipType = item.equipType;
      }
      if (item && item.trackingMode) {
        trackingMode = item.trackingMode;
      }
      if (item) break;
    }
  }
  if (!equipType) equipType = guessEquipType(exercise);
  const bandVal = w => {
    const bl = BAND_LEVELS.find(b => b.key === w);
    return bl ? bl.value : 0;
  };
  const rawSessions = [];
  log.filter(e => (e.type === "strength" || e.type === "kb") && !dlWeeks.includes(mfWeekOf(e.date))).forEach(entry => {
    if (entry.circuitItems) {
      const item = entry.circuitItems.find(i => i.exercise === exercise);
      if (item) {
        const sets = Array.isArray(item.sets) && item.sets.length ? item.sets : [{
          weight: item.weight || 0,
          reps: item.reps || 0
        }];
        rawSessions.push({
          date: entry.date,
          sets,
          equipType: item.equipType || equipType
        });
      }
    } else if (entry.exercise === exercise && entry.sets?.length) {
      rawSessions.push({
        date: entry.date,
        sets: entry.sets,
        equipType
      });
    }
  });
  const sessions = rawSessions.sort((a, b) => new Date(a.date) - new Date(b.date));
  if (sessions.length < 2) return null;
  const getWeight = s => {
    const w = s.sets[0]?.weight;
    if (equipType === "band") return bandVal(w);
    if (equipType === "bodyweight") return 0;
    return s.sets.length ? Math.max(...s.sets.map(x => Number(x.weight) || 0)) : 0;
  };
  const maxWeight = s => getWeight(s);
  const totalReps = s => s.sets.reduce((a, x) => a + (Number(x.reps) || 0), 0);
  const maxReps = s => {
    const top = getWeight(s);
    const ws = equipType === "weight" || equipType === "cable" ? s.sets.filter(x => (Number(x.weight) || 0) === top) : s.sets;
    return ws.length ? Math.max(...ws.map(x => Number(x.reps) || 0)) : 0;
  };
  const last = sessions[sessions.length - 1],
    prev = sessions[sessions.length - 2];
  const recent = sessions.slice(-6);
  const lastW = maxWeight(last),
    prevW = maxWeight(prev);
  const lastR = maxReps(last),
    lastVol = totalReps(last),
    prevVol = totalReps(prev);
  const stuckCount = recent.filter(s => maxWeight(s) === lastW).length;
  const prog = pid && trackingMode !== "time" && equipType !== "bodyweight" ? mfProgCue(log, exercise, pid, equipType, trackingMode) : null;
  const earnedBump = prog && prog.last && prog.range.src !== "none" ? prog.status === "earned" : lastR >= 8 && maxReps(prev) >= 8 && prevW === lastW;
  const volumeDrop = lastVol < prevVol * 0.85 && lastW <= prevW;
  const deloadSignal = stuckCount >= 4 && !earnedBump;
  const fmtW = w => {
    if (equipType === "band") {
      const bl = BAND_LEVELS.find(b => b.value === w);
      return bl ? bl.label + " band" : "band";
    }
    if (equipType === "bodyweight") return "Bodyweight";
    if (equipType === "cable") return `${w} lbs (stack)`;
    return `${w} lbs`;
  };
  const recWeight = equipType === "band" ? Math.min(4, lastW + 1) : lastW + 5;
  const recWeightLower = equipType === "band" ? Math.min(4, lastW + 1) : lastW + 10;
  const fmtRec = equipType === "band" ? `Progress to ${BAND_LEVELS.find(b => b.value === recWeight)?.label || "heavier"} band` : `Add 5 lbs upper / 10 lbs lower`;
  if (equipType === "bodyweight" && trackingMode !== "time") {
    const repBump = lastR >= 15 && maxReps(prev) >= 15;
    if (repBump) return {
      status: "bump",
      color: "ol-green",
      cardClass: "overload-bump",
      lastW: 0,
      lastR,
      recWeight: 0,
      message: `Two sessions at ${lastR}+ reps. Consider adding weight or progressing to a harder variation. Bodyweight mastery is earned at 15+ consistent reps.`,
      detail: `Last: ${lastR} reps · ${stuckCount} sessions at this rep count.`
    };
    return {
      status: "ok",
      color: "ol-muted",
      cardClass: "overload-ok",
      lastW: 0,
      lastR,
      recWeight: 0,
      message: `Working at ${lastR} reps bodyweight. Build to 15+ consistent reps across two sessions to earn a progression.`,
      detail: `Volume: ${lastVol} total reps.`
    };
  }
  if (trackingMode === "time") {
    const lastSec = lastR;
    const prevSec = maxReps(prev);
    const threshold = lastW > 0 ? 30 : 20;
    const timeBump = lastSec >= threshold && prevSec >= threshold && lastSec >= prevSec;
    const timeDeload = stuckCount >= 4 && lastSec < threshold;
    const fmtSec = s => s >= 60 ? `${Math.floor(s / 60)}m${s % 60 ? "" + s % 60 + "s" : ""}` : `${s}s`;
    if (timeBump) return {
      status: "bump",
      color: "ol-green",
      cardClass: "overload-bump",
      lastW,
      lastR: lastSec,
      recWeight: lastW,
      message: `Hitting ${fmtSec(lastSec)} consistently — time to progress. Add 5-10 seconds per set, or add load if bodyweight.`,
      detail: `Last: ${fmtSec(lastSec)} · ${stuckCount} sessions at this duration.`
    };
    if (timeDeload) return {
      status: "hold",
      color: "ol-yellow",
      cardClass: "overload-hold",
      lastW,
      lastR: lastSec,
      recWeight: lastW,
      message: `Build to ${fmtSec(threshold)} consistently before progressing. Focus on quality hold, not grinding through poor form.`,
      detail: `Last: ${fmtSec(lastSec)} · target ${fmtSec(threshold)}.`
    };
    return {
      status: "ok",
      color: "ol-muted",
      cardClass: "overload-ok",
      lastW,
      lastR: lastSec,
      recWeight: lastW,
      message: `Working at ${fmtSec(lastSec)}. Build to ${fmtSec(threshold)} consistently across two sessions to earn the progression.`,
      detail: `Last: ${fmtSec(lastSec)}.`
    };
  }
  if (earnedBump) return {
    status: "bump",
    color: "ol-green",
    cardClass: "overload-bump",
    lastW,
    lastR,
    recWeight,
    recWeightLower,
    message: `Two sessions at ${fmtW(lastW)} hitting top-range reps. You've earned the progression. ${fmtRec}. Return to lower rep range with new resistance.`,
    detail: `Last: ${fmtW(lastW)} × ${lastR} reps · ${stuckCount} sessions at this load.`
  };
  if (deloadSignal) return {
    status: "deload",
    color: "ol-red",
    cardClass: "overload-deload",
    lastW,
    lastR,
    recWeight: equipType === "band" ? Math.max(1, lastW - 1) : Math.round(lastW * 0.82),
    message: `${stuckCount} sessions at ${fmtW(lastW)} with no progression. Reduce resistance for one week, focus on movement quality, return fresh.`,
    detail: `Stuck at ${fmtW(lastW)} for ${stuckCount} sessions.`
  };
  if (volumeDrop) return {
    status: "hold",
    color: "ol-yellow",
    cardClass: "overload-hold",
    lastW,
    lastR,
    recWeight: lastW,
    message: `Volume dropped (${prevVol}→${lastVol} reps) without a resistance increase. Rebuild volume at ${fmtW(lastW)} first.`,
    detail: `Volume: ${prevVol} → ${lastVol} total reps.`
  };
  return {
    status: "ok",
    color: "ol-muted",
    cardClass: "overload-ok",
    lastW,
    lastR,
    recWeight: lastW,
    message: `Working at ${fmtW(lastW)} (${stuckCount} session${stuckCount !== 1 ? "s" : ""} at this load). Build rep quality. Hit top of range two consecutive sessions to earn the progression.`,
    detail: `Last: ${fmtW(lastW)} × ${lastR} reps · Volume: ${lastVol} reps.`
  };
}
