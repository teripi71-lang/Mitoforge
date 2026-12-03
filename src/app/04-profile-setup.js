function ProfileSetup({
  onSave,
  existing,
  onCancel
}) {
  const [name, setName] = useState(existing?.name || "");
  const [gender, setGender] = useState(existing?.gender || "");
  const [age, setAge] = useState(existing?.age || existing?.ageRange || "");
  const [glp1, setGlp1] = useState(existing?.glp1 || "no");
  const [glp1Med, setGlp1Med] = useState(existing?.glp1Med || "");
  const [glp1Dose, setGlp1Dose] = useState(existing?.glp1Dose || "");
  const [glp1DoseCustom, setGlp1DoseCustom] = useState(existing?.glp1DoseCustom || "");
  const [glp1Start, setGlp1Start] = useState(existing?.glp1Start || "");
  const [glp1Day, setGlp1Day] = useState(existing?.glp1Day || "");
  const [goal, setGoal] = useState(existing?.goal || "");
  const [avoid, setAvoid] = useState(typeof existing?.avoid === "string" ? existing.avoid.trim() === OLD_DEFAULT_AVOID ? DEFAULT_AVOID : existing.avoid : DEFAULT_AVOID);
  const [error, setError] = useState("");
  const profileId = existing?.id || null;
  const handleSave = () => {
    if (!name.trim()) return setError("Please enter a name.");
    if (!gender) return setError("Please select a gender.");
    if (!age || isNaN(age) || Number(age) < 8 || Number(age) > 120) return setError("Please enter a valid age (8–120).");
    if (!goal) return setError("Please select a primary goal.");
    setError("");
    onSave({
      id: existing?.id || Date.now().toString(),
      name: name.trim(),
      gender,
      age: Number(age),
      glp1,
      glp1Med,
      glp1Dose,
      glp1DoseCustom,
      glp1Start,
      glp1Day,
      goal,
      avoid: avoid.trim()
    });
  };
  const OptionRow = ({
    label,
    options,
    value,
    setValue,
    cols = 2
  }) => React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 8
    }
  }, label), React.createElement("div", {
    className: "option-grid",
    style: {
      gridTemplateColumns: `repeat(${cols},1fr)`
    }
  }, options.map(([val, lbl]) => React.createElement("button", {
    key: val,
    className: `option-btn${value === val ? " selected" : ""}`,
    onClick: () => setValue(val)
  }, lbl))));
  return React.createElement("div", {
    className: "profile-setup"
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4
    }
  }, React.createElement("div", {
    className: "profile-setup-title",
    style: {
      margin: 0
    }
  }, "Mito", React.createElement("span", null, "Forge")), onCancel && React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      fontSize: 13,
      padding: "4px 10px"
    },
    onClick: onCancel
  }, "✕ Back")), React.createElement("div", {
    className: "profile-setup-sub"
  }, "Be MitoForge. Own your longevity.", React.createElement("br", null), "Set up your profile for personalized coaching."), React.createElement("div", {
    className: "profile-form"
  }, React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, React.createElement("label", null, "Your Name"), React.createElement("input", {
    type: "text",
    placeholder: "First name",
    value: name,
    onChange: e => setName(e.target.value)
  })), React.createElement(OptionRow, {
    label: "Gender",
    value: gender,
    setValue: setGender,
    options: [["male", "Male"], ["female", "Female"], ["other", "Prefer not to say"]],
    cols: 3
  }), React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, React.createElement("label", null, "Your Age"), React.createElement("input", {
    type: "number",
    min: "8",
    max: "120",
    placeholder: "Age",
    value: age,
    onChange: e => setAge(e.target.value)
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "Used to calculate your personalized heart rate targets.")), React.createElement(OptionRow, {
    label: "GLP-1 Journey",
    value: glp1,
    setValue: setGlp1,
    options: [["yes", "Active GLP-1"], ["maintaining", "Was on GLP-1"], ["considering", "Considering"], ["no", "No GLP-1"]],
    cols: 2
  }), (glp1 === "yes" || glp1 === "maintaining") && React.createElement("div", {
    style: {
      marginBottom: 16,
      padding: "10px 14px",
      background: glp1 === "yes" ? "#0f1d12" : "var(--surface)",
      border: `1px solid ${glp1 === "yes" ? "var(--green)" : "var(--border)"}`,
      borderRadius: 6,
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, React.createElement("span", {
    style: {
      fontSize: 20
    }
  }, glp1 === "yes" ? "💊" : "✓"), React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      fontWeight: 700,
      color: glp1 === "yes" ? "var(--green)" : "var(--muted)"
    }
  }, glp1 === "yes" ? "Currently on GLP-1" : "Previously on GLP-1"), glp1 === "yes" && glp1Med && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, glp1Med.includes("ozempic") ? "Ozempic" : glp1Med.includes("wegovy") ? "Wegovy" : glp1Med.includes("rybelsus") ? "Rybelsus" : glp1Med.includes("mounjaro") ? "Mounjaro" : glp1Med.includes("zepbound") ? "Zepbound" : "GLP-1", glp1Dose ? " · " + glp1Dose : "")), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, glp1 === "yes" && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      color: "var(--muted)",
      fontSize: 10,
      fontFamily: "var(--font-mono)"
    },
    onClick: () => setGlp1("maintaining")
  }, "Mark as stopped"), glp1 === "maintaining" && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#0f1d12",
      border: "1px solid var(--green)",
      color: "var(--green)",
      fontSize: 10,
      fontFamily: "var(--font-mono)"
    },
    onClick: () => setGlp1("yes")
  }, "Back on GLP-1"))), glp1 === "yes" && React.createElement("div", {
    style: {
      marginBottom: 20,
      background: "#0f1d12",
      border: "1px solid var(--green)",
      borderRadius: 6,
      padding: "14px 16px"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--green)",
      textTransform: "uppercase",
      letterSpacing: 1.5,
      marginBottom: 10
    }
  }, "💊 Medication Details — helps your coach be specific"), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("label", null, "Medication"), React.createElement("select", {
    value: glp1Med,
    onChange: e => setGlp1Med(e.target.value)
  }, React.createElement("option", {
    value: ""
  }, "Select..."), React.createElement("option", {
    value: "semaglutide_ozempic"
  }, "Ozempic (semaglutide)"), React.createElement("option", {
    value: "semaglutide_wegovy"
  }, "Wegovy (semaglutide)"), React.createElement("option", {
    value: "semaglutide_rybelsus"
  }, "Rybelsus (oral semaglutide)"), React.createElement("option", {
    value: "tirzepatide_mounjaro"
  }, "Mounjaro (tirzepatide)"), React.createElement("option", {
    value: "tirzepatide_zepbound"
  }, "Zepbound (tirzepatide)"), React.createElement("option", {
    value: "other"
  }, "Other GLP-1"))), React.createElement("div", null, React.createElement("label", null, "Current Dose"), React.createElement("select", {
    value: glp1Dose,
    onChange: e => {
      setGlp1Dose(e.target.value);
      if (e.target.value !== "other_dose") setGlp1DoseCustom("");
    }
  }, React.createElement("option", {
    value: ""
  }, "Select..."), React.createElement("option", {
    value: "0.25mg"
  }, "0.25 mg"), React.createElement("option", {
    value: "0.5mg"
  }, "0.5 mg"), React.createElement("option", {
    value: "1mg"
  }, "1.0 mg"), React.createElement("option", {
    value: "1.7mg"
  }, "1.7 mg"), React.createElement("option", {
    value: "2.4mg"
  }, "2.4 mg"), React.createElement("option", {
    value: "2.5mg"
  }, "2.5 mg"), React.createElement("option", {
    value: "5mg"
  }, "5.0 mg"), React.createElement("option", {
    value: "7.5mg"
  }, "7.5 mg"), React.createElement("option", {
    value: "10mg"
  }, "10.0 mg"), React.createElement("option", {
    value: "12.5mg"
  }, "12.5 mg"), React.createElement("option", {
    value: "15mg"
  }, "15.0 mg"), React.createElement("option", {
    value: "other_dose"
  }, "Other — custom dose")), glp1Dose === "other_dose" && React.createElement("input", {
    type: "text",
    placeholder: "Enter your dose (e.g. 0.4 mg)",
    value: glp1DoseCustom,
    onChange: e => setGlp1DoseCustom(e.target.value),
    style: {
      marginTop: 6
    }
  }))), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Start Date"), React.createElement("input", {
    type: "date",
    value: glp1Start,
    onChange: e => setGlp1Start(e.target.value)
  })), React.createElement("div", null, React.createElement("label", null, "Injection Day"), React.createElement("select", {
    value: glp1Day,
    onChange: e => setGlp1Day(e.target.value)
  }, React.createElement("option", {
    value: ""
  }, "Select..."), React.createElement("option", {
    value: "0"
  }, "Sunday"), React.createElement("option", {
    value: "1"
  }, "Monday"), React.createElement("option", {
    value: "2"
  }, "Tuesday"), React.createElement("option", {
    value: "3"
  }, "Wednesday"), React.createElement("option", {
    value: "4"
  }, "Thursday"), React.createElement("option", {
    value: "5"
  }, "Friday"), React.createElement("option", {
    value: "6"
  }, "Saturday")))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "All optional — fill in what you know.")), glp1 === "maintaining" && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--teal)",
      marginBottom: 20,
      lineHeight: 1.6,
      padding: "8px 12px",
      background: "#0a1414",
      borderRadius: 4,
      border: "1px solid var(--teal)"
    }
  }, "✓ Coach will focus on habit-led discipline and protecting your GLP-1 progress. Protein targets remain elevated."), React.createElement(OptionRow, {
    label: "Primary Goal",
    value: goal,
    setValue: setGoal,
    options: MF_GOALS,
    cols: 2
  }), React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 8
    }
  }, "Injuries / avoid"), React.createElement("textarea", {
    className: "mf-avoid-input",
    rows: 2,
    value: avoid,
    placeholder: DEFAULT_AVOID,
    onChange: e => setAvoid(e.target.value),
    style: {
      width: "100%",
      boxSizing: "border-box",
      background: "var(--surface)",
      color: "var(--text)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      padding: 8,
      fontFamily: "var(--font-mono)",
      fontSize: 12
    }
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 4
    }
  }, "Flags matching exercises (⚠) and is sent with every AI coach request.")), error && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--accent)",
      marginBottom: 12
    }
  }, "⚠ ", error), React.createElement("button", {
    className: "btn btn-teal",
    style: {
      width: "100%",
      justifyContent: "center"
    },
    onClick: handleSave
  }, React.createElement(IconCheck, null), " ", existing ? "Save Changes" : "Create Profile"), onCancel && React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      width: "100%",
      justifyContent: "center",
      marginTop: 10
    },
    onClick: onCancel
  }, "Cancel"), profileId && React.createElement(ScheduleEditor, {
    profileId: profileId,
    isNew: false
  })));
}
const SCHEDULE_KEY = id => `mf_schedule_${id}`;
function loadSchedule(profileId) {
  try {
    const raw = mfStore.getItem(SCHEDULE_KEY(profileId));
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (o && o.__next && o.__next.days) {
      if (todayStr() >= o.__next.from) return {
        ...o.__next.days
      };
      const {
        __next,
        ...rest
      } = o;
      return rest;
    }
    return o;
  } catch {
    return null;
  }
}
function saveSchedule(profileId, schedule) {
  try {
    let keep = null;
    let from = PLAN_VERSION;
    try {
      const o = JSON.parse(mfStore.getItem(SCHEDULE_KEY(profileId)) || "null");
      if (o && o.__next && todayStr() < o.__next.from) keep = o.__next;
      if (o && Number(o.__fromPlan) > 0) from = Number(o.__fromPlan);
    } catch {}
    const out = {
      ...schedule,
      __fromPlan: Number(schedule && schedule.__fromPlan) > 0 ? Number(schedule.__fromPlan) : from
    };
    if (keep) out.__next = keep;
    mfStore.setItem(SCHEDULE_KEY(profileId), JSON.stringify(out));
  } catch {}
}

function mfSchedDays(o) {
  if (!o || typeof o !== "object") return null;
  const src = o.__next && o.__next.days && todayStr() >= o.__next.from ? o.__next.days : o;
  const days = {};
  let any = false;
  for (let i = 0; i <= 6; i++) {
    const d = src[i] || src[String(i)];
    if (d && typeof d === "object") {
      days[i] = d;
      any = true;
    }
  }
  return any ? days : null;
}
function mfSchedPrint(days) {
  if (!days) return "";
  return [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = days[i] || {};
    return [d.type || "", d.label || "", d.plan || ""].join("|");
  }).join(";");
}
function mfPlanStatus(profileId) {
  if (!profileId) return "none";
  let raw = null;
  try {
    raw = JSON.parse(mfStore.getItem(SCHEDULE_KEY(profileId)) || "null");
  } catch {
    return "none";
  }
  if (!raw) return "none";
  const from = Number(raw.__fromPlan) || 0;
  if (from >= PLAN_VERSION) return "current";
  if (mfSchedPrint(mfSchedDays(raw)) === mfSchedPrint(PLAN_SCHEDULE)) return "stamp";
  return "prompt";
}
function mfStampPlan(profileId) {
  try {
    const o = JSON.parse(mfStore.getItem(SCHEDULE_KEY(profileId)) || "null");
    if (!o) return;
    o.__fromPlan = PLAN_VERSION;
    mfStore.setItem(SCHEDULE_KEY(profileId), JSON.stringify(o));
  } catch {}
}
function mfAcceptPlanUpdate(profileId) {
  let o = null;
  try {
    o = JSON.parse(mfStore.getItem(SCHEDULE_KEY(profileId)) || "null");
  } catch {}
  const histKey = `mf_schedule_history_${profileId}`;
  try {
    if (o && !mfStore.getItem(histKey)) {
      mfStore.setItem(histKey, JSON.stringify({
        savedAt: todayStr(),
        until: PLAN_START,
        days: mfSchedDays(o) || o,
        keptBy: "plan-update"
      }));
    }
  } catch {}
  let keep = null;
  if (o && o.__next && todayStr() < o.__next.from) keep = o.__next;
  const next = {
    ...PLAN_SCHEDULE,
    __fromPlan: PLAN_VERSION
  };
  if (keep) next.__next = keep;
  try {
    mfStore.setItem(SCHEDULE_KEY(profileId), JSON.stringify(next));
  } catch {}
}
function mfKeepMyPlan(profileId) {
  let o = null;
  try {
    o = JSON.parse(mfStore.getItem(SCHEDULE_KEY(profileId)) || "null");
  } catch {}
  if (!o) o = {
    ...PLAN_SCHEDULE
  };
  o.__fromPlan = PLAN_VERSION;
  try {
    mfStore.setItem(SCHEDULE_KEY(profileId), JSON.stringify(o));
  } catch {}
}
function mfMigrateScheduleV2(id) {
  if (!id) return;
  try {
    if (mfPlanStatus(id) === "stamp") mfStampPlan(id);
  } catch {}
}
function PlanUpdateBanner({
  profileId,
  onChanged
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const st = mfPlanStatus(profileId);
    if (st === "stamp") {
      mfStampPlan(profileId);
      setShow(false);
    } else setShow(st === "prompt");
  }, [profileId]);
  if (!show) return null;
  const done = fn => {
    fn(profileId);
    setShow(false);
    if (onChanged) onChanged();
  };
  return React.createElement("div", {
    className: "card",
    "data-testid": "plan-update",
    style: {
      borderColor: "var(--yellow)",
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 18,
      fontWeight: 700,
      letterSpacing: .4,
      marginBottom: 6
    }
  }, "A newer weekly plan is ready"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 15,
      color: "var(--label)",
      lineHeight: 1.5,
      marginBottom: 12
    }
  }, "Your saved week is still the plan from before November 8. The current plan is Lower A, Upper A, rowing, Lower B, Upper B, and a backpacking day. Your workout logs stay put. This only changes the weekly schedule, and only if you tap the button."), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    className: "btn btn-teal",
    "data-testid": "plan-use-new",
    style: {
      minHeight: 48,
      flex: 1,
      justifyContent: "center"
    },
    onClick: () => done(mfAcceptPlanUpdate)
  }, "Use the new plan"), React.createElement("button", {
    className: "btn btn-secondary",
    "data-testid": "plan-keep",
    style: {
      minHeight: 48,
      flex: 1,
      justifyContent: "center"
    },
    onClick: () => done(mfKeepMyPlan)
  }, "Keep my schedule")));
}
function ScheduleEditor({
  profileId,
  isNew = false
}) {
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const DAY_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const [schedule, setSchedule] = useState(() => {
    const saved = loadSchedule(profileId);
    return saved || DEFAULT_SCHEDULE;
  });
  const [saved, setSaved] = useState(false);
  const [editDay, setEditDay] = useState(null);
  const updateDay = (dayNum, updates) => {
    setSchedule(s => ({
      ...s,
      [dayNum]: {
        ...s[dayNum],
        ...updates
      }
    }));
    setSaved(false);
  };
  const setSessionType = (dayNum, sessionType) => {
    const st = SESSION_TYPES.find(t => t.type === sessionType);
    if (!st) return;
    updateDay(dayNum, {
      type: st.type,
      icon: st.icon,
      tab: st.tab,
      label: st.type === "custom" ? schedule[dayNum]?.label || "Custom" : st.label,
      sub: st.type === "rest" ? "Recovery is training." : st.type === "cardio" ? "Zone 2: talk test (full sentences) or your tested HR" : st.type === "hiit" ? "High intensity intervals — push hard" : st.type === "strength" ? "Progressive loading — track your weights" : st.type === "kb" ? "Kettlebell circuit — functional strength" : st.type === "str_cardio" ? "Lift first, then Zone 2" : schedule[dayNum]?.sub || ""
    });
  };
  const handleSave = () => {
    saveSchedule(profileId, schedule);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setEditDay(null);
  };
  const restoreDefault = () => {
    setSchedule(PLAN_SCHEDULE);
    setSaved(false);
  };
  const moveDay = (dayIdx, direction) => {
    const targetIdx = dayIdx + direction;
    if (targetIdx < 0 || targetIdx > 6) return;
    setSchedule(s => {
      const updated = {
        ...s
      };
      const temp = updated[dayIdx];
      updated[dayIdx] = updated[targetIdx];
      updated[targetIdx] = temp;
      return updated;
    });
    setSaved(false);
  };
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const scheduleArr = WEEK_ORDER.map(i => ({
    ...(schedule[i] || DEFAULT_SCHEDULE[i]),
    _idx: i
  }));
  const setScheduleArr = updater => {
    const newArr = typeof updater === "function" ? updater(scheduleArr) : updater;
    const newSched = {};
    newArr.forEach((day, i) => {
      const {
        _idx,
        ...rest
      } = day;
      newSched[WEEK_ORDER[i]] = rest;
    });
    setSchedule(newSched);
    setSaved(false);
  };
  const {
    getDragProps: getDayDragProps
  } = useDragSort(scheduleArr, setScheduleArr, d => String(d._idx));
  return React.createElement("div", {
    style: {
      marginTop: 24
    }
  }, React.createElement(PlanUpdateBanner, {
    profileId: profileId,
    onChanged: () => {
      const saved = loadSchedule(profileId);
      if (saved) setSchedule(saved);
    }
  }), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 15,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--text)"
    }
  }, "Weekly Training Schedule"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, "Tap a day to edit · hold ☰ to drag and reorder · save when done")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    },
    onClick: restoreDefault
  }, "Reset to default")), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, scheduleArr.map((day, _pos) => {
    const i = day._idx;
    const ddp = getDayDragProps(day);
    const st = SESSION_TYPES.find(t => t.type === day.type) || SESSION_TYPES[0];
    const isOpen = editDay === i;
    return React.createElement("div", {
      key: i,
      ...ddp,
      style: {
        ...ddp.style,
        background: "var(--card)",
        border: `1px solid ${isOpen ? st.color : "var(--border)"}`,
        borderRadius: 6,
        overflow: "hidden",
        transition: "border-color .15s"
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 0
      }
    }, React.createElement("div", {
      style: {
        padding: "0 10px",
        fontSize: 18,
        color: "var(--muted)",
        cursor: "grab",
        touchAction: "none",
        flexShrink: 0
      }
    }, "☰"), React.createElement("div", {
      onClick: () => setEditDay(isOpen ? null : i),
      style: {
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 14px",
        cursor: "pointer",
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        width: 32,
        textAlign: "center",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: isOpen ? "var(--accent)" : "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: .5,
        flexShrink: 0
      }
    }, DAY_SHORT[i]), React.createElement("div", {
      style: {
        fontSize: 18,
        flexShrink: 0
      }
    }, day.icon), React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 14,
        fontWeight: 700,
        color: st.color,
        letterSpacing: .5
      }
    }, day.label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap"
      }
    }, day.sub)), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        flexShrink: 0
      }
    }, isOpen ? "▲" : "▼"))), isOpen && React.createElement("div", {
      style: {
        padding: "0 14px 14px",
        borderTop: "1px solid var(--border)"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--accent)",
        textTransform: "uppercase",
        letterSpacing: 1,
        margin: "10px 0 8px"
      }
    }, "↓ Tap to change session type"), React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(2,1fr)",
        gap: 5,
        marginBottom: 14
      }
    }, SESSION_TYPES.map(t => React.createElement("button", {
      key: t.type,
      onClick: () => setSessionType(i, t.type),
      style: {
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "9px 10px",
        borderRadius: 4,
        cursor: "pointer",
        background: day.type === t.type ? `${t.color}22` : "var(--surface)",
        border: `2px solid ${day.type === t.type ? t.color : "var(--border)"}`,
        color: day.type === t.type ? t.color : "var(--muted)",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        fontWeight: day.type === t.type ? 700 : 400,
        transition: "all .12s"
      }
    }, React.createElement("span", {
      style: {
        fontSize: 14
      }
    }, t.icon), t.label, day.type === t.type && React.createElement("span", {
      style: {
        marginLeft: "auto",
        fontSize: 10
      }
    }, "✓")))), React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, React.createElement("label", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        textTransform: "uppercase",
        letterSpacing: 1
      }
    }, "Session Name"), React.createElement("input", {
      type: "text",
      value: day.label,
      onChange: e => updateDay(i, {
        label: e.target.value
      }),
      style: {
        marginTop: 4
      },
      placeholder: "e.g. LFT Hinge/Pull"
    })), React.createElement("div", {
      style: {
        marginBottom: 10
      }
    }, React.createElement("label", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        textTransform: "uppercase",
        letterSpacing: 1
      }
    }, "Session Notes (optional)"), React.createElement("input", {
      type: "text",
      value: day.sub,
      onChange: e => updateDay(i, {
        sub: e.target.value
      }),
      style: {
        marginTop: 4
      },
      placeholder: "e.g. 18 min · 6 intervals · push to 155+ bpm"
    })), React.createElement("button", {
      className: "btn btn-sm btn-teal",
      style: {
        width: "100%",
        justifyContent: "center",
        fontSize: 11
      },
      onClick: () => {
        handleSave();
      }
    }, React.createElement(IconCheck, null), " Save Changes")));
  })), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 14
    }
  }, React.createElement("button", {
    className: "btn btn-teal",
    style: {
      flex: 1,
      justifyContent: "center"
    },
    onClick: handleSave
  }, saved ? React.createElement(React.Fragment, null, React.createElement(IconCheck, null), " Schedule Saved") : React.createElement(React.Fragment, null, React.createElement(IconCheck, null), " Save Schedule"))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 10,
      lineHeight: 1.7,
      padding: "8px 10px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, "Rest days are excluded from adherence tracking — they're scheduled recovery, not missed sessions. Only training days count toward your consistency %. Hold and drag ☰ to move a session to a different day."));
}
