function TrainingLoadChart({
  log
}) {
  const [tooltip, setTooltip] = useState(null);
  const weeks = Array.from({
    length: 12
  }, (_, i) => {
    const offset = -(11 - i);
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
    const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const e2 = new Date(d);
    e2.setDate(d.getDate() + 6);
    const end = `${e2.getFullYear()}-${String(e2.getMonth() + 1).padStart(2, "0")}-${String(e2.getDate()).padStart(2, "0")}`;
    const weekLog = log.filter(e => e.date >= start && e.date <= end);
    const z2 = weekLog.filter(e => e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
    const hiit = weekLog.filter(e => e.type === "hiit").length;
    const str = weekLog.filter(e => e.type === "strength" || e.type === "kb").length;
    const label = new Date(start + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric"
    });
    const isCurrent = offset === 0;
    return {
      start,
      end,
      z2,
      hiit,
      str,
      label,
      isCurrent,
      total: weekLog.length
    };
  });
  const Z2_TARGET = mfZ2Goal();
  const HIIT_SCALE = 25;
  const STR_SCALE = 20;
  const MAX_HEIGHT = 160;
  const MAX_VAL = 280;
  const toH = v => Math.round(Math.min(MAX_HEIGHT, v / MAX_VAL * MAX_HEIGHT));
  const targetY = MAX_HEIGHT - toH(Z2_TARGET);
  const recent4 = weeks.slice(8);
  const prior4 = weeks.slice(4, 8);
  const avgZ2recent = recent4.reduce((a, w) => a + w.z2, 0) / 4;
  const avgZ2prior = prior4.reduce((a, w) => a + w.z2, 0) / 4;
  const avgStrRecent = recent4.reduce((a, w) => a + w.str, 0) / 4;
  const avgStrPrior = prior4.reduce((a, w) => a + w.str, 0) / 4;
  const avgHiitRecent = recent4.reduce((a, w) => a + w.hiit, 0) / 4;
  const avgHiitPrior = prior4.reduce((a, w) => a + w.hiit, 0) / 4;
  const trendChip = (label, recent, prior, unit = "") => {
    if (prior === 0 && recent === 0) return null;
    const pct = prior > 0 ? Math.round((recent - prior) / prior * 100) : 100;
    const up = recent >= prior;
    const neutral = Math.abs(pct) <= 10;
    const color = neutral ? "var(--muted)" : up ? "var(--green)" : "#f87171";
    const arrow = neutral ? "→" : up ? "↑" : "↓";
    return {
      label,
      text: `${arrow} ${label}${neutral ? "" : up ? ` +${pct}%` : `${pct}%`}`,
      color,
      up,
      neutral
    };
  };
  const trends = [trendChip("Zone 2", avgZ2recent, avgZ2prior), trendChip("HIIT", avgHiitRecent, avgHiitPrior), trendChip("Strength", avgStrRecent, avgStrPrior)].filter(Boolean);
  const currentWeekZ2 = weeks[11].z2;
  const z2OnTrack = currentWeekZ2 >= Z2_TARGET * 0.7;
  const BAR_W = 18;
  const GAP = 8;
  const PADDING = {
    left: 32,
    right: 12,
    top: 16,
    bottom: 28
  };
  const totalW = weeks.length * (BAR_W + GAP) - GAP;
  const svgW = totalW + PADDING.left + PADDING.right;
  const svgH = MAX_HEIGHT + PADDING.top + PADDING.bottom;
  return React.createElement("div", {
    className: "load-chart-wrap"
  }, React.createElement("div", {
    className: "load-chart-title"
  }, "12-Week Training Load"), React.createElement("div", {
    className: "load-chart-sub"
  }, "Zone 2 minutes · HIIT sessions · Strength/KB sessions — current week right"), React.createElement("div", {
    className: "load-chart-svg-wrap"
  }, React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${svgW} ${svgH}`,
    style: {
      display: "block",
      minWidth: svgW * 0.7
    }
  }, [0, 100, 200, 300].map(v => {
    const y = PADDING.top + MAX_HEIGHT - toH(v);
    return React.createElement("g", {
      key: v
    }, React.createElement("line", {
      x1: PADDING.left - 4,
      y1: y,
      x2: svgW - PADDING.right,
      y2: y,
      stroke: v === 0 ? "var(--border)" : "#2a2e36",
      strokeWidth: v === 0 ? 1 : .5,
      strokeDasharray: v === 0 ? "" : "2,3"
    }), React.createElement("text", {
      x: PADDING.left - 6,
      y: y + 3,
      textAnchor: "end",
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 7,
        fill: "var(--muted)"
      }
    }, v));
  }), React.createElement("line", {
    x1: PADDING.left,
    y1: PADDING.top + targetY,
    x2: svgW - PADDING.right,
    y2: PADDING.top + targetY,
    stroke: "var(--blue)",
    strokeWidth: 1,
    strokeDasharray: "4,3",
    opacity: 0.7
  }), React.createElement("text", {
    x: svgW - PADDING.right + 2,
    y: PADDING.top + targetY + 3,
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 7,
      fill: "var(--blue)"
    },
    textAnchor: "start"
  }, Z2_TARGET), weeks.map((w, i) => {
    const x = PADDING.left + i * (BAR_W + GAP);
    const z2H = toH(w.z2);
    const hiitH = toH(w.hiit * HIIT_SCALE);
    const strH = toH(w.str * STR_SCALE);
    const baseY = PADDING.top + MAX_HEIGHT;
    return React.createElement("g", {
      key: i,
      onMouseEnter: () => setTooltip({
        i,
        w
      }),
      onMouseLeave: () => setTooltip(null),
      onClick: () => setTooltip(t => t?.i === i ? null : {
        i,
        w
      }),
      style: {
        cursor: "pointer"
      }
    }, strH > 0 && React.createElement("rect", {
      x: x,
      y: baseY - strH,
      width: BAR_W,
      height: strH,
      fill: "var(--accent)",
      opacity: w.isCurrent ? 1 : .7,
      rx: 2
    }), hiitH > 0 && React.createElement("rect", {
      x: x,
      y: baseY - strH - hiitH,
      width: BAR_W,
      height: hiitH,
      fill: "var(--yellow)",
      opacity: w.isCurrent ? 1 : .7,
      rx: 2
    }), z2H > 0 && React.createElement("rect", {
      x: x,
      y: baseY - strH - hiitH - z2H,
      width: BAR_W,
      height: z2H,
      fill: "var(--blue)",
      opacity: w.isCurrent ? 1 : .65,
      rx: 2
    }), w.isCurrent && React.createElement("rect", {
      x: x - 1,
      y: PADDING.top,
      width: BAR_W + 2,
      height: MAX_HEIGHT,
      fill: "none",
      stroke: "var(--accent)",
      strokeWidth: 1.5,
      rx: 2,
      opacity: 0.4
    }), React.createElement("text", {
      x: x + BAR_W / 2,
      y: svgH - 6,
      textAnchor: "middle",
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: w.isCurrent ? 8 : 6.5,
        fill: w.isCurrent ? "var(--accent)" : "var(--muted)",
        fontWeight: w.isCurrent ? "bold" : "normal"
      }
    }, w.isCurrent ? "NOW" : w.label.split(" ")[1]), tooltip?.i === i && React.createElement("g", null, React.createElement("rect", {
      x: Math.min(x - 10, svgW - 100),
      y: PADDING.top + 2,
      width: 96,
      height: 56,
      fill: "var(--card)",
      stroke: "var(--border)",
      rx: 4,
      strokeWidth: 1
    }), React.createElement("text", {
      x: Math.min(x - 10, svgW - 100) + 8,
      y: PADDING.top + 14,
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        fill: "var(--label)",
        fontWeight: "bold"
      }
    }, w.label), React.createElement("text", {
      x: Math.min(x - 10, svgW - 100) + 8,
      y: PADDING.top + 26,
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        fill: "var(--blue)"
      }
    }, "Z2: ", w.z2, " min"), React.createElement("text", {
      x: Math.min(x - 10, svgW - 100) + 8,
      y: PADDING.top + 37,
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        fill: "var(--yellow)"
      }
    }, "HIIT: ", w.hiit, " session", w.hiit !== 1 ? "s" : ""), React.createElement("text", {
      x: Math.min(x - 10, svgW - 100) + 8,
      y: PADDING.top + 48,
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        fill: "var(--accent)"
      }
    }, "Str/KB: ", w.str, " session", w.str !== 1 ? "s" : "")));
  }))), React.createElement("div", {
    className: "load-legend"
  }, React.createElement("div", {
    className: "load-legend-item"
  }, React.createElement("div", {
    className: "load-legend-dot",
    style: {
      background: "var(--blue)"
    }
  }), " Zone 2 (min)"), React.createElement("div", {
    className: "load-legend-item"
  }, React.createElement("div", {
    className: "load-legend-dot",
    style: {
      background: "var(--yellow)"
    }
  }), " HIIT (sessions)"), React.createElement("div", {
    className: "load-legend-item"
  }, React.createElement("div", {
    className: "load-legend-dot",
    style: {
      background: "var(--accent)"
    }
  }), " Strength / KB"), React.createElement("div", {
    className: "load-legend-item",
    style: {
      marginLeft: "auto"
    }
  }, React.createElement("div", {
    style: {
      width: 14,
      height: 2,
      background: "var(--blue)",
      opacity: .7,
      borderTop: "1px dashed var(--blue)"
    }
  }), Z2_TARGET, " min target")), prior4.some(w => w.total > 0) && React.createElement("div", {
    className: "load-trend-row"
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      alignSelf: "center",
      marginRight: 4
    }
  }, "vs prior 4 weeks:"), trends.map((t, i) => React.createElement("div", {
    key: i,
    className: "load-trend-chip",
    style: {
      color: t.color,
      borderColor: t.neutral ? "var(--border)" : t.color,
      background: t.neutral ? "transparent" : t.up ? "#0f1d12" : "#1a0a0a"
    }
  }, t.text)), !z2OnTrack && currentWeekZ2 > 0 && React.createElement("div", {
    className: "load-trend-chip",
    style: {
      color: "var(--yellow)",
      borderColor: "var(--yellow)",
      background: "#1a1400"
    }
  }, "⚠ Z2 below target this week")));
}
function Z2CapNote({
  avgHR,
  peakHR,
  isZ2,
  hrSet,
  profile
}) {
  if (!isZ2 || !avgHR) return null;
  const t = calcHRTargets(profile?.age || 50);
  const cap = Number(hrSet?.z2High) || t.z2High,
    low = Number(hrSet?.z2Low) || t.z2Low;
  const a = Number(avgHR),
    over = a > cap,
    under = a < low;
  const c = over ? "var(--accent)" : under ? "var(--yellow)" : "var(--green)";
  return React.createElement("div", {
    style: {
      padding: "7px 12px",
      marginBottom: 10,
      background: "var(--surface)",
      borderRadius: 4,
      border: `1px solid ${c}`,
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: c
    }
  }, over ? `Average ${a} bpm is ${a - cap} over your Zone 2 cap of ${cap}.` : under ? `Average ${a} bpm is below your Zone 2 range (${low}–${cap}).` : `Average ${a} bpm is inside your Zone 2 range (${low}–${cap}).`, peakHR && Number(peakHR) > cap ? React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, " Peak ", peakHR, " went ", Number(peakHR) - cap, " over the cap.") : null);
}
function mfVertPerHour(e) {
  const v = Number(e.verticalFt) || 0,
    d = Number(e.duration) || 0;
  return v && d ? Math.round(v / d * 60) : null;
}
function mfAvgGrade(e) {
  const g = Number(e && e.grade);
  if (g > 0) return {
    pct: g,
    est: false
  };
  const v = Number(e && e.verticalFt) || 0,
    d = Number(e && e.distance) || 0;
  if (!(v > 0 && d > 0)) return null;
  const ft = d * ((e.distanceUnit || "mi") === "km" ? 3280.84 : 5280);
  const p = v / ft * 100;
  return p > 0 && p <= 40 ? {
    pct: Math.round(p * 10) / 10,
    est: true
  } : null;
}
const MF_BUILD_LABEL = "Build 48 · Dec 3";
function mfCardioSummary(e) {
  const a = [`${e.duration} min`];
  if (e.distance) a.push(`${e.distance} ${e.distanceUnit || "mi"}`);
  a.push(`avg ${e.avgHR || "—"} bpm`);
  const out = [a.join(" · ")],
    b = [];
  if (Number(e.verticalFt) > 0) b.push(`${Number(e.verticalFt).toLocaleString()} ft climbed`);
  const g = mfAvgGrade(e);
  if (g) b.push(`${g.est ? "avg grade about " : "grade "}${g.pct}%${g.est ? " (estimated)" : ""}`);
  if (e.speed) b.push(`${e.speed} mph`);
  if (b.length) out.push(b.join(" · "));
  return out;
}
function WeeklyReview({
  log,
  profile,
  profileId,
  ws,
  we,
  weekLabel,
  weekOffset,
  setWeekOffset
}) {
  const [open, setOpen] = useState(() => loadLS(pk(profileId, "review_open"), {
    body: true,
    strength: true,
    engine: true,
    recovery: true
  }));
  const tog = k => {
    const n = {
      ...open,
      [k]: open[k] === false
    };
    setOpen(n);
    saveLS(pk(profileId, "review_open"), n);
  };
  const inWk = d => d >= ws && d <= we;
  const shift = (s, days) => {
    const d = new Date(s + "T12:00:00");
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const pws = shift(ws, -7),
    pwe = shift(we, -7);
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id || 0) - (b.id || 0);
  const all = [...(log || [])].filter(e => e && e.date).sort(byDate);
  const week = all.filter(e => inWk(e.date));
  const short = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
  const hrSet = loadHRSet(profileId),
    tg = calcHRTargets(profile?.age || 50);
  const cap = Number(hrSet.z2High) || tg.z2High;
  const weights = mfWeights(profileId);
  const wNow = weights.filter(x => inWk(x.date)),
    wPrev = weights.filter(x => x.date >= pws && x.date <= pwe);
  const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x.w, 0) / a.length * 10) / 10 : null;
  const body = loadLS(pk(profileId, "body_entries"), []).filter(e => e && e.date).sort(byDate);
  const waistNow = body.filter(e => e.waist && inWk(e.date)).slice(-1)[0],
    waistBefore = body.filter(e => e.waist && e.date < ws).slice(-1)[0];
  const bps = body.filter(e => inWk(e.date) && e.bpSys && e.bpDia);
  const isLift = e => (e.type === "strength" || e.type === "kb") && Array.isArray(e.circuitItems);
  const setsOf = it => Array.isArray(it.sets) ? it.sets.filter(s => s && typeof s === "object" && (s.reps || s.weight)) : [];
  const top = sets => sets.reduce((b, s) => {
    const w = Number(s.weight) || 0,
      r = Number(s.reps) || 0;
    return !b || w > b.w || w === b.w && r > b.r ? {
      w,
      r
    } : b;
  }, null);
  const setTxt = s => `${s.weight || "BW"}×${s.reps || "?"}${s.rir !== undefined && s.rir !== "" ? ` (${s.rir} left)` : ""}`;
  const liftRows = [];
  week.filter(isLift).forEach(sess => sess.circuitItems.forEach(it => {
    const sets = setsOf(it);
    if (!sets.length) return;
    let prev = null;
    for (let i = all.length - 1; i >= 0; i--) {
      const p = all[i];
      if (!isLift(p) || byDate(p, sess) >= 0) continue;
      const pit = p.circuitItems.find(x => x.exercise === it.exercise);
      if (pit && setsOf(pit).length) {
        prev = {
          date: p.date,
          sets: setsOf(pit)
        };
        break;
      }
    }
    const a = top(sets),
      b = prev ? top(prev.sets) : null;
    const mark = !b ? {
      t: "first time logged",
      c: "var(--muted)"
    } : a.w > b.w ? {
      t: `▲ load +${Math.round((a.w - b.w) * 10) / 10} lb`,
      c: "var(--green)"
    } : a.w === b.w && a.r > b.r ? {
      t: `▲ reps +${a.r - b.r}`,
      c: "var(--green)"
    } : a.w === b.w && a.r === b.r ? {
      t: "= same top set",
      c: "var(--label)"
    } : a.w === b.w ? {
      t: `▼ ${b.r - a.r} fewer reps, same load`,
      c: "var(--muted)"
    } : {
      t: "▼ lighter top set",
      c: "var(--muted)"
    };
    const zero = sets.some(s => s.rir !== undefined && s.rir !== "" && Number(s.rir) < 1);
    liftRows.push({
      key: sess.id + "-" + it.exercise,
      date: sess.date,
      name: it.exercise,
      sets,
      prev,
      mark,
      zero,
      hybrid: sess.layout === "hybrid"
    });
  }));
  const armChecks = week.filter(e => e.layout === "hybrid" && e.armCheck != null);
  const z2 = week.filter(e => e.type === "cardio" && e.isZ2);
  const z2Min = z2.reduce((s, e) => s + (Number(e.duration) || 0), 0);
  const overCap = z2.filter(e => Number(e.avgHR) > cap);
  const incline = all.filter(e => e.type === "cardio" && /incline|treadmill/i.test(e.exercise || "") && mfVertPerHour(e) && Number(e.avgHR));
  const hiits = week.filter(e => e.type === "hiit");
  const prevHiit = h => {
    for (let i = all.length - 1; i >= 0; i--) {
      const p = all[i];
      if (p.type === "hiit" && byDate(p, h) < 0 && (p.machine || p.exercise) === (h.machine || h.exercise)) return p;
    }
    return null;
  };
  const checks = mfRecoveryRecords(profileId).filter(r => r && r.date && inWk(r.date)).sort(byDate);
  const ins = InsulinWeek({
    profileId,
    profile,
    ws,
    we
  });
  const head = (k, label, color, sub) => React.createElement("div", {
    onClick: () => tog(k),
    role: "button",
    tabIndex: 0,
    onKeyDown: e => {
      if (e.key === "Enter" || e.key === " ") tog(k);
    },
    style: {
      display: "flex",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 8,
      cursor: "pointer",
      marginBottom: open[k] !== false ? 12 : 0
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 16,
      fontWeight: 900,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color
    }
  }, label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      textAlign: "right"
    }
  }, sub, " ", open[k] !== false ? "▲" : "▼"));
  const row = {
    padding: "8px 0",
    borderTop: "1px solid var(--border)"
  };
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)",
    lineHeight: 1.6
  };
  const none = t => React.createElement("div", {
    style: {
      ...mono,
      color: "var(--muted)"
    }
  }, t);
  return React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: "8px 14px"
    }
  }, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setWeekOffset(w => w - 1)
  }, "← Prev"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--label)",
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontWeight: 600,
      color: weekOffset === 0 ? "var(--teal)" : "var(--text)"
    }
  }, "Weekly Review · ", weekLabel), React.createElement("div", {
    style: {
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, fmtDate(ws), " – ", fmtDate(we), " · ", week.length, " session", week.length === 1 ? "" : "s"), weekOffset === 0 && week.length === 0 && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      marginTop: 6
    },
    onClick: () => setWeekOffset(-1)
  }, "Nothing logged yet this week. Show last week")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setWeekOffset(w => Math.min(0, w + 1)),
    style: {
      opacity: weekOffset === 0 ? .3 : 1
    },
    disabled: weekOffset === 0
  }, "Next →")), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 10
    }
  }, head("body", "Body", "var(--green)", wNow.length ? `${wNow.length} weigh-in${wNow.length === 1 ? "" : "s"}` : "no weigh-ins"), open.body !== false && React.createElement("div", null, wNow.length ? React.createElement("div", {
    style: mono
  }, React.createElement("span", {
    style: {
      color: "var(--text)",
      fontSize: 14,
      fontWeight: 700
    }
  }, avg(wNow), " lb"), " average of this week's weigh-ins (", wNow.map(x => x.w).join(", "), ")", wPrev.length ? React.createElement("span", null, " · week before ", avg(wPrev), " lb from ", wPrev.length, avg(wNow) !== avg(wPrev) ? React.createElement("span", {
    style: {
      color: avg(wNow) < avg(wPrev) ? "var(--green)" : "var(--yellow)"
    }
  }, " (", avg(wNow) < avg(wPrev) ? "" : "+", Math.round((avg(wNow) - avg(wPrev)) * 10) / 10, ")") : null) : " · no weigh-ins the week before") : none(weights.length ? `No weigh-in this week. Last on record: ${weights[weights.length - 1].w} lb on ${fmtDate(weights[weights.length - 1].date)}. Add weight in the morning check-in.` : "No weight on record yet. Add it in the morning check-in."), React.createElement("div", {
    style: {
      ...mono,
      marginTop: 6
    }
  }, "Waist: ", waistNow ? `${waistNow.waist} in on ${short(waistNow.date)}${waistBefore ? ` · before that ${waistBefore.waist} in (${fmtDate(waistBefore.date)})` : ""}` : waistBefore ? `not measured this week · last ${waistBefore.waist} in (${fmtDate(waistBefore.date)})` : "not measured yet"), React.createElement("div", {
    style: {
      ...mono,
      marginTop: 6
    }
  }, "Blood pressure: ", bps.length ? bps.map(e => `${e.bpSys}/${e.bpDia} (${short(e.date)})`).join(" · ") : "no readings this week"))), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 10
    }
  }, head("insulin", "Insulin control", "var(--teal)", ins.sub), open.insulin !== false && ins.body), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 10
    }
  }, head("strength", "Strength", "var(--accent2)", `${liftRows.length} lift${liftRows.length === 1 ? "" : "s"} logged`), open.strength !== false && React.createElement("div", null, !liftRows.length && none("No strength, KB or hybrid session logged this week."), liftRows.map(r => React.createElement("div", {
    key: r.key,
    style: row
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
      minWidth: 0
    }
  }, r.name, " ", React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      fontWeight: 400,
      color: "var(--muted)"
    }
  }, short(r.date), r.hybrid ? " · hybrid" : "")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: r.mark.c,
      flexShrink: 0
    }
  }, r.mark.t)), React.createElement("div", {
    style: mono
  }, r.sets.map(setTxt).join(", ")), r.prev && React.createElement("div", {
    style: {
      ...mono,
      color: "var(--muted)"
    }
  }, "Last time (", fmtDate(r.prev.date), "): ", r.prev.sets.map(setTxt).join(", ")), r.zero && React.createElement("div", {
    style: {
      ...mono,
      color: "var(--accent)"
    }
  }, "A set went to 0 in reserve. Hold this load next time."))), armChecks.length > 0 && React.createElement("div", {
    style: {
      ...mono,
      ...row
    }
  }, "Arm right after hybrid: ", armChecks.map(e => `${e.armCheck}/10 (${short(e.date)})`).join(" · ")))), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 10
    }
  }, head("engine", "Engine", "var(--blue)", `Zone 2 ${z2Min} min${overCap.length ? ` · ${overCap.length} over cap` : ""}`), open.engine !== false && React.createElement("div", null, !z2.length && !hiits.length && none("No Zone 2 or HIIT session logged this week."), z2.map(e => {
    const a = Number(e.avgHR) || null,
      over = a && a > cap,
      vph = mfVertPerHour(e);
    const like = vph && a ? incline.filter(p => byDate(p, e) < 0 && Math.abs(Number(p.avgHR) - a) <= 3).slice(-3).reverse() : [];
    return React.createElement("div", {
      key: e.id,
      style: row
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
        minWidth: 0
      }
    }, e.exercise, " ", React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        fontWeight: 400,
        color: "var(--muted)"
      }
    }, short(e.date), " · ", e.duration, " min")), a && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: over ? "var(--accent)" : "var(--green)",
        flexShrink: 0
      }
    }, over ? `avg ${a}: ${a - cap} over cap ${cap}` : `avg ${a}: within cap ${cap}`)), e.watch && React.createElement("div", {
      style: {
        ...mono,
        color: "var(--teal)"
      }
    }, "⌚ ", mfWatchLine(e)), vph && React.createElement("div", {
      style: mono
    }, React.createElement("span", {
      style: {
        color: "var(--text)",
        fontWeight: 700
      }
    }, Number(e.verticalFt).toLocaleString(), " ft climbed · ", vph.toLocaleString(), " ft/h"), e.speed ? ` · ${e.speed} mph` : "", (() => {
      const g = mfAvgGrade(e);
      return g ? ` · ${g.est ? "avg grade about " : ""}${g.pct}%${g.est ? " (estimated)" : ""}` : "";
    })(), e.peakHR ? ` · peak ${e.peakHR}` : ""), vph && a && (like.length ? React.createElement("div", {
      style: {
        ...mono,
        color: "var(--muted)"
      }
    }, "Earlier sessions at ", a - 3, "–", a + 3, " bpm: ", like.map(p => `${mfVertPerHour(p).toLocaleString()} ft/h (${fmtDate(p.date)}, ${p.avgHR} bpm)`).join(" · ")) : React.createElement("div", {
      style: {
        ...mono,
        color: "var(--muted)"
      }
    }, "No earlier incline session within 3 bpm of ", a, " to compare with.")));
  }), hiits.map(h => {
    const ivs = (h.intervals || []).filter(i => i.peakHR || i.recovHR),
      p = prevHiit(h);
    const rec = ivs.filter(i => i.recovSec !== undefined && i.recovSec !== "").map(i => i.recovSec);
    const prec = p ? (p.intervals || []).filter(i => i.recovSec !== undefined && i.recovSec !== "").map(i => i.recovSec) : [];
    return React.createElement("div", {
      key: h.id,
      style: row
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700
      }
    }, "HIIT · ", h.machine || h.exercise, " ", React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        fontWeight: 400,
        color: "var(--muted)"
      }
    }, short(h.date), " · ", ivs.length, " boosts · ", h.workSec, "s hold")), React.createElement("div", {
      style: mono
    }, "Peaks: ", ivs.map(i => i.peakHR || "?").join(", "), " bpm", h.distance ? ` · ${h.distance} ${h.distUnit || "miles"}` : ""), React.createElement("div", {
      style: mono
    }, rec.length ? `Recovery to ${h.targetRecovHR || "target"}: ${rec.map(x => x + "s").join(", ")}` : "Recovery times not recorded (use the boost timer to capture them)."), p && React.createElement("div", {
      style: {
        ...mono,
        color: "var(--muted)"
      }
    }, "Last time (", fmtDate(p.date), "): peaks ", (p.intervals || []).map(i => i.peakHR || "?").join(", "), p.distance ? ` · ${p.distance} ${p.distUnit || "miles"}` : "", prec.length ? ` · recovery ${prec.map(x => x + "s").join(", ")}` : ""));
  }))), React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 10
    }
  }, head("recovery", "Recovery", "var(--teal)", `${checks.length} check-in${checks.length === 1 ? "" : "s"}`), open.recovery !== false && React.createElement("div", null, mfDeloadSet(profileId).weeks.includes(ws) && React.createElement("div", {
    style: {
      ...mono,
      color: "var(--teal)",
      paddingBottom: 8
    }
  }, "Marked as a deload week. Its sessions are left out of \"last time\" and progression."), weekOffset === 0 && React.createElement(DeloadCard, {
    profileId: profileId,
    log: log,
    compact: true
  }), !checks.length && none("No morning check-in saved this week. Sleep, resting HR, HRV and soreness by area come from it."), checks.map(r => {
    const ar = Object.entries(r.areas || {}).filter(([, v]) => v !== "" && v != null);
    return React.createElement("div", {
      key: r.date,
      style: row
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700
      }
    }, short(r.date), " ", React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        fontWeight: 400,
        color: "var(--muted)"
      }
    }, "feeling ", r.readiness || "?")), React.createElement("div", {
      style: mono
    }, r.watch ? React.createElement("span", {
      style: {
        color: "var(--teal)"
      }
    }, "⌚ ") : null, "Sleep ", r.watch && r.watch.sleepMin ? `${mfHrsTxt(r.watch.sleepMin)}${r.watch.sleepScore ? `, score ${r.watch.sleepScore}` : ""}${r.sleep ? ` (felt ${r.sleep.toLowerCase()})` : ""}` : `${r.sleep || "?"}${r.sleepHrs ? ` (${r.sleepHrs} h)` : ""}`, r.restHR ? ` · resting HR ${r.restHR}` : "", r.hrv ? ` · HRV ${r.hrv}` : ""), React.createElement("div", {
      style: mono
    }, "Soreness ", r.soreness || "?", ar.length ? ": " : "", ar.map(([k, v], i) => React.createElement("span", {
      key: k,
      style: {
        color: Number(v) >= 5 ? "var(--accent)" : "var(--label)"
      }
    }, i ? ", " : "", k, " ", v, "/10"))));
  }))));
}
