function DashboardTab({
  log,
  profile,
  profileId,
  onOpenCoach
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [openCard, setOpenCard] = useState(null);
  const [openLift, setOpenLift] = useState(null);
  const [liftSort, setLiftSort] = useState("desc");
  const [cardioSort, setCardioSort] = useState("desc");
  const [showOnTrack, setShowOnTrack] = useState(false);
  const [applyConfirmed, setApplyConfirmed] = useState(false);
  const DASH_SECTIONS_KEY = profileId ? `mf_dash_sections_${profileId}` : "mf_dash_sections";
  const loadSections = () => {
    try {
      const d = mfStore.getItem(DASH_SECTIONS_KEY);
      return d ? JSON.parse(d) : {};
    } catch {
      return {};
    }
  };
  const saveSections = obj => {
    try {
      mfStore.setItem(DASH_SECTIONS_KEY, JSON.stringify(obj));
    } catch {}
  };
  const initSection = (key, def = true) => {
    const s = loadSections();
    return s[key] !== undefined ? s[key] : def;
  };
  const [showHIIT, setShowHIIT] = useState(() => initSection("hiit"));
  const [showLoadCoach, setShowLoadCoach] = useState(() => initSection("loadCoach"));
  const [showStrength, setShowStrength] = useState(() => initSection("strength"));
  const [showCardio, setShowCardio] = useState(() => initSection("cardio"));
  const [showCoach, setShowCoach] = useState(() => initSection("coach"));
  const [showChart, setShowChart] = useState(() => initSection("chart"));
  const [showReadiness, setShowReadiness] = useState(() => initSection("readiness"));
  const [showConsistency, setShowConsistency] = useState(() => initSection("consistency"));
  const [showMeso, setShowMeso] = useState(() => initSection("meso"));
  const [showThisWeek, setShowThisWeek] = useState(() => initSection("thisweek"));
  const [showTrends, setShowTrends] = useState(() => initSection("trends", false));
  const toggleSection = (key, setter) => setter(s => {
    const next = !s;
    const sections = loadSections();
    saveSections({
      ...sections,
      [key]: next
    });
    return next;
  });
  const collapseAll = () => {
    const all = {
      hiit: false,
      loadCoach: false,
      strength: false,
      cardio: false,
      coach: false,
      chart: false,
      readiness: false,
      consistency: false,
      meso: false,
      thisweek: false,
      trends: false
    };
    saveSections(all);
    setShowHIIT(false);
    setShowLoadCoach(false);
    setShowStrength(false);
    setShowCardio(false);
    setShowCoach(false);
    setShowChart(false);
    setShowReadiness(false);
    setShowConsistency(false);
    setShowMeso(false);
    setShowThisWeek(false);
    setShowTrends(false);
  };
  const expandAll = () => {
    const all = {
      hiit: true,
      loadCoach: true,
      strength: true,
      cardio: true,
      coach: true,
      chart: true,
      readiness: true,
      consistency: true,
      meso: true,
      thisweek: true,
      trends: true
    };
    saveSections(all);
    setShowHIIT(true);
    setShowLoadCoach(true);
    setShowStrength(true);
    setShowCardio(true);
    setShowCoach(true);
    setShowChart(true);
    setShowReadiness(true);
    setShowConsistency(true);
    setShowMeso(true);
    setShowThisWeek(true);
    setShowTrends(true);
  };
  const anyOpen = showHIIT || showLoadCoach || showStrength || showCardio || showCoach || showChart || showReadiness || showConsistency || showMeso || showThisWeek || showTrends;
  const SectionToggle = ({
    label,
    open,
    onToggle,
    color = "var(--text)",
    borderColor = "var(--accent)"
  }) => React.createElement("div", {
    onClick: onToggle,
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      cursor: "pointer",
      marginBottom: open ? 12 : 16,
      padding: "6px 0",
      borderBottom: `2px solid ${open ? borderColor : "var(--border)"}`,
      transition: "border-color .2s"
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      fontSize: 16,
      marginBottom: 0,
      color,
      borderLeft: "none",
      paddingLeft: 0
    }
  }, label), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, open ? "▲ collapse" : "▼ expand"));
  const toggleCard = key => setOpenCard(c => c === key ? null : key);
  const toggleLift = ex => setOpenLift(l => l === ex ? null : ex);
  const getWeekBounds = offset => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
    const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const e2 = new Date(d);
    e2.setDate(d.getDate() + 6);
    const end = `${e2.getFullYear()}-${String(e2.getMonth() + 1).padStart(2, "0")}-${String(e2.getDate()).padStart(2, "0")}`;
    const label = offset === 0 ? "This Week" : offset === -1 ? "Last Week" : `Week of ${new Date(start + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric"
    })}`;
    return {
      start,
      end,
      label
    };
  };
  const {
    start: ws,
    end: we,
    label: weekLabel
  } = getWeekBounds(weekOffset);
  const thisWeek = log.filter(e => e.date >= ws && e.date <= we);
  const z2MinWeek = thisWeek.filter(e => e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
  const hiitWeek = thisWeek.filter(e => e.type === "hiit").length;
  const sessionsWeek = thisWeek.length;
  const z2Pct = Math.min(100, Math.round(z2MinWeek / mfZ2Goal() * 100));
  const strengthKB = [...log.filter(e => e.type === "strength" || e.type === "kb")].sort((a, b) => new Date(b.date) - new Date(a.date));
  const lastWeights = {},
    lastDates = {};
  strengthKB.forEach(entry => {
    if (entry.circuitItems) {
      entry.circuitItems.forEach(item => {
        if (!lastWeights[item.exercise]) {
          const w = Array.isArray(item.sets) && item.sets.length ? Math.max(...item.sets.map(s => Number(s.weight) || 0)) : Number(item.weight) || 0;
          lastWeights[item.exercise] = w;
          lastDates[item.exercise] = entry.date;
        }
      });
    } else if (!lastWeights[entry.exercise]) {
      const sw = entry.sets || [];
      lastWeights[entry.exercise] = sw.length ? Math.max(...sw.map(s => Number(s.weight) || 0)) : 0;
      lastDates[entry.exercise] = entry.date;
    }
  });
  const allLifts = Object.keys(lastWeights).sort((a, b) => {
    const da = new Date(lastDates[a]),
      db = new Date(lastDates[b]);
    return liftSort === "desc" ? db - da : da - db;
  });
  const allCardio = log.filter(e => e.type === "cardio").sort((a, b) => cardioSort === "desc" ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date));
  const lastCardio = {};
  log.filter(e => e.type === "cardio").forEach(e => {
    if (!lastCardio[e.exercise]) lastCardio[e.exercise] = e;
  });
  const z2Sessions = thisWeek.filter(e => e.isZ2).sort((a, b) => new Date(b.date) - new Date(a.date));
  const hiitSessions = thisWeek.filter(e => e.type === "hiit").sort((a, b) => new Date(b.date) - new Date(a.date));
  const funcSessions = thisWeek.filter(e => e.type === "kb").sort((a, b) => new Date(b.date) - new Date(a.date));
  const weekByType = {
    strength: thisWeek.filter(e => e.type === "strength").length,
    kb: thisWeek.filter(e => e.type === "kb").length,
    cardio: thisWeek.filter(e => e.type === "cardio" && !e.isZ2 && !mfIsSauna(e)).length,
    sauna: thisWeek.filter(mfIsSauna).length,
    saunaMin: thisWeek.filter(mfIsSauna).reduce((a, e) => a + (Number(e.duration) || 0), 0),
    hiit: thisWeek.filter(e => e.type === "hiit").length,
    z2: thisWeek.filter(e => e.isZ2).length
  };
  const hiitA = analyzeHIIT(log);
  const overloadData = allLifts.map(ex => ({
    ex,
    a: analyzeOverload(log, ex, profileId)
  })).filter(d => d.a);
  const bumpList = overloadData.filter(d => d.a.status === "bump");
  const deloadList = overloadData.filter(d => d.a.status === "deload");
  const holdList = overloadData.filter(d => d.a.status === "hold");
  const okList = overloadData.filter(d => d.a.status === "ok");
  const getRecWeight = (ex, a) => {
    if (a.status === "bump") return a.lastW + 5;
    if (a.status === "deload") return Math.round(a.lastW * 0.82);
    return a.lastW;
  };
  const applyRecommendations = () => {
    const actionable = overloadData.filter(d => d.a.status === "bump" || d.a.status === "deload" || d.a.status === "hold");
    if (!actionable.length) return;
    const tpl = {
      id: Date.now(),
      name: `Load Coach — ${new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      })}`,
      exercises: actionable.map(({
        ex,
        a
      }) => ex),
      recWeights: Object.fromEntries(actionable.map(({
        ex,
        a
      }) => [ex, getRecWeight(ex, a)]))
    };
    const existing = loadLS(STORAGE_KEY_STR_TEMPLATES, []);
    const updated = [...existing.filter(x => x.name !== tpl.name), tpl];
    saveLS(STORAGE_KEY_STR_TEMPLATES, updated);
    setApplyConfirmed(true);
    setTimeout(() => setApplyConfirmed(false), 3000);
  };
  const OGroup = ({
    list,
    icon,
    groupLabel,
    groupColor,
    showRec = false
  }) => list.length > 0 ? React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: groupColor,
      marginBottom: 8
    }
  }, icon, " ", groupLabel), list.map(({
    ex,
    a
  }) => React.createElement("div", {
    key: ex,
    className: `overload-card ${a.cardClass}`
  }, React.createElement("div", {
    className: "overload-label"
  }, React.createElement("span", {
    className: a.color
  }, "▸"), ex), React.createElement("div", {
    className: "overload-text"
  }, a.message), React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 4
    }
  }, React.createElement("div", {
    className: "overload-ex"
  }, a.detail), showRec && a.status !== "ok" && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: groupColor,
      fontWeight: 600,
      background: "var(--surface)",
      borderRadius: 3,
      padding: "2px 8px",
      whiteSpace: "nowrap"
    }
  }, "→ ", getRecWeight(ex, a), " lbs ", a.status === "bump" ? "(+5 upper / +10 lower)" : a.status === "deload" ? "(deload)" : "(hold)"))))) : null;
  const drillStyle = {
    background: "var(--surface)",
    borderTop: "1px solid var(--border)",
    padding: "14px 16px",
    fontSize: 12,
    fontFamily: "var(--font-mono)"
  };
  return React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0
    }
  }, "Progress"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: "3px 10px",
      border: "1px solid var(--border)",
      borderRadius: 4
    },
    onClick: anyOpen ? collapseAll : expandAll
  }, anyOpen ? "⊖ Collapse All" : "⊕ Expand All")), React.createElement(MfPrList, {
    log: log
  }), React.createElement(MfGuard, {
    name: "Today"
  }, React.createElement(WatchTodayStrip, {
    profileId: profileId
  })), React.createElement(SectionToggle, {
    label: "Recovery & Readiness",
    open: showReadiness,
    onToggle: () => toggleSection("readiness", setShowReadiness),
    color: "var(--teal)",
    borderColor: "var(--teal)"
  }), showReadiness && React.createElement(ReadinessScore, {
    log: log,
    profileId: profileId,
    profile: profile,
    onNavigate: t => {}
  }), React.createElement(SectionToggle, {
    label: "This Week",
    open: showThisWeek,
    onToggle: () => toggleSection("thisweek", setShowThisWeek),
    color: "var(--green)",
    borderColor: "var(--green)"
  }), showThisWeek && React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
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
  }, weekLabel), React.createElement("div", {
    style: {
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, fmtDate(ws), " – ", fmtDate(we))), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => setWeekOffset(w => Math.min(0, w + 1)),
    style: {
      opacity: weekOffset === 0 ? .3 : 1
    },
    disabled: weekOffset === 0
  }, "Next →")), React.createElement("div", {
    className: "dash-grid"
  }, React.createElement("div", {
    className: "stat-card",
    style: {
      cursor: "pointer",
      borderColor: openCard === "z2" ? "var(--green)" : "var(--border)"
    },
    onClick: () => toggleCard("z2")
  }, React.createElement("div", {
    className: "stat-label"
  }, "Zone 2 — ", weekLabel, " ", openCard === "z2" ? "▲" : "▼"), React.createElement("div", {
    className: "stat-value green"
  }, z2MinWeek), React.createElement("div", {
    className: "stat-unit"
  }, "minutes"), React.createElement("div", {
    className: "prog-bar-wrap"
  }, React.createElement("div", {
    className: "prog-bar",
    style: {
      width: `${z2Pct}%`
    }
  })), React.createElement("div", {
    className: "stat-sub"
  }, z2Pct, "% of ", mfZ2Goal(), " min goal")), React.createElement("div", {
    className: "stat-card",
    style: {
      cursor: "pointer",
      borderColor: openCard === "hiit" ? "var(--yellow)" : "var(--border)"
    },
    onClick: () => toggleCard("hiit")
  }, React.createElement("div", {
    className: "stat-label"
  }, "HIIT — ", weekLabel, " ", openCard === "hiit" ? "▲" : "▼"), React.createElement("div", {
    className: "stat-value yellow"
  }, hiitWeek), React.createElement("div", {
    className: "stat-unit"
  }, "session", hiitWeek !== 1 ? "s" : ""), React.createElement("div", {
    className: "stat-sub"
  }, "Target: 1/week")), React.createElement("div", {
    className: "stat-card",
    style: {
      cursor: "pointer",
      borderColor: openCard === "func" ? "var(--purple)" : "var(--border)"
    },
    onClick: () => toggleCard("func")
  }, React.createElement("div", {
    className: "stat-label"
  }, "Functional — ", weekLabel, " ", openCard === "func" ? "▲" : "▼"), React.createElement("div", {
    className: "stat-value",
    style: {
      color: "var(--purple)"
    }
  }, funcSessions.length), React.createElement("div", {
    className: "stat-unit"
  }, "session", funcSessions.length !== 1 ? "s" : ""), React.createElement("div", {
    className: "stat-sub"
  }, "Saturday pack day counts in Cardio / Zone 2")), React.createElement("div", {
    className: "stat-card",
    style: {
      cursor: "pointer",
      borderColor: openCard === "sessions" ? "var(--accent)" : "var(--border)"
    },
    onClick: () => toggleCard("sessions")
  }, React.createElement("div", {
    className: "stat-label"
  }, "Sessions — ", weekLabel, " ", openCard === "sessions" ? "▲" : "▼"), React.createElement("div", {
    className: "stat-value"
  }, sessionsWeek), React.createElement("div", {
    className: "stat-unit"
  }, "logged"), React.createElement("div", {
    className: "stat-sub"
  }, bumpList.length, " lift", bumpList.length !== 1 ? "s" : "", " ready to progress")), React.createElement("div", {
    className: "stat-card",
    style: {
      cursor: "pointer",
      borderColor: openCard === "alltime" ? "var(--blue)" : "var(--border)"
    },
    onClick: () => toggleCard("alltime")
  }, React.createElement("div", {
    className: "stat-label"
  }, "All Time ", openCard === "alltime" ? "▲" : "▼"), React.createElement("div", {
    className: "stat-value blue"
  }, log.length), React.createElement("div", {
    className: "stat-unit"
  }, "sessions"), React.createElement("div", {
    className: "stat-sub"
  }, log.filter(e => e.isZ2).length, " Z2 · ", log.filter(e => e.type === "hiit").length, " HIIT"))), openCard === "z2" && React.createElement("div", {
    className: "card",
    style: {
      marginTop: -8,
      marginBottom: 16,
      borderColor: "var(--green)",
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      padding: "10px 16px",
      background: "#0a1a0d",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--green)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, weekLabel, " Zone 2 Sessions"), z2Sessions.length === 0 ? React.createElement("div", {
    style: {
      ...drillStyle,
      color: "var(--muted)"
    }
  }, "No Zone 2 sessions logged this week.") : z2Sessions.map((s, i) => React.createElement("div", {
    key: i,
    style: {
      ...drillStyle,
      borderTop: i === 0 ? "none" : "1px solid var(--border)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      color: "var(--text)",
      marginBottom: 2
    }
  }, s.exercise), React.createElement("div", {
    style: {
      color: "var(--muted)",
      fontSize: 11
    }
  }, fmtDate(s.date))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 16,
      flexWrap: "wrap"
    }
  }, React.createElement("span", {
    style: {
      color: "var(--green)"
    }
  }, s.duration, " min"), s.avgHR && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, "avg ", s.avgHR, " bpm"), s.peakHR && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, "peak ", s.peakHR, " bpm"), s.speed && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, s.speed, " mph"), s.incline && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, s.incline, "° incline")))), React.createElement("div", {
    style: {
      ...drillStyle,
      borderTop: "2px solid var(--border)",
      display: "flex",
      justifyContent: "space-between",
      color: "var(--green)",
      fontWeight: 600
    }
  }, React.createElement("span", null, "Weekly Total"), React.createElement("span", null, z2MinWeek, " min"))), openCard === "hiit" && React.createElement("div", {
    className: "card",
    style: {
      marginTop: -8,
      marginBottom: 16,
      borderColor: "var(--yellow)",
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      padding: "10px 16px",
      background: "#1a1400",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--yellow)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, weekLabel, " HIIT Sessions"), hiitSessions.length === 0 ? React.createElement("div", {
    style: {
      ...drillStyle,
      color: "var(--muted)"
    }
  }, "No HIIT sessions logged this week.") : hiitSessions.map((s, i) => {
    const peaks = (s.intervals || []).map(iv => Number(iv.peakHR)).filter(Boolean);
    const recovs = (s.intervals || []).map(iv => Number(iv.recovHR)).filter(Boolean);
    const avgPk = peaks.length ? Math.round(peaks.reduce((a, b) => a + b, 0) / peaks.length) : null;
    const avgRv = recovs.length ? Math.round(recovs.reduce((a, b) => a + b, 0) / recovs.length) : null;
    return React.createElement("div", {
      key: i,
      style: {
        ...drillStyle,
        borderTop: i === 0 ? "none" : "1px solid var(--border)"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: 6,
        flexWrap: "wrap",
        gap: 8
      }
    }, React.createElement("div", null, React.createElement("div", {
      style: {
        color: "var(--text)",
        marginBottom: 2
      }
    }, s.machine || s.exercise), React.createElement("div", {
      style: {
        color: "var(--muted)",
        fontSize: 11
      }
    }, fmtDate(s.date), " · ", s.intervals?.length || 0, " intervals · ", s.workSec, "s hold")), React.createElement("div", {
      style: {
        display: "flex",
        gap: 12
      }
    }, avgPk && React.createElement("span", {
      style: {
        color: avgPk >= (s.targetPeakHR || 155) ? "var(--green)" : "var(--accent)"
      }
    }, "Peak: ", avgPk, " bpm"), avgRv && React.createElement("span", {
      style: {
        color: avgRv <= (s.targetRecovHR || 137) ? "var(--green)" : "var(--yellow)"
      }
    }, "Recov: ", avgRv, " bpm"))), (s.intervals || []).length > 0 && React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap",
        marginTop: 4
      }
    }, (s.intervals || []).map((iv, j) => {
      const pk = Number(iv.peakHR),
        rv = Number(iv.recovHR);
      const tp = s.targetPeakHR || 155,
        tr = s.targetRecovHR || 137;
      return React.createElement("div", {
        key: j,
        style: {
          background: "var(--card)",
          borderRadius: 3,
          padding: "3px 8px",
          fontSize: 10,
          border: `1px solid ${pk >= tp && rv <= tr ? "var(--green)" : "var(--border)"}`
        }
      }, "#", j + 1, " ", pk ? "↑" + pk : "—", "/", rv ? "↓" + rv : "—", iv.drop60 != null && iv.drop60 !== "" ? " · −" + iv.drop60 : "");
    })), s.hiitSummary && React.createElement("div", {
      style: { marginTop: 6, color: "var(--muted)", fontSize: 11 }
    }, "Saved summary · avg peak ", s.hiitSummary.avgPeak || "—", " · best 60s drop ", s.hiitSummary.bestDrop != null ? s.hiitSummary.bestDrop + " bpm" : "—", " · zones 4–5 ", Math.floor((s.hiitSummary.aboveSec || 0) / 60), ":", String((s.hiitSummary.aboveSec || 0) % 60).padStart(2, "0")));
  })), openCard === "func" && React.createElement("div", {
    className: "card",
    style: {
      marginTop: -8,
      marginBottom: 16,
      borderColor: "var(--purple)",
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      padding: "10px 16px",
      background: "#14101e",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--purple)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, weekLabel, " Functional Sessions"), funcSessions.length === 0 ? React.createElement("div", {
    style: {
      ...drillStyle,
      color: "var(--muted)"
    }
  }, "No Hybrid sessions logged this week.") : funcSessions.map((s, i) => React.createElement("div", {
    key: i,
    style: {
      ...drillStyle,
      borderTop: i === 0 ? "none" : "1px solid var(--border)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      color: "var(--text)",
      marginBottom: 2
    }
  }, s.exercise || "Hybrid"), React.createElement("div", {
    style: {
      color: "var(--muted)",
      fontSize: 11
    }
  }, fmtDate(s.date))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 16,
      flexWrap: "wrap"
    }
  }, s.duration && React.createElement("span", {
    style: {
      color: "var(--purple)"
    }
  }, s.duration, " min"), s.watch && s.watch.avgHR && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, "avg ", s.watch.avgHR, " bpm"), s.watch && s.watch.maxHR && React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, "peak ", s.watch.maxHR, " bpm"))))), openCard === "sessions" && React.createElement("div", {
    className: "card",
    style: {
      marginTop: -8,
      marginBottom: 16,
      borderColor: "var(--accent)",
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      padding: "10px 16px",
      background: "#1a0d0a",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--accent)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, "This Week Breakdown"), [["Strength", weekByType.strength, "var(--accent2)"], ["KB Circuit", weekByType.kb, "var(--purple)"], ["HIIT", weekByType.hiit, "var(--yellow)"], ["Zone 2", weekByType.z2, "var(--green)"], ["Other Cardio", weekByType.cardio, "var(--blue)"], [`Sauna · ${weekByType.saunaMin} min`, weekByType.sauna, "var(--teal)"]].map(([label, count, color]) => count > 0 && React.createElement("div", {
    key: label,
    style: {
      ...drillStyle,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }
  }, React.createElement("span", {
    style: {
      color: "var(--label)"
    }
  }, label), React.createElement("span", {
    style: {
      color,
      fontWeight: 600
    }
  }, count, " session", count !== 1 ? "s" : ""))), React.createElement("div", {
    style: {
      ...drillStyle,
      borderTop: "2px solid var(--border)",
      display: "flex",
      justifyContent: "space-between",
      color: "var(--text)",
      fontWeight: 600
    }
  }, React.createElement("span", null, "Total"), React.createElement("span", null, sessionsWeek, " sessions"))), openCard === "alltime" && React.createElement("div", {
    className: "card",
    style: {
      marginTop: -8,
      marginBottom: 16,
      borderColor: "var(--blue)",
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      padding: "10px 16px",
      background: "#0a1020",
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--blue)",
      letterSpacing: 1,
      textTransform: "uppercase"
    }
  }, "All Time Breakdown"), [["Strength Sessions", log.filter(e => e.type === "strength").length, "var(--accent2)"], ["KB Circuit Sessions", log.filter(e => e.type === "kb").length, "var(--purple)"], ["HIIT Sessions", log.filter(e => e.type === "hiit").length, "var(--yellow)"], ["Zone 2 Sessions", log.filter(e => e.isZ2).length, "var(--green)"], ["Other Cardio", log.filter(e => e.type === "cardio" && !e.isZ2 && !mfIsSauna(e)).length, "var(--blue)"], ["Sauna Sessions", log.filter(mfIsSauna).length, "var(--teal)"], ["Total Sauna Minutes", log.filter(mfIsSauna).reduce((a, e) => a + (Number(e.duration) || 0), 0), "var(--teal)"], ["Total Zone 2 Minutes", log.filter(e => e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0), "var(--green)"]].map(([label, val, color]) => React.createElement("div", {
    key: label,
    style: {
      ...drillStyle,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }
  }, React.createElement("span", {
    style: {
      color: "var(--label)"
    }
  }, label), React.createElement("span", {
    style: {
      color,
      fontWeight: 600
    }
  }, val)))), React.createElement(MfGuard, {
    name: "Weekly Review"
  }, React.createElement(WeeklyReview, {
    log: log,
    profile: profile,
    profileId: profileId,
    ws: ws,
    we: we,
    weekLabel: weekLabel,
    weekOffset: weekOffset,
    setWeekOffset: setWeekOffset
  }))), React.createElement(SectionToggle, {
    label: "Trends",
    open: showTrends,
    onToggle: () => toggleSection("trends", setShowTrends),
    color: "var(--blue)",
    borderColor: "var(--blue)"
  }), showTrends && React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1.5,
      textTransform: "uppercase",
      margin: "4px 0 10px"
    }
  }, "12-week training load"), React.createElement(TrainingLoadChart, {
    log: log
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1.5,
      textTransform: "uppercase",
      margin: "4px 0 10px"
    }
  }, "Consistency, adherence and streaks"), React.createElement(ConsistencyEngine, {
    log: log,
    profileId: profileId,
    profile: profile
  })), React.createElement(SectionToggle, {
    label: "Mesocycle Plan",
    open: showMeso,
    onToggle: () => toggleSection("meso", setShowMeso),
    color: "var(--purple)",
    borderColor: "var(--purple)"
  }), showMeso && React.createElement(MesocyclePlanner, {
    profileId: profileId,
    profile: profile,
    log: log,
    onLoadTemplate: () => {}
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      letterSpacing: 1.5,
      textTransform: "uppercase",
      margin: "4px 0 10px"
    }
  }, "Training detail"), React.createElement(SectionToggle, {
    label: "HIIT Progression",
    open: showHIIT,
    onToggle: () => toggleSection("hiit", setShowHIIT),
    color: "var(--yellow)",
    borderColor: "var(--yellow)"
  }), showHIIT && hiitA && React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 24
    }
  }, React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr 1fr",
      gap: 16,
      marginBottom: 14
    }
  }, [["Sessions", hiitA.sessionCount, "var(--yellow)"], ["Last Avg Peak HR", hiitA.avgPeak || "—", hiitA.allReached ? "var(--green)" : "var(--accent)"], ["Last Avg Recov HR", hiitA.avgRecov || "—", hiitA.recovOnTarget ? "var(--green)" : "var(--yellow)"]].map(([lbl, val, color]) => React.createElement("div", {
    key: lbl
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 4
    }
  }, lbl), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 30,
      fontWeight: 900,
      color
    }
  }, val)))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--label)",
      lineHeight: 1.7,
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, hiitA.allReached && hiitA.recovOnTarget ? React.createElement(React.Fragment, null, React.createElement("span", {
    style: {
      color: "var(--green)"
    }
  }, "✓ Quality session."), " All intervals reached target peak and recovered fully.") : !hiitA.allReached ? React.createElement(React.Fragment, null, React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, "Peak HR not fully achieved."), " Focus on hitting target in all current intervals before adding more.") : React.createElement(React.Fragment, null, React.createElement("span", {
    style: {
      color: "var(--yellow)"
    }
  }, "Recovery incomplete."), " Avg ", hiitA.avgRecov, " bpm exceeded target ", hiitA.targetRecov, " bpm. Extend rest time."))), React.createElement(SectionToggle, {
    label: "Progressive Load Coach",
    open: showLoadCoach,
    onToggle: () => toggleSection("loadCoach", setShowLoadCoach)
  }), showLoadCoach && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 12,
      lineHeight: 1.6,
      padding: "10px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, "Per-exercise weight and volume guidance based on your logged sessions. Requires 2+ sessions per exercise. Recommendations can be loaded directly into a Strength template."), overloadData.length === 0 ? React.createElement("div", {
    className: "empty"
  }, React.createElement("div", {
    className: "empty-icon"
  }, "📊"), "Log 2+ sessions per exercise to unlock guidance.") : React.createElement(React.Fragment, null, React.createElement(OGroup, {
    list: bumpList,
    icon: "▲",
    groupLabel: "Ready to Progress",
    groupColor: "var(--green)",
    showRec: true
  }), React.createElement(OGroup, {
    list: deloadList,
    icon: "⚠",
    groupLabel: "Deload Indicated",
    groupColor: "#f87171",
    showRec: true
  }), React.createElement(OGroup, {
    list: holdList,
    icon: "→",
    groupLabel: "Hold & Build Volume",
    groupColor: "var(--yellow)",
    showRec: true
  }), (bumpList.length > 0 || deloadList.length > 0 || holdList.length > 0) && React.createElement("div", {
    style: {
      marginBottom: 16,
      padding: "14px 16px",
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      marginBottom: 10,
      lineHeight: 1.7
    }
  }, React.createElement("strong", {
    style: {
      color: "var(--text)"
    }
  }, "Apply Recommendations"), " — creates a Strength template pre-filled with the recommended weights above for all flagged exercises. Find it under My Packages in the Strength tab."), applyConfirmed ? React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--green)",
      padding: "8px 12px",
      background: "#0f1d12",
      borderRadius: 4,
      border: "1px solid var(--green)"
    }
  }, "✓ Template saved — find it in Strength → My Packages") : React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--green)",
      color: "#111318"
    },
    onClick: applyRecommendations
  }, "▲ Apply Recommendations → Load as Template")), okList.length > 0 && React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      fontFamily: "var(--font-mono)",
      fontSize: 11
    },
    onClick: () => setShowOnTrack(s => !s)
  }, showOnTrack ? "▲" : "▼", " Maintaining (", okList.length, " exercise", okList.length !== 1 ? "s" : "", ") — building consistency, no action needed"), showOnTrack && React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, React.createElement(OGroup, {
    list: okList,
    icon: "●",
    groupLabel: "Maintaining",
    groupColor: "var(--muted)"
  }))))), React.createElement("hr", {
    className: "divider"
  }), React.createElement("div", {
    style: {
      marginBottom: 20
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
  }, "AI Workout Planning"), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8
    }
  }, React.createElement(CreateNextWorkout, {
    profile: profile,
    log: log,
    tabType: "strength",
    profileId: profileId,
    onLoadWorkout: tpl => {
      const existing = loadLS(STORAGE_KEY_STR_TEMPLATES, []);
      saveLS(STORAGE_KEY_STR_TEMPLATES, [...existing.filter(x => x.name !== tpl.name), {
        id: Date.now(),
        name: tpl.name,
        exercises: tpl.exercises,
        recWeights: tpl.recWeights || {}
      }]);
    }
  }), React.createElement(CreateNextWorkout, {
    profile: profile,
    log: log,
    tabType: "kb",
    profileId: profileId,
    onLoadWorkout: tpl => {
      const existing = loadLS(STORAGE_KEY_KB_TEMPLATES, []);
      saveLS(STORAGE_KEY_KB_TEMPLATES, [...existing.filter(x => x.name !== tpl.name), {
        id: Date.now(),
        name: tpl.name,
        exercises: tpl.exercises
      }]);
    }
  }))), React.createElement("hr", {
    className: "divider"
  }), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: showStrength ? 12 : 16,
      borderBottom: `2px solid ${showStrength ? "var(--accent)" : "var(--border)"}`,
      paddingBottom: 6,
      cursor: "pointer"
    },
    onClick: () => toggleSection("strength", setShowStrength)
  }, React.createElement("div", {
    className: "section-head",
    style: {
      fontSize: 16,
      marginBottom: 0
    }
  }, "Strength Sessions"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center"
    }
  }, showStrength && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: e => {
      e.stopPropagation();
      setLiftSort(s => s === "desc" ? "asc" : "desc");
    }
  }, liftSort === "desc" ? "↓ Newest" : "↑ Oldest"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, showStrength ? "▲" : "▼"))), showStrength && React.createElement("div", {
    key: liftSort,
    style: {
      marginBottom: 24
    }
  }, allLifts.length === 0 ? React.createElement("div", {
    className: "empty",
    style: {
      padding: 24
    }
  }, "No strength/KB sessions logged yet.") : allLifts.map(ex => {
    const sessions = [];
    log.filter(e => e.type === "strength" || e.type === "kb").forEach(entry => {
      if (entry.circuitItems) {
        const item = entry.circuitItems.find(i => i.exercise === ex);
        if (item) sessions.push({
          date: entry.date,
          sets: Array.isArray(item.sets) && item.sets.length ? item.sets : [{
            weight: item.weight || 0,
            reps: item.reps || 0
          }],
          armMode: item.armMode,
          notes: item.notes
        });
      } else if (entry.exercise === ex && entry.sets?.length) {
        sessions.push({
          date: entry.date,
          sets: entry.sets,
          notes: entry.notes
        });
      }
    });
    const history = sessions.sort((a, b) => liftSort === "desc" ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date)).slice(0, 12);
    const isOpen = openLift === ex;
    return React.createElement("div", {
      key: ex,
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", {
      onClick: () => toggleLift(ex),
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 16px",
        background: "var(--card)",
        border: `1px solid ${isOpen ? "var(--accent)" : "var(--border)"}`,
        borderRadius: isOpen ? "6px 6px 0 0" : "6px",
        cursor: "pointer",
        transition: "border-color .15s"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--text)",
        flex: 1
      }
    }, ex), React.createElement("div", {
      style: {
        display: "flex",
        gap: 20,
        alignItems: "center"
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--accent)",
        fontWeight: 600
      }
    }, lastWeights[ex], " lbs"), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)"
      }
    }, fmtDate(lastDates[ex])), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)"
      }
    }, isOpen ? "▲" : "▼"))), isOpen && React.createElement("div", {
      style: {
        background: "var(--surface)",
        border: "1px solid var(--accent)",
        borderTop: "none",
        borderRadius: "0 0 6px 6px",
        overflow: "hidden"
      }
    }, React.createElement("div", {
      style: {
        padding: "8px 16px",
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        letterSpacing: 1,
        textTransform: "uppercase",
        borderBottom: "1px solid var(--border)"
      }
    }, "Last ", Math.min(12, history.length), " sessions"), history.map((session, i) => {
      const et = session.equipType || guessEquipType(session.exercise || "");
      const bandVal = w => {
        const bl = BAND_LEVELS.find(b => b.key === w);
        return bl ? bl.value : 0;
      };
      const maxW = et === "band" ? Math.max(...(session.sets || []).map(s => bandVal(s.weight))) : et === "bodyweight" ? 0 : session.sets?.length ? Math.max(...session.sets.map(s => Number(s.weight) || 0)) : 0;
      const totalReps = session.sets?.reduce((a, s) => a + (Number(s.reps) || 0), 0) || 0;
      const fmtSetW = s => {
        if (session.trackingMode === "time") {
          const wPart = et === "bodyweight" ? "" : et === "band" ? (BAND_LEVELS.find(b => b.key === s.weight)?.label || "?") + " " : s.weight ? "" + s.weight + "lbs " : "";
          return `${wPart}${fmtSeconds(s.reps)}`;
        }
        if (et === "bodyweight") return `×${s.reps}`;
        if (et === "band") {
          const bl = BAND_LEVELS.find(b => b.key === s.weight);
          return `${bl ? bl.label : "?"}×${s.reps}`;
        }
        return `${s.weight}×${s.reps}`;
      };
      const topLabel = et === "bodyweight" ? "BW" : et === "band" ? (BAND_LEVELS.find(b => b.value === maxW)?.label || "?") + ` band` : `${maxW} lbs`;
      return React.createElement("div", {
        key: i,
        style: {
          padding: "10px 16px",
          borderBottom: i < history.length - 1 ? "1px solid var(--border)" : "none"
        }
      }, React.createElement("div", {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 6,
          flexWrap: "wrap",
          gap: 8
        }
      }, React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)"
        }
      }, fmtDate(session.date)), React.createElement("div", {
        style: {
          display: "flex",
          gap: 12
        }
      }, React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--accent)",
          fontWeight: 600
        }
      }, "Top: ", topLabel), React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)"
        }
      }, "Vol: ", totalReps, " reps"), session.armMode === "single" && et !== "bodyweight" && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--purple)"
        }
      }, "single"))), React.createElement("div", {
        style: {
          display: "flex",
          gap: 6,
          flexWrap: "wrap"
        }
      }, (session.sets || []).map((s, j) => React.createElement("div", {
        key: j,
        style: {
          background: "var(--card)",
          borderRadius: 3,
          padding: "3px 8px",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--label)",
          border: "1px solid var(--border)"
        }
      }, fmtSetW(s)))), session.notes && React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          marginTop: 6,
          fontStyle: "italic"
        }
      }, session.notes));
    })));
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: showCardio ? 12 : 16,
      borderBottom: `2px solid ${showCardio ? "var(--accent)" : "var(--border)"}`,
      paddingBottom: 6,
      cursor: "pointer"
    },
    onClick: () => toggleSection("cardio", setShowCardio)
  }, React.createElement("div", {
    className: "section-head",
    style: {
      fontSize: 16,
      marginBottom: 0
    }
  }, "Cardio Sessions"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center"
    }
  }, showCardio && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: e => {
      e.stopPropagation();
      setCardioSort(s => s === "desc" ? "asc" : "desc");
    }
  }, cardioSort === "desc" ? "↓ Newest" : "↑ Oldest"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, showCardio ? "▲" : "▼"))), showCardio && React.createElement("div", {
    className: "card",
    style: {
      padding: 0,
      overflow: "hidden",
      marginBottom: 24
    }
  }, allCardio.length === 0 ? React.createElement("div", {
    className: "empty",
    style: {
      padding: 24
    }
  }, "No cardio sessions logged yet.") : React.createElement("table", {
    className: "dash-table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Exercise"), React.createElement("th", null, "Duration"), React.createElement("th", null, "Avg HR"), React.createElement("th", null, "Z2"), React.createElement("th", {
    onClick: () => setCardioSort(s => s === "desc" ? "asc" : "desc"),
    style: {
      cursor: "pointer",
      userSelect: "none"
    }
  }, "Date ", cardioSort === "desc" ? "↓" : "↑"))), React.createElement("tbody", null, allCardio.map((e, i) => React.createElement("tr", {
    key: i
  }, React.createElement("td", null, e.exercise), React.createElement("td", {
    style: {
      color: "var(--blue)"
    }
  }, e.duration, " min"), React.createElement("td", null, e.avgHR ? `${e.avgHR} bpm` : "—"), React.createElement("td", null, e.isZ2 ? React.createElement("span", {
    className: "z2-badge"
  }, "Z2") : "—"), React.createElement("td", {
    style: {
      color: "var(--muted)"
    }
  }, fmtDate(e.date))))))), React.createElement("div", {
    style: {
      marginTop: 24
    }
  }, React.createElement(SectionToggle, {
    label: "Full System Evaluation",
    open: showCoach,
    onToggle: () => toggleSection("coach", setShowCoach),
    color: "var(--teal)",
    borderColor: "var(--teal)"
  }), showCoach && React.createElement(React.Fragment, null, React.createElement(FullSystemEval, {
    profile: profile,
    log: log,
    profileId: profileId
  }))));
}
