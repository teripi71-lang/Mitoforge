const HYBRID_PLAN_KEY = id => `mf_${id}_hybrid_plan`;
const HYBRID_PLANS_KEY = id => `mf_${id}_hybrid_plans`;
const hybUid = () => Math.random().toString(36).slice(2, 8);
function mfKbLayoutDefault(id) {
  if (!id) return "circuit";
  const today = (loadSchedule(id) || {})[new Date().getDay()];
  if (today && /hybrid/i.test(today.label || "")) return "hybrid";
  return loadLS(pk(id, "kb_layout"), "circuit");
}
const HYB_ITEM_PRESETS = [{
  grp: "Carries and sled",
  label: "Farmer's carries",
  kind: "carry"
}, {
  grp: "Carries and sled",
  label: "Suitcase carries",
  kind: "carry"
}, {
  grp: "Carries and sled",
  label: "Rack carries",
  kind: "carry"
}, {
  grp: "Carries and sled",
  label: "Sled push",
  kind: "carry"
}, {
  grp: "Carries and sled",
  label: "Sled pull",
  kind: "carry"
}, {
  grp: "Machines and cardio",
  label: "Rowing machine",
  kind: "min",
  hint: "5"
}, {
  grp: "Machines and cardio",
  label: "SkiErg",
  kind: "min",
  hint: "5"
}, {
  grp: "Machines and cardio",
  label: "Treadmill walk",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Machines and cardio",
  label: "Incline walk",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Machines and cardio",
  label: "Recumbent bike",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Machines and cardio",
  label: "Elliptical",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Machines and cardio",
  label: "Stair climber",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Machines and cardio",
  label: "Jump rope",
  kind: "min",
  hint: "2-5"
}, {
  grp: "Machines and cardio",
  label: "TRX or band work",
  kind: "min",
  hint: "5"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Incline treadmill",
  kind: "z2",
  ex: "Recumbent Bike",
  hint: "20-65"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Stationary bike",
  kind: "z2",
  ex: "Stationary Bike",
  hint: "20-60"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Rowing machine",
  kind: "z2",
  ex: "Rowing Machine",
  hint: "20-45"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Recumbent bike",
  kind: "z2",
  ex: "Recumbent Bike",
  hint: "20-60"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Elliptical",
  kind: "z2",
  ex: "Elliptical",
  hint: "20-60"
}, {
  grp: "Zone 2 (also saves a Cardio entry)",
  label: "Zone 2: Pack walk",
  kind: "z2",
  ex: "Pack Walk",
  hint: "45-90"
}, {
  grp: "Recovery",
  label: "Sauna",
  kind: "min",
  hint: "15-20"
}, {
  grp: "Recovery",
  label: "Massage chair",
  kind: "min",
  hint: "10-15"
}, {
  grp: "Recovery",
  label: "Cold plunge",
  kind: "min",
  hint: "2-5"
}, {
  grp: "Recovery",
  label: "Foam rolling",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Recovery",
  label: "Static stretching",
  kind: "min",
  hint: "5-10"
}, {
  grp: "Recovery",
  label: "Yin",
  kind: "min",
  hint: "20-30"
}, {
  grp: "Recovery",
  label: "Bike flush",
  kind: "min",
  hint: "10-15"
}, {
  grp: "Recovery",
  label: "Mobility flow",
  kind: "min",
  hint: "5-10"
}];
const HYB_SECTION_NAMES = {
  warmup: "Warm-up",
  finisher: "Finisher",
  cooldown: "Cool-down"
};
const HYB_SECTION_SUBS = {
  warmup: "before the work",
  finisher: "kept out of the pairs",
  cooldown: "after the work, unless you move it"
};
function hybOrder(p) {
  const ids = (p.blocks || []).map(b => b.id);
  const base = Array.isArray(p.order) ? p.order : ["warmup", ...ids, "finisher", ...((p.cooldown || []).length ? ["cooldown"] : [])];
  const seen = new Set(),
    out = [];
  base.forEach(t => {
    if ((t in HYB_SECTION_NAMES || ids.includes(t)) && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  });
  ids.forEach(id => {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  });
  return out;
}
function hybFields(f) {
  if (!f || f.kind !== "min") return [];
  const l = (f.label || "").toLowerCase();
  if (/incline|hike/.test(l)) return ["dist", "elev"];
  if (/stair|climb/.test(l)) return ["elev"];
  if (/tread|walk|row|ski|run|jog/.test(l)) return ["dist"];
  return [];
}
function hybDistUnit(f) {
  return /row|ski/i.test(f && f.label || "") ? "m" : "mi";
}
function hybMkItems(list, fin) {
  return (list || []).map(f => {
    const v = fin[f.id] || {};
    if (f.kind === "carry") return {
      label: f.label,
      kind: "carry",
      sets: (v.sets || []).filter(x => x && (x.w || x.d || x.t))
    };
    if (f.kind === "z2") return {
      label: f.label,
      kind: "z2",
      ex: f.ex || "Recumbent Bike",
      min: v.min ? Number(v.min) : null,
      avgHR: v.avgHR || "",
      peakHR: v.peakHR || "",
      distance: v.distance || "",
      rpe: v.rpe || ""
    };
    return {
      label: f.label,
      kind: "min",
      min: v.min ? Number(v.min) : null,
      ...(v.dist ? {
        distance: String(v.dist),
        distanceUnit: hybDistUnit(f)
      } : {}),
      ...(v.elev ? {
        elev: Number(v.elev)
      } : {})
    };
  }).filter(f => f.kind === "carry" ? f.sets.length : f.min);
}
function hybZ2Entries(list, fin, date, where) {
  const out = [];
  (list || []).filter(f => f.kind === "z2").forEach(f => {
    const v = fin[f.id] || {},
      dur = Number(v.min);
    if (!dur) return;
    const ex = f.ex || "Recumbent Bike",
      low = ex.toLowerCase(),
      tm = low.includes("treadmill"),
      row = low.includes("row");
    const dist = v.distance || "",
      vert = tm && v.vert ? Number(v.vert) : null;
    out.push({
      type: "cardio",
      date,
      exercise: ex,
      duration: dur,
      avgHR: v.avgHR || "",
      startHR: v.startHR || "",
      endHR: v.endHR || "",
      peakHR: v.peakHR || "",
      speed: tm && dist ? Math.round(parseFloat(dist) / (dur / 60) * 100) / 100 : null,
      incline: null,
      grade: tm && dist && vert ? Math.round(vert / (parseFloat(dist) * 5280) * 1000) / 10 : null,
      distance: dist,
      distanceUnit: row ? "m" : "mi",
      verticalFt: vert,
      floors: null,
      stepRate: null,
      rpe: v.rpe || null,
      drift: v.startHR && v.endHR ? Math.round(parseFloat(v.endHR) - parseFloat(v.startHR)) : null,
      isZ2: true,
      yogaStyle: null,
      notes: `Zone 2 ${where}`,
      sets: []
    });
  });
  return out;
}
function HybSectionCard({
  title,
  sub,
  items,
  setItems,
  fin,
  setFin,
  ed,
  setEd,
  moveTargets,
  onMoveTo,
  footer,
  empty,
  simple,
  onRemove
}) {
  const fv = id => fin[id] || {};
  const setF = (id, patch) => setFin(x => ({
    ...x,
    [id]: {
      ...(x[id] || {}),
      ...patch
    }
  }));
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
  const upd = (id, patch) => setItems(items.map(f => f.id === id ? {
    ...f,
    ...patch
  } : f));
  const add = p => setItems([...items, {
    id: hybUid(),
    label: p.label,
    kind: p.kind,
    ...(p.kind === "carry" ? {
      sets: 2
    } : {
      hint: p.hint || ""
    }),
    ...(p.kind === "z2" ? {
      ex: p.ex || "Recumbent Bike"
    } : {})
  }]);
  const del = id => setItems(items.filter(f => f.id !== id));
  const move = (id, dir) => {
    const a = [...items],
      i = a.findIndex(f => f.id === id),
      j = i + dir;
    if (i < 0 || j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setItems(a);
  };
  const panel = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 4,
    padding: 12,
    marginBottom: 12
  };
  const subS = {
    fontSize: 11,
    fontWeight: 400,
    color: "var(--muted)",
    fontFamily: "var(--font-mono)"
  };
  const pickable = p => !simple || p.kind === "min";
  const groups = [...new Set(HYB_ITEM_PRESETS.filter(pickable).map(p => p.grp))];
  const edOn = !simple && ed;
  const simpleRow = (f, legacy) => React.createElement("div", {
    key: f.id,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "8px 0",
      borderTop: "1px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700
    }
  }, f.label), legacy ? React.createElement("span", {
    style: subS
  }, "carry or Zone 2: not used here") : React.createElement(React.Fragment, null, React.createElement("input", {
    type: "number",
    min: "0",
    inputMode: "decimal",
    placeholder: f.hint || "min",
    "aria-label": `${f.label} minutes`,
    style: {
      width: 84
    },
    value: fv(f.id).min || "",
    onChange: e => setF(f.id, {
      min: e.target.value
    })
  }), React.createElement("span", {
    style: subS
  }, "min")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    "aria-label": `Remove ${f.label}`,
    onClick: () => del(f.id)
  }, "✕"));
  const z2Opts = ["Incline Treadmill", "Stationary Bike", "Rowing Machine", "Recumbent Bike", "Elliptical", "Pack Walk"];
  const kindLabel = k => k === "carry" ? "Loaded carry" : k === "z2" ? "Zone 2 block" : "Timed item (minutes)";
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head",
    style: {
      justifyContent: "space-between"
    }
  }, React.createElement("span", null, title, " ", React.createElement("span", {
    style: subS
  }, "· ", sub)), simple ? onRemove && React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    "aria-label": `Remove the ${title.toLowerCase()}`,
    onClick: onRemove
  }, "✕") : React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      whiteSpace: "nowrap",
      flexShrink: 0
    },
    onClick: () => setEd(x => !x)
  }, ed ? "▲ Done" : "▼ Edit")), edOn && React.createElement("div", {
    style: panel
  }, items.map((f, fi) => React.createElement("div", {
    key: f.id,
    style: {
      borderTop: fi ? "1px solid var(--border)" : "none",
      paddingTop: fi ? 10 : 0,
      marginBottom: 10
    }
  }, React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: f.kind === "carry" ? "2fr 1fr" : "1fr",
      gap: 8,
      marginBottom: 6
    }
  }, React.createElement("div", null, React.createElement("label", null, kindLabel(f.kind)), React.createElement("input", {
    type: "text",
    value: f.label,
    onChange: e => upd(f.id, {
      label: e.target.value
    })
  })), f.kind === "carry" && React.createElement("div", null, React.createElement("label", null, "Sets"), React.createElement("input", {
    type: "number",
    min: "1",
    max: "6",
    value: f.sets || 2,
    onChange: e => upd(f.id, {
      sets: Math.min(6, Math.max(1, Number(e.target.value) || 1))
    })
  }))), f.kind === "z2" && React.createElement("div", {
    style: {
      marginBottom: 6
    }
  }, React.createElement("label", null, "Cardio machine"), React.createElement("select", {
    value: f.ex || "Recumbent Bike",
    onChange: e => upd(f.id, {
      ex: e.target.value
    })
  }, z2Opts.map(o => React.createElement("option", {
    key: o,
    value: o
  }, o)))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      alignItems: "center"
    }
  }, fi > 0 && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    "aria-label": `Move ${f.label} up`,
    onClick: () => move(f.id, -1)
  }, "↑"), fi < items.length - 1 && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    "aria-label": `Move ${f.label} down`,
    onClick: () => move(f.id, 1)
  }, "↓"), (moveTargets || []).length > 0 && React.createElement("select", {
    style: {
      width: "auto"
    },
    value: "",
    "aria-label": `Move ${f.label} to another section`,
    onChange: e => {
      if (e.target.value) onMoveTo(f.id, e.target.value);
    }
  }, React.createElement("option", {
    value: ""
  }, "Move to..."), moveTargets.map(([t, l]) => React.createElement("option", {
    key: t,
    value: t
  }, l))), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    "aria-label": `Remove ${f.label}`,
    onClick: () => del(f.id)
  }, React.createElement(IconTrash, null), " Remove")))), React.createElement("label", null, "Add from the list"), React.createElement("select", {
    value: "",
    onChange: e => {
      const p = HYB_ITEM_PRESETS[Number(e.target.value)];
      if (p) add(p);
    }
  }, React.createElement("option", {
    value: ""
  }, "Pick an item..."), groups.map(g => React.createElement("optgroup", {
    key: g,
    label: g
  }, HYB_ITEM_PRESETS.map((p, i) => p.grp === g ? React.createElement("option", {
    key: p.label,
    value: i
  }, p.label) : null)))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      marginTop: 8
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => add({
      label: "Loaded carry",
      kind: "carry"
    })
  }, React.createElement(IconPlus, null), " Custom carry"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => add({
      label: "New item",
      kind: "min"
    })
  }, React.createElement(IconPlus, null), " Custom timed item"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => add({
      label: "Zone 2: Incline treadmill",
      kind: "z2",
      ex: "Recumbent Bike",
      hint: "20-65"
    })
  }, React.createElement(IconPlus, null), " Zone 2 block")), footer), items.length === 0 && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 8
    }
  }, empty || `No ${title.toLowerCase()} items yet.`), !edOn && React.createElement("select", {
    value: "",
    "aria-label": `Add a ${title.toLowerCase()} item`,
    style: {
      marginBottom: 10,
      borderColor: "var(--teal)",
      color: "var(--teal)"
    },
    onChange: e => {
      const p = HYB_ITEM_PRESETS[Number(e.target.value)];
      if (p) add(p);
    }
  }, React.createElement("option", {
    value: ""
  }, "＋ Add a ", title.toLowerCase(), " item..."), groups.map(g => React.createElement("optgroup", {
    key: g,
    label: g
  }, HYB_ITEM_PRESETS.map((p, i) => p.grp === g && pickable(p) ? React.createElement("option", {
    key: p.label,
    value: i
  }, p.label) : null)))), items.map(f => {
    if (simple && f.kind !== "min") return null;
    if (f.kind === "carry") return Array.from({
      length: f.sets || 2
    }, (_, i) => React.createElement("div", {
      className: "form-row",
      style: /sled/i.test(f.label) ? {
        gridTemplateColumns: "1fr 1fr 1fr"
      } : {
        gridTemplateColumns: "1fr 1fr"
      },
      key: f.id + i
    }, React.createElement("div", null, React.createElement("label", null, f.label, " ", i + 1, ": ", /sled/i.test(f.label) ? "lbs on the sled" : "lbs per hand"), React.createElement("input", {
      type: "number",
      min: "0",
      value: (fv(f.id).sets || [])[i]?.w || "",
      onChange: e => setFinSet(f.id, i, "w", e.target.value)
    })), /sled/i.test(f.label) && React.createElement("div", null, React.createElement("label", {
      style: {
        color: "var(--accent)",
        fontWeight: 800
      }
    }, "⏱️ TIME (sec)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "sec",
      style: {
        borderColor: "var(--accent)",
        borderWidth: 2
      },
      value: (fv(f.id).sets || [])[i]?.t || "",
      onChange: e => setFinSet(f.id, i, "t", e.target.value)
    })), React.createElement("div", null, React.createElement("label", null, /sled/i.test(f.label) ? "Distance" : "Distance or time"), React.createElement("input", {
      type: "text",
      placeholder: /sled/i.test(f.label) ? "40 yd" : "40 yd or 45 s",
      value: (fv(f.id).sets || [])[i]?.d || "",
      onChange: e => setFinSet(f.id, i, "d", e.target.value)
    }))));
    if (f.kind === "z2") {
      const low = (f.ex || "").toLowerCase(),
        tm = low.includes("treadmill"),
        row = low.includes("row"),
        v = fv(f.id);
      return React.createElement("div", {
        key: f.id,
        style: {
          borderTop: "1px solid var(--border)",
          paddingTop: 10,
          marginTop: 6
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 14,
          fontWeight: 700,
          marginBottom: 6
        }
      }, f.label, " ", React.createElement("span", {
        style: subS
      }, "· ", f.ex || "Recumbent Bike", " · saved as a Zone 2 Cardio entry")), React.createElement("div", {
        className: "form-row form-row-2"
      }, React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
        type: "number",
        min: "0",
        placeholder: f.hint || "min",
        value: v.min || "",
        onChange: e => setF(f.id, {
          min: e.target.value
        })
      })), React.createElement("div", null, React.createElement("label", null, "Avg HR (bpm)"), React.createElement("input", {
        type: "number",
        min: "0",
        value: v.avgHR || "",
        onChange: e => setF(f.id, {
          avgHR: e.target.value
        })
      }))), React.createElement("div", {
        className: "form-row",
        style: {
          gridTemplateColumns: "1fr 1fr 1fr"
        }
      }, React.createElement("div", null, React.createElement("label", null, "Start HR (bpm)"), React.createElement("input", {
        type: "number",
        min: "0",
        value: v.startHR || "",
        onChange: e => setF(f.id, {
          startHR: e.target.value
        })
      })), React.createElement("div", null, React.createElement("label", null, "End HR (bpm)"), React.createElement("input", {
        type: "number",
        min: "0",
        value: v.endHR || "",
        onChange: e => setF(f.id, {
          endHR: e.target.value
        })
      })), React.createElement("div", null, React.createElement("label", null, "Peak HR (bpm)"), React.createElement("input", {
        type: "number",
        min: "0",
        value: v.peakHR || "",
        onChange: e => setF(f.id, {
          peakHR: e.target.value
        })
      }))), React.createElement("div", {
        className: "form-row form-row-2"
      }, React.createElement("div", null, React.createElement("label", null, "Distance (", row ? "m" : "mi", ")"), React.createElement("input", {
        type: "number",
        min: "0",
        step: "any",
        value: v.distance || "",
        onChange: e => setF(f.id, {
          distance: e.target.value
        })
      })), tm ? React.createElement("div", null, React.createElement("label", null, "Vertical gain (ft)"), React.createElement("input", {
        type: "number",
        min: "0",
        value: v.vert || "",
        onChange: e => setF(f.id, {
          vert: e.target.value
        })
      })) : React.createElement("div", null, React.createElement("label", null, "Effort (RPE 1-10)"), React.createElement("input", {
        type: "number",
        min: "1",
        max: "10",
        value: v.rpe || "",
        onChange: e => setF(f.id, {
          rpe: e.target.value
        })
      }))), tm && React.createElement("div", {
        className: "form-row form-row-2"
      }, React.createElement("div", null, React.createElement("label", null, "Effort (RPE 1-10)"), React.createElement("input", {
        type: "number",
        min: "1",
        max: "10",
        value: v.rpe || "",
        onChange: e => setF(f.id, {
          rpe: e.target.value
        })
      }))));
    }
    return null;
  }), simple && items.filter(f => f.kind === "min").map(f => simpleRow(f, false)), simple && items.filter(f => f.kind !== "min").map(f => simpleRow(f, true)), !simple && items.some(f => f.kind === "min" && !hybFields(f).length) && React.createElement("div", {
    className: "form-row form-row-2"
  }, items.filter(f => f.kind === "min" && !hybFields(f).length).map(f => React.createElement("div", {
    key: f.id
  }, React.createElement("label", null, f.label, " (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: f.hint || "min",
    value: fv(f.id).min || "",
    onChange: e => setF(f.id, {
      min: e.target.value
    })
  })))), items.filter(f => !simple && f.kind === "min" && hybFields(f).length).map(f => {
    const fl = hybFields(f),
      v = fv(f.id);
    return React.createElement("div", {
      key: f.id,
      style: {
        borderTop: "1px solid var(--border)",
        paddingTop: 10,
        marginTop: 6
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        marginBottom: 6
      }
    }, f.label), React.createElement("div", {
      className: "form-row",
      style: {
        gridTemplateColumns: `repeat(${1 + fl.length},1fr)`
      }
    }, React.createElement("div", null, React.createElement("label", null, "Time (min)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: f.hint || "min",
      value: v.min || "",
      onChange: e => setF(f.id, {
        min: e.target.value
      })
    })), fl.includes("dist") && React.createElement("div", null, React.createElement("label", {
      style: {
        color: "var(--accent)",
        fontWeight: 800
      }
    }, "📏 DISTANCE (", hybDistUnit(f), ")"), React.createElement("input", {
      type: "number",
      min: "0",
      step: "any",
      placeholder: hybDistUnit(f) === "m" ? "meters" : "miles",
      style: {
        borderColor: "var(--accent)",
        borderWidth: 2
      },
      value: v.dist || "",
      onChange: e => setF(f.id, {
        dist: e.target.value
      })
    })), fl.includes("elev") && React.createElement("div", null, React.createElement("label", {
      style: {
        color: "var(--accent)",
        fontWeight: 800
      }
    }, "⛰️ ELEVATION CLIMBED (ft)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "feet",
      style: {
        borderColor: "var(--accent)",
        borderWidth: 2
      },
      value: v.elev || "",
      onChange: e => setF(f.id, {
        elev: e.target.value
      })
    }))));
  }));
}
function defaultHybridPlan(kbList) {
  const swing = (kbList || []).find(x => /(2|two)[- ]?arm swing/i.test(x)) || "KB Swing";
  return {
    name: "Starting plan",
    blocks: [{
      id: "A",
      name: "Block A",
      rounds: 4,
      restSec: 90,
      ex: [{
        id: "a1",
        name: "Neutral-Grip DB Bench",
        lo: 6,
        hi: 8,
        ceiling: ""
      }, {
        id: "a2",
        name: swing,
        lo: 10,
        hi: 12,
        ceiling: 88
      }]
    }, {
      id: "B",
      name: "Block B",
      rounds: 4,
      restSec: 90,
      ex: [{
        id: "b1",
        name: "Chest Supported Row",
        lo: 8,
        hi: 10,
        ceiling: ""
      }, {
        id: "b2",
        name: "Step-Up (Slow Step-Down)",
        lo: 6,
        hi: 8,
        ceiling: "",
        perSide: true,
        addBw: true
      }]
    }],
    warmup: [],
    cooldown: [],
    finisher: [{
      id: "carry",
      label: "Farmer's carries",
      kind: "carry",
      sets: 2
    }, {
      id: "bike",
      label: "Bike flush",
      kind: "min",
      hint: "10-15"
    }, {
      id: "yin",
      label: "Yin",
      kind: "min",
      hint: "20-30"
    }]
  };
}
function hybPickPlan(p) {
  return p && p.__next && p.__next.plan && p.__next.from && todayStr() >= p.__next.from ? p.__next.plan : p;
}
function normHybridPlan(p0, kbList) {
  const p = hybPickPlan(p0);
  const d = defaultHybridPlan(kbList);
  if (!p || !Array.isArray(p.blocks)) return d;
  return {
    ...p,
    blocks: p.blocks.map(b => ({
      ...b,
      id: b.id || hybUid(),
      ex: (b.ex || []).map(e => ({
        ...e,
        id: e.id || hybUid()
      }))
    })),
    warmup: Array.isArray(p.warmup) ? p.warmup.map(f => ({
      ...f,
      id: f.id || hybUid()
    })) : [],
    cooldown: Array.isArray(p.cooldown) ? p.cooldown.map(f => ({
      ...f,
      id: f.id || hybUid()
    })) : [],
    finisher: Array.isArray(p.finisher) ? p.finisher : d.finisher
  };
}
function hybridLast(log, name, skipWeeks) {
  const prev = [...(log || [])].filter(e => (e.type === "kb" || e.type === "strength") && Array.isArray(e.circuitItems) && !(skipWeeks && skipWeeks.length && skipWeeks.includes(mfWeekOf(e.date)))).sort((a, b) => new Date(b.date) - new Date(a.date) || (b.id || 0) - (a.id || 0));
  for (const s of prev) {
    const it = s.circuitItems.find(i => i.exercise === name);
    if (it && Array.isArray(it.sets)) {
      const sets = it.sets.filter(x => x && typeof x === "object" && x.reps);
      if (sets.length) return {
        date: s.date,
        sets
      };
    }
  }
  return null;
}
