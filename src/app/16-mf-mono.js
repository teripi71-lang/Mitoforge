const MF_MONO = {
  fontFamily: "var(--font-mono)",
  fontSize: 12,
  color: "var(--label)",
  lineHeight: 1.6
};
const MF_LAB = {
  fontFamily: "var(--font-mono)",
  fontSize: 10,
  letterSpacing: 1.5,
  textTransform: "uppercase"
};
function mfDaysBetween(a, b) {
  return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
}
function MfFold({
  id,
  title,
  summary,
  tone,
  children
}) {
  const key = "mf_fold_" + id;
  const [open, setOpen] = useState(() => {
    try {
      return window.localStorage.getItem(key) === "1";
    } catch (e) {
      return false;
    }
  });
  const toggle = () => setOpen(o => {
    try {
      window.localStorage.setItem(key, o ? "0" : "1");
    } catch (e) {}
    return !o;
  });
  return React.createElement("div", {
    className: "card"
  }, React.createElement("button", {
    type: "button",
    onClick: toggle,
    "aria-expanded": open,
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      width: "100%",
      minHeight: 44,
      padding: 0,
      background: "none",
      border: 0,
      color: "inherit",
      textAlign: "left",
      cursor: "pointer"
    }
  }, React.createElement("span", {
    style: {
      minWidth: 0
    }
  }, React.createElement("span", {
    style: {
      display: "block",
      fontFamily: "var(--font-head)",
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      color: "var(--label)"
    }
  }, title), React.createElement("span", {
    style: {
      ...MF_MONO,
      display: "block",
      color: tone || "var(--text)",
      marginTop: 2
    }
  }, summary)), React.createElement("span", {
    style: {
      ...MF_MONO,
      flexShrink: 0,
      padding: "8px 10px",
      border: "1px solid var(--border)",
      borderRadius: 4,
      color: "var(--label)"
    }
  }, open ? "▲ Hide" : "▼ Details")), open && React.createElement("div", {
    style: {
      marginTop: 12,
      paddingTop: 12,
      borderTop: "1px solid var(--border)"
    }
  }, children));
}
function CycleStrip({
  profileId,
  log
}) {
  if (!profileId) return null;
  const st = mfDeloadSet(profileId),
    today = todayStr(),
    cur = mfWeekOf(today);
  const past = st.weeks.filter(w => w < cur).sort(),
    last = past[past.length - 1] || null;
  const next = st.weeks.filter(w => w > cur).sort()[0] || null;
  const inDeload = st.weeks.includes(cur);
  if (!last && !next && !inDeload) return null;
  const wk = last ? mfDaysBetween(last, cur) / 7 : null;
  const total = last && next ? mfDaysBetween(last, next) / 7 : null;
  const phase = inDeload ? "Deload" : wk === 1 ? "Ramp" : "Build";
  const col = inDeload ? "var(--teal)" : wk === 1 ? "var(--yellow)" : "var(--green)";
  const days = next ? mfDaysBetween(today, next) : null;
  const segs = total && total <= 16 ? Array.from({
    length: total
  }, (_, i) => i + 1) : [];
  return React.createElement("div", {
    className: "today-checkin-card",
    style: {
      padding: "12px 14px",
      borderColor: col
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("div", null, React.createElement("span", {
    style: {
      ...MF_LAB,
      color: col
    }
  }, "Training cycle "), React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 22,
      fontWeight: 900,
      color: "var(--text)",
      marginLeft: 6
    }
  }, inDeload ? "Deload week" : wk ? `Week ${wk}${total ? ` of ${total}` : ""}` : "Before first deload"), !inDeload && wk && React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 16,
      fontWeight: 700,
      color: col,
      marginLeft: 8,
      textTransform: "uppercase",
      letterSpacing: 1
    }
  }, phase)), React.createElement("div", {
    style: MF_MONO
  }, mfWeekLabel(cur))), segs.length > 0 && React.createElement("div", {
    style: {
      display: "flex",
      gap: 3,
      marginTop: 8
    },
    role: "img",
    "aria-label": `Week ${wk} of ${total}`
  }, segs.map(i => React.createElement("div", {
    key: i,
    style: {
      flex: 1,
      height: 8,
      borderRadius: 2,
      background: i === total ? i === wk ? "var(--teal)" : "#17403b" : i < wk ? "var(--green)" : i === wk ? col : "var(--surface)",
      border: i === wk ? "1px solid var(--text)" : "1px solid var(--border)"
    }
  }))), React.createElement("div", {
    style: {
      ...MF_MONO,
      marginTop: 6
    }
  }, inDeload ? next ? `Next deload after this one: ${mfWeekLabel(next)}.` : "No later deload week is marked yet." : next ? `Deload week: ${mfWeekLabel(next)} · starts in ${days} day${days === 1 ? "" : "s"}.` : `No deload week is marked ahead. Your window opens after ${st.from} weeks and a deload is due by week ${st.by}.`, !inDeload && wk === 1 ? " Ramp week: fewer sets, about 3 reps short of failure." : ""));
}
const CLIMB_COLS = "52px 1fr 58px 50px 48px";
function ClimbTrendCard({
  log
}) {
  const all = (log || []).filter(e => e && e.type === "cardio" && /incline|treadmill/i.test(e.exercise || "") && mfVertPerHour(e) && Number(e.avgHR) > 0).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id || 0) - (b.id || 0));
  if (all.length < 2) return null;
  const rows = all.slice(-8);
  const maxV = Math.max(...rows.map(mfVertPerHour));
  const lastE = all[all.length - 1],
    lv = mfVertPerHour(lastE),
    la = Number(lastE.avgHR);
  const like = all.slice(0, -1).filter(p => Math.abs(Number(p.avgHR) - la) <= 3).slice(-1)[0] || null;
  const diff = like ? lv - mfVertPerHour(like) : null;
  const short = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
  return React.createElement(MfFold, {
    id: "climb",
    title: "Backpacking readiness",
    tone: diff === null ? "var(--text)" : diff > 0 ? "var(--green)" : diff < 0 ? "var(--yellow)" : "var(--text)",
    summary: `${lv.toLocaleString()} ft/hour at ${la} bpm${like ? ` · ${diff > 0 ? "▲ +" : diff < 0 ? "▼ " : "= "}${diff !== 0 ? diff.toLocaleString() : "same"} vs ${short(like.date)}` : ""}`
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 4
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color: "var(--accent2)"
    }
  }, lv.toLocaleString()), React.createElement("span", {
    style: MF_MONO
  }, "ft per hour at avg ", la, " bpm · ", short(lastE.date))), React.createElement("div", {
    style: {
      ...MF_MONO,
      color: diff === null ? "var(--muted)" : diff > 0 ? "var(--green)" : diff < 0 ? "var(--yellow)" : "var(--label)",
      marginBottom: 10
    }
  }, like ? `${diff > 0 ? "▲ +" : diff < 0 ? "▼ " : "= "}${diff !== 0 ? diff.toLocaleString() + " ft per hour" : "same climb rate"} against ${short(like.date)} (${mfVertPerHour(like).toLocaleString()} ft per hour at avg ${like.avgHR} bpm, within 3 bpm).` : `No earlier incline session within 3 bpm of ${la} to compare with yet.`), React.createElement("div", {
    style: {
      ...MF_LAB,
      color: "var(--muted)",
      display: "grid",
      gridTemplateColumns: CLIMB_COLS,
      gap: 8,
      marginBottom: 6
    }
  }, React.createElement("span", null, "Date"), React.createElement("span", null), React.createElement("span", {
    style: {
      textAlign: "right"
    }
  }, "Ft/hour"), React.createElement("span", {
    style: {
      textAlign: "right"
    }
  }, "Avg HR"), React.createElement("span", {
    style: {
      textAlign: "right"
    }
  }, "Grade")), rows.map(e => {
    const v = mfVertPerHour(e),
      g = mfAvgGrade(e);
    const now = e === lastE;
    const cell = (txt, strong) => React.createElement("span", {
      style: {
        ...MF_MONO,
        textAlign: "right",
        color: strong ? "var(--text)" : "var(--label)",
        fontWeight: now ? 500 : 400
      }
    }, txt);
    return React.createElement("div", {
      key: e.id || e.date,
      style: {
        display: "grid",
        gridTemplateColumns: CLIMB_COLS,
        gap: 8,
        alignItems: "center",
        padding: "5px 0",
        borderTop: "1px solid var(--border)"
      }
    }, React.createElement("span", {
      style: {
        ...MF_MONO,
        color: now ? "var(--accent2)" : "var(--label)"
      }
    }, short(e.date)), React.createElement("div", {
      style: {
        height: 8,
        background: "var(--surface)",
        borderRadius: 4,
        overflow: "hidden"
      }
    }, React.createElement("div", {
      style: {
        width: `${Math.round(v / maxV * 100)}%`,
        height: "100%",
        background: now ? "var(--accent2)" : "#8a5a2b"
      }
    })), cell(v.toLocaleString(), true), cell(e.avgHR), cell(g ? `${g.pct}%` : "—"));
  }), React.createElement("div", {
    style: {
      ...MF_MONO,
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 8
    }
  }, "One row per incline session. More feet per hour at the same heart rate means the same climb costs you less."));
}
function mfZ2Split(e, lo, hi) {
  const m = e && e.watch && Array.isArray(e.watch.hrMin) ? e.watch.hrMin.filter(x => Number(x) > 0) : null;
  if (!m || !m.length) return null;
  return {
    n: m.length,
    inB: m.filter(x => x >= lo && x <= hi).length,
    below: m.filter(x => x < lo).length,
    above: m.filter(x => x > hi).length
  };
}
function Z2WatchCard({
  log,
  profile,
  hrSet
}) {
  const t = calcHRTargets(profile?.age || 50);
  const hi = Number(hrSet?.z2High) || t.z2High,
    lo = Number(hrSet?.z2Low) || t.z2Low;
  const cur = mfWeekOf(todayStr());
  const ord = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id || 0) - (b.id || 0);
  const z2All = (log || []).filter(e => e && e.type === "cardio" && e.isZ2 && e.date).sort(ord);
  const otherDays = new Set((log || []).filter(e => e && e.date && (e.type === "strength" || e.type === "kb" || e.type === "hiit")).map(e => e.date));
  const isDed = e => !otherDays.has(e.date);
  const week = z2All.filter(e => mfWeekOf(e.date) === cur);
  if (!week.length) return null;
  const ded = week.filter(isDed),
    post = week.filter(e => !isDed(e));
  const rows = ded.map(e => ({
    e,
    sp: mfZ2Split(e, lo, hi)
  }));
  const withW = rows.filter(r => r.sp);
  const sum = k => withW.reduce((a, r) => a + r.sp[k], 0);
  const mins = l => l.reduce((a, e) => a + (Number(e.duration) || 0), 0);
  const lastDed = !ded.length ? z2All.filter(e => isDed(e) && mfWeekOf(e.date) < cur).slice(-1)[0] || null : null;
  const lastSp = lastDed ? mfZ2Split(lastDed, lo, hi) : null;
  const short = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
  const bar = sp => React.createElement("div", {
    style: {
      display: "flex",
      height: 8,
      borderRadius: 4,
      overflow: "hidden",
      background: "var(--surface)"
    }
  }, React.createElement("div", {
    style: {
      width: `${sp.below / sp.n * 100}%`,
      background: "var(--blue)"
    }
  }), React.createElement("div", {
    style: {
      width: `${sp.inB / sp.n * 100}%`,
      background: "var(--green)"
    }
  }), React.createElement("div", {
    style: {
      width: `${sp.above / sp.n * 100}%`,
      background: "var(--accent)"
    }
  }));
  const group = (label, color) => React.createElement("div", {
    style: {
      ...MF_LAB,
      color,
      margin: "12px 0 6px"
    }
  }, label);
  const dedRow = (e, sp) => React.createElement("div", {
    key: e.id || e.date + e.exercise,
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      ...MF_MONO,
      display: "flex",
      justifyContent: "space-between",
      gap: 8
    }
  }, React.createElement("span", null, short(e.date), " · ", e.exercise), React.createElement("span", {
    style: {
      whiteSpace: "nowrap",
      flexShrink: 0
    }
  }, e.duration, " min")), sp && bar(sp), React.createElement("div", {
    style: {
      ...MF_MONO,
      marginTop: 3
    }
  }, sp ? React.createElement(React.Fragment, null, React.createElement("span", {
    style: {
      color: "var(--blue)"
    }
  }, sp.below, " min below"), " · ", React.createElement("span", {
    style: {
      color: "var(--green)"
    }
  }, sp.inB, " in range"), " · ", React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, sp.above, " above")) : "No watch data yet."));
  return React.createElement(MfFold, {
    id: "z2week",
    title: "Zone 2 this week",
    tone: "var(--text)",
    summary: `${ded.length ? withW.length ? `Dedicated: ${sum("inB")} of ${mins(ded)} min in range` : `Dedicated: ${mins(ded)} min, no watch data yet` : "No dedicated workout yet"}${post.length ? ` · after lifting: ${mins(post)} min` : ""}`
  }, group(`Dedicated Zone 2 workouts · range ${lo}–${hi}`, "var(--green)"), ded.length > 0 && React.createElement("div", {
    style: {
      display: "flex",
      gap: 18,
      alignItems: "baseline",
      flexWrap: "wrap",
      marginBottom: 6
    }
  }, React.createElement("div", null, React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color: "var(--green)"
    }
  }, withW.length ? sum("inB") : "—"), React.createElement("span", {
    style: MF_MONO
  }, " min inside the range")), React.createElement("div", null, React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color: "var(--text)"
    }
  }, mins(ded)), React.createElement("span", {
    style: MF_MONO
  }, " min logged"))), ded.length > 0 && withW.length > 0 && React.createElement("div", {
    style: {
      ...MF_MONO,
      marginBottom: 8
    }
  }, React.createElement("span", {
    style: {
      color: "var(--blue)"
    }
  }, sum("below"), " min below ", lo), " · ", React.createElement("span", {
    style: {
      color: "var(--green)"
    }
  }, sum("inB"), " min in range"), " · ", React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, sum("above"), " min above ", hi)), rows.map(({
    e,
    sp
  }) => dedRow(e, sp)), !ded.length && React.createElement("div", {
    style: {
      ...MF_MONO,
      color: "var(--muted)"
    }
  }, "None yet this week."), lastDed && React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, React.createElement("div", {
    style: {
      ...MF_MONO,
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "Most recent one:"), dedRow(lastDed, lastSp)), post.length > 0 && group(`After lifting or HIIT · ${mins(post)} min · no range check`, "var(--label)"), post.map(e => React.createElement("div", {
    key: e.id || e.date + e.exercise,
    style: {
      ...MF_MONO,
      display: "flex",
      justifyContent: "space-between",
      gap: 8
    }
  }, React.createElement("span", null, short(e.date), " · ", e.exercise), React.createElement("span", {
    style: {
      whiteSpace: "nowrap",
      flexShrink: 0
    }
  }, e.duration, " min · ", e.avgHR ? `${e.avgHR} bpm` : "no HR yet"))), React.createElement("div", {
    style: {
      ...MF_MONO,
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 10
    }
  }, "A dedicated Zone 2 workout is a Zone 2 cardio session on a day with no lifting, hybrid, KB or HIIT session logged. Its minutes are counted from the watch's heart rate, minute by minute."));
}
function ArmLogCard({
  profileId,
  log
}) {
  const KEY = profileId ? pk(profileId, "arm_log") : null;
  const [items, setItems] = useState(() => KEY ? loadLS(KEY, []) || [] : []);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayStr());
  const [lift, setLift] = useState("");
  const [weight, setWeight] = useState("");
  const [result, setResult] = useState("");
  const [note, setNote] = useState("");
  if (!profileId) return null;
  const RES = {
    fine: ["Fine", "var(--green)"],
    mild: ["Mild", "var(--yellow)"],
    reacted: ["Reacted", "var(--accent)"],
    skipped: ["Skipped", "var(--muted)"]
  };
  const persist = next => {
    setItems(next);
    saveLS(KEY, next);
  };
  const add = () => {
    if (!lift.trim() || !result) return;
    persist([{
      id: Date.now(),
      date,
      lift: lift.trim(),
      weight: weight.trim(),
      result,
      note: note.trim()
    }, ...items]);
    setLift("");
    setWeight("");
    setResult("");
    setNote("");
  };
  const hyb = (log || []).filter(e => e && e.armCheck != null).map(e => ({
    id: "h" + e.id,
    date: e.date,
    lift: "After hybrid session",
    weight: "",
    result: null,
    note: `arm ${e.armCheck}/10`,
    ro: true
  }));
  const all = [...items, ...hyb].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const last = all[0];
  const short = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
  const line = x => `${short(x.date)} · ${x.lift}${x.weight ? ` · ${x.weight}` : ""}${x.result ? ` · ${RES[x.result] ? RES[x.result][0] : x.result}` : ""}${x.note ? ` · ${x.note}` : ""}`;
  return React.createElement("div", {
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
    style: MF_MONO
  }, React.createElement("span", {
    style: {
      ...MF_LAB,
      color: "var(--purple)"
    }
  }, "Left arm "), last ? line(last) : "No arm tests logged yet."), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      padding: "8px 12px",
      fontSize: 11,
      minHeight: 36,
      flexShrink: 0
    },
    "aria-expanded": open,
    onClick: () => setOpen(o => !o)
  }, open ? "Close" : "+ Log arm test")), open && React.createElement("div", {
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
  }, React.createElement("div", {
    style: {
      flex: "1 1 120px"
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Date"), React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value)
  })), React.createElement("div", {
    style: {
      flex: "2 1 160px"
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Lift"), React.createElement("input", {
    type: "text",
    placeholder: "Hammer curl",
    list: "mf-arm-lifts",
    value: lift,
    onChange: e => setLift(e.target.value)
  }), React.createElement("datalist", {
    id: "mf-arm-lifts"
  }, (loadLS(pk(profileId, "str"), []) || []).map(n => React.createElement("option", {
    key: n,
    value: n
  })))), React.createElement("div", {
    style: {
      flex: "1 1 100px"
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Weight and reps"), React.createElement("input", {
    type: "text",
    placeholder: "20 x 10",
    value: weight,
    onChange: e => setWeight(e.target.value)
  }))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      marginTop: 8
    }
  }, Object.keys(RES).map(k => React.createElement("button", {
    key: k,
    type: "button",
    "aria-pressed": result === k,
    onClick: () => setResult(k),
    style: {
      padding: "6px 12px",
      borderRadius: 4,
      cursor: "pointer",
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: .5,
      background: result === k ? "var(--surface)" : "transparent",
      color: result === k ? RES[k][1] : "var(--label)",
      border: `1px solid ${result === k ? RES[k][1] : "var(--border)"}`
    }
  }, RES[k][0]))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 8,
      alignItems: "flex-end"
    }
  }, React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Note"), React.createElement("input", {
    type: "text",
    placeholder: "What you felt, and when",
    value: note,
    onChange: e => setNote(e.target.value)
  })), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      minHeight: 36,
      padding: "8px 14px"
    },
    disabled: !lift.trim() || !result,
    onClick: add
  }, "Save")), React.createElement("div", {
    style: {
      ...MF_MONO,
      marginTop: 10
    }
  }, all.length === 0 && React.createElement("div", {
    style: {
      color: "var(--muted)"
    }
  }, "Nothing logged yet."), all.slice(0, 20).map(x => React.createElement("div", {
    key: x.id,
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      padding: "3px 0",
      borderLeft: `3px solid ${x.result && RES[x.result] ? RES[x.result][1] : "var(--border)"}`,
      paddingLeft: 8,
      marginBottom: 3
    }
  }, React.createElement("span", null, line(x)), !x.ro && React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      padding: "6px 10px",
      fontSize: 10,
      flexShrink: 0
    },
    "aria-label": `Remove arm entry ${line(x)}`,
    onClick: () => persist(items.filter(i => i.id !== x.id))
  }, "Remove"))))));
}
function mfIsSauna(e) {
  return !!e && e.type === "cardio" && /sauna/i.test(e.exercise || "");
}
function SaunaCard({
  log
}) {
  const all = (log || []).filter(mfIsSauna).sort((a, b) => a.date < b.date ? 1 : -1);
  const cur = mfWeekOf(todayStr());
  const weeks = [0, 1, 2, 3].map(i => mfDayShift(cur, -7 * i));
  const rows = weeks.map(w => {
    const s = all.filter(e => mfWeekOf(e.date) === w);
    return {
      w,
      n: s.length,
      min: s.reduce((a, e) => a + (Number(e.duration) || 0), 0)
    };
  });
  const maxMin = Math.max(1, ...rows.map(r => r.min));
  const last = all[0];
  const mono = {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--label)"
  };
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Sauna"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 18,
      alignItems: "baseline",
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color: "var(--teal)"
    }
  }, rows[0].n), React.createElement("span", {
    style: mono
  }, rows[0].n === 1 ? " session this week" : " sessions this week")), React.createElement("div", null, React.createElement("span", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 34,
      fontWeight: 900,
      color: "var(--text)"
    }
  }, rows[0].min), React.createElement("span", {
    style: mono
  }, " min"))), rows.map((r, i) => React.createElement("div", {
    key: r.w,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 5
    }
  }, React.createElement("div", {
    style: {
      ...mono,
      width: 108,
      flexShrink: 0
    }
  }, i === 0 ? "This week" : mfWeekLabel(r.w)), React.createElement("div", {
    style: {
      flex: 1,
      height: 8,
      background: "var(--surface)",
      borderRadius: 4,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      width: `${Math.round(r.min / maxMin * 100)}%`,
      height: "100%",
      background: "var(--teal)"
    }
  })), React.createElement("div", {
    style: {
      ...mono,
      width: 92,
      textAlign: "right",
      flexShrink: 0
    }
  }, r.n, " × · ", r.min, " min"))), React.createElement("div", {
    style: {
      ...mono,
      color: "var(--muted)",
      marginTop: 8
    }
  }, last ? `Last: ${fmtDate(last.date)} · ${last.duration} min${last.avgHR ? ` · avg HR ${last.avgHR}` : ""} · ${all.length} logged in total` : "No sauna sessions logged yet."));
}
function HRTargetsCard({
  profile,
  hrSet,
  onSave
}) {
  const [open, setOpen] = useState(false);
  const t = calcHRTargets(profile?.age || 50, hrSet.restHR);
  const z2 = hrSet.z2High ? `${hrSet.z2Low ? hrSet.z2Low + "–" : "≤ "}${hrSet.z2High}` : `${t.z2Low}–${t.z2High}`;
  const fields = [["z2Low", "Zone 2 low (bpm)", t.z2Low], ["z2High", "Zone 2 cap (bpm)", t.z2High], ["boostStart", "Boost starts at (bpm)", t.hiitTarget], ["recoverTo", "Recover down to (bpm)", t.recovTarget], ["holdSec", "Boost hold (sec)", 40], ["boosts", "Boosts per session", 6], ["restHR", "Resting HR (bpm)", 60]];
  const mine = k => hrSet[k] !== undefined && hrSet[k] !== "";
  return React.createElement("div", {
    style: {
      background: "#1a1400",
      border: "1px solid #3a2e00",
      borderRadius: 6,
      padding: "12px 16px",
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      marginBottom: 10
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--yellow)",
      textTransform: "uppercase",
      letterSpacing: 1
    }
  }, "Your HR Targets"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setOpen(o => !o)
  }, open ? "▲ Done" : "▼ Edit my targets")), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: 12
    }
  }, [["Zone 2", z2, "var(--green)", mine("z2High"), "standard"], ["Boost at", hrSet.boostStart || t.hiitTarget, "var(--accent)", mine("boostStart"), "Karvonen"], ["Recover to", hrSet.recoverTo || t.recovTarget, "var(--teal)", mine("recoverTo"), "Karvonen"], ["Hold", (hrSet.holdSec || 40) + "s", "var(--yellow)", mine("holdSec"), "Karvonen"]].map(([label, val, color, own, src]) => React.createElement("div", {
    key: label,
    style: {
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: .5,
      marginBottom: 3
    }
  }, label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 18,
      fontWeight: 900,
      color,
      lineHeight: 1
    }
  }, val), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 8,
      color: "var(--muted)",
      marginTop: 3
    }
  }, own ? "your setting" : src)))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--label)",
      marginTop: 8,
      lineHeight: 1.5
    }
  }, "Zone 2 = talk test first: you can speak in full sentences, nose-breathing is close. Your own tested HR beats any formula."), open && React.createElement("div", {
    style: {
      marginTop: 12,
      borderTop: "1px solid #3a2e00",
      paddingTop: 12
    }
  }, React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(2,1fr)",
      gap: 10
    }
  }, fields.map(([k, label, ph]) => React.createElement("div", {
    key: k
  }, React.createElement("label", null, label), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: String(ph),
    value: hrSet[k] ?? "",
    onChange: e => onSave(k, e.target.value)
  })))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 8
    }
  }, "Order of trust: talk test → your tested HR → the standard band. A blank Zone 2 field is ", Z2_RANGE, " bpm. Zone 1 tops out at ", Z2_LO - 1, ". Zone 3 starts at ", Z2_HI + 1, ". Saved as you type.")));
}
