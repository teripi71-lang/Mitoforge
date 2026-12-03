function FullSystemEval({
  profile,
  log,
  profileId
}) {
  const [showEval, setShowEval] = useState(false);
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
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const foodLog = profileId ? loadLS(pk(profileId, "nutri_log"), []) : [];
  const nutriSettings = profileId ? loadLS(pk(profileId, "nutri_settings"), {}) : {};
  const targets = nutriSettings.goalWeight ? calcTargets(parseFloat(nutriSettings.goalWeight), nutriSettings.proteinMultiplier || 0.9, nutriSettings.goalMode || "recomp", glp1, nutriSettings) : null;
  const WINDOWS = {
    "7": "7-Day",
    "30": "30-Day",
    "90": "90-Day"
  };
  const WINDOW_LABELS = {
    "7": "7-Day (This Week)",
    "30": "30-Day (This Month)",
    "90": "90-Day (Quarterly)"
  };
  const buildTrainingSummary = days => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - parseInt(days));
    const period = log.filter(e => new Date(e.date) >= cutoff);
    if (!period.length) return "No training sessions logged in this period.";
    const z2Sessions = period.filter(e => e.isZ2);
    const z2Min = z2Sessions.reduce((a, e) => a + (Number(e.duration) || 0), 0);
    const z2Goal = Math.round(parseInt(days) / 7 * mfZ2Goal());
    const hiitSess = period.filter(e => e.type === "hiit");
    const hiitGoal = Math.round(parseInt(days) / 7);
    const strSess = period.filter(e => e.type === "strength" || e.type === "kb");
    const cardioSess = period.filter(e => e.type === "cardio" && !e.isZ2 && !mfIsSauna(e));
    const totalSess = period.length;
    let hiitQuality = "";
    if (hiitSess.length) {
      const lastHiit = hiitSess[hiitSess.length - 1];
      const peaks = (lastHiit.intervals || []).map(i => Number(i.peakHR)).filter(Boolean);
      const recovs = (lastHiit.intervals || []).map(i => Number(i.recovHR)).filter(Boolean);
      const avgPk = peaks.length ? Math.round(peaks.reduce((a, b) => a + b, 0) / peaks.length) : null;
      const avgRv = recovs.length ? Math.round(recovs.reduce((a, b) => a + b, 0) / recovs.length) : null;
      const tp = Number(lastHiit.targetPeakHR) || 155;
      const tr = Number(lastHiit.targetRecovHR) || 137;
      hiitQuality = avgPk ? `Last HIIT: avg peak ${avgPk}bpm (target ${tp}+), avg recovery ${avgRv || "?"}bpm (target ≤${tr}). ${peaks.every(p => p >= tp) ? "All intervals hit peak." : "Some intervals below peak."} ${avgRv && avgRv <= tr ? "Recovery on target." : "Recovery above target — may need more rest between intervals."}` : "";
    }
    return `${days}-day training: ${totalSess} total sessions. Zone 2 (${Z2_RANGE} bpm): ${z2Min} min (goal ${z2Goal} min, ${Math.round(z2Min / z2Goal * 100)}% of target). HIIT: ${hiitSess.length} session${hiitSess.length !== 1 ? "s" : ""} (goal ~${hiitGoal}/week). Strength/KB: ${strSess.length} session${strSess.length !== 1 ? "s" : ""}. ${hiitQuality}`;
  };
  const buildNutritionSummary = days => {
    if (!foodLog.length) return "No nutrition data logged in this period.";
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
    if (!dc) return "No nutrition data logged in this period.";
    const avg = k => Math.round(Object.values(byDay).reduce((a, d) => a + d[k], 0) / dc);
    const proteinHit = targets ? Object.values(byDay).filter(d => d.protein >= targets.protein * 0.9).length : 0;
    const fatHit = targets ? Object.values(byDay).filter(d => d.fat >= targets.fat * 0.85).length : 0;
    const carbsOk = targets ? Object.values(byDay).filter(d => d.netCarbs <= targets.netCarbs * 1.1).length : 0;
    return `${days}-day nutrition: ${dc} days logged. Avg daily — protein: ${avg("protein")}g (target ${targets?.protein || "?"}g, hit ${proteinHit}/${dc} days), fat: ${avg("fat")}g (target ${targets?.fat || "?"}g, hit ${fatHit}/${dc} days), net carbs: ${avg("netCarbs")}g (ceiling ${targets?.netCarbs || "?"}g, on target ${carbsOk}/${dc} days), avg calories: ${avg("calories")}kcal.`;
  };
  const runEval = async () => {
    setStep("loading");
    const trainSummary = buildTrainingSummary(window_);
    const nutriSummary = buildNutritionSummary(window_);
    const periodLabel = WINDOW_LABELS[window_];
    const isLong = parseInt(window_) >= 30;
    const sys = `You are MitoForge Coach conducting a full ${periodLabel} system evaluation covering both training and nutrition. You are specific, data-driven, warm, and actionable. Use ## section headers. Keep total under 550 words. Reference actual numbers. The unique value of this eval is connecting training and nutrition data together — find the relationships between them.${isLong ? " Look for trends across the longer window." : ""}`;
    const msg = `${periodLabel} Full MitoForge System Evaluation.
PROFILE: ${profile?.name || "User"}, ${profile?.gender || ""}, ${profile?.age || ""}, Goal: ${profile?.goal || "longevity"}, GLP-1: ${glp1 ? "Active — muscle preservation is top priority" : "Not active"}
MACRO TARGETS: Protein ${targets?.protein || "not set"}g ${glp1 ? "(floor)" : "(target)"} · Fat ${targets?.fat || "not set"}g · Net Carbs ≤${targets?.netCarbs || "not set"}g · Calories ${targets?.calories || "not set"} (result)
CHECK-IN: Weight ${checkin.weight || "not provided"} lbs · Energy ${checkin.energy}/10 · Sleep ${checkin.sleep}/10 · Stress ${checkin.stress}/10 · Notes: ${checkin.notes || "none"}
TRAINING THIS PERIOD:
${trainSummary}
NUTRITION THIS PERIOD:
${nutriSummary}
Please provide:
## Overall System Assessment
How training and nutrition are working together this ${WINDOWS[window_]}. Are they aligned? What does the combined picture show?
## Training Analysis
Zone 2 progress, HIIT quality, strength consistency. What's working and what needs attention.
## Nutrition Analysis
Macro adherence, consistency, key gaps.${glp1 ? " Flag protein floor compliance — critical for GLP-1 users." : ""}
## The Connection
This is the unique insight — how are training and nutrition specifically affecting each other? (e.g. low protein + high training volume = recovery risk; inconsistent Zone 2 + high carbs = missed fat adaptation opportunity)
## Priority Focus — Next ${window_ === "7" ? "Week" : window_ === "30" ? "Month" : "Quarter"}
2-3 specific, actionable priorities that address both training AND nutrition.
## One Personalized Insight
Something specific to their combined data that they may not have considered.`;
    try {
      const res = await mfAI({
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1200,
          system: sys,
          messages: [{
            role: "user",
            content: msg
          }]
        })
      });
      const data = await window.mfReadCoach(res);
      setCoachErr(null);
      setResult(data.content?.map(c => c.text || "").join("") || "Unable to generate. Please try again.");
      setStep("result");
    } catch (e) {
      setCoachErr(e && e.coach || mfExplainAIError(e));
      setStep("checkin");
    }
  };
  if (!showEval) return React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("button", {
    className: "btn",
    style: {
      background: "#7c3aed",
      color: "#fff"
    },
    onClick: () => setShowEval(true)
  }, React.createElement(IconEval, null), " Run Full System Eval"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginLeft: 12
    }
  }, "Training + nutrition combined assessment"));
  return React.createElement("div", {
    className: "eval-panel",
    style: {
      marginBottom: 16,
      borderColor: "#3a1a4a"
    }
  }, React.createElement("div", {
    className: "eval-head",
    style: {
      background: "#160d22",
      borderBottomColor: "#3a1a4a"
    }
  }, React.createElement(IconEval, null), " Full System Eval", React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      marginLeft: "auto",
      color: "var(--muted)"
    },
    onClick: () => {
      setShowEval(false);
      setStep("checkin");
      setResult("");
    }
  }, "✕")), step === "checkin" && React.createElement("div", {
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
  }, window_ === "7" && "Weekly snapshot — training + nutrition combined. Course correct now.", window_ === "30" && "Monthly view — consistency patterns across both training and nutrition.", window_ === "90" && "Quarterly — real metabolic adaptation, body composition shifts, full system effectiveness.", glp1 && React.createElement("span", {
    style: {
      color: "#f87171"
    }
  }, " GLP-1 protein floor compliance assessed alongside training load.")), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", null, "Current Weight (lbs)"), React.createElement("input", {
    type: "number",
    min: "80",
    max: "500",
    placeholder: "Recommended for tracking progress",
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
    placeholder: "Travel, illness, schedule changes, how things have been feeling...",
    value: checkin.notes,
    onChange: e => setCheckin(s => ({
      ...s,
      notes: e.target.value
    })),
    style: {
      minHeight: 70
    }
  })), React.createElement("div", {
    style: {
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)",
      marginBottom: 16,
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      lineHeight: 1.8
    }
  }, React.createElement("div", {
    style: {
      color: "var(--label)",
      fontWeight: 600,
      marginBottom: 4,
      textTransform: "uppercase",
      letterSpacing: 1,
      fontSize: 10
    }
  }, "Data being analyzed"), React.createElement("div", null, "Training: ", log.length, " total sessions logged"), React.createElement("div", null, "Nutrition: ", foodLog.length, " food entries logged"), !targets && React.createElement("div", {
    style: {
      color: "var(--yellow)",
      marginTop: 4
    }
  }, "⚠ No nutrition targets set — visit Nutrition tab to set up your goals for a complete eval.")), coachErr && React.createElement(MfCoachFail, { info: coachErr, onRetry: runEval }), React.createElement("button", {
    className: "btn",
    style: {
      background: "#7c3aed",
      color: "#fff",
      width: "100%",
      justifyContent: "center"
    },
    onClick: runEval
  }, React.createElement(IconEval, null), " Generate ", WINDOW_LABELS[window_], " System Eval")), step === "loading" && React.createElement("div", {
    style: {
      padding: "32px 20px",
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "#c084fc",
      animation: "pulse 1.5s infinite"
    }
  }, "Analyzing ", window_, "-day training + nutrition data...")), step === "result" && React.createElement("div", {
    style: {
      padding: "20px"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 12
    }
  }, WINDOW_LABELS[window_], " · ", profile?.name || "Your", " Full System Eval"), React.createElement("div", {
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
function computeReadiness(log, profileId, profile) {
  const today = todayStr();
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  let amCheckin = {},
    pmCheckin = {},
    legacyCheckin = {};
  try {
    const r = mfStore.getItem(CHECKIN_AM_KEY(profileId));
    if (r) {
      const p = JSON.parse(r);
      if (p.date === today) amCheckin = p;
    }
  } catch {}
  try {
    const r = mfStore.getItem(CHECKIN_PM_KEY(profileId));
    if (r) {
      const p = JSON.parse(r);
      if (p.date === today) pmCheckin = p;
    }
  } catch {}
  try {
    const r = mfStore.getItem(CHECKIN_KEY(profileId));
    if (r) {
      const p = JSON.parse(r);
      if (p.date === today) legacyCheckin = p;
    }
  } catch {}
  const hasAM = !!(amCheckin.sleep && amCheckin.soreness && amCheckin.readiness);
  const hasPM = !!(pmCheckin.energy && pmCheckin.sessionFeel && pmCheckin.recoveryConf);
  const hasLegacy = !!(legacyCheckin.energy && legacyCheckin.sleep && legacyCheckin.soreness);
  const hasWatchToday = !!(profileId && mfWatchDay(profileId, today));
  const hasCheckin = hasAM || hasPM || hasLegacy || hasWatchToday;
  const checkinLabel = hasAM && hasPM ? "Full picture" : hasAM ? "Pre-session data" : hasPM ? "Post-session data" : hasLegacy ? "check-in ✓" : hasWatchToday ? "watch data ✓" : "estimated";
  const foodLog = profileId ? loadLS(pk(profileId, "nutri_log"), []) : [];
  const nutriSet = profileId ? loadLS(pk(profileId, "nutri_settings"), {}) : {};
  const targets = nutriSet.goalWeight ? calcTargets(parseFloat(nutriSet.goalWeight), nutriSet.proteinMultiplier || 0.9, nutriSet.goalMode || "recomp", glp1, nutriSet) : null;
  const proteinTarget = targets?.protein || 0;
  const now = new Date();
  const last7days = Array.from({
    length: 7
  }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const last14days = Array.from({
    length: 14
  }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const sessionsLast5 = log.filter(e => last7days.slice(0, 5).includes(e.date)).length;
  const hiitThisWeek = log.filter(e => {
    const d = new Date(now);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const ws = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return e.date >= ws && e.date <= today && e.type === "hiit";
  }).length;
  const z2Last14 = log.filter(e => last14days.includes(e.date) && e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
  let daysSinceRest = 0;
  for (let i = 1; i <= 14; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!log.find(e => e.date === ds && !mfIsSauna(e))) {
      daysSinceRest = i;
      break;
    }
  }
  let proteinScore = 0;
  if (proteinTarget > 0) {
    const last3 = last7days.slice(0, 3);
    const avgProt = last3.reduce((a, d) => {
      const dayP = foodLog.filter(e => e.date === d).reduce((s, e) => s + (e.protein || 0), 0);
      return a + dayP;
    }, 0) / 3;
    const pct = avgProt / proteinTarget;
    proteinScore = pct >= 0.9 ? 7 : pct >= 0.7 ? 0 : glp1 ? -12 : -8;
  }
  let score = 75;
  const factors = [];
  if (hasAM) {
    if (amCheckin.sleep === "Great") {
      score += 12;
      factors.push({
        label: "Sleep: Great",
        delta: +12,
        color: "var(--green)"
      });
    }
    if (amCheckin.sleep === "Good") {
      score += 8;
      factors.push({
        label: "Sleep: Good",
        delta: +8,
        color: "var(--green)"
      });
    }
    if (amCheckin.sleep === "Fair") {
      score -= 8;
      factors.push({
        label: "Sleep: Fair",
        delta: -8,
        color: "var(--yellow)"
      });
    }
    if (amCheckin.sleep === "Poor") {
      score -= 18;
      factors.push({
        label: "Sleep: Poor",
        delta: -18,
        color: "#f87171"
      });
    }
    if (amCheckin.soreness === "None") {
      score += 5;
      factors.push({
        label: "No soreness",
        delta: +5,
        color: "var(--green)"
      });
    }
    if (amCheckin.soreness === "Mild") {
      score -= 3;
      factors.push({
        label: "Mild soreness",
        delta: -3,
        color: "var(--yellow)"
      });
    }
    if (amCheckin.soreness === "Notable") {
      score -= 10;
      factors.push({
        label: "Notable soreness",
        delta: -10,
        color: "#f87171"
      });
    }
    if (amCheckin.soreness === "Significant") {
      score -= 18;
      factors.push({
        label: "Significant soreness",
        delta: -18,
        color: "#f87171"
      });
    }
    if (amCheckin.readiness === "Strong") {
      score += 8;
      factors.push({
        label: "Feeling: Strong",
        delta: +8,
        color: "var(--green)"
      });
    }
    if (amCheckin.readiness === "Ready") {
      score += 4;
      factors.push({
        label: "Feeling: Ready",
        delta: +4,
        color: "var(--green)"
      });
    }
    if (amCheckin.readiness === "Low") {
      score -= 8;
      factors.push({
        label: "Feeling: Low",
        delta: -8,
        color: "var(--yellow)"
      });
    }
    if (amCheckin.readiness === "Not Ready") {
      score -= 15;
      factors.push({
        label: "Feeling: Not ready",
        delta: -15,
        color: "#f87171"
      });
    }
  }
  if (hasPM) {
    if (pmCheckin.energy === "High") {
      score += 5;
      factors.push({
        label: "Energy: High",
        delta: +5,
        color: "var(--green)"
      });
    }
    if (pmCheckin.energy === "Low") {
      score -= 8;
      factors.push({
        label: "Energy: Low",
        delta: -8,
        color: "#f87171"
      });
    }
    if (pmCheckin.sessionFeel === "Best Session" || pmCheckin.sessionFeel === "Strong") {
      score += 5;
      factors.push({
        label: `Session: ${pmCheckin.sessionFeel}`,
        delta: +5,
        color: "var(--green)"
      });
    }
    if (pmCheckin.sessionFeel === "Struggled") {
      score -= 8;
      factors.push({
        label: "Session: Struggled",
        delta: -8,
        color: "#f87171"
      });
    }
    if (pmCheckin.recoveryConf === "High") {
      score += 5;
      factors.push({
        label: "Recovery conf: High",
        delta: +5,
        color: "var(--green)"
      });
    }
    if (pmCheckin.recoveryConf === "Low") {
      score -= 8;
      factors.push({
        label: "Recovery conf: Low",
        delta: -8,
        color: "#f87171"
      });
    }
  }
  if (!hasAM && !hasPM && hasLegacy) {
    if (legacyCheckin.sleep === "Good") {
      score += 10;
      factors.push({
        label: "Sleep: Good",
        delta: +10,
        color: "var(--green)"
      });
    }
    if (legacyCheckin.sleep === "Poor") {
      score -= 15;
      factors.push({
        label: "Sleep: Poor",
        delta: -15,
        color: "#f87171"
      });
    }
    if (legacyCheckin.energy === "High") {
      score += 8;
      factors.push({
        label: "Energy: High",
        delta: +8,
        color: "var(--green)"
      });
    }
    if (legacyCheckin.energy === "Low") {
      score -= 15;
      factors.push({
        label: "Energy: Low",
        delta: -15,
        color: "#f87171"
      });
    }
    if (legacyCheckin.soreness === "None") {
      score += 5;
      factors.push({
        label: "No soreness",
        delta: +5,
        color: "var(--green)"
      });
    }
    if (legacyCheckin.soreness === "Notable") {
      score -= 10;
      factors.push({
        label: "Notable soreness",
        delta: -10,
        color: "#f87171"
      });
    }
  }
  const wToday = mfWatchDay(profileId, today);
  if (wToday) {
    if (wToday.hrv > 0 && wToday.hrvLow > 0 && wToday.hrvHigh > 0) {
      if (wToday.hrv < wToday.hrvLow) {
        const gap = wToday.hrvLow - wToday.hrv,
          dl = -Math.min(14, Math.round(gap * 1.4));
        score += dl;
        factors.push({
          label: `HRV ${wToday.hrv} ms, ${gap} below range ${wToday.hrvLow}–${wToday.hrvHigh} (watch)`,
          delta: dl,
          color: gap >= 5 ? "#f87171" : "var(--yellow)"
        });
      } else if (wToday.hrv > wToday.hrvHigh) {
        score += 6;
        factors.push({
          label: `HRV ${wToday.hrv} ms, above range ${wToday.hrvLow}–${wToday.hrvHigh} (watch)`,
          delta: +6,
          color: "var(--green)"
        });
      }
    }
    if (wToday.restHR > 0) {
      const wAll = loadLS(WATCH_DAILY_KEY(profileId), {}) || {};
      const prior = Object.keys(wAll).filter(d => d < today).sort().slice(-7).map(d => Number(wAll[d].restHR)).filter(v => v > 0);
      if (prior.length >= 3) {
        const lo = Math.min(...prior);
        if (wToday.restHR >= lo + 5) {
          score -= 6;
          factors.push({
            label: `Resting HR ${wToday.restHR}, ${wToday.restHR - lo} above the prior 7-day low of ${lo} (watch)`,
            delta: -6,
            color: "#f87171"
          });
        } else if (wToday.restHR >= lo + 3) {
          score -= 3;
          factors.push({
            label: `Resting HR ${wToday.restHR}, ${wToday.restHR - lo} above the prior 7-day low of ${lo} (watch)`,
            delta: -3,
            color: "var(--yellow)"
          });
        }
      }
    }
    if (!hasAM && wToday.sleepScore > 0) {
      const s = wToday.sleepScore;
      const dl = s >= 85 ? 8 : s >= 75 ? 4 : s >= 60 ? 0 : s >= 45 ? -8 : -14;
      if (dl !== 0) {
        score += dl;
        factors.push({
          label: `Sleep score ${s} (watch)`,
          delta: dl,
          color: dl > 0 ? "var(--green)" : dl < -8 ? "#f87171" : "var(--yellow)"
        });
      }
    }
  }
  if (sessionsLast5 >= 5) {
    score -= 12;
    factors.push({
      label: "High load: 5 sessions / 5 days",
      delta: -12,
      color: "#f87171"
    });
  } else if (sessionsLast5 >= 4) {
    score -= 5;
    factors.push({
      label: "Moderate load: 4 sessions / 5 days",
      delta: -5,
      color: "var(--yellow)"
    });
  }
  if (daysSinceRest === 0) {
    score -= 8;
    factors.push({
      label: "No recent rest day",
      delta: -8,
      color: "#f87171"
    });
  } else if (daysSinceRest === 1) {
    score += 5;
    factors.push({
      label: "Recent rest day",
      delta: +5,
      color: "var(--green)"
    });
  }
  if (hiitThisWeek >= 2) {
    score -= 5;
    factors.push({
      label: "2+ HIIT sessions this week",
      delta: -5,
      color: "var(--yellow)"
    });
  }
  if (z2Last14 >= 160) {
    score += 8;
    factors.push({
      label: "Strong Z2 base (14 days)",
      delta: +8,
      color: "var(--green)"
    });
  } else if (z2Last14 < 80 && z2Last14 > 0) {
    score -= 5;
    factors.push({
      label: "Low Z2 volume (14 days)",
      delta: -5,
      color: "var(--yellow)"
    });
  }
  if (proteinScore !== 0) {
    const label = proteinScore > 0 ? "Protein on target" : "Protein below target";
    const color = proteinScore > 0 ? "var(--green)" : glp1 ? "#f87171" : "var(--yellow)";
    score += proteinScore;
    factors.push({
      label,
      delta: proteinScore,
      color
    });
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const zone = score >= 80 ? {
    label: "Ready",
    color: "var(--green)",
    bg: "#0f1d12",
    desc: "Training quality should be high. Push hard today."
  } : score >= 60 ? {
    label: "Build",
    color: "var(--teal)",
    bg: "#0f1d1d",
    desc: "Good to train. Manage intensity, don't chase PRs."
  } : score >= 40 ? {
    label: "Moderate",
    color: "var(--yellow)",
    bg: "#1a1400",
    desc: "Train, but reduce volume. Technique over load."
  } : {
    label: "Recover",
    color: "#f87171",
    bg: "#1a0a0a",
    desc: "Active recovery only. Sleep, protein, mobility."
  };
  if (!hasCheckin && !(log || []).length) {
    return {
      score: 0,
      zone: {
        label: "No data yet",
        color: "var(--muted)",
        bg: "var(--surface)",
        desc: "Do the morning check-in or log a session to get a readiness score.",
        noData: true
      },
      factors,
      hasCheckin,
      checkinLabel: "no data yet",
      daysSinceRest
    };
  }
  return {
    score,
    zone,
    factors,
    hasCheckin,
    checkinLabel,
    daysSinceRest
  };
}
