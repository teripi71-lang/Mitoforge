function LogTab({
  log,
  onDelete,
  onAskDelete,
  onEdit,
  profileId,
  onAddEntry
}) {
  const [filterType, setFilterType] = useState("all");
  const [filterEx, setFilterEx] = useState("");
  const [sortDir, setSortDir] = useState("desc");
  const [editingId, setEditingId] = useState(null);
  const [editVals, setEditVals] = useState({});
  const [showLog, setShowLog] = useState(true);
  const [showFastLog, setShowFastLog] = useState(false);
  const fastHistory = (() => {
    try {
      const d = mfStore.getItem(FAST_LOG_KEY(profileId));
      return d ? JSON.parse(d) : [];
    } catch {
      return [];
    }
  })();
  const FAST_TYPE_LABELS = {
    extended: "Extended Fast",
    "16_8": "16:8 Window",
    "18_6": "18:6 Window",
    "24h": "24-Hour Fast",
    custom: "Custom Fast"
  };
  const allEx = [...new Set(log.map(e => e.exercise))].sort();
  const filtered = log.filter(e => filterType === "all" || e.type === filterType).filter(e => !filterEx || e.exercise === filterEx).sort((a, b) => sortDir === "desc" ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date));
  const catLabel = t => t === "strength" ? "STR" : t === "kb" ? "KB" : t === "hiit" ? "HIIT" : "CRD";
  const catClass = t => `cat-${t === "strength" ? "str" : t === "kb" ? "kb" : t === "hiit" ? "hiit" : "crd"}`;
  const startEdit = entry => {
    setEditingId(entry.id);
    setEditVals(JSON.parse(JSON.stringify(entry)));
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEditVals({});
  };
  const saveEdit = () => {
    onEdit(editingId, editVals);
    setEditingId(null);
    setEditVals({});
  };
  const updateCircuitItem = (idx, field, val) => {
    setEditVals(ev => ({
      ...ev,
      circuitItems: ev.circuitItems.map((item, i) => i === idx ? {
        ...item,
        [field]: val
      } : item)
    }));
  };
  const updateCircuitSet = (itemIdx, setIdx, field, val) => {
    setEditVals(ev => ({
      ...ev,
      circuitItems: ev.circuitItems.map((item, i) => i === itemIdx ? {
        ...item,
        sets: Array.isArray(item.sets) ? item.sets.map((s, j) => j === setIdx ? {
          ...s,
          [field]: val
        } : s) : item.sets
      } : item)
    }));
  };
  const updateInterval = (idx, field, val) => {
    setEditVals(ev => ({
      ...ev,
      intervals: ev.intervals.map((iv, i) => i === idx ? {
        ...iv,
        [field]: val
      } : iv)
    }));
  };
  const exportCSV = () => {
    if (!log.length) return alert("No sessions to export.");
    const rows = [["Date", "Type", "Exercise", "Set#", "Weight", "Reps", "Sets", "ArmMode", "Duration", "AvgHR", "PeakHR", "Speed", "Incline", "Interval#", "IntervalPeakHR", "IntervalRecovHR", "WorkSec", "TargetPeakHR", "TargetRecovHR", "Zone2", "Notes"].join(",")];
    [...log].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(entry => {
      const base = [entry.date, entry.type, `"${entry.exercise}"`];
      if (entry.type === "strength" && entry.circuitItems) entry.circuitItems.forEach((item, ei) => {
        (item.sets || []).forEach((s, si) => rows.push([entry.date, "strength", `"${item.exercise}"`, si + 1, s.weight, s.reps, "", item.armMode, "", "", "", "", "", "", "", "", "", "", "", "No", ei === 0 && si === 0 ? `"${entry.notes || ""}"` : ``].join(",")));
      });else if (entry.type === "strength") (entry.sets || []).forEach((s, i) => rows.push([...base, i + 1, s.weight, s.reps, "", "", "", "", "", "", "", "", "", "", "", "", "", "No", `"${entry.notes || ""}"`].join(",")));else if (entry.type === "kb" && entry.circuitItems) entry.circuitItems.forEach((item, i) => {
        const setsArr = Array.isArray(item.sets) && typeof item.sets[0] === "object" ? item.sets : [];
        const maxSets = setsArr.length || parseInt(item.sets) || 0;
        if (setsArr.length > 0) {
          setsArr.forEach((s, si) => rows.push([entry.date, "kb", `"${item.exercise}"`, i + 1, s.weight || "", s.reps || "", si + 1, item.armMode, "", "", "", "", "", "", "", "", "", "", "", "No", i === 0 && si === 0 ? `"${entry.notes || ""}"` : ``].join(",")));
        } else {
          rows.push([entry.date, "kb", `"${item.exercise}"`, i + 1, item.weight, item.reps, maxSets, item.armMode, "", "", "", "", "", "", "", "", "", "", "", "No", i === 0 ? `"${entry.notes || ""}"` : ``].join(","));
        }
      });else if (entry.type === "cardio") rows.push([...base, "", "", "", "", "", entry.duration, entry.avgHR || "", entry.peakHR || "", entry.speed || "", entry.incline || "", "", "", "", "", "", entry.isZ2 ? "Yes" : "No", `"${entry.notes || ""}"`].join(","));else if (entry.type === "hiit") (entry.intervals || []).forEach((iv, i) => rows.push([...base, "", "", "", "", "", "", "", "", i + 1, iv.peakHR || "", iv.recovHR || "", entry.workSec || "", entry.targetPeakHR || "", entry.targetRecovHR || "", "No", i === 0 ? `"${entry.notes || ""}"` : ``].join(",")));
    });
    const csvName = `mitoforge_${new Date().toISOString().split("T")[0]}.csv`;
    if (window.mfSaveFile) {
      window.mfSaveFile(csvName, rows.join("\n"));
      return;
    }
    const blob = new Blob([rows.join("\n")], {
      type: "text/csv"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = csvName;
    a.click();
    URL.revokeObjectURL(url);
  };
  const renderDetail = entry => {
    if (entry.type === "cardio") {
      const rpeEmoji = entry.rpe === "conversational" ? "🟢" : entry.rpe === "threshold" ? "🟡" : entry.rpe === "above" ? "🔴" : entry.rpe === "easy" ? "Easy" : entry.rpe === "hard" ? "Hard" : entry.rpe === "max" ? "Max" : entry.rpe;
      const ys = entry.yogaStyle && YOGA_STYLES.find(s => s.key === entry.yogaStyle);
      return React.createElement(React.Fragment, null, entry.duration, "min", entry.distance && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--teal)",
          marginLeft: 4
        }
      }, entry.distance, entry.distanceUnit || "mi"), entry.verticalFt && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--blue)",
          marginLeft: 4
        }
      }, Number(entry.verticalFt).toLocaleString(), "ft↑"), (() => {
        const g = mfAvgGrade(entry);
        return g && React.createElement("span", {
          style: {
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--blue)",
            marginLeft: 4
          }
        }, g.est ? "~" : "", g.pct, "%");
      })(), ys && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--teal)",
          marginLeft: 5
        }
      }, "🧘 ", ys.label), entry.avgHR ? ` · ${entry.avgHR}bpm` : "", entry.rpe && React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          marginLeft: 4
        }
      }, rpeEmoji), entry.isZ2 && React.createElement("span", {
        className: "z2-dot"
      }));
    }
    if (entry.type === "hiit") {
      const pks = (entry.intervals || []).map(i => Number(i.peakHR)).filter(Boolean);
      const ap = pks.length ? Math.round(pks.reduce((a, b) => a + b, 0) / pks.length) : null;
      return React.createElement(React.Fragment, null, (entry.intervals || []).length, " intervals · ", entry.workSec, "s", ap ? ` · avg peak ${ap}bpm` : "", entry.distance ? React.createElement("span", {
        style: {
          color: "var(--teal)",
          marginLeft: 4
        }
      }, "· ", entry.distance, " ", entry.distUnit || "miles") : null);
    }
    if (entry.type === "kb" && entry.circuitItems) {
      const kbSummary = entry.circuitItems.map(i => {
        const setsArr = Array.isArray(i.sets) && typeof i.sets[0] === "object" ? i.sets : null;
        const setsStr = setsArr ? (setsArr.length > 1 ? `${setsArr.length}×` : "") + setsArr.map(s => `${s.weight || "?"}lb×${s.reps || "?"}${s.rir !== undefined && s.rir !== "" ? ` (${s.rir} in reserve)` : ""}`).join(", ") : `${i.sets || "?"}×${i.reps || "?"}@${i.weight || "?"}lb`;
        return `${i.exercise} ${setsStr}${i.armMode === "single" ? " (single)" : ""}`;
      }).join(" | ");
      return React.createElement("span", {
        style: {
          color: "var(--purple)"
        }
      }, entry.layout === "hybrid" && React.createElement("span", {
        style: {
          color: "var(--teal)"
        }
      }, "Hybrid", entry.durationMin ? ` · ${entry.durationMin} min` : "", entry.armCheck != null ? ` · arm ${entry.armCheck}/10` : "", " · "), hybFinisherText(entry.hybWarmup) ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginRight: 4
        }
      }, "WU: ", hybFinisherText(entry.hybWarmup), " · ") : null, entry.circuitItems.length, " ex · ", kbSummary, hybFinisherText(entry.finisher) ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginLeft: 4
        }
      }, "· ", hybFinisherText(entry.finisher)) : null, hybFinisherText(entry.hybCooldown) ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginLeft: 4
        }
      }, "· CD: ", hybFinisherText(entry.hybCooldown)) : null, entry.warmup && React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginLeft: 4
        }
      }, "· WU:", entry.warmup.machine, " ", entry.warmup.duration, "min"), entry.roundHRs && entry.roundHRs.length > 0 && (() => {
        const allVals = entry.roundHRs.flatMap(r => typeof r === "object" ? [r.start, r.end] : [r]).filter(Boolean).map(Number);
        if (!allVals.length) return null;
        return React.createElement("span", {
          style: {
            color: "var(--muted)",
            marginLeft: 4
          }
        }, "· HR ", Math.min(...allVals), "–", Math.max(...allVals), " bpm");
      })());
    }
    if (entry.type === "strength" && entry.circuitItems) {
      const ts = entry.circuitItems.reduce((a, i) => a + (Array.isArray(i.sets) ? i.sets.length : 0), 0);
      const exSummary = entry.circuitItems.map(item => {
        const et = item.equipType || guessEquipType(item.exercise);
        const icon = et === "band" ? "🔴" : et === "bodyweight" ? "🤸" : et === "cable" ? "🔩" : item.trackingMode === "time" ? "⏱" : "";
        return `${icon}${item.exercise}`;
      }).join(", ");
      return React.createElement(React.Fragment, null, React.createElement("span", {
        style: {
          color: "var(--accent2)"
        }
      }, hybFinisherText(entry.hybWarmup) ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginRight: 4
        }
      }, "WU: ", hybFinisherText(entry.hybWarmup), " · ") : null, entry.circuitItems.length, " ex · ", ts, " sets · ", React.createElement("span", {
        style: {
          color: "var(--muted)",
          fontSize: 10
        }
      }, exSummary)), hybFinisherText(entry.hybCooldown) ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          marginLeft: 4
        }
      }, "· CD: ", hybFinisherText(entry.hybCooldown)) : null);
    }
    return (entry.sets || []).map((s, i) => React.createElement("span", {
      key: i,
      style: {
        marginRight: 6,
        fontSize: 11,
        color: "var(--label)"
      }
    }, s.weight, "x", s.reps));
  };
  const renderEditPanel = entry => {
    const ev = editVals;
    return React.createElement("div", {
      style: {
        background: "var(--surface)",
        border: "1px solid var(--accent)",
        borderRadius: 6,
        padding: 16,
        margin: "8px 0"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: 1,
        textTransform: "uppercase",
        color: "var(--accent)",
        marginBottom: 14
      }
    }, "Edit Entry — ", fmtDate(entry.date)), React.createElement("div", {
      style: {
        marginBottom: 12
      }
    }, React.createElement("label", null, "Date"), React.createElement("input", {
      type: "date",
      value: ev.date || "",
      onChange: e => setEditVals(v => ({
        ...v,
        date: e.target.value
      }))
    })), ev.type === "strength" && ev.circuitItems && ev.circuitItems.map((item, idx) => React.createElement("div", {
      key: idx,
      style: {
        background: "var(--card)",
        borderRadius: 4,
        padding: 12,
        marginBottom: 10,
        borderLeft: "3px solid var(--accent2)"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color: "var(--text)",
        marginBottom: 10
      }
    }, "#", idx + 1, " ", item.exercise), React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 5
      }
    }, "Equipment Type"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 5,
        flexWrap: "wrap"
      }
    }, EQUIP_TYPES.map(et => React.createElement("button", {
      key: et.key,
      onClick: () => updateCircuitItem(idx, "equipType", et.key),
      className: "btn btn-sm",
      style: {
        fontSize: 10,
        background: item.equipType === et.key ? "var(--teal)" : "var(--surface)",
        color: item.equipType === et.key ? "#111318" : "var(--muted)",
        border: `1px solid ${item.equipType === et.key ? "var(--teal)" : "var(--border)"}`
      }
    }, et.icon, " ", et.label)))), React.createElement("div", {
      style: {
        marginBottom: 10
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 5
      }
    }, "Track As"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 5
      }
    }, ["reps", "time"].map(mode => React.createElement("button", {
      key: mode,
      onClick: () => updateCircuitItem(idx, "trackingMode", mode),
      className: "btn btn-sm",
      style: {
        fontSize: 10,
        background: item.trackingMode === mode ? "var(--yellow)" : "var(--surface)",
        color: item.trackingMode === mode ? "#111318" : "var(--muted)",
        border: `1px solid ${item.trackingMode === mode ? "var(--yellow)" : "var(--border)"}`
      }
    }, mode === "reps" ? "🔢 Reps" : "⏱ Time")))), item.equipType !== "bodyweight" && React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        marginBottom: 10
      }
    }, ["single", "double"].map(mode => React.createElement("button", {
      key: mode,
      onClick: () => updateCircuitItem(idx, "armMode", mode),
      className: "btn btn-sm",
      style: {
        background: item.armMode === mode ? "var(--accent2)" : "var(--surface)",
        color: item.armMode === mode ? "#111318" : "var(--muted)",
        border: `1px solid ${item.armMode === mode ? "var(--accent2)" : "var(--border)"}`
      }
    }, mode === "single" ? "Single" : "Double"))), React.createElement("table", {
      className: "sets-table",
      style: {
        marginBottom: 8
      }
    }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Set"), item.equipType !== "bodyweight" && React.createElement("th", null, EQUIP_TYPES.find(e => e.key === item.equipType)?.weightLabel || "Weight (lbs)"), React.createElement("th", null, item.trackingMode === "time" ? "Duration (sec)" : "Reps"))), React.createElement("tbody", null, (item.sets || []).map((s, si) => React.createElement("tr", {
      key: si
    }, React.createElement("td", null, React.createElement("span", {
      className: "set-num"
    }, "#", si + 1)), item.equipType === "band" ? React.createElement("td", null, React.createElement("div", {
      style: {
        display: "flex",
        gap: 3,
        flexWrap: "wrap"
      }
    }, BAND_LEVELS.map(bl => React.createElement("button", {
      key: bl.key,
      onClick: () => updateCircuitSet(idx, si, "weight", bl.key),
      style: {
        padding: "2px 6px",
        fontSize: 10,
        fontFamily: "var(--font-mono)",
        border: `1px solid ${s.weight === bl.key ? "var(--teal)" : "var(--border)"}`,
        borderRadius: 3,
        cursor: "pointer",
        background: s.weight === bl.key ? "var(--teal)" : "var(--surface)",
        color: s.weight === bl.key ? "#111318" : "var(--muted)"
      }
    }, bl.label)))) : item.equipType !== "bodyweight" ? React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "0",
      value: s.weight || "",
      onChange: e => updateCircuitSet(idx, si, "weight", e.target.value)
    })) : null, React.createElement("td", null, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 4
      }
    }, React.createElement("input", {
      type: "number",
      min: "0",
      value: s.reps || "",
      onChange: e => updateCircuitSet(idx, si, "reps", e.target.value)
    }), item.trackingMode === "time" && s.reps && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, fmtSeconds(s.reps)))))))), React.createElement("div", null, React.createElement("label", null, "Exercise Notes"), React.createElement("input", {
      type: "text",
      value: item.notes || "",
      placeholder: "Form cues, notes...",
      onChange: e => updateCircuitItem(idx, "notes", e.target.value)
    })))), ev.type === "cardio" && React.createElement("div", null, React.createElement("div", {
      className: "form-row form-row-3"
    }, React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "65",
      value: ev.duration || "",
      onChange: e => setEditVals(v => ({
        ...v,
        duration: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Avg HR (bpm)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "125",
      value: ev.avgHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        avgHR: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Peak HR (bpm)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "137",
      value: ev.peakHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        peakHR: e.target.value
      }))
    }))), ev.speed !== undefined && React.createElement("div", {
      className: "form-row form-row-2"
    }, React.createElement("div", null, React.createElement("label", null, "Speed (mph)"), React.createElement("input", {
      type: "number",
      min: "0",
      step: "0.1",
      placeholder: (() => {
        const d = Number(ev.distance) || 0,
          m = Number(ev.duration) || 0;
        return d > 0 && m > 0 && (ev.distanceUnit || "mi") === "mi" ? `avg ${(d / (m / 60)).toFixed(1)} (from distance and time)` : "2.5";
      })(),
      value: ev.speed || "",
      onChange: e => setEditVals(v => ({
        ...v,
        speed: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Incline (°)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "15",
      value: ev.incline || "",
      onChange: e => setEditVals(v => ({
        ...v,
        incline: e.target.value
      }))
    }))), React.createElement("div", {
      className: "form-row form-row-3"
    }, React.createElement("div", null, React.createElement("label", null, "Distance"), React.createElement("input", {
      type: "number",
      min: "0",
      step: "0.001",
      placeholder: "2.094",
      value: ev.distance || "",
      onChange: e => setEditVals(v => ({
        ...v,
        distance: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Unit"), React.createElement("select", {
      value: ev.distanceUnit || "mi",
      onChange: e => setEditVals(v => ({
        ...v,
        distanceUnit: e.target.value
      }))
    }, React.createElement("option", {
      value: "mi"
    }, "miles"), React.createElement("option", {
      value: "km"
    }, "km"))), React.createElement("div", null, React.createElement("label", null, "Vertical feet"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "1991",
      value: ev.verticalFt || "",
      onChange: e => setEditVals(v => ({
        ...v,
        verticalFt: e.target.value
      }))
    }))), React.createElement("div", {
      className: "form-row form-row-3"
    }, React.createElement("div", null, React.createElement("label", null, "Grade (%)"), React.createElement("input", {
      type: "number",
      min: "0",
      step: "0.1",
      placeholder: (() => {
        const g = mfAvgGrade({
          ...ev,
          grade: null
        });
        return g ? `about ${g.pct} (estimated)` : "18";
      })(),
      value: ev.grade || "",
      onChange: e => setEditVals(v => ({
        ...v,
        grade: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Start HR"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.startHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        startHR: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "End HR"), React.createElement("input", {
      type: "number",
      min: "0",
      value: ev.endHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        endHR: e.target.value
      }))
    }))), React.createElement("div", {
      style: {
        marginBottom: 12
      }
    }, React.createElement("label", null, "Effort"), React.createElement("select", {
      value: ev.rpe || "",
      onChange: e => setEditVals(v => ({
        ...v,
        rpe: e.target.value
      }))
    }, React.createElement("option", {
      value: ""
    }, "Not set"), React.createElement("option", {
      value: "easy"
    }, "Easy"), React.createElement("option", {
      value: "conversational"
    }, "Conversational"), React.createElement("option", {
      value: "threshold"
    }, "Ventilatory threshold"), React.createElement("option", {
      value: "above"
    }, "Above threshold"), React.createElement("option", {
      value: "hard"
    }, "Hard"), React.createElement("option", {
      value: "max"
    }, "Max effort"))), React.createElement("div", {
      style: {
        marginBottom: 12
      }
    }, React.createElement("label", {
      className: "z2-toggle"
    }, React.createElement("input", {
      type: "checkbox",
      checked: !!ev.isZ2,
      onChange: e => setEditVals(v => ({
        ...v,
        isZ2: e.target.checked
      }))
    }), "Zone 2 Session"))), ev.type === "hiit" && React.createElement("div", null, React.createElement("div", {
      className: "form-row form-row-3",
      style: {
        marginBottom: 12
      }
    }, React.createElement("div", null, React.createElement("label", null, "Work Hold (sec)"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "40",
      value: ev.workSec || "",
      onChange: e => setEditVals(v => ({
        ...v,
        workSec: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Target Peak HR"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "155",
      value: ev.targetPeakHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        targetPeakHR: e.target.value
      }))
    })), React.createElement("div", null, React.createElement("label", null, "Target Recov HR"), React.createElement("input", {
      type: "number",
      min: "0",
      placeholder: "137",
      value: ev.targetRecovHR || "",
      onChange: e => setEditVals(v => ({
        ...v,
        targetRecovHR: e.target.value
      }))
    }))), React.createElement("table", {
      className: "interval-table",
      style: {
        marginBottom: 8
      }
    }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "#"), React.createElement("th", null, "Peak HR"), React.createElement("th", null, "Recov HR"))), React.createElement("tbody", null, (ev.intervals || []).map((iv, i) => React.createElement("tr", {
      key: i
    }, React.createElement("td", null, React.createElement("span", {
      className: "set-num"
    }, "#", i + 1)), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "80",
      max: "220",
      value: iv.peakHR || "",
      onChange: e => updateInterval(i, "peakHR", e.target.value)
    })), React.createElement("td", null, React.createElement("input", {
      type: "number",
      min: "80",
      max: "200",
      value: iv.recovHR || "",
      onChange: e => updateInterval(i, "recovHR", e.target.value)
    }))))))), React.createElement("div", {
      style: {
        marginBottom: 14
      }
    }, React.createElement("label", null, "Session Notes"), React.createElement("input", {
      type: "text",
      value: ev.notes || "",
      placeholder: "Notes...",
      onChange: e => setEditVals(v => ({
        ...v,
        notes: e.target.value
      }))
    })), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, React.createElement("button", {
      className: "btn btn-green btn-sm",
      onClick: saveEdit
    }, React.createElement(IconCheck, null), " Save Changes"), React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: cancelEdit
    }, "Cancel"), React.createElement("button", {
      type: "button",
      className: "btn btn-ghost",
      "data-testid": "edit-delete",
      style: { minHeight: 48, marginLeft: "auto", color: "var(--accent)" },
      onClick: () => onAskDelete && onAskDelete(entry)
    }, "Delete entry")));
  };
  return React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: showLog ? 16 : 0,
      paddingBottom: 8,
      borderBottom: `2px solid ${showLog ? "var(--accent)" : "var(--border)"}`,
      cursor: "pointer"
    },
    onClick: () => setShowLog(s => !s)
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0
    }
  }, "Session Log ", log.length > 0 && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      fontWeight: 400,
      marginLeft: 6
    }
  }, "(", log.length, " total)")), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      alignItems: "center"
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: e => {
      e.stopPropagation();
      exportCSV();
    }
  }, "↓ CSV"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, showLog ? "▲" : "▼"))), showLog && React.createElement(React.Fragment, null, React.createElement(MfGuard, {
    name: "Watch sessions"
  }, React.createElement(WatchPending, {
    profileId: profileId,
    log: log,
    onAddEntry: onAddEntry
  })), React.createElement("div", {
    className: "filters"
  }, React.createElement("div", null, React.createElement("label", null, "Type"), React.createElement("select", {
    value: filterType,
    onChange: e => setFilterType(e.target.value)
  }, React.createElement("option", {
    value: "all"
  }, "All"), React.createElement("option", {
    value: "strength"
  }, "Strength"), React.createElement("option", {
    value: "kb"
  }, "KB"), React.createElement("option", {
    value: "cardio"
  }, "Cardio"), React.createElement("option", {
    value: "hiit"
  }, "HIIT"))), React.createElement("div", null, React.createElement("label", null, "Exercise"), React.createElement("select", {
    value: filterEx,
    onChange: e => setFilterEx(e.target.value)
  }, React.createElement("option", {
    value: ""
  }, "All Exercises"), allEx.map(ex => React.createElement("option", {
    key: ex
  }, ex)))), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end"
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setSortDir(d => d === "desc" ? "asc" : "desc")
  }, sortDir === "desc" ? "↓ Newest" : "↑ Oldest"))), filtered.length === 0 ? React.createElement("div", {
    className: "empty"
  }, React.createElement("div", {
    className: "empty-icon"
  }, "📋"), "No sessions logged yet.") : React.createElement("div", null, filtered.map((entry, i) => React.createElement("div", {
    key: (entry.id != null && entry.id !== "" ? String(entry.id) : "row") + "-" + i,
    "data-testid": "log-entry",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", {
    className: "card",
    style: {
      padding: "12px 16px",
      marginBottom: 0,
      borderRadius: editingId === entry.id ? "6px 6px 0 0" : "6px",
      borderColor: editingId === entry.id ? "var(--accent)" : "var(--border)"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      minWidth: 80
    }
  }, fmtDate(entry.date)), React.createElement("span", {
    className: catClass(entry.type),
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      minWidth: 32
    }
  }, catLabel(entry.type)), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--text)",
      minWidth: 100
    }
  }, entry.exercise), React.createElement("span", {
    style: {
      flex: 1,
      fontSize: 11,
      fontFamily: "var(--font-mono)",
      color: "var(--muted)",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap"
    }
  }, renderDetail(entry)), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexShrink: 0
    }
  }, React.createElement("button", {
    className: "btn btn-secondary",
    style: { minHeight: 48 },
    onClick: () => editingId === entry.id ? cancelEdit() : startEdit(entry)
  }, editingId === entry.id ? "✕ Cancel" : "✎ Edit"), React.createElement("button", {
    type: "button",
    className: "btn btn-ghost",
    "data-testid": "log-delete",
    "aria-label": "Delete " + (entry.exercise || "workout"),
    style: { minHeight: 48, minWidth: 48, color: "var(--accent)" },
    onClick: e => {
      e.stopPropagation();
      if (onAskDelete) onAskDelete(entry);
    }
  }, React.createElement(IconTrash, null), " Delete"))), entry.notes && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, entry.notes), entry.watch && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--teal)",
      marginTop: 6,
      lineHeight: 1.6,
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      justifyContent: "space-between"
    }
  }, React.createElement("div", null, "⌚ ", mfWatchLine(entry), entry.manual && React.createElement("div", {
    style: {
      color: "var(--muted)"
    }
  }, mfManualLine(entry))), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      padding: "1px 6px",
      fontSize: 9,
      flexShrink: 0
    },
    "aria-label": "Detach the watch data from this session",
    onClick: () => {
      const d = mfDetachWatch(entry),
        patch = {
          watch: undefined,
          manual: undefined
        };
      Object.keys(entry.manual || {}).forEach(k => {
        patch[k] = d[k];
      });
      const acts = loadLS(WATCH_ACTS_KEY(profileId), []);
      saveLS(WATCH_ACTS_KEY(profileId), acts.map(a => a.labelId === entry.watch.labelId ? {
        ...a,
        skip: [...new Set([...(a.skip || []), entry.id])]
      } : a));
      onEdit(entry.id, patch);
    }
  }, "Detach"))), editingId === entry.id && renderEditPanel(entry))))), fastHistory.length > 0 && React.createElement("div", {
    style: {
      marginTop: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      paddingBottom: 8,
      borderBottom: `2px solid ${showFastLog ? "var(--purple)" : "var(--border)"}`,
      cursor: "pointer",
      marginBottom: showFastLog ? 12 : 0
    },
    onClick: () => setShowFastLog(s => !s)
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0,
      color: "var(--purple)"
    }
  }, "🌙 Fast History ", React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      fontWeight: 400,
      marginLeft: 6
    }
  }, "(", fastHistory.length, " logged)")), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, showFastLog ? "▲" : "▼")), showFastLog && React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, fastHistory.map((f, i) => React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "10px 14px",
      background: "var(--card)",
      borderRadius: 5,
      border: "1px solid var(--border)",
      flexWrap: "wrap",
      gap: 6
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
  }, "🌙"), React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--purple)",
      fontWeight: 600
    }
  }, FAST_TYPE_LABELS[f.type] || f.type), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, fmtDate(f.date), f.startTime && ` · started ${fmtTime(f.startTime)}`, f.endTime && ` · broke at ${fmtTime(f.endTime)}`))), f.complete && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--green)",
      background: "#0f1d12",
      borderRadius: 8,
      padding: "2px 8px",
      border: "1px solid var(--green)"
    }
  }, "✓ Complete"))))));
}
