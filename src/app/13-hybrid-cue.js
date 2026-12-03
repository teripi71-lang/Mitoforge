function hybridCue(last, ex) {
  if (!last) return null;
  const reps = last.sets.map(s => Number(s.reps) || 0);
  const rirs = last.sets.filter(s => s.rir !== undefined && s.rir !== "").map(s => Number(s.rir));
  const loads = [...new Set(last.sets.map(s => String(s.weight || "")))];
  const top = Math.max(...last.sets.map(s => Number(s.weight) || 0));
  if (rirs.some(r => r < 1)) return {
    c: "var(--accent)",
    t: "A set went to 0 in reserve. Keep this load and stop 1 to 3 clean reps short."
  };
  if (ex.hi && loads.length === 1 && reps.every(r => r >= Number(ex.hi))) {
    if (ex.ceiling && top >= Number(ex.ceiling)) return {
      c: "var(--yellow)",
      t: `Top of the range at your ${ex.ceiling} lb ceiling. Progress with reps or a slower tempo, not load.`
    };
    return {
      c: "var(--green)",
      t: `Every round reached ${ex.hi}. Add load and drop back to ${ex.lo}.`
    };
  }
  return {
    c: "var(--label)",
    t: `Same load. Build every round toward ${ex.hi}.`
  };
}
function hybFinisherText(f) {
  if (!f) return "";
  const parts = [];
  (f.items || []).forEach(it => {
    if (it.kind === "carry") {
      const s = (it.sets || []).filter(x => x.w || x.d || x.t);
      if (s.length) parts.push(`${it.label}: ${s.map(x => `${x.w || "?"}lb ${x.d || ""}${x.t ? ` in ${x.t} s` : ""}`.trim()).join(", ")}`);
    } else if (it.kind === "z2" && it.min) parts.push(`${it.label} ${it.min} min${it.avgHR ? ` at ${it.avgHR} bpm` : ""}`);else if (it.min) parts.push(`${it.label} ${it.min} min${it.distance ? `, ${it.distance} ${it.distanceUnit || "mi"}` : ""}${it.elev ? `, ${it.elev} ft climbed` : ""}`);
  });
  if (f.carries && f.carries.length) parts.push(`carries ${f.carries.map(c => `${c.w || "?"}lb ${c.d || ""}`.trim()).join(", ")}`);
  if (f.bikeMin) parts.push(`bike ${f.bikeMin} min`);
  if (f.yinMin) parts.push(`yin ${f.yinMin} min`);
  return parts.join(" · ");
}
function HybridSession({
  profile,
  log,
  exercises,
  onLog,
  onNewExercise
}) {
  const pid = profile?.id;
  const {
    draft,
    saveDraft,
    clearDraft
  } = useDraft(`mf_draft_hybrid_${pid || "default"}`);
  const [plan, setPlan] = useState(() => normHybridPlan(loadLS(HYBRID_PLAN_KEY(pid), null), exercises));
  const [plans, setPlans] = useState(() => loadLS(HYBRID_PLANS_KEY(pid), []));
  const dlSet = mfDeloadSet(pid),
    inDeload = dlSet.weeks.includes(mfWeekOf(todayStr()));
  const blank = ex => {
    const l = hybridLast(log, ex.name, dlSet.weeks);
    return {
      w: l ? String(l.sets[0].weight || "") : "",
      r: "",
      rir: ""
    };
  };
  const prefill = p => {
    const d = {};
    p.blocks.forEach(b => {
      d[b.id] = Array.from({
        length: b.rounds
      }, () => {
        const row = {};
        b.ex.forEach(ex => {
          row[ex.id] = blank(ex);
        });
        return row;
      });
    });
    return d;
  };
  const okDraft = draft?.data && Object.values(draft.data).every(rows => Array.isArray(rows) && rows.every(r => r && !Array.isArray(r)));
  const [data, setData] = useState(() => okDraft ? draft.data : prefill(plan));
  const [fin, setFin] = useState(() => draft?.fin || {});
  const [date, setDate] = useState(() => mfDraftDate(draft));
  mfUseFreshDate(date, setDate);
  const [armCheck, setArmCheck] = useState(draft?.armCheck ?? "");
  const [mins, setMins] = useState(draft?.mins || "");
  const [notes, setNotes] = useState(draft?.notes || "");
  const [done, setDone] = useState(() => draft?.done || {});
  const [editing, setEditing] = useState(null);
  const [swap, setSwap] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [editFin, setEditFin] = useState(false);
  const [editWarm, setEditWarm] = useState(false);
  const [editCool, setEditCool] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [planName, setPlanName] = useState("");
  const [error, setError] = useState("");
  const [clock, setClock] = useState(() => window.__mfHybClock || null);
  const [rest, setRest] = useState(() => window.__mfHybRest || null);
  const [, setTick] = useState(0);
  const strList = loadLS(pid ? pk(pid, "str") : "_", DEFAULT_STR_EX);
  const options = [...new Set([...strList, ...(exercises || []), ...plan.blocks.flatMap(b => b.ex.map(e => e.name))])];
  const order = hybOrder(plan);
  const cell = (bid, ri, exId) => data[bid] && data[bid][ri] && data[bid][ri][exId] || {
    w: "",
    r: "",
    rir: ""
  };
  const anyReps = Object.values(data).some(rows => (rows || []).some(row => Object.values(row || {}).some(c => c && c.r)));
  useEffect(() => {
    window.__mfHybClock = clock;
    window.__mfHybRest = rest;
    if (!clock && !rest) return;
    const t = setInterval(() => setTick(x => x + 1), 500);
    return () => clearInterval(t);
  }, [clock, rest]);
  useEffect(() => {
    if (rest && !rest.beeped && Date.now() - rest.t0 >= rest.ms) {
      try {
        playBeep(880, 0.5, 0.5);
        setTimeout(() => playBeep(660, 0.5, 0.5), 350);
      } catch {}
      try {
        navigator.vibrate && navigator.vibrate([300, 120, 300]);
      } catch {}
      setRest(x => x ? {
        ...x,
        beeped: true
      } : x);
    }
  });
  useEffect(() => {
    if (anyReps || notes || Object.keys(fin).length) saveDraft({
      data,
      fin,
      date,
      armCheck,
      mins,
      notes,
      done
    });
  }, [data, fin, date, armCheck, mins, notes, done]);
  useEffect(() => {
    if (!anyReps) setData(prefill(plan));
  }, [(log || []).length]);
  const setCell = (bid, ri, exId, f, v) => setData(d => {
    const rows = [...(d[bid] || [])];
    while (rows.length <= ri) rows.push({});
    rows[ri] = {
      ...rows[ri],
      [exId]: {
        ...(rows[ri][exId] || {
          w: "",
          r: "",
          rir: ""
        }),
        [f]: v
      }
    };
    return {
      ...d,
      [bid]: rows
    };
  });
  const applyPlan = (p, resetEx) => {
    setPlan(p);
    if (pid) saveLS(HYBRID_PLAN_KEY(pid), p);
    setData(d => {
      const n = {};
      p.blocks.forEach(b => {
        const rows = d[b.id] || [];
        n[b.id] = Array.from({
          length: b.rounds
        }, (_, ri) => {
          const row = {};
          b.ex.forEach(ex => {
            row[ex.id] = ex.id !== resetEx && rows[ri] && rows[ri][ex.id] || blank(ex);
          });
          return row;
        });
      });
      return n;
    });
  };
  const updBlock = (bid, patch) => applyPlan({
    ...plan,
    blocks: plan.blocks.map(b => b.id === bid ? {
      ...b,
      ...patch
    } : b)
  });
  const updEx = (bid, exId, patch) => applyPlan({
    ...plan,
    blocks: plan.blocks.map(b => b.id === bid ? {
      ...b,
      ex: b.ex.map(e => e.id === exId ? {
        ...e,
        ...patch
      } : e)
    } : b)
  }, patch.name ? exId : null);
  const addEx = bid => {
    const b = plan.blocks.find(x => x.id === bid);
    if (!b || b.ex.length >= 4) return;
    const id = hybUid();
    applyPlan({
      ...plan,
      blocks: plan.blocks.map(x => x.id === bid ? {
        ...x,
        ex: [...x.ex, {
          id,
          name: options[0] || "KB Swing",
          lo: 8,
          hi: 10,
          ceiling: ""
        }]
      } : x)
    });
    setSwap(bid + ":" + id);
  };
  const delEx = (bid, exId) => {
    const b = plan.blocks.find(x => x.id === bid);
    if (!b) return;
    if (b.ex.length <= 1) {
      delBlock(bid);
      return;
    }
    applyPlan({
      ...plan,
      blocks: plan.blocks.map(x => x.id === bid ? {
        ...x,
        ex: x.ex.filter(e => e.id !== exId)
      } : x)
    });
    setConfirmDel(null);
  };
  const moveEx = (bid, exId, dir) => {
    const b = plan.blocks.find(x => x.id === bid);
    if (!b) return;
    const i = b.ex.findIndex(e => e.id === exId),
      j = i + dir;
    if (i < 0 || j < 0 || j >= b.ex.length) return;
    const a = [...b.ex];
    [a[i], a[j]] = [a[j], a[i]];
    applyPlan({
      ...plan,
      blocks: plan.blocks.map(x => x.id === bid ? {
        ...x,
        ex: a
      } : x)
    });
  };
  const addBlock = () => {
    const id = hybUid(),
      exId = hybUid();
    const o = [...order];
    const fi = [o.indexOf("finisher"), o.indexOf("cooldown")].filter(x => x >= 0).sort((p, q) => p - q)[0];
    o.splice(fi === undefined ? o.length : fi, 0, id);
    applyPlan({
      ...plan,
      order: o,
      blocks: [...plan.blocks, {
        id,
        name: "Block " + String.fromCharCode(65 + plan.blocks.length),
        rounds: 3,
        restSec: 90,
        ex: [{
          id: exId,
          name: options[0] || "KB Swing",
          lo: 8,
          hi: 10,
          ceiling: ""
        }]
      }]
    });
    setEditing(id);
    setSwap(id + ":" + exId);
  };
  const delBlock = bid => {
    applyPlan({
      ...plan,
      blocks: plan.blocks.filter(b => b.id !== bid),
      order: order.filter(t => t !== bid)
    });
    setConfirmDel(null);
    setEditing(null);
  };
  const setOrder = o => applyPlan({
    ...plan,
    order: o,
    blocks: o.filter(t => !(t in HYB_SECTION_NAMES)).map(id => plan.blocks.find(b => b.id === id)).filter(Boolean)
  });
  const moveSec = (tok, dir) => {
    const o = [...order],
      i = o.indexOf(tok),
      j = i + dir;
    if (i < 0 || j < 0 || j >= o.length) return;
    if (tok === "warmup" || o[j] === "warmup") return;
    [o[i], o[j]] = [o[j], o[i]];
    setOrder(o);
  };
  const dropSec = tok => {
    applyPlan({
      ...plan,
      order: order.filter(t => t !== tok)
    });
    setConfirmDel(null);
  };
  const addSec = tok => {
    let o;
    if (tok === "warmup") o = ["warmup", ...order];else if (tok === "finisher") {
      const ci = order.indexOf("cooldown");
      o = ci >= 0 ? [...order.slice(0, ci), "finisher", ...order.slice(ci)] : [...order, "finisher"];
    } else o = [...order, "cooldown"];
    applyPlan({
      ...plan,
      order: o
    });
  };
  const listOf = w => plan[w] || [];
  const setList = (w, arr) => applyPlan({
    ...plan,
    [w]: arr
  });
  const updItem = (w, id, patch) => setList(w, listOf(w).map(f => f.id === id ? {
    ...f,
    ...patch
  } : f));
  const addItem = (w, p) => setList(w, [...listOf(w), {
    id: hybUid(),
    label: p.label,
    kind: p.kind,
    ...(p.kind === "carry" ? {
      sets: 2
    } : {
      hint: p.hint || ""
    })
  }]);
  const delItem = (w, id) => setList(w, listOf(w).filter(f => f.id !== id));
  const moveItem = (w, id, dir) => {
    const a = [...listOf(w)],
      i = a.findIndex(f => f.id === id),
      j = i + dir;
    if (i < 0 || j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setList(w, a);
  };
  const moveItemTo = (w, id, o) => {
    const it = listOf(w).find(f => f.id === id);
    if (!it || !(o in HYB_SECTION_NAMES) || o === w) return;
    const next = {
      ...plan,
      [w]: listOf(w).filter(f => f.id !== id),
      [o]: [...listOf(o), it]
    };
    let ord = hybOrder(next);
    if (!ord.includes(o)) ord = o === "warmup" ? [o, ...ord] : [...ord, o];
    applyPlan({
      ...next,
      order: ord
    });
  };
  const finVal = id => fin[id] || {};
  const setFinSet = (id, i, f, v) => setFin(x => {
    const cur = x[id] || {};
    const sets = [...(cur.sets || [])];
    while (sets.length <= i) sets.push({
      w: "",
      d: ""
    });
    sets[i] = {
      ...sets[i],
      [f]: v
    };
    return {
      ...x,
      [id]: {
        ...cur,
        sets
      }
    };
  });
  const savePlanAs = () => {
    const nm = planName.trim();
    if (!nm) return;
    const next = [...plans.filter(p => p.name !== nm), {
      ...plan,
      name: nm
    }];
    setPlans(next);
    if (pid) saveLS(HYBRID_PLANS_KEY(pid), next);
    applyPlan({
      ...plan,
      name: nm
    });
    setPlanName("");
  };
  const loadPlan = p => {
    const n = normHybridPlan(p, exercises);
    setPlan(n);
    if (pid) saveLS(HYBRID_PLAN_KEY(pid), n);
    setData(prefill(n));
    setDone({});
    setFin({});
    setShowPlans(false);
  };
  const delPlan = nm => {
    const next = plans.filter(p => p.name !== nm);
    setPlans(next);
    if (pid) saveLS(HYBRID_PLANS_KEY(pid), next);
  };
  const elapsed = clock ? Math.floor((Date.now() - clock.t0) / 1000) : 0;
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const restLeft = rest ? Math.max(0, Math.ceil((rest.ms - (Date.now() - rest.t0)) / 1000)) : 0;
  const roundDone = b => {
    const n = (done[b.id] || 0) + 1;
    setDone(x => ({
      ...x,
      [b.id]: n
    }));
    if (n < b.rounds && Number(b.restSec) > 0) setRest({
      bid: b.id,
      round: n,
      t0: Date.now(),
      ms: Number(b.restSec) * 1000,
      beeped: false
    });else setRest(null);
  };
  const reset = () => {
    setData(prefill(plan));
    setFin({});
    setArmCheck("");
    setMins("");
    setNotes("");
    setDone({});
    setClock(null);
    setRest(null);
    setDate(todayStr());
    clearDraft();
  };
  const handleSubmit = () => {
    const items = [];
    plan.blocks.forEach(b => b.ex.forEach((ex, xi) => {
      const sets = Array.from({
        length: b.rounds
      }, (_, ri) => {
        const c = cell(b.id, ri, ex.id);
        return {
          id: ri + 1,
          weight: c.w,
          reps: c.r,
          ...(c.rir !== "" && c.rir !== undefined ? {
            rir: c.rir
          } : {})
        };
      }).filter(s => s.reps);
      if (sets.length) items.push({
        id: Date.now() + items.length * 1000 + Math.random(),
        exercise: ex.name,
        armMode: "double",
        sets,
        block: b.name,
        slot: xi + 1,
        repLo: ex.lo,
        repHi: ex.hi,
        perSide: !!ex.perSide,
        ...(ex.addBw ? {
          addBw: true
        } : {})
      });
    }));
    const inc = w => order.includes(w) ? plan[w] || [] : [];
    const finItems = hybMkItems(inc("finisher"), fin),
      warmItems = hybMkItems(inc("warmup"), fin),
      coolItems = hybMkItems(inc("cooldown"), fin);
    if (!items.length && !finItems.length && !warmItems.length && !coolItems.length) {
      setError("Enter reps for at least one round, or a warm-up, finisher or cool-down item.");
      return;
    }
    const also = [...hybZ2Entries(inc("warmup"), fin, date, "warm-up in a Hybrid session"), ...hybZ2Entries(inc("finisher"), fin, date, "finisher in a Hybrid session"), ...hybZ2Entries(inc("cooldown"), fin, date, "cool-down in a Hybrid session")];
    setError("");
    const total = mins ? Number(mins) : clock ? Math.max(1, Math.round((Date.now() - clock.t0) / 60000)) : null;
    onLog({
      type: "kb",
      layout: "hybrid",
      date,
      exercise: "Hybrid Session",
      circuitItems: items,
      planName: plan.name || "",
      blocks: plan.blocks.map(b => ({
        name: b.name,
        restSec: Number(b.restSec) || 0,
        pair: b.ex.map(e => e.name)
      })),
      finisher: {
        items: finItems
      },
      hybWarmup: {
        items: warmItems
      },
      hybCooldown: {
        items: coolItems
      },
      __also: also,
      sectionOrder: order.map(t => HYB_SECTION_NAMES[t] || (plan.blocks.find(b => b.id === t) || {}).name || t),
      armCheck: armCheck === "" ? null : Number(armCheck),
      durationMin: total,
      warmup: null,
      notes,
      isZ2: false,
      sets: [],
      startHR: null,
      roundHRs: []
    });
    reset();
  };
  const num = {
    width: "100%",
    minWidth: 0,
    padding: "6px 6px",
    fontSize: 14,
    textAlign: "center"
  };
  const sub = {
    fontSize: 11,
    fontWeight: 400,
    color: "var(--muted)",
    fontFamily: "var(--font-mono)"
  };
  const panel = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 4,
    padding: 12,
    marginBottom: 12
  };
  const itemsCard = w => {
    const title = HYB_SECTION_NAMES[w],
      oi = order.indexOf(w);
    const ed = w === "warmup" ? editWarm : w === "cooldown" ? editCool : editFin;
    const setEd = w === "warmup" ? setEditWarm : w === "cooldown" ? setEditCool : setEditFin;
    const footer = React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        borderTop: "1px solid var(--border)",
        paddingTop: 10,
        marginTop: 10
      }
    }, oi > (order[0] === "warmup" ? 1 : 0) && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => moveSec(w, -1)
    }, "↑ Move section up"), oi < order.length - 1 && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => moveSec(w, 1)
    }, "↓ Move section down"), confirmDel === w ? React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--accent)",
        display: "flex",
        alignItems: "center",
        gap: 6
      }
    }, "Remove the ", title.toLowerCase(), "? ", React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "var(--accent)",
        color: "#fff"
      },
      onClick: () => dropSec(w)
    }, "Yes"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => setConfirmDel(null)
    }, "No")) : React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setConfirmDel(w)
    }, React.createElement(IconTrash, null), " Remove section"));
    return React.createElement(HybSectionCard, {
      key: w,
      title: title,
      sub: HYB_SECTION_SUBS[w],
      items: listOf(w),
      setItems: arr => setList(w, arr),
      fin: fin,
      setFin: setFin,
      ed: ed,
      setEd: setEd,
      moveTargets: Object.keys(HYB_SECTION_NAMES).filter(t => t !== w && t !== "warmup").map(t => [t, "→ " + HYB_SECTION_NAMES[t]]),
      onMoveTo: (id, t) => moveItemTo(w, id, t),
      footer: footer,
      ...(w === "warmup" ? {
        simple: true,
        onRemove: () => dropSec("warmup"),
        empty: "No warm-up yet. Pick an exercise below, then enter the minutes."
      } : {})
    });
  };
  return React.createElement("div", null, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head",
    style: {
      justifyContent: "space-between"
    }
  }, React.createElement("span", null, "Session ", React.createElement("span", {
    style: sub
  }, "· plan: ", plan.name || "custom")), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      whiteSpace: "nowrap",
      flexShrink: 0
    },
    onClick: () => setShowPlans(s => !s)
  }, showPlans ? "▲ Done" : "▼ Plans")), showPlans && React.createElement("div", {
    style: panel
  }, plans.length === 0 && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 10
    }
  }, "No saved plans yet. Set the blocks up the way you want, then save the layout under a name."), plans.map(p => React.createElement("div", {
    key: p.name,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700
    }
  }, p.name, " ", React.createElement("span", {
    style: sub
  }, "· ", p.blocks.length, " blocks")), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--accent)",
      color: "#fff"
    },
    onClick: () => loadPlan(p)
  }, "Load"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    "aria-label": `Delete plan ${p.name}`,
    onClick: () => delPlan(p.name)
  }, React.createElement(IconTrash, null)))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 6
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "Name this layout (e.g. Saturday hybrid)",
    value: planName,
    onChange: e => setPlanName(e.target.value),
    style: {
      flex: 1
    }
  }), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: savePlanAs
  }, "Save")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      marginTop: 8
    },
    onClick: () => loadPlan(defaultHybridPlan(exercises))
  }, "Load the starting plan")), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Date"), React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Session length (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: clock ? String(Math.max(1, Math.round(elapsed / 60))) : "from clock",
    value: mins,
    onChange: e => setMins(e.target.value)
  }))), !clock ? React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setClock({
      t0: Date.now()
    })
  }, "▶ Start session clock") : React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 28,
      fontWeight: 900,
      color: "var(--teal)",
      fontVariantNumeric: "tabular-nums"
    }
  }, fmt(elapsed)), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    onClick: () => {
      setMins(String(Math.max(1, Math.round(elapsed / 60))));
      setClock(null);
    }
  }, "Stop and keep the time"))), !order.includes("warmup") && React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      width: "100%",
      marginBottom: 16,
      justifyContent: "center",
      borderColor: "var(--teal)",
      color: "var(--teal)"
    },
    onClick: () => addSec("warmup")
  }, React.createElement(IconPlus, null), " Add a warm-up"), order.map(tok => {
    if (tok in HYB_SECTION_NAMES) return itemsCard(tok);
    const b = plan.blocks.find(x => x.id === tok);
    if (!b) return null;
    const bi = plan.blocks.indexOf(b);
    const dn = done[b.id] || 0,
      L = String.fromCharCode(65 + bi);
    return React.createElement("div", {
      className: "card",
      key: b.id
    }, React.createElement("div", {
      className: "card-head",
      style: {
        justifyContent: "space-between"
      }
    }, React.createElement("span", null, b.name, " ", React.createElement("span", {
      style: sub
    }, "· ", b.rounds, " rounds · ", b.restSec, "s rest")), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      style: {
        whiteSpace: "nowrap",
        flexShrink: 0
      },
      onClick: () => {
        setEditing(e => e === b.id ? null : b.id);
        setConfirmDel(null);
      }
    }, editing === b.id ? "▲ Done" : "▼ Edit")), editing === b.id && React.createElement("div", {
      style: panel
    }, React.createElement("div", {
      className: "form-row",
      style: {
        gridTemplateColumns: "2fr 1fr 1fr"
      }
    }, React.createElement("div", null, React.createElement("label", null, "Block name"), React.createElement("input", {
      type: "text",
      value: b.name,
      onChange: e => updBlock(b.id, {
        name: e.target.value
      })
    })), React.createElement("div", null, React.createElement("label", null, "Rounds"), React.createElement("input", {
      type: "number",
      min: "1",
      max: "8",
      value: b.rounds,
      onChange: e => updBlock(b.id, {
        rounds: Math.min(8, Math.max(1, Number(e.target.value) || 1))
      })
    })), React.createElement("div", null, React.createElement("label", null, "Rest (sec)"), React.createElement("input", {
      type: "number",
      min: "0",
      value: b.restSec,
      onChange: e => updBlock(b.id, {
        restSec: e.target.value
      })
    }))), b.ex.map((ex, xi) => React.createElement("div", {
      key: ex.id,
      style: {
        borderTop: "1px solid var(--border)",
        paddingTop: 10,
        marginBottom: 10
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        marginBottom: 6
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 13,
        fontWeight: 700,
        minWidth: 0
      }
    }, L, xi + 1, " ", ex.name), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexShrink: 0,
        alignItems: "center",
        flexWrap: "wrap",
        justifyContent: "flex-end"
      }
    }, xi > 0 && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      "aria-label": `Move ${ex.name} up`,
      onClick: () => moveEx(b.id, ex.id, -1)
    }, "↑"), xi < b.ex.length - 1 && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      "aria-label": `Move ${ex.name} down`,
      onClick: () => moveEx(b.id, ex.id, 1)
    }, "↓"), b.ex.length > 1 ? React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => delEx(b.id, ex.id)
    }, React.createElement(IconTrash, null), " Remove") : confirmDel === "ex:" + ex.id ? React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--accent)"
      }
    }, "Last one, so the block goes too. ", React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "var(--accent)",
        color: "#fff"
      },
      onClick: () => delEx(b.id, ex.id)
    }, "Yes"), " ", React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => setConfirmDel(null)
    }, "No")) : React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setConfirmDel("ex:" + ex.id)
    }, React.createElement(IconTrash, null), " Remove"))), React.createElement("div", {
      className: "form-row",
      style: {
        gridTemplateColumns: "1fr 1fr 1fr",
        marginBottom: 6
      }
    }, React.createElement("div", null, React.createElement("label", null, "Reps from"), React.createElement("input", {
      type: "number",
      min: "1",
      value: ex.lo,
      onChange: e => updEx(b.id, ex.id, {
        lo: e.target.value
      })
    })), React.createElement("div", null, React.createElement("label", null, "Reps to"), React.createElement("input", {
      type: "number",
      min: "1",
      value: ex.hi,
      onChange: e => updEx(b.id, ex.id, {
        hi: e.target.value
      })
    })), React.createElement("div", null, React.createElement("label", null, "Load ceiling"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "none",
      value: ex.ceiling,
      onChange: e => updEx(b.id, ex.id, {
        ceiling: e.target.value
      })
    }))), React.createElement("label", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        textTransform: "none",
        letterSpacing: 0
      }
    }, React.createElement("input", {
      type: "checkbox",
      checked: !!ex.perSide,
      onChange: e => updEx(b.id, ex.id, {
        perSide: e.target.checked
      }),
      style: {
        width: "auto"
      }
    }), " Reps are per side"), React.createElement("label", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        textTransform: "none",
        letterSpacing: 0,
        marginTop: 6
      }
    }, React.createElement("input", {
      type: "checkbox",
      checked: !!ex.addBw,
      onChange: e => updEx(b.id, ex.id, {
        addBw: e.target.checked
      }),
      style: {
        width: "auto"
      }
    }), " Weight is added to my bodyweight (enter only the extra weight)"))), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        borderTop: "1px solid var(--border)",
        paddingTop: 10
      }
    }, order.indexOf(b.id) > 0 && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => moveSec(b.id, -1)
    }, "↑ Move up"), order.indexOf(b.id) < order.length - 1 && React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => moveSec(b.id, 1)
    }, "↓ Move down"), confirmDel === b.id ? React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--accent)",
        display: "flex",
        alignItems: "center",
        gap: 6
      }
    }, "Remove this block? ", React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "var(--accent)",
        color: "#fff"
      },
      onClick: () => delBlock(b.id)
    }, "Yes"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => setConfirmDel(null)
    }, "No")) : React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setConfirmDel(b.id)
    }, React.createElement(IconTrash, null), " Remove block"))), b.ex.map((ex, xi) => {
      const last = hybridLast(log, ex.name, dlSet.weeks),
        key = b.id + ":" + ex.id;
      const cue = inDeload ? {
        c: "var(--teal)",
        t: `Deload week: about ${dlSet.setsPct}% of the rounds${last && Number(last.sets[0].weight) > 0 ? ` at about ${Math.max(5, Math.round(Math.max(...last.sets.map(x => Number(x.weight) || 0)) * dlSet.loadPct / 100 / 5) * 5)} lb (${dlSet.loadPct}% of ${Math.max(...last.sets.map(x => Number(x.weight) || 0))})` : ""}, 3 or more reps in reserve.`
      } : hybridCue(last, ex);
      return React.createElement("div", {
        key: ex.id,
        style: {
          marginBottom: 10
        }
      }, React.createElement("div", {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8
        }
      }, React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0,
          fontFamily: "var(--font-head)",
          fontSize: 15,
          fontWeight: 700,
          color: "var(--text)"
        }
      }, React.createElement("span", {
        style: {
          color: xi % 2 === 0 ? "var(--accent2)" : "var(--purple)"
        }
      }, L, xi + 1), " ", ex.name, React.createElement("span", {
        style: sub
      }, " · ", ex.lo, "–", ex.hi, " reps", ex.perSide ? " per side" : "", ex.ceiling ? ` · ceiling ${ex.ceiling} lb` : "")), React.createElement("button", {
        className: "btn btn-secondary btn-sm",
        style: {
          flexShrink: 0
        },
        onClick: () => setSwap(s => s === key ? null : key)
      }, swap === key ? "Cancel" : "Swap")), swap === key && React.createElement("div", {
        style: {
          display: "flex",
          marginTop: 6
        }
      }, React.createElement(ExerciseSearch, {
        exercises: options,
        onAdd: name => {
          updEx(b.id, ex.id, {
            name
          });
          setSwap(null);
        },
        onNewExercise: name => {
          if (onNewExercise) onNewExercise(name);
        },
        placeholder: "Search or type a new exercise..."
      })), last ? React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--label)",
          marginTop: 2
        }
      }, "Last (", fmtDate(last.date), "): ", last.sets.map(s => `${s.weight || "?"}×${s.reps}${s.rir !== undefined && s.rir !== "" ? ` (${s.rir} left)` : ""}`).join(", ")) : React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)",
          marginTop: 2
        }
      }, "No earlier session logged for this exercise."), ex.addBw && React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--muted)",
          marginTop: 2
        }
      }, "Enter the added weight only (0 = bodyweight). Your bodyweight is not included."), cue && React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: cue.c,
          marginTop: 2
        }
      }, cue.t));
    }), b.ex.length < 4 && React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        marginBottom: 10
      },
      onClick: () => addEx(b.id)
    }, React.createElement(IconPlus, null), " Add an exercise to this block"), React.createElement("table", {
      className: "interval-table",
      style: {
        tableLayout: "fixed"
      }
    }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
      style: {
        width: 34
      }
    }, "Rd"), React.createElement("th", {
      style: {
        width: 34
      }
    }), React.createElement("th", null, "Lbs"), React.createElement("th", null, "Reps"), React.createElement("th", {
      title: "Reps in reserve: clean reps you had left"
    }, "RIR"))), React.createElement("tbody", null, Array.from({
      length: b.rounds
    }, (_, ri) => b.ex.map((ex, xi) => {
      const c = cell(b.id, ri, ex.id);
      return React.createElement("tr", {
        key: ri + "-" + ex.id,
        style: ri < dn ? {
          opacity: .6
        } : {}
      }, xi === 0 && React.createElement("td", {
        rowSpan: b.ex.length
      }, React.createElement("span", {
        className: "set-num"
      }, ri < dn ? "✓" : "#" + (ri + 1))), React.createElement("td", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: xi % 2 === 0 ? "var(--accent2)" : "var(--purple)"
        }
      }, L, xi + 1), React.createElement("td", null, React.createElement("input", {
        type: "number",
        min: "0",
        style: num,
        "aria-label": `${ex.name} round ${ri + 1} weight`,
        value: c.w,
        onChange: e => setCell(b.id, ri, ex.id, "w", e.target.value)
      })), React.createElement("td", null, React.createElement("input", {
        type: "number",
        min: "0",
        style: num,
        "aria-label": `${ex.name} round ${ri + 1} reps`,
        placeholder: `${ex.lo}-${ex.hi}`,
        value: c.r,
        onChange: e => setCell(b.id, ri, ex.id, "r", e.target.value)
      })), React.createElement("td", null, React.createElement("input", {
        type: "number",
        min: "0",
        max: "10",
        style: num,
        "aria-label": `${ex.name} round ${ri + 1} reps in reserve`,
        placeholder: "–",
        value: c.rir,
        onChange: e => setCell(b.id, ri, ex.id, "rir", e.target.value)
      })));
    })))), rest && rest.bid === b.id ? React.createElement("div", {
      style: {
        textAlign: "center"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: restLeft ? "var(--yellow)" : "var(--green)",
        letterSpacing: 1,
        textTransform: "uppercase"
      }
    }, restLeft ? `Rest after round ${rest.round}` : `Rest done. Start round ${rest.round + 1}`), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 64,
        fontWeight: 900,
        color: restLeft ? "var(--yellow)" : "var(--green)",
        lineHeight: 1.05,
        fontVariantNumeric: "tabular-nums"
      }
    }, fmt(restLeft)), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setRest(null)
    }, restLeft ? "Skip rest" : "Clear")) : dn < b.rounds ? React.createElement("button", {
      className: "btn btn-yellow",
      style: {
        width: "100%",
        padding: "14px 12px",
        fontSize: 16
      },
      onClick: () => roundDone(b)
    }, dn + 1 < b.rounds ? `Round ${dn + 1} done: start ${b.restSec}s rest` : `Round ${dn + 1} done: finish ${b.name}`) : React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--green)"
      }
    }, b.name, " finished. ", React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setDone(x => ({
        ...x,
        [b.id]: 0
      }))
    }, "Reset rounds")));
  }), React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      width: "100%",
      marginBottom: 16,
      justifyContent: "center"
    },
    onClick: addBlock
  }, React.createElement(IconPlus, null), " Add a block"), (!order.includes("finisher") || !order.includes("cooldown")) && React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 16
    }
  }, !order.includes("finisher") && React.createElement("button", {
    className: "btn btn-secondary",
    onClick: () => addSec("finisher")
  }, React.createElement(IconPlus, null), " Add a finisher"), !order.includes("cooldown") && React.createElement("button", {
    className: "btn btn-secondary",
    onClick: () => addSec("cooldown")
  }, React.createElement(IconPlus, null), " Add a cool-down")), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Arm check and notes"), React.createElement("label", null, "Arm right after the session (0 = nothing, 10 = worst)"), React.createElement("input", {
    type: "number",
    min: "0",
    max: "10",
    placeholder: "0-10",
    value: armCheck,
    onChange: e => setArmCheck(e.target.value),
    style: {
      marginBottom: 12
    }
  }), React.createElement("label", null, "Notes"), React.createElement("input", {
    type: "text",
    placeholder: "Swings right after pressing, tempo, anything unusual...",
    value: notes,
    onChange: e => setNotes(e.target.value)
  })), React.createElement("div", {
    className: "submit-section",
    style: {
      borderColor: "var(--purple)"
    }
  }, React.createElement("div", null, React.createElement("div", {
    className: "submit-info"
  }, React.createElement("strong", null, "Hybrid Session"), " · ", plan.blocks.length, " block", plan.blocks.length !== 1 ? "s" : "", " · ", fmtDate(date)), error && React.createElement("div", {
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
  }, anyReps && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      color: "var(--muted)"
    },
    onClick: reset
  }, "Discard Draft"), React.createElement("button", {
    className: "btn btn-green",
    onClick: handleSubmit
  }, React.createElement(IconCheck, null), " Log Hybrid"))));
}
