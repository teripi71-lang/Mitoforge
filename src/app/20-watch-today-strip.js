function WatchTodayStrip({
  profileId
}) {
  const wd = profileId ? loadLS(WATCH_DAILY_KEY(profileId), {}) || {} : {};
  const days = Object.keys(wd).sort();
  if (!days.length) return null;
  const d = days[days.length - 1],
    w = wd[d] || {};
  const isToday = d === todayStr();
  const prior = days.filter(x => x < d).slice(-7).map(x => wd[x]);
  const rng = k => {
    const v = prior.map(p => Number(p[k])).filter(x => x > 0);
    return v.length >= 3 ? `${Math.min(...v)}–${Math.max(...v)}` : null;
  };
  const hasRange = w.hrv > 0 && w.hrvLow > 0 && w.hrvHigh > 0;
  const hrvState = !hasRange ? null : w.hrv < w.hrvLow ? {
    t: `below your range ${w.hrvLow}–${w.hrvHigh}`,
    c: "#f87171"
  } : w.hrv > w.hrvHigh ? {
    t: `above your range ${w.hrvLow}–${w.hrvHigh}`,
    c: "var(--green)"
  } : {
    t: `in your range ${w.hrvLow}–${w.hrvHigh}`,
    c: "var(--green)"
  };
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    color: "var(--muted)",
    marginTop: 3
  };
  const big = {
    fontFamily: "var(--font-head)",
    fontSize: 24,
    fontWeight: 700,
    color: "var(--text)",
    lineHeight: 1.1
  };
  const tile = {
    flex: "1 1 30%",
    minWidth: 96,
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "10px 12px"
  };
  const lab = {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "var(--muted)",
    marginBottom: 4
  };
  return React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 8,
      padding: "12px 14px",
      marginBottom: 14
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline",
      marginBottom: 10,
      flexWrap: "wrap",
      gap: 6
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0,
      fontSize: 15,
      color: "var(--teal)"
    }
  }, isToday ? "Today" : "Latest watch day"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, fmtDate(d), " · from your watch")), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, w.hrv > 0 && React.createElement("div", {
    style: tile
  }, React.createElement("div", {
    style: lab
  }, "HRV"), React.createElement("div", {
    style: big
  }, w.hrv, React.createElement("span", {
    style: {
      fontSize: 12,
      color: "var(--muted)"
    }
  }, " ms")), hrvState && React.createElement("div", {
    style: {
      ...mono,
      color: hrvState.c,
      fontWeight: 600
    }
  }, hrvState.t), rng("hrv") && React.createElement("div", {
    style: mono
  }, "prior 7 days ", rng("hrv"))), w.restHR > 0 && React.createElement("div", {
    style: tile
  }, React.createElement("div", {
    style: lab
  }, "Resting HR"), React.createElement("div", {
    style: big
  }, w.restHR, React.createElement("span", {
    style: {
      fontSize: 12,
      color: "var(--muted)"
    }
  }, " bpm")), rng("restHR") && React.createElement("div", {
    style: mono
  }, "prior 7 days ", rng("restHR"))), w.sleepMin > 0 && React.createElement("div", {
    style: tile
  }, React.createElement("div", {
    style: lab
  }, "Sleep"), React.createElement("div", {
    style: big
  }, mfHrsTxt(w.sleepMin)), React.createElement("div", {
    style: mono
  }, w.sleepScore ? `score ${w.sleepScore}` : "", w.deepPct != null ? ` · deep ${w.deepPct}%` : "", w.awakeMin != null ? ` · awake ${w.awakeMin} min` : ""), rng("sleepMin") && React.createElement("div", {
    style: mono
  }, "prior 7 days ", mfHrsTxt(Number(rng("sleepMin").split("–")[0])), " – ", mfHrsTxt(Number(rng("sleepMin").split("–")[1]))))));
}
function ReadinessScore({
  log,
  profileId,
  profile,
  onNavigate
}) {
  const [showFactors, setShowFactors] = useState(false);
  const {
    score,
    zone,
    factors,
    hasCheckin,
    checkinLabel,
    daysSinceRest
  } = computeReadiness(log, profileId, profile);
  const R = 54,
    CX = 70,
    CY = 70;
  const arcLen = 2 * Math.PI * R * 0.75;
  const offset = arcLen - score / 100 * arcLen;
  const startAngle = 135 * (Math.PI / 180);
  const endAngle = startAngle + 2.7 * Math.PI * (score / 100);
  const dotX = CX + R * Math.cos(startAngle + score / 100 * 2.7 * Math.PI);
  const dotY = CY + R * Math.sin(startAngle + score / 100 * 2.7 * Math.PI);
  return React.createElement("div", {
    style: {
      background: zone.bg,
      border: `2px solid ${zone.color}`,
      borderRadius: 10,
      padding: "18px 18px 16px",
      marginBottom: 20
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 0
    }
  }, React.createElement("div", {
    style: {
      flexShrink: 0,
      width: 140,
      height: 140,
      position: "relative"
    }
  }, React.createElement("svg", {
    width: 140,
    height: 140,
    viewBox: "0 0 140 140"
  }, React.createElement("circle", {
    cx: CX,
    cy: CY,
    r: R,
    fill: "none",
    stroke: "var(--border)",
    strokeWidth: 10,
    strokeDasharray: `${arcLen} ${2 * Math.PI * R}`,
    strokeLinecap: "round",
    transform: `rotate(135 ${CX} ${CY})`
  }), React.createElement("circle", {
    cx: CX,
    cy: CY,
    r: R,
    fill: "none",
    stroke: zone.color,
    strokeWidth: 10,
    strokeDasharray: `${arcLen} ${2 * Math.PI * R}`,
    strokeDashoffset: offset,
    strokeLinecap: "round",
    transform: `rotate(135 ${CX} ${CY})`,
    style: {
      transition: "stroke-dashoffset .8s ease,stroke .3s"
    }
  }), React.createElement("text", {
    x: CX,
    y: CY - 6,
    textAnchor: "middle",
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 30,
      fontWeight: 900,
      fill: zone.color
    }
  }, zone.noData ? "—" : score), React.createElement("text", {
    x: CX,
    y: CY + 12,
    textAnchor: "middle",
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      fill: zone.color,
      letterSpacing: 2
    }
  }, zone.label.toUpperCase()), React.createElement("text", {
    x: CX,
    y: CY + 26,
    textAnchor: "middle",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 8,
      fill: "var(--muted)"
    }
  }, checkinLabel))), React.createElement("div", {
    style: {
      flex: 1,
      paddingLeft: 4
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: zone.color,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      marginBottom: 6
    }
  }, "Recovery & Readiness"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.7,
      marginBottom: 12
    }
  }, zone.desc), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, !hasCheckin && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: "5px 10px",
      background: "var(--surface)",
      borderRadius: 4,
      borderLeft: "2px solid var(--border)"
    }
  }, "Complete today's check-in for a more accurate score"), daysSinceRest === 0 && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "#f87171",
      padding: "5px 10px",
      background: "#1a0a0a",
      borderRadius: 4,
      borderLeft: "2px solid #f87171"
    }
  }, "⚠ No rest day logged recently"), factors.filter(f => f.delta > 0).slice(0, 1).map((f, i) => React.createElement("div", {
    key: i,
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: f.color,
      padding: "5px 10px",
      background: "var(--surface)",
      borderRadius: 4,
      borderLeft: `2px solid ${f.color}`
    }
  }, "✓ ", f.label))))), React.createElement("div", {
    style: {
      marginTop: 14,
      paddingTop: 12,
      borderTop: "1px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }
  }, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: 0
    },
    onClick: () => setShowFactors(s => !s)
  }, showFactors ? "▲ Hide factors" : "▼ Show score breakdown", " (", factors.length, " factors)"), !hasCheckin && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: zone.color,
      color: "#111318",
      fontSize: 11,
      padding: "4px 12px"
    },
    onClick: () => onNavigate("today")
  }, "Log Check-In →")), showFactors && React.createElement("div", {
    style: {
      marginTop: 10,
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, factors.map((f, i) => React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "6px 10px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: f.color
    }
  }, f.label), React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      color: f.color
    }
  }, f.delta > 0 ? `+${f.delta}` : f.delta))), React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      padding: "6px 10px",
      borderTop: "1px solid var(--border)",
      marginTop: 2
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "Base score"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "75")))));
}
function computeConsistency(log, profileId, profile) {
  const now = new Date();
  const today = todayStr();
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const daysAgo = n => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const weekOf = dateStr => {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const schedule = loadSchedule(profileId) || DEFAULT_SCHEDULE;
  let scheduledDays = 0,
    loggedDays = 0;
  const adherenceWeeks = [];
  for (let w = 7; w >= 0; w--) {
    let wSched = 0,
      wLogged = 0;
    for (let d = 0; d < 7; d++) {
      const dayOffset = w * 7 + d;
      const ds = daysAgo(dayOffset);
      if (ds > today) continue;
      const dow = new Date(ds + "T12:00:00").getDay();
      const sched = schedule[dow] || DEFAULT_SCHEDULE[dow];
      if (sched.type === "rest") continue;
      wSched++;
      if (log.find(e => e.date === ds && !mfIsSauna(e))) wLogged++;
    }
    scheduledDays += wSched;
    loggedDays += wLogged;
    if (wSched > 0) adherenceWeeks.push({
      sched: wSched,
      logged: wLogged,
      pct: Math.round(wLogged / wSched * 100)
    });
  }
  const adherencePct = scheduledDays > 0 ? Math.round(loggedDays / scheduledDays * 100) : 0;
  let z2Streak = 0;
  for (let w = 0; w < 52; w++) {
    const d = new Date(now);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - w * 7);
    const ws = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const we_d = new Date(d);
    we_d.setDate(d.getDate() + 6);
    const we = `${we_d.getFullYear()}-${String(we_d.getMonth() + 1).padStart(2, "0")}-${String(we_d.getDate()).padStart(2, "0")}`;
    const wZ2 = log.filter(e => e.date >= ws && e.date <= we && e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
    if (w === 0) {
      if (wZ2 >= 160) z2Streak++;
      continue;
    }
    if (wZ2 >= 160) z2Streak++;else break;
  }
  const foodLog = profileId ? loadLS(pk(profileId, "nutri_log"), []) : [];
  const nutriSet = profileId ? loadLS(pk(profileId, "nutri_settings"), {}) : {};
  const targets = nutriSet.goalWeight ? calcTargets(parseFloat(nutriSet.goalWeight), nutriSet.proteinMultiplier || 0.9, nutriSet.goalMode || "recomp", glp1, nutriSet) : null;
  const proteinTgt = targets?.protein || 0;
  let proteinHitDays = 0,
    proteinTrackedDays = 0;
  for (let i = 0; i < 30; i++) {
    const ds = daysAgo(i);
    const dayEntries = foodLog.filter(e => e.date === ds);
    if (!dayEntries.length) continue;
    proteinTrackedDays++;
    const dayP = dayEntries.reduce((a, e) => a + (e.protein || 0), 0);
    if (proteinTgt > 0 && dayP >= proteinTgt * 0.9) proteinHitDays++;
  }
  const proteinConsistencyPct = proteinTrackedDays > 0 ? Math.round(proteinHitDays / proteinTrackedDays * 100) : null;
  let activeStreak = 0,
    bestStreak = 0,
    currentRun = 0;
  for (let i = 0; i < 365; i++) {
    const ds = daysAgo(i);
    if (ds > today) continue;
    const dow = new Date(ds + "T12:00:00").getDay();
    const sched = schedule[dow] || DEFAULT_SCHEDULE[dow];
    const isRestDay = sched.type === "rest";
    const logged = log.find(e => e.date === ds && !mfIsSauna(e));
    if (isRestDay) {
      continue;
    }
    if (logged) {
      currentRun++;
      if (i === 0 || currentRun > activeStreak) activeStreak = currentRun;
    } else {
      if (currentRun > bestStreak) bestStreak = currentRun;
      currentRun = 0;
      if (i > 0) break;
    }
  }
  if (currentRun > bestStreak) bestStreak = currentRun;
  return {
    adherencePct,
    adherenceWeeks: adherenceWeeks.reverse(),
    loggedDays,
    scheduledDays,
    z2Streak,
    proteinConsistencyPct,
    proteinTrackedDays,
    activeStreak,
    bestStreak
  };
}
function ConsistencyEngine({
  log,
  profileId,
  profile
}) {
  const [expanded, setExpanded] = useState(false);
  const {
    adherencePct,
    adherenceWeeks,
    loggedDays,
    scheduledDays,
    z2Streak,
    proteinConsistencyPct,
    proteinTrackedDays,
    activeStreak,
    bestStreak
  } = computeConsistency(log, profileId, profile);
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const adhColor = adherencePct >= 85 ? "var(--green)" : adherencePct >= 70 ? "var(--yellow)" : "#f87171";
  const protColor = proteinConsistencyPct === null ? "var(--muted)" : proteinConsistencyPct >= 80 ? "var(--green)" : proteinConsistencyPct >= 60 ? "var(--yellow)" : "#f87171";
  const SparkBar = ({
    pct,
    label,
    isLast
  }) => React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 3,
      flex: 1
    }
  }, React.createElement("div", {
    style: {
      width: "100%",
      height: 48,
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "center"
    }
  }, React.createElement("div", {
    style: {
      width: "80%",
      borderRadius: "2px 2px 0 0",
      background: pct >= 85 ? "var(--green)" : pct >= 70 ? "var(--yellow)" : "#f87171",
      height: `${Math.max(4, pct)}%`,
      transition: "height .4s",
      opacity: isLast ? 1 : .75
    }
  })), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 7,
      color: isLast ? "var(--accent)" : "var(--muted)",
      textAlign: "center"
    }
  }, label));
  const MetricCard = ({
    label,
    value,
    sub,
    color,
    icon,
    detail
  }) => React.createElement("div", {
    style: {
      background: "var(--card)",
      border: `1px solid ${color}22`,
      borderRadius: 8,
      padding: "14px 16px",
      position: "relative",
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      position: "absolute",
      top: 8,
      right: 12,
      fontSize: 22,
      opacity: .15
    }
  }, icon), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color,
      lineHeight: 1,
      marginBottom: 2
    }
  }, value), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      lineHeight: 1.5
    }
  }, sub), detail && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color,
      marginTop: 6,
      padding: "3px 8px",
      background: `${color}15`,
      borderRadius: 3,
      display: "inline-block"
    }
  }, detail));
  return React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 10,
      padding: "18px 18px 14px",
      marginBottom: 20
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 15,
      fontWeight: 700,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: "var(--text)"
    }
  }, "Consistency"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, "8-week adherence · streaks · habit compounding")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 36,
      fontWeight: 900,
      color: adhColor,
      lineHeight: 1
    }
  }, adherencePct, React.createElement("span", {
    style: {
      fontSize: 18,
      fontWeight: 400,
      color: "var(--muted)"
    }
  }, "%"))), adherenceWeeks.length > 0 && React.createElement("div", {
    style: {
      marginBottom: 16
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
  }, "Weekly Adherence — Last 8 Weeks"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 3,
      alignItems: "flex-end",
      height: 60,
      padding: "0 0 4px"
    }
  }, adherenceWeeks.map((w, i) => React.createElement(SparkBar, {
    key: i,
    pct: w.pct,
    label: `${w.pct}%`,
    isLast: i === adherenceWeeks.length - 1
  }))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 4
    }
  }, loggedDays, " of ", scheduledDays, " scheduled sessions logged")), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 10,
      marginBottom: 14
    }
  }, React.createElement(MetricCard, {
    label: "Zone 2 Streak",
    value: `${z2Streak}W`,
    sub: z2Streak > 0 ? "consecutive weeks ≥160 min" : "hit 160+ min/week to start streak",
    color: z2Streak >= 4 ? "var(--green)" : z2Streak >= 2 ? "var(--teal)" : "var(--muted)",
    icon: "🫀",
    detail: z2Streak >= 8 ? "Elite aerobic base" : z2Streak >= 4 ? "Building strong base" : z2Streak >= 2 ? "Streak growing" : null
  }), React.createElement(MetricCard, {
    label: "Active Streak",
    value: `${activeStreak}D`,
    sub: `${bestStreak}D best · rest days don't break it`,
    color: activeStreak >= 5 ? "var(--green)" : activeStreak >= 3 ? "var(--accent)" : "var(--muted)",
    icon: "🔥",
    detail: activeStreak >= activeStreak && bestStreak > 0 && activeStreak === bestStreak ? "Personal best!" : null
  }), React.createElement(MetricCard, {
    label: glp1 ? "Protein Floor Hits" : "Protein Target Hits",
    value: proteinConsistencyPct !== null ? `${proteinConsistencyPct}%` : "—",
    sub: proteinTrackedDays > 0 ? `${proteinTrackedDays} logged days in 30` : "Log food to track",
    color: protColor,
    icon: "🥩",
    detail: glp1 && proteinConsistencyPct !== null && proteinConsistencyPct < 70 ? "GLP-1: muscle at risk" : null
  }), React.createElement(MetricCard, {
    label: "Sessions Logged",
    value: loggedDays,
    sub: "scheduled training days in 8 weeks",
    color: "var(--accent2)",
    icon: "📋",
    detail: loggedDays >= 40 ? "Exceptional" : loggedDays >= 32 ? "Strong" : loggedDays >= 24 ? "Building" : null
  })), adherenceWeeks.length >= 4 && (() => {
    const recent2 = adherenceWeeks.slice(-2).reduce((a, w) => a + w.pct, 0) / 2;
    const prior2 = adherenceWeeks.slice(-4, -2).reduce((a, w) => a + w.pct, 0) / 2;
    const trend = recent2 - prior2;
    const msg = trend > 10 ? "Adherence is accelerating — last 2 weeks above your prior average." : trend < -10 ? "Adherence dipped recently — what changed? Protect your routine." : recent2 >= 85 ? "Highly consistent. This is what compounding looks like." : recent2 >= 70 ? "Solid consistency. Close the remaining gaps for maximum adaptation." : "Adherence has room to grow. Consistency beats intensity every time.";
    return React.createElement("div", {
      style: {
        padding: "10px 12px",
        background: "var(--surface)",
        borderRadius: 6,
        borderLeft: `3px solid ${adhColor}`
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 13,
        color: "var(--label)",
        lineHeight: 1.7
      }
    }, msg));
  })());
}
const MESO_KEY = id => `mf_meso_${id}`;
const MESO_HISTORY_KEY = id => `mf_meso_history_${id}`;
const defaultMeso = profileId => {
  const now = new Date();
  return {
    id: Date.now().toString(),
    profileId,
    startDate: todayStr(),
    currentPhaseIdx: 0,
    currentWeek: 1,
    cycleCount: 0,
    targetZ2PerWeek: mfZ2Goal(),
    targetHIITPerWeek: 1,
    notes: "",
    phaseWeights: {}
  };
};
function loadMeso(profileId) {
  try {
    const raw = mfStore.getItem(MESO_KEY(profileId));
    return raw ? JSON.parse(raw) : defaultMeso(profileId);
  } catch {
    return defaultMeso(profileId);
  }
}
function saveMeso(profileId, meso) {
  try {
    mfStore.setItem(MESO_KEY(profileId), JSON.stringify(meso));
  } catch {}
}
function loadMesoHistory(profileId) {
  try {
    const raw = mfStore.getItem(MESO_HISTORY_KEY(profileId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveMesoHistory(profileId, history) {
  try {
    mfStore.setItem(MESO_HISTORY_KEY(profileId), JSON.stringify(history));
  } catch {}
}
function computeMesoProgress(meso, log) {
  if (!meso) return null;
  const phase = LFT_PHASES[meso.currentPhaseIdx];
  const cycleLog = log.filter(e => (e.type === "strength" || e.type === "kb") && e.date >= meso.startDate);
  const strSessions = cycleLog.filter(e => e.type === "strength").length;
  const now = new Date();
  const d = new Date(now);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const ws = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const we_d = new Date(d);
  we_d.setDate(d.getDate() + 6);
  const we = `${we_d.getFullYear()}-${String(we_d.getMonth() + 1).padStart(2, "0")}-${String(we_d.getDate()).padStart(2, "0")}`;
  const z2ThisWeek = log.filter(e => e.date >= ws && e.date <= we && e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
  const hiitThisWeek = log.filter(e => e.date >= ws && e.date <= we && e.type === "hiit").length;
  const daysSinceStart = Math.round((new Date() - new Date(meso.startDate + "T12:00:00")) / (1000 * 60 * 60 * 24));
  const weeksIn = Math.floor(daysSinceStart / 7) + 1;
  const cycleEndDate = new Date(meso.startDate + "T12:00:00");
  cycleEndDate.setDate(cycleEndDate.getDate() + 21);
  const daysRemaining = Math.max(0, Math.round((cycleEndDate - new Date()) / (1000 * 60 * 60 * 24)));
  return {
    phase,
    strSessions,
    z2ThisWeek,
    hiitThisWeek,
    daysSinceStart,
    weeksIn: Math.min(weeksIn, 3),
    daysRemaining,
    cycleEndDate: cycleEndDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric"
    }),
    onTrack: z2ThisWeek >= meso.targetZ2PerWeek * 0.7 && hiitThisWeek >= meso.targetHIITPerWeek
  };
}
function MesocyclePlanner({
  profileId,
  profile,
  log,
  onLoadTemplate
}) {
  const [meso, setMeso] = useState(() => loadMeso(profileId));
  const [history, setHistory] = useState(() => loadMesoHistory(profileId));
  const [showSetup, setShowSetup] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmAdv, setConfirmAdv] = useState(false);
  const [editWeights, setEditWeights] = useState(false);
  const [localWeights, setLocalWeights] = useState(meso.phaseWeights || {});
  const progress = computeMesoProgress(meso, log);
  const phase = LFT_PHASES[meso.currentPhaseIdx];
  const nextPhaseIdx = (meso.currentPhaseIdx + 1) % 3;
  const nextPhase = LFT_PHASES[nextPhaseIdx];
  const isLastPhase = meso.currentPhaseIdx === 2;
  const advanceCycle = () => {
    const completed = {
      ...meso,
      completedDate: todayStr(),
      strSessions: progress?.strSessions || 0,
      z2Avg: progress?.z2ThisWeek || 0
    };
    const newHistory = [completed, ...history].slice(0, 12);
    saveMesoHistory(profileId, newHistory);
    setHistory(newHistory);
    const newMeso = {
      ...meso,
      currentPhaseIdx: nextPhaseIdx,
      currentWeek: 1,
      cycleCount: isLastPhase ? meso.cycleCount + 1 : meso.cycleCount,
      startDate: todayStr(),
      notes: ""
    };
    saveMeso(profileId, newMeso);
    setMeso(newMeso);
    setConfirmAdv(false);
  };
  const saveWeights = () => {
    const updated = {
      ...meso,
      phaseWeights: {
        ...meso.phaseWeights,
        ...localWeights
      }
    };
    saveMeso(profileId, updated);
    setMeso(updated);
    setEditWeights(false);
  };
  const loadPhaseTemplate = () => {
    const tpl = {
      id: Date.now(),
      name: `${phase.name} — Cycle ${meso.cycleCount}`,
      exercises: phase.exercises,
      recWeights: meso.phaseWeights[phase.id] || {}
    };
    const existing = loadLS(STORAGE_KEY_STR_TEMPLATES, []);
    saveLS(STORAGE_KEY_STR_TEMPLATES, [...existing.filter(x => x.name !== tpl.name), tpl]);
    if (onLoadTemplate) onLoadTemplate(tpl);
  };
  const phaseColor = meso.currentPhaseIdx === 0 ? "var(--accent)" : meso.currentPhaseIdx === 1 ? "var(--teal)" : "var(--purple)";
  return React.createElement("div", {
    style: {
      background: "var(--card)",
      border: `2px solid ${phaseColor}`,
      borderRadius: 10,
      padding: "18px 18px 16px",
      marginBottom: 20
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: 16,
      gap: 12,
      flexWrap: "wrap"
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: phaseColor,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      marginBottom: 4
    }
  }, "Mesocycle ", meso.cycleCount, " · ", phase.weekLabel), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 24,
      fontWeight: 900,
      letterSpacing: 2,
      textTransform: "uppercase",
      color: "var(--text)",
      lineHeight: 1
    }
  }, phase.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginTop: 4
    }
  }, "Started ", fmtDate(meso.startDate), " · ", progress?.daysRemaining || 0, " days remaining in cycle")), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center",
      flexShrink: 0
    }
  }, LFT_PHASES.map((p, i) => React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 3
    }
  }, React.createElement("div", {
    style: {
      width: 32,
      height: 32,
      borderRadius: 4,
      background: i === meso.currentPhaseIdx ? phaseColor : i < meso.currentPhaseIdx ? "var(--surface)" : "var(--surface)",
      border: `2px solid ${i === meso.currentPhaseIdx ? phaseColor : i < meso.currentPhaseIdx ? "var(--green)" : "var(--border)"}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "var(--font-head)",
      fontSize: 12,
      fontWeight: 900,
      color: i === meso.currentPhaseIdx ? "#111318" : i < meso.currentPhaseIdx ? "var(--green)" : "var(--muted)"
    }
  }, i < meso.currentPhaseIdx ? "✓" : i + 1), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 7,
      color: i === meso.currentPhaseIdx ? phaseColor : "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: .5,
      maxWidth: 32,
      textAlign: "center",
      lineHeight: 1.2
    }
  }, p.id === "hinge_pull" ? "H/P" : p.id === "push_quad" ? "P/Q" : "FBP"))))), React.createElement("div", {
    style: {
      background: "var(--surface)",
      borderRadius: 6,
      padding: "12px 14px",
      marginBottom: 14,
      borderLeft: `3px solid ${phaseColor}`
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: phaseColor,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, "Phase Focus"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.7,
      marginBottom: 6
    }
  }, phase.focus), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, "Rep range: ", React.createElement("span", {
    style: {
      color: "var(--text)"
    }
  }, phase.repRange), " · Intent: ", React.createElement("span", {
    style: {
      color: "var(--label)"
    }
  }, phase.intent))), progress && React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1fr",
      gap: 8,
      marginBottom: 14
    }
  }, [{
    label: "Str Sessions",
    value: progress.strSessions,
    target: "4",
    color: "var(--accent)",
    ok: progress.strSessions >= 4
  }, {
    label: "Z2 This Week",
    value: `${progress.z2ThisWeek}m`,
    target: `${mfZ2Goal()}m`,
    color: "var(--blue)",
    ok: progress.z2ThisWeek >= 140
  }, {
    label: "HIIT",
    value: progress.hiitThisWeek,
    target: "1",
    color: "var(--yellow)",
    ok: progress.hiitThisWeek >= 1
  }].map(({
    label,
    value,
    target,
    color,
    ok
  }) => React.createElement("div", {
    key: label,
    style: {
      background: ok ? "#0f1d12" : "var(--card)",
      border: `1px solid ${ok ? "var(--green)" : "var(--border)"}`,
      borderRadius: 6,
      padding: "10px 12px",
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 8,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 4
    }
  }, label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 22,
      fontWeight: 900,
      color: ok ? "var(--green)" : color,
      lineHeight: 1
    }
  }, value), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)"
    }
  }, "target: ", target)))), React.createElement("div", {
    style: {
      marginBottom: 14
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
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1
    }
  }, "Phase Exercises"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: 0
    },
    onClick: () => setEditWeights(s => !s)
  }, editWeights ? "Done editing" : "Set target weights")), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, phase.exercises.map((ex, i) => {
    const w = meso.phaseWeights?.[phase.id]?.[ex];
    return React.createElement("div", {
      key: i,
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "7px 12px",
        background: "var(--surface)",
        borderRadius: 4,
        gap: 8
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)",
        flex: 1
      }
    }, ex), editWeights ? React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "lbs",
      value: localWeights[phase.id]?.[ex] || "",
      onChange: e => setLocalWeights(lw => ({
        ...lw,
        [phase.id]: {
          ...(lw[phase.id] || {}),
          [ex]: e.target.value
        }
      })),
      style: {
        width: 64,
        padding: "3px 8px",
        fontSize: 11,
        textAlign: "right"
      }
    }) : w ? React.createElement("span", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color: phaseColor
      }
    }, w, " lbs") : React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--border)"
      }
    }, "—"));
  })), editWeights && React.createElement("button", {
    className: "btn btn-sm btn-teal",
    style: {
      marginTop: 8,
      width: "100%",
      justifyContent: "center"
    },
    onClick: saveWeights
  }, React.createElement(IconCheck, null), " Save Target Weights")), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 12
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: phaseColor,
      color: "#111318",
      flex: 1,
      justifyContent: "center"
    },
    onClick: loadPhaseTemplate
  }, "Load Phase Template →"), !confirmAdv ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      flex: 1,
      justifyContent: "center"
    },
    onClick: () => setConfirmAdv(true)
  }, "Advance to ", nextPhase.name, " →") : React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      gap: 6
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      flex: 1,
      background: "var(--green)",
      color: "#111318",
      justifyContent: "center",
      fontSize: 11
    },
    onClick: advanceCycle
  }, React.createElement(IconCheck, null), " Confirm"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setConfirmAdv(false)
  }, "Cancel"))), React.createElement("div", {
    style: {
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 6,
      marginBottom: 12,
      borderLeft: "3px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 4
    }
  }, "Up Next — ", nextPhase.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 12,
      color: "var(--muted)",
      lineHeight: 1.6
    }
  }, nextPhase.focus), React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 4,
      marginTop: 8
    }
  }, nextPhase.exercises.map((ex, i) => React.createElement("span", {
    key: i,
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      background: "var(--card)",
      borderRadius: 3,
      padding: "2px 7px",
      border: "1px solid var(--border)"
    }
  }, ex)))), history.length > 0 && React.createElement("div", null, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: 0
    },
    onClick: () => setShowHistory(s => !s)
  }, showHistory ? "▲ Hide" : "▼ Show", " cycle history (", history.length, ")"), showHistory && React.createElement("div", {
    style: {
      marginTop: 8,
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, history.map((h, i) => React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      justifyContent: "space-between",
      padding: "8px 12px",
      background: "var(--surface)",
      borderRadius: 4,
      flexWrap: "wrap",
      gap: 6
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      color: "var(--label)"
    }
  }, LFT_PHASES[h.currentPhaseIdx]?.name || `Phase ${h.currentPhaseIdx + 1}`), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "Cycle ", h.cycleCount, " · Started ", fmtDate(h.startDate))), React.createElement("div", {
    style: {
      textAlign: "right"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--green)"
    }
  }, "✓ ", h.strSessions, " sessions"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, fmtDate(h.completedDate))))))));
}
