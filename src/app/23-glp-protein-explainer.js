function GlpProteinExplainer({
  protein,
  target
}) {
  const [open, setOpen] = useState(false);
  const pct = target > 0 ? Math.round(protein / target * 100) : 0;
  const atRisk = pct < 80;
  return React.createElement("div", {
    style: {
      marginBottom: 12,
      borderRadius: 8,
      overflow: "hidden",
      border: `1px solid ${atRisk ? "#f87171" : "var(--green)"}`
    }
  }, React.createElement("button", {
    onClick: () => setOpen(s => !s),
    style: {
      width: "100%",
      padding: "10px 14px",
      background: atRisk ? "#1e0a0a" : "#0f1d12",
      border: "none",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement("span", {
    style: {
      fontSize: 16
    }
  }, atRisk ? "⚠️" : "💊"), React.createElement("div", {
    style: {
      textAlign: "left"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      fontWeight: 700,
      color: atRisk ? "#f87171" : "var(--green)"
    }
  }, atRisk ? "GLP-1: Muscle Preservation at Risk" : "GLP-1: Protein Floor"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)"
    }
  }, pct, "% of floor · ", open ? "tap to collapse" : "tap to learn why this matters"))), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      flexShrink: 0
    }
  }, open ? "▲" : "▼")), open && React.createElement("div", {
    style: {
      padding: "14px 16px",
      background: "var(--surface)",
      borderTop: `1px solid ${atRisk ? "#f87171" : "var(--green)"}`
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.9,
      marginBottom: 12
    }
  }, "GLP-1 medications suppress appetite — sometimes dramatically. Your body can't distinguish between ", React.createElement("em", null, "not hungry"), " and ", React.createElement("em", null, "not fed"), ". Your muscles don't care that the medication is working."), React.createElement("div", {
    style: {
      background: "var(--card)",
      borderRadius: 6,
      padding: "12px 14px",
      marginBottom: 12,
      borderLeft: "3px solid #f87171"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "#f87171",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, "The risk"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, "Studies show 25–40% of weight lost on GLP-1 without adequate protein and strength training is lean muscle mass — not fat. Losing muscle slows your metabolism, accelerates aging, and makes weight regain more likely when the medication stops.")), React.createElement("div", {
    style: {
      background: "var(--card)",
      borderRadius: 6,
      padding: "12px 14px",
      borderLeft: "3px solid var(--green)"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--green)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, "The floor is non-negotiable"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, "Your protein target here is a floor, not a ceiling. Hit it every day — especially on days when you don't feel hungry. That's exactly when your muscles are most at risk."))));
}
function GlpGuide({
  onClose
}) {
  const [section, setSection] = useState(null);
  const sections = GLP_GUIDE_SECTIONS;
  return React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--green)",
      borderRadius: 10,
      padding: 0,
      overflow: "hidden"
    }
  }, React.createElement("div", {
    style: {
      background: "#0f1d12",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 20,
      fontWeight: 900,
      letterSpacing: 2,
      textTransform: "uppercase",
      color: "var(--green)"
    }
  }, "GLP-1 Guide"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, "What GLP-1 means for your training and nutrition")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)"
    },
    onClick: onClose
  }, "✕")), React.createElement("div", {
    style: {
      padding: "12px 16px"
    }
  }, sections.map(s => React.createElement("div", {
    key: s.id,
    style: {
      marginBottom: 8
    }
  }, React.createElement("button", {
    onClick: () => setSection(section === s.id ? null : s.id),
    style: {
      width: "100%",
      padding: "12px 14px",
      background: "var(--surface)",
      border: `1px solid ${section === s.id ? s.color : "var(--border)"}`,
      borderRadius: 6,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      transition: "border-color .15s"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      textAlign: "left"
    }
  }, React.createElement("span", {
    style: {
      fontSize: 20,
      flexShrink: 0
    }
  }, s.icon), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: section === s.id ? s.color : "var(--text)",
      fontWeight: section === s.id ? 600 : 400,
      lineHeight: 1.3
    }
  }, s.title)), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      flexShrink: 0
    }
  }, section === s.id ? "▲" : "▼")), section === s.id && React.createElement("div", {
    style: {
      padding: "14px 16px",
      background: "var(--surface)",
      borderRadius: "0 0 6px 6px",
      marginTop: -4,
      border: `1px solid ${s.color}`,
      borderTop: "none"
    }
  }, s.content.split("\n").map((line, i) => React.createElement("div", {
    key: i,
    style: {
      fontFamily: line.startsWith("•") ? "var(--font-mono)" : "var(--font-body)",
      fontSize: line.startsWith("•") ? 12 : 13,
      color: line.startsWith("•") ? "var(--label)" : "var(--label)",
      lineHeight: 1.85,
      marginBottom: line === "" ? 8 : 0
    }
  }, line)))))));
}
function calcTargets(goalWeight, proteinMultiplier, goalMode, glp1, own) {
  const protein = Math.round(goalWeight * proteinMultiplier);
  const fat = Number(own?.fatTarget) > 0 ? Math.round(Number(own.fatTarget)) : Math.round(protein * (glp1 ? 0.55 : 1));
  const mode = GOAL_MODES.find(m => m.key === goalMode) || GOAL_MODES[1];
  const baseCarbs = Number(own?.netCarbCap) > 0 ? Math.round(Number(own.netCarbCap)) : glp1 ? mode.carbsGlp1 : mode.carbsStd;
  const carbBonus = own?.trainCarbs && mfIsCarbDay() ? Math.max(0, Number(own.trainCarbsG) || 40) : 0;
  const netCarbs = baseCarbs + carbBonus;
  const calories = Math.round(protein * 4 + fat * 9 + netCarbs * 4);
  return {
    protein,
    fat,
    netCarbs,
    calories,
    carbBonus
  };
}
function MfTrainCarbs({
  settings,
  setSettings
}) {
  const on = !!settings.trainCarbs;
  const today = on && mfIsCarbDay();
  return React.createElement("div", {
    className: "mf-train-carbs",
    style: {
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: "10px 12px",
      marginBottom: 12
    }
  }, React.createElement("label", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      cursor: "pointer",
      marginBottom: 4
    }
  }, React.createElement("input", {
    type: "checkbox",
    checked: on,
    onChange: e => setSettings(s => ({
      ...s,
      trainCarbs: e.target.checked
    }))
  }), "Training-day carbs (optional)"), on && React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      margin: "6px 0"
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, "+ net carbs (g)"), React.createElement("input", {
    type: "number",
    min: "0",
    max: "150",
    placeholder: "40",
    value: settings.trainCarbsG || "",
    onChange: e => setSettings(s => ({
      ...s,
      trainCarbsG: e.target.value
    })),
    style: {
      width: 80
    }
  })), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      lineHeight: 1.5
    }
  }, "Off by default — low-carb stays your baseline. When on, adds these net carbs only on HIIT days and backpacking days (long or high-altitude pack days), eaten around the session.", today ? " Today qualifies." : ""));
}
const currentTimeStr = () => {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
};
const fmtTime = t => {
  if (!t || typeof t !== "string") return "";
  const parts = t.split(":");
  if (parts.length < 2) return t;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m)) return t;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
};
function MacroRing({
  label,
  current,
  target,
  color,
  unit = "g",
  isFloor = false,
  urgent = false
}) {
  const r = 32,
    circ = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, current / target) : 0;
  const under = current < target * 0.9;
  const over = current > target && !isFloor;
  const rc = urgent && under ? "#f87171" : over ? "#f87171" : color;
  return React.createElement("div", {
    className: "macro-ring-card",
    style: {
      borderColor: urgent && under ? "#4a1a1a" : "var(--border)",
      background: urgent && under ? "#1a0a0a" : "var(--card)"
    }
  }, React.createElement("div", {
    className: "ring-label"
  }, label), React.createElement("div", {
    className: "ring-wrap"
  }, React.createElement("svg", {
    className: "ring-svg",
    width: "80",
    height: "80",
    viewBox: "0 0 80 80"
  }, React.createElement("circle", {
    className: "ring-track",
    cx: "40",
    cy: "40",
    r: r,
    strokeWidth: "8"
  }), React.createElement("circle", {
    className: "ring-fill",
    cx: "40",
    cy: "40",
    r: r,
    strokeWidth: "8",
    stroke: rc,
    strokeDasharray: circ,
    strokeDashoffset: circ * (1 - pct)
  })), React.createElement("div", {
    className: "ring-center"
  }, React.createElement("div", {
    className: "ring-val",
    style: {
      color: rc
    }
  }, Math.round(current)), React.createElement("div", {
    className: "ring-unit"
  }, unit))), React.createElement("div", {
    className: "ring-target"
  }, isFloor ? "Floor: " : "Target: ", target, unit), urgent && under && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "#f87171",
      marginTop: 4,
      textAlign: "center"
    }
  }, "⚠ ", Math.round(target - current), unit, " below floor"));
}
function CustomFoodsManager({
  customFoods,
  setCustomFoods,
  onClose,
  onAddToLog,
  viewDate
}) {
  const [editing, setEditing] = useState(null);
  const [ev, setEv] = useState({});
  const [addingIdx, setAddingIdx] = useState(null);
  const [addServing, setAddServing] = useState("1");
  const [confirmDel, setConfirmDel] = useState(null);
  const {
    getDragProps,
    dragActive
  } = useDragSort(customFoods, setCustomFoods, f => f.name);
  const startEdit = i => {
    setEditing(i);
    setAddingIdx(null);
    setConfirmDel(null);
    setEv({
      ...customFoods[i]
    });
  };
  const deduplicateFoods = () => {
    const seen = new Set();
    setCustomFoods(prev => prev.filter(f => {
      const k = f.name.toLowerCase().trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }));
  };
  const saveEdit = () => {
    const p = parseFloat(ev.protein) || 0,
      f = parseFloat(ev.fat) || 0,
      cr = parseFloat(ev.carbs) || 0,
      fi = parseFloat(ev.fiber) || 0;
    const cal = parseFloat(ev.cal) || Math.round(p * 4 + f * 9 + cr * 4);
    setCustomFoods(prev => prev.map((food, i) => i === editing ? {
      ...ev,
      protein: p,
      fat: f,
      carbs: cr,
      fiber: fi,
      cal: Math.round(cal)
    } : food));
    setEditing(null);
  };
  const del = i => {
    setCustomFoods(prev => prev.filter((_, idx) => idx !== i));
    setConfirmDel(null);
  };
  const moveFood = (i, dir) => {
    setCustomFoods(prev => {
      const next = [...prev];
      const target = i + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[i], next[target]] = [next[target], next[i]];
      return next;
    });
  };
  const doAdd = food => {
    const s = Math.max(0.5, parseFloat(addServing) || 1);
    const nc = Math.max(0, (food.carbs || 0) - (food.fiber || 0));
    onAddToLog({
      name: food.name,
      serving: s,
      protein: Math.round(food.protein * s * 10) / 10,
      fat: Math.round(food.fat * s * 10) / 10,
      netCarbs: Math.round(nc * s * 10) / 10,
      carbs: Math.round((food.carbs || 0) * s * 10) / 10,
      fiber: Math.round((food.fiber || 0) * s * 10) / 10,
      calories: Math.round(food.cal * s)
    });
    setAddingIdx(null);
    setAddServing("1");
  };
  return React.createElement("div", {
    className: "card",
    style: {
      borderColor: "#3a1a2a",
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, React.createElement("div", {
    className: "card-head",
    style: {
      color: "#ec4899",
      marginBottom: 0
    }
  }, "My Foods"), customFoods.length !== new Set(customFoods.map(f => f.name.toLowerCase().trim())).size && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      fontSize: 10,
      background: "var(--yellow)",
      color: "#111318",
      border: "none"
    },
    onClick: deduplicateFoods
  }, "Fix duplicates")), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onClose
  }, "✕ Close")), customFoods.length === 0 ? React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)",
      padding: "8px 0"
    }
  }, "No custom foods yet. Use Custom Entry or AI Lookup when logging to save foods here.") : customFoods.map((food, i) => {
    const dp = getDragProps(food);
    return React.createElement("div", {
      key: food.name,
      ...dp,
      style: {
        ...dp.style,
        borderBottom: "1px solid var(--border)",
        paddingBottom: 12,
        marginBottom: 12
      }
    }, editing === i ? React.createElement("div", null, React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, React.createElement("label", null, "Name"), React.createElement("input", {
      type: "text",
      value: ev.name || "",
      onChange: e => setEv(s => ({
        ...s,
        name: e.target.value
      }))
    })), React.createElement("div", {
      className: "form-row form-row-4",
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", null, React.createElement("label", null, "Protein"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.protein || "",
      onChange: e => setEv(s => ({
        ...s,
        protein: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Fat"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.fat || "",
      onChange: e => setEv(s => ({
        ...s,
        fat: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Carbs"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.carbs || "",
      onChange: e => setEv(s => ({
        ...s,
        carbs: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Fiber"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.fiber || "",
      onChange: e => setEv(s => ({
        ...s,
        fiber: e.target.value
      }))
    }))), React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, React.createElement("label", null, "Calories (optional)"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.cal || "",
      onChange: e => setEv(s => ({
        ...s,
        cal: e.target.value
      })),
      placeholder: "auto"
    })), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "#ec4899",
        color: "#fff"
      },
      onClick: saveEdit
    }, React.createElement(IconCheck, null), " Save"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => setEditing(null)
    }, "Cancel"))) : addingIdx === i ? React.createElement("div", null, React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 13,
        color: "var(--text)",
        marginBottom: 8,
        fontWeight: 600
      }
    }, food.name), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        marginBottom: 10
      }
    }, "P:", food.protein, "g · F:", food.fat, "g · NC:", Math.max(0, (food.carbs || 0) - (food.fiber || 0)), "g · ", food.cal, "kcal per serving"), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        marginBottom: 10
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, "Servings:"), React.createElement("button", {
      className: "btn btn-sm",
      style: {
        width: 30,
        justifyContent: "center",
        background: "var(--surface)",
        border: "1px solid var(--border)"
      },
      onClick: () => setAddServing(s => String(Math.max(0.5, Math.round((parseFloat(s) - 0.5) * 10) / 10)))
    }, "−"), React.createElement("input", {
      type: "number",
      min: "0.5",
      max: "20",
      step: "0.5",
      value: addServing,
      onChange: e => setAddServing(e.target.value),
      style: {
        width: 52,
        textAlign: "center",
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 900,
        color: "var(--teal)"
      }
    }), React.createElement("button", {
      className: "btn btn-sm",
      style: {
        width: 30,
        justifyContent: "center",
        background: "var(--surface)",
        border: "1px solid var(--border)"
      },
      onClick: () => setAddServing(s => String(Math.min(20, Math.round((parseFloat(s) + 0.5) * 10) / 10)))
    }, "+"), (() => {
      const s = parseFloat(addServing) || 1;
      const nc = Math.max(0, (food.carbs || 0) - (food.fiber || 0));
      return React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "#ec4899",
          marginLeft: 4
        }
      }, "→ ", Math.round(food.protein * s * 10) / 10, "p · ", Math.round(food.fat * s * 10) / 10, "f · ", Math.round(food.cal * s), "kcal");
    })()), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "#ec4899",
        color: "#fff",
        flex: 1,
        justifyContent: "center"
      },
      onClick: () => doAdd(food)
    }, React.createElement(IconCheck, null), " Add to ", viewDate === todayStr() ? "Today" : "Log"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => {
        setAddingIdx(null);
        setAddServing("1");
      }
    }, "Cancel"))) : React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 8
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8
      }
    }, React.createElement("div", {
      style: {
        fontSize: 18,
        color: "var(--muted)",
        flexShrink: 0,
        cursor: "grab",
        paddingTop: 1,
        touchAction: "none"
      }
    }, "☰"), React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 13,
        color: "var(--text)",
        fontWeight: 600
      }
    }, food.name), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        marginTop: 2
      }
    }, "P:", food.protein, "g · F:", food.fat, "g · NC:", Math.max(0, (food.carbs || 0) - (food.fiber || 0)), "g · ", food.cal, "kcal"))), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap"
      }
    }, confirmDel === i ? React.createElement(React.Fragment, null, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--accent)",
        alignSelf: "center",
        marginRight: 4
      }
    }, "Delete?"), React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "var(--accent)",
        color: "#fff"
      },
      onClick: () => del(i)
    }, "Yes"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => setConfirmDel(null)
    }, "No")) : React.createElement(React.Fragment, null, React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "#ec4899",
        color: "#fff"
      },
      onClick: () => {
        setAddingIdx(i);
        setAddServing("1");
        setEditing(null);
        setConfirmDel(null);
      }
    }, "+ Add to Today"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => startEdit(i)
    }, "Edit"), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => setConfirmDel(i)
    }, React.createElement(IconTrash, null))))));
  }));
}
function QuickLog({
  foodLog,
  viewDate,
  onAdd,
  onUndo,
  onRemember
}) {
  const [last, setLast] = useState(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [items, setItems] = useState(null);
  const [canImg, setCanImg] = useState(false);
  const foodRef = useRef(null),
    labelRef = useRef(null);
  useEffect(() => {
    let on = true;
    (window.mfCanSendImages ? window.mfCanSendImages() : Promise.resolve(false)).then(v => {
      if (on) setCanImg(!!v);
    }).catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  const num = v => {
    const n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  };
  const r1 = v => Math.round(num(v) * 10) / 10;
  const mins = t => {
    const p = String(t || "").split(":");
    return p.length >= 2 ? (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0) : null;
  };
  const usual = (() => {
    const cut = new Date();
    cut.setDate(cut.getDate() - 45);
    const cutStr = `${cut.getFullYear()}-${String(cut.getMonth() + 1).padStart(2, "0")}-${String(cut.getDate()).padStart(2, "0")}`;
    const now = mins(currentTimeStr()),
      g = {};
    (foodLog || []).forEach(e => {
      if (!e || !e.name || !e.date || e.date < cutStr) return;
      const k = e.name.toLowerCase().trim(),
        m = mins(e.time);
      const x = g[k] || (g[k] = {
        count: 0,
        near: 0,
        latest: e
      });
      x.count++;
      if (m !== null && Math.abs(m - now) <= 150) x.near++;
      if (e.date > x.latest.date || e.date === x.latest.date && String(e.time || "") > String(x.latest.time || "")) x.latest = e;
    });
    return Object.values(g).filter(x => x.count >= 2).sort((a, b) => b.near - a.near || b.count - a.count).slice(0, 10);
  })();
  const todayCount = name => (foodLog || []).filter(e => e.date === viewDate && e.name && e.name.toLowerCase().trim() === name.toLowerCase().trim()).length;
  const tapUsual = u => {
    const id = Date.now() + Math.random();
    onAdd([{
      ...u.latest,
      id,
      date: viewDate,
      time: currentTimeStr()
    }]);
    setLast({
      ids: [id],
      label: u.latest.name
    });
  };
  const COPY = {
    not_granted: "Claude access was declined for this page. Reload to be asked again.",
    rate_limited: "Claude is busy, or your usage limit was reached. Try again later.",
    image_rejected: "That image could not be used. Try another photo.",
    images_unavailable: "Photos can't be sent from this view. Type what you ate instead.",
    invalid_json: "The answer could not be read. Try again.",
    unavailable: "AI coach available when run inside Claude or with your own API key (profile menu → 🤖 AI Coach). Use Search or Add manually instead.",
    bad_key: "Your AI key was rejected. Check it in 🤖 AI Coach settings.",
    byo_error: "Your AI provider could not answer. Try again.",
    refused: "Claude could not answer that. Try describing the food in words.",
    sampling_disabled: "Claude is not available on this account."
  };
  const shape = 'Reply with only a JSON array. Each item: {"name": string, "serving": string (the amount, e.g. "3 large eggs" or "1 cup"), "protein": number, "fat": number, "carbs": number (total grams), "fiber": number, "calories": number, "confidence": "high"|"medium"|"low"}. Macros are grams for the amount stated. If nothing can be identified, reply [].';
  const ask = async (kind, files) => {
    setErr("");
    setItems(null);
    const extra = note.trim() ? `\n\nThe person adds: ${note.trim()}` : "";
    const prompt = kind === "text" ? `Someone is logging what they ate. Split this into separate foods and estimate the macros for the amounts stated, using standard nutrition data. If an amount is missing, assume one typical serving and say so in "serving".\n\n${shape}\n\nWhat they ate: ${text.trim()}` : kind === "label" ? `The image is a nutrition facts label. Read it exactly; do not estimate. Reply with only a JSON array holding one item for ONE serving as the label defines it: {"name": string (the product name if visible, otherwise "Labelled food"), "serving": string (the label's serving size), "protein": number, "fat": number, "carbs": number (total carbohydrate), "fiber": number, "calories": number, "confidence": "high"|"medium"|"low"}. If the label cannot be read, reply [].${extra}` : `The image shows food someone is about to eat or has eaten. Identify each distinct food, estimate the amount shown, and estimate its macros using standard nutrition data.\n\n${shape}${extra}`;
    setBusy(kind === "text" ? "Working it out…" : kind === "label" ? "Reading the label…" : "Looking at the photo…");
    try {
      const out = await window.mfAskJSON(prompt, files || null);
      const arr = (Array.isArray(out) ? out : out && Array.isArray(out.items) ? out.items : out && out.name ? [out] : []).filter(x => x && x.name);
      if (!arr.length) setErr(kind === "label" ? "The label could not be read. Try a closer, sharper photo." : kind === "text" ? "No food could be worked out from that. Try rewording it." : "No food could be identified in that photo.");else setItems(arr.map((x, i) => ({
        key: i + "-" + Date.now(),
        name: String(x.name),
        serving: String(x.serving || "1 serving"),
        protein: r1(x.protein),
        fat: r1(x.fat),
        carbs: r1(x.carbs),
        fiber: r1(x.fiber),
        calories: Math.round(num(x.calories)),
        confidence: x.confidence || "",
        mult: "1",
        kind
      })));
    } catch (e) {
      setErr(COPY[e && e.code] || "Claude could not be reached. Try again.");
    }
    setBusy("");
  };
  const onPick = (kind, ref) => e => {
    const f = e.target.files && e.target.files[0];
    if (f) ask(kind, f);
    if (ref.current) ref.current.value = "";
  };
  const upd = (key, f, v) => setItems(a => a.map(x => x.key === key ? {
    ...x,
    [f]: v
  } : x));
  const addAll = () => {
    if (!items || !items.length) return;
    const t = currentTimeStr(),
      ids = [];
    const entries = items.map(x => {
      const m = num(x.mult) || 1,
        id = Date.now() + Math.random();
      ids.push(id);
      const c = num(x.carbs),
        fi = num(x.fiber);
      if (onRemember) onRemember({
        name: x.name,
        protein: num(x.protein),
        fat: num(x.fat),
        carbs: c,
        fiber: fi,
        cal: Math.round(num(x.calories))
      });
      return {
        id,
        date: viewDate,
        time: t,
        name: x.name,
        serving: m,
        unit: x.serving,
        protein: r1(num(x.protein) * m),
        fat: r1(num(x.fat) * m),
        carbs: r1(c * m),
        fiber: r1(fi * m),
        netCarbs: r1(Math.max(0, c - fi) * m),
        calories: Math.round(num(x.calories) * m),
        source: "ai"
      };
    });
    onAdd(entries);
    setLast({
      ids,
      label: entries.length === 1 ? entries[0].name : `${entries.length} foods`
    });
    setItems(null);
    setText("");
    setNote("");
  };
  const lab = {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    color: "var(--muted)",
    textTransform: "uppercase",
    letterSpacing: .5,
    display: "block",
    marginBottom: 2
  };
  const small = {
    padding: "6px 1px",
    textAlign: "center",
    fontSize: 12,
    minWidth: 0,
    width: "100%",
    MozAppearance: "textfield"
  };
  return React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    className: "card-head",
    style: {
      marginBottom: 10
    }
  }, "Quick log ", React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 400,
      color: "var(--muted)",
      fontFamily: "var(--font-mono)"
    }
  }, "· one tap adds your usual amount")), usual.length === 0 ? React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 10
    }
  }, "Foods you log at least twice show up here as one-tap buttons.") : React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap",
      marginBottom: 10
    }
  }, usual.map(u => {
    const n = todayCount(u.latest.name);
    return React.createElement("button", {
      key: u.latest.name,
      className: "btn btn-sm",
      onClick: () => tapUsual(u),
      style: {
        background: "var(--surface)",
        border: `1px solid ${n ? "var(--teal)" : "var(--border)"}`,
        color: "var(--text)",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        textTransform: "none",
        letterSpacing: 0,
        padding: "7px 10px",
        maxWidth: "100%"
      }
    }, React.createElement("span", {
      style: {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        maxWidth: 180
      }
    }, u.latest.name), React.createElement("span", {
      style: {
        color: "var(--muted)",
        flexShrink: 0
      }
    }, Math.round(u.latest.protein || 0), "g P"), n > 0 && React.createElement("span", {
      style: {
        color: "var(--teal)",
        flexShrink: 0
      }
    }, "✓", n > 1 ? n : ""));
  })), last && React.createElement("div", {
    role: "status",
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--green)",
      marginBottom: 10
    }
  }, React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, "Added ", last.label, "."), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => {
      onUndo(last.ids);
      setLast(null);
    }
  }, "Undo")), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      width: "100%",
      justifyContent: "center"
    },
    onClick: () => setOpen(o => !o)
  }, open ? "▲ Close" : canImg ? "▼ Log with a photo, a label or a sentence" : "▼ Log by typing what you ate"), open && React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, React.createElement("label", {
    htmlFor: "ql-text"
  }, "Type what you ate"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 10
    }
  }, React.createElement("input", {
    id: "ql-text",
    type: "text",
    placeholder: "3 eggs, 2 tbsp heavy cream, black coffee",
    value: text,
    onChange: e => setText(e.target.value),
    onKeyDown: e => {
      if (e.key === "Enter" && text.trim() && !busy) ask("text");
    },
    style: {
      flex: 1
    }
  }), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      flexShrink: 0
    },
    disabled: !text.trim() || !!busy,
    onClick: () => ask("text")
  }, "Work it out")), canImg && React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 8
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      flex: 1,
      justifyContent: "center"
    },
    disabled: !!busy,
    onClick: () => foodRef.current && foodRef.current.click()
  }, "📷 Photo of the food"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      flex: 1,
      justifyContent: "center"
    },
    disabled: !!busy,
    onClick: () => labelRef.current && labelRef.current.click()
  }, "🏷 Photo of a label")), React.createElement("input", {
    ref: foodRef,
    id: "ql-food-photo",
    type: "file",
    accept: "image/*",
    hidden: true,
    "aria-label": "Photo of the food",
    onChange: onPick("photo", foodRef)
  }), React.createElement("input", {
    ref: labelRef,
    id: "ql-label-photo",
    type: "file",
    accept: "image/*",
    hidden: true,
    "aria-label": "Photo of a nutrition label",
    onChange: onPick("label", labelRef)
  }), React.createElement("label", {
    htmlFor: "ql-note"
  }, "Anything a photo won't show (optional)"), React.createElement("input", {
    id: "ql-note",
    type: "text",
    placeholder: "cooked in butter, about 8 oz",
    value: note,
    onChange: e => setNote(e.target.value),
    style: {
      marginBottom: 10
    }
  })), busy && React.createElement("div", {
    role: "status",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--yellow)",
      marginBottom: 10
    }
  }, busy, " This can take up to a minute."), err && React.createElement("div", {
    role: "alert",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--accent)",
      marginBottom: 10
    }
  }, err), items && React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      marginBottom: 8
    }
  }, "Check these before adding. They are estimates; every number can be edited."), items.map(x => React.createElement("div", {
    key: x.key,
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: 10,
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      marginBottom: 6
    }
  }, React.createElement("input", {
    type: "text",
    "aria-label": "Food name",
    value: x.name,
    onChange: e => upd(x.key, "name", e.target.value),
    style: {
      flex: 1,
      fontWeight: 700
    }
  }), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    "aria-label": `Remove ${x.name}`,
    onClick: () => setItems(a => a.filter(y => y.key !== x.key))
  }, React.createElement(IconTrash, null))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 6
    }
  }, x.kind === "label" ? "Per serving on the label: " : "Amount: ", x.serving, x.confidence ? ` · ${x.confidence} confidence` : ""), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(6,1fr)",
      gap: 6
    }
  }, [["protein", "Prot"], ["fat", "Fat"], ["carbs", "Carb"], ["fiber", "Fiber"], ["calories", "Cal"], ["mult", x.kind === "label" ? "Servings" : "× Qty"]].map(([f, l]) => React.createElement("div", {
    key: f
  }, React.createElement("span", {
    style: lab
  }, l), React.createElement("input", {
    type: "number",
    min: "0",
    step: "0.1",
    "aria-label": `${x.name} ${l}`,
    value: x[f],
    onChange: e => upd(x.key, f, e.target.value),
    style: small
  })))))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, React.createElement("button", {
    className: "btn btn-green",
    style: {
      flex: 1,
      justifyContent: "center"
    },
    onClick: addAll
  }, React.createElement(IconCheck, null), " Add ", items.length, " to ", viewDate === todayStr() ? "today" : fmtDate(viewDate)), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setItems(null)
  }, "Discard")))));
}
