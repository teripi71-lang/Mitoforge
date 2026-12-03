function CardioTab({
  exercises,
  onLog,
  onManage,
  onNewExercise,
  profile,
  log
}) {
  const draftKey = `mf_draft_cardio_${profile?.id || "default"}`;
  const {
    draft,
    saveDraft,
    clearDraft,
    draftAge
  } = useDraft(draftKey);
  const [showDraftBanner, setShowDraftBanner] = useState(!!(draft?.dur || draft?.avgHR));
  const [crdHr, setCrdHr] = useState(() => loadHRSet(profile?.id));
  const saveCrdHr = (f, v) => {
    const n = {
      ...crdHr,
      [f]: v
    };
    if (v === "" || v == null) delete n[f];
    setCrdHr(n);
    if (profile?.id) saveLS(HR_SET_KEY(profile.id), n);
  };
  const getLastSession = exerciseName => {
    const sorted = [...(log || [])].filter(e => e.type === "cardio" && e.exercise === exerciseName).sort((a, b) => new Date(b.date) - new Date(a.date));
    return sorted[0] || null;
  };
  const initialExer = draft?.exer || (new Date().getDay() === 6 && exercises.includes("Pack Walk") ? "Pack Walk" : exercises.find(e => e === "Recumbent Bike") || exercises[0]) || "";
  const lastSess = getLastSession(initialExer);
  const [date, setDate] = useState(() => mfDraftDate(draft));
  mfUseFreshDate(date, setDate);
  const [exer, setExer] = useState(initialExer);
  const [dur, setDur] = useState(draft?.dur || "");
  const [avgHR, setAvgHR] = useState(draft?.avgHR || "");
  const [startHR, setStartHR] = useState(draft?.startHR || "");
  const [endHR, setEndHR] = useState(draft?.endHR || "");
  const [peakHR, setPeakHR] = useState(draft?.peakHR || "");
  const [speed, setSpeed] = useState(draft?.speed || "");
  const [incline, setIncl] = useState(draft?.incline || "");
  const [distance, setDistance] = useState(draft?.distance || "");
  const [floors, setFloors] = useState(draft?.floors || "");
  const [stairVert, setStairVert] = useState(draft?.stairVert || "");
  const [stepRate, setStepRate] = useState(draft?.stepRate || "");
  const [rpe, setRpe] = useState(draft?.rpe || "");
  const [isZ2, setIsZ2] = useState(draft?.isZ2 !== undefined ? draft.isZ2 : true);
  const [notes, setNotes] = useState(draft?.notes || "");
  const [yogaStyle, setYogaStyle] = useState(draft?.yogaStyle || "yin");
  const [error, setError] = useState("");
  const [newExName, setNewExName] = useState("");
  const [showAddEx, setShowAddEx] = useState(false);
  const [lastForExer, setLastForExer] = useState(lastSess);
  useEffect(() => {
    if (!exer && exercises.length) setExer(exercises[0]);
  }, [exercises]);
  useEffect(() => {
    setLastForExer(getLastSession(exer));
  }, [exer, log]);
  useEffect(() => {
    if (dur || avgHR || distance || floors) saveDraft({
      date,
      exer,
      dur,
      avgHR,
      startHR,
      endHR,
      peakHR,
      speed,
      incline,
      distance,
      floors,
      stairVert,
      stepRate,
      rpe,
      isZ2,
      notes,
      yogaStyle
    });
  }, [date, exer, dur, avgHR, startHR, endHR, peakHR, speed, incline, distance, floors, stepRate, rpe, isZ2, notes, yogaStyle]);
  const isTreadmill = exer.toLowerCase().includes("treadmill");
  const isStairs = exer.toLowerCase().includes("stair") || exer.toLowerCase().includes("stepper");
  const isSauna = exer.toLowerCase().includes("sauna");
  const isYogaStyle = exer.toLowerCase().includes("yoga");
  const isYoga = isYogaStyle || isSauna;
  const isRowing = exer.toLowerCase().includes("row");
  const isBike = exer.toLowerCase().includes("bike") || exer.toLowerCase().includes("cycl");
  const calcSpeed = isTreadmill && distance && dur ? Math.round(parseFloat(distance) / (parseFloat(dur) / 60) * 100) / 100 : null;
  const calcVertFt = isTreadmill && distance && incline ? Math.round(parseFloat(distance) * 5280 * Math.sin(parseFloat(incline) * Math.PI / 180)) : null;
  const calcPace = distance && dur && !isTreadmill ? `${Math.floor(parseFloat(dur) / parseFloat(distance))}:${String(Math.round(parseFloat(dur) / parseFloat(distance) % 1 * 60)).padStart(2, "0")} /mi` : null;
  const calcStairVert = isStairs && floors ? Math.round(parseFloat(floors) * 10) : null;
  const drift = startHR && endHR ? Math.round(parseFloat(endHR) - parseFloat(startHR)) : null;
  const discardDraft = () => {
    clearDraft();
    setDur("");
    setAvgHR("");
    setStartHR("");
    setEndHR("");
    setPeakHR("");
    setSpeed("");
    setIncl("");
    setDistance("");
    setFloors("");
    setStepRate("");
    setRpe("");
    setNotes("");
    setDate(todayStr());
    setShowDraftBanner(false);
  };
  const handleSubmit = () => {
    if (!exer) {
      setError("Select an exercise.");
      return;
    }
    if (!dur) {
      setError("Enter a duration.");
      return;
    }
    setError("");
    onLog(mfApplyLiveHr({
      type: "cardio",
      date,
      exercise: exer,
      duration: Number(dur),
      avgHR,
      startHR,
      endHR,
      peakHR,
      speed: isTreadmill && distance && dur ? Math.round(parseFloat(distance) / (parseFloat(dur) / 60) * 100) / 100 : null,
      incline: !isTreadmill && incline ? incline : null,
      grade: isTreadmill && distance && incline ? Math.round(parseFloat(incline) / (parseFloat(distance) * 5280) * 1000) / 10 : null,
      distance: isTreadmill || isRowing || isBike || !isYoga && !isStairs ? distance : null,
      distanceUnit: isRowing ? "m" : "mi",
      verticalFt: isTreadmill ? incline || null : isStairs ? stairVert || null : null,
      floors: isStairs ? floors : null,
      stepRate: isStairs ? stepRate : null,
      rpe: rpe || null,
      drift: drift,
      isZ2: isYoga ? false : isZ2,
      yogaStyle: isYogaStyle ? yogaStyle : null,
      notes,
      sets: []
    }));
    setDur("");
    setAvgHR("");
    setStartHR("");
    setEndHR("");
    setPeakHR("");
    setSpeed("");
    setIncl("");
    setDistance("");
    setFloors("");
    setStairVert("");
    setStepRate("");
    setRpe("");
    setNotes("");
    clearDraft();
    setShowDraftBanner(false);
  };
  return React.createElement("div", null, React.createElement("div", {
    className: "section-head"
  }, "Cardio Session"), React.createElement(LiveHrCard, {
    profile: profile
  }), React.createElement(HRTargetsCard, {
    profile: profile,
    hrSet: crdHr,
    onSave: saveCrdHr
  }), isSauna && React.createElement(SaunaCard, {
    log: log
  }), isTreadmill && React.createElement(ClimbTrendCard, {
    log: log
  }), !isYoga && React.createElement(Z2WatchCard, {
    log: log,
    profile: profile,
    hrSet: crdHr
  }), showDraftBanner && (dur || avgHR || distance) && React.createElement(DraftBanner, {
    msg: `Draft restored — ${exer || "cardio"} ${dur ? dur + "min" : ""} ${distance ? distance + "mi" : ""} · saved ${draftAge}`,
    onRestore: () => setShowDraftBanner(false),
    onDiscard: discardDraft
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, React.createElement(IconCardio, null), " Session Setup"), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Date"), React.createElement("input", {
    type: "date",
    value: date,
    onChange: e => setDate(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Session Type"), React.createElement("select", {
    value: exer,
    onChange: e => setExer(e.target.value)
  }, exercises.map(ex => React.createElement("option", {
    key: ex
  }, ex))))), isYogaStyle && React.createElement("div", {
    style: {
      marginBottom: 14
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
  }, "Yoga Style"), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 6
    }
  }, YOGA_STYLES.map(s => React.createElement("button", {
    key: s.key,
    onClick: () => setYogaStyle(s.key),
    style: {
      padding: "8px 10px",
      borderRadius: 4,
      cursor: "pointer",
      textAlign: "left",
      background: yogaStyle === s.key ? "#0f1d1d" : "var(--surface)",
      border: `1px solid ${yogaStyle === s.key ? "var(--teal)" : "var(--border)"}`,
      transition: "all .12s"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      color: yogaStyle === s.key ? "var(--teal)" : "var(--label)",
      letterSpacing: .5
    }
  }, s.label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 2,
      lineHeight: 1.4
    }
  }, s.desc)))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 8,
      padding: "6px 10px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, "🧘 Yoga sessions do not count toward Zone 2 minutes.")), !isYoga && !isStairs && React.createElement("div", {
    className: "form-row form-row-3",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: dur,
    onChange: e => setDur(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Start HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: startHR,
    onChange: e => setStartHR(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "End HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: endHR,
    onChange: e => setEndHR(e.target.value)
  }))), isYoga && React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: dur,
    onChange: e => setDur(e.target.value)
  }))), isSauna && React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Avg HR (bpm, optional)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: avgHR,
    onChange: e => setAvgHR(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Peak HR (bpm, optional)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: peakHR,
    onChange: e => setPeakHR(e.target.value)
  }))), isSauna && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 10,
      padding: "6px 10px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, "Sauna sessions do not count toward Zone 2 minutes."), !isYoga && !isStairs && React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Avg HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: avgHR,
    onChange: e => setAvgHR(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Peak HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "",
    value: peakHR,
    onChange: e => setPeakHR(e.target.value)
  }))), React.createElement(Z2CapNote, {
    avgHR: avgHR,
    peakHR: peakHR,
    isZ2: isZ2,
    hrSet: crdHr,
    profile: profile
  }), isTreadmill && React.createElement("div", null, lastForExer && React.createElement("div", {
    style: {
      marginBottom: 10,
      padding: "8px 12px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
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
  }, "Last session — ", fmtDate(lastForExer.date)), React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      flexWrap: "wrap"
    }
  }, lastForExer.distance && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)"
    }
  }, lastForExer.distance, " mi"), lastForExer.verticalFt && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)"
    }
  }, Number(lastForExer.verticalFt).toLocaleString(), " ft↑"), lastForExer.duration && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)"
    }
  }, lastForExer.duration, " min"), lastForExer.speed && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, lastForExer.speed, " mph avg"), lastForExer.avgHR && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, lastForExer.avgHR, " bpm"), lastForExer.rpe && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, lastForExer.rpe === "conversational" ? "🟢 Conversational" : lastForExer.rpe === "threshold" ? "🟡 Threshold" : lastForExer.rpe === "above" ? "🔴 Above" : lastForExer.rpe))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, "Treadmill Data — enter what you can read off the machine"), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("label", null, "Distance (miles)"), React.createElement("input", {
    type: "number",
    min: "0",
    step: "0.01",
    placeholder: "",
    value: distance,
    onChange: e => setDistance(e.target.value)
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 3
    }
  }, "Read off machine at end of session")), React.createElement("div", null, React.createElement("label", null, "Vertical Feet"), React.createElement("input", {
    type: "number",
    min: "0",
    step: "10",
    placeholder: "",
    value: incline,
    onChange: e => setIncl(e.target.value)
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 3
    }
  }, "From machine display, or leave blank"))), (() => {
    const dist = parseFloat(distance) || 0;
    const vert = parseFloat(incline) || 0;
    const mins = parseFloat(dur) || 0;
    const speed = dist > 0 && mins > 0 ? Math.round(dist / (mins / 60) * 100) / 100 : null;
    const grade = dist > 0 && vert > 0 ? Math.round(vert / (dist * 5280) * 1000) / 10 : null;
    const avgIncDeg = grade ? Math.round(Math.atan(grade / 100) * (180 / Math.PI) * 10) / 10 : null;
    const pace = dist > 0 && mins > 0 ? `${Math.floor(mins / dist)}:${String(Math.round(mins / dist % 1 * 60)).padStart(2, "0")}` : null;
    const hasCalc = speed || grade || pace;
    if (!hasCalc) return null;
    return React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(4,1fr)",
        gap: 6,
        marginBottom: 10,
        padding: "10px 12px",
        background: "var(--surface)",
        borderRadius: 4
      }
    }, [speed && ["Avg Speed", speed, "mph", "var(--teal)"], vert > 0 && ["Vertical", vert.toLocaleString(), "ft↑", "var(--blue)"], grade && ["Avg Grade", grade, "%", "var(--purple)"], avgIncDeg && ["Avg Incline", avgIncDeg, "°", "var(--muted)"], pace && ["Pace", pace, "/mi", "var(--label)"]].filter(Boolean).map(([label, val, unit, color]) => React.createElement("div", {
      key: label,
      style: {
        textAlign: "center"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: .5,
        marginBottom: 2
      }
    }, label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 900,
        color,
        lineHeight: 1
      }
    }, val), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 8,
        color: "var(--muted)"
      }
    }, unit))));
  })(), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      paddingBottom: 2
    }
  }, React.createElement("label", {
    className: "z2-toggle"
  }, React.createElement("input", {
    type: "checkbox",
    checked: isZ2,
    onChange: e => setIsZ2(e.target.checked)
  }), " Zone 2 ", isZ2 && React.createElement("span", {
    className: "z2-badge"
  }, "Z2")))), isStairs && React.createElement("div", null, lastForExer && React.createElement("div", {
    style: {
      marginBottom: 10,
      padding: "8px 12px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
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
  }, "Last session — ", fmtDate(lastForExer.date)), React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      flexWrap: "wrap"
    }
  }, lastForExer.floors && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)"
    }
  }, lastForExer.floors, " floors"), lastForExer.verticalFt && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)"
    }
  }, Number(lastForExer.verticalFt).toLocaleString(), " ft↑"), lastForExer.duration && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)"
    }
  }, lastForExer.duration, " min"), lastForExer.stepRate && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, lastForExer.stepRate, " spm"), lastForExer.avgHR && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)"
    }
  }, lastForExer.avgHR, " bpm avg"))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 6
    }
  }, "Stair Stepper — enter what the machine shows"), React.createElement("div", {
    className: "form-row form-row-3",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("label", null, "Floors Climbed"), React.createElement("input", {
    type: "number",
    min: "0",
    value: floors,
    onChange: e => setFloors(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Feet Climbed"), React.createElement("input", {
    type: "number",
    min: "0",
    value: stairVert,
    onChange: e => setStairVert(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Step Rate (spm)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: stepRate,
    onChange: e => setStepRate(e.target.value)
  }))), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("label", null, "Duration (min)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: dur,
    onChange: e => setDur(e.target.value)
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      paddingBottom: 4
    }
  }, React.createElement("label", {
    className: "z2-toggle"
  }, React.createElement("input", {
    type: "checkbox",
    checked: isZ2,
    onChange: e => setIsZ2(e.target.checked)
  }), " Zone 2 ", isZ2 && React.createElement("span", {
    className: "z2-badge"
  }, "Z2")))), React.createElement("div", {
    className: "form-row form-row-3",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("label", null, "Start HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: startHR,
    onChange: e => setStartHR(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "End HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: endHR,
    onChange: e => setEndHR(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Avg HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: avgHR,
    onChange: e => setAvgHR(e.target.value)
  }))), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Peak HR (bpm)"), React.createElement("input", {
    type: "number",
    min: "0",
    value: peakHR,
    onChange: e => setPeakHR(e.target.value)
  })), React.createElement("div", null)), React.createElement(Z2CapNote, {
    avgHR: avgHR,
    peakHR: peakHR,
    isZ2: isZ2,
    hrSet: crdHr,
    profile: profile
  })), (isRowing || isBike) && React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Distance (", isRowing ? "meters" : "miles", ")"), React.createElement("input", {
    type: "number",
    min: "0",
    step: isRowing ? "100" : "0.1",
    placeholder: isRowing ? "5000" : "15",
    value: distance,
    onChange: e => setDistance(e.target.value)
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      paddingBottom: 2
    }
  }, React.createElement("label", {
    className: "z2-toggle"
  }, React.createElement("input", {
    type: "checkbox",
    checked: isZ2,
    onChange: e => setIsZ2(e.target.checked)
  }), " Zone 2 ", isZ2 && React.createElement("span", {
    className: "z2-badge"
  }, "Z2")))), !isTreadmill && !isStairs && !isRowing && !isBike && !isYoga && React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, React.createElement("label", {
    className: "z2-toggle"
  }, React.createElement("input", {
    type: "checkbox",
    checked: isZ2,
    onChange: e => setIsZ2(e.target.checked)
  }), " Zone 2 Session ", isZ2 && React.createElement("span", {
    className: "z2-badge"
  }, "Z2"))), !isYoga && React.createElement("div", {
    style: {
      marginTop: 12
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
  }, isTreadmill || isRowing || isBike || isStairs ? "Talk Test — Zone 2 Quality Check" : "Effort Level"), isTreadmill || isRowing || isBike || isStairs ? React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, [{
    key: "conversational",
    label: "Conversational",
    icon: "🟢",
    desc: "Full sentences easily. Could sustain for hours. Ideal Zone 2.",
    color: "var(--green)",
    bg: "#0f1d12"
  }, {
    key: "threshold",
    label: "Ventilatory Threshold",
    icon: "🟡",
    desc: "Short phrases, not full sentences. Right at the aerobic boundary.",
    color: "var(--yellow)",
    bg: "#1e1e0a"
  }, {
    key: "above",
    label: "Above Threshold",
    icon: "🔴",
    desc: "Only single words. Anaerobic. Not Zone 2.",
    color: "#f87171",
    bg: "#1e0a0a"
  }].map(opt => React.createElement("button", {
    key: opt.key,
    onClick: () => setRpe(opt.key),
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 10,
      padding: "10px 12px",
      borderRadius: 5,
      cursor: "pointer",
      textAlign: "left",
      background: rpe === opt.key ? opt.bg : "var(--surface)",
      border: `1px solid ${rpe === opt.key ? opt.color : "var(--border)"}`,
      transition: "all .12s"
    }
  }, React.createElement("span", {
    style: {
      fontSize: 18,
      flexShrink: 0,
      marginTop: 1
    }
  }, opt.icon), React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      fontWeight: 700,
      color: rpe === opt.key ? opt.color : "var(--label)"
    }
  }, opt.label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 12,
      color: "var(--muted)",
      lineHeight: 1.5,
      marginTop: 2
    }
  }, opt.desc)))), rpe === "above" && isZ2 && React.createElement("div", {
    style: {
      padding: "7px 12px",
      background: "#1e0a0a",
      border: "1px solid #f87171",
      borderRadius: 4,
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "#f87171"
    }
  }, "⚠ Above threshold — consider unchecking Zone 2 for this session.")) : React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, [{
    key: "easy",
    label: "Easy",
    desc: "Left plenty in the tank",
    color: "var(--green)",
    bg: "#0f1d12"
  }, {
    key: "hard",
    label: "Hard",
    desc: "Pushed but controlled",
    color: "var(--yellow)",
    bg: "#1e1e0a"
  }, {
    key: "max",
    label: "Max Effort",
    desc: "Nothing left",
    color: "#f87171",
    bg: "#1e0a0a"
  }].map(opt => React.createElement("button", {
    key: opt.key,
    onClick: () => setRpe(opt.key),
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "10px 6px",
      borderRadius: 5,
      cursor: "pointer",
      background: rpe === opt.key ? opt.bg : "var(--surface)",
      border: `1px solid ${rpe === opt.key ? opt.color : "var(--border)"}`,
      transition: "all .12s"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      fontWeight: 700,
      color: rpe === opt.key ? opt.color : "var(--label)",
      marginBottom: 3
    }
  }, opt.label), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textAlign: "center",
      lineHeight: 1.4
    }
  }, opt.desc)))))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-head"
  }, "Notes"), React.createElement("input", {
    type: "text",
    placeholder: isSauna ? "Temperature, how it felt..." : isYoga ? "Focus, how body felt, teacher, studio..." : "HR behavior, feel, conditions, terrain...",
    value: notes,
    onChange: e => setNotes(e.target.value)
  })), React.createElement("div", {
    style: {
      marginBottom: 10
    }
  }, !showAddEx ? React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    },
    onClick: () => setShowAddEx(true)
  }, React.createElement(IconPlus, null), " Add cardio exercise to list") : React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center"
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "e.g. Assault Bike, Ski Erg, Stair Mill...",
    value: newExName,
    onChange: e => setNewExName(e.target.value),
    onKeyDown: e => {
      if (e.key === "Enter" && newExName.trim()) {
        onNewExercise && onNewExercise(newExName.trim());
        setExer(newExName.trim());
        setNewExName("");
        setShowAddEx(false);
      }
    },
    style: {
      flex: 1,
      fontSize: 12
    }
  }), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--teal)",
      color: "#111318",
      flexShrink: 0
    },
    onClick: () => {
      if (!newExName.trim()) return;
      onNewExercise && onNewExercise(newExName.trim());
      setExer(newExName.trim());
      setNewExName("");
      setShowAddEx(false);
    }
  }, React.createElement(IconCheck, null), " Add & Select"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      flexShrink: 0
    },
    onClick: () => {
      setNewExName("");
      setShowAddEx(false);
    }
  }, "✕"))), React.createElement("div", {
    className: "submit-section"
  }, React.createElement("div", null, React.createElement("div", {
    className: "submit-info"
  }, React.createElement("strong", null, exer || "—"), isYogaStyle && yogaStyle && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)",
      marginLeft: 6
    }
  }, YOGA_STYLES.find(s => s.key === yogaStyle)?.label), " · ", dur || "—", " min", distance && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)",
      marginLeft: 6
    }
  }, distance, isRowing ? "m" : " mi"), calcSpeed && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)",
      marginLeft: 6
    }
  }, calcSpeed, "mph"), isTreadmill && incline && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)",
      marginLeft: 6
    }
  }, Number(incline).toLocaleString(), "ft↑"), isStairs && floors && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)",
      marginLeft: 6
    }
  }, floors, " floors"), isStairs && stairVert && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--blue)",
      marginLeft: 6
    }
  }, Number(stairVert).toLocaleString(), "ft↑"), isStairs && stepRate && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginLeft: 6
    }
  }, stepRate, " spm"), rpe && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginLeft: 6
    }
  }, rpe === "conversational" ? "🟢 Conversational" : rpe === "threshold" ? "🟡 Threshold" : rpe === "above" ? "🔴 Above threshold" : rpe === "easy" ? "Easy" : rpe === "hard" ? "Hard" : rpe === "max" ? "Max Effort" : rpe), !isYoga && isZ2 && React.createElement("span", {
    className: "z2-badge",
    style: {
      fontSize: 10,
      marginLeft: 6
    }
  }, "Z2"), " · ", fmtDate(date)), error && React.createElement("div", {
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
  }, (dur || avgHR || distance) && React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    style: {
      color: "var(--muted)"
    },
    onClick: discardDraft
  }, "Discard Draft"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onManage
  }, React.createElement(IconSettings, null), " Manage"), React.createElement("button", {
    className: "btn btn-green",
    onClick: handleSubmit
  }, React.createElement(IconCheck, null), " Log Session"))));
}
