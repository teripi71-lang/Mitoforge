function analyzeHIIT(log) {
  const sessions = log.filter(e => e.type === "hiit").sort((a, b) => new Date(a.date) - new Date(b.date));
  if (sessions.length < 2) return null;
  const last = sessions[sessions.length - 1];
  const peaks = (last.intervals || []).map(i => Number(i.peakHR)).filter(Boolean);
  const recovs = (last.intervals || []).map(i => Number(i.recovHR)).filter(Boolean);
  const avgPeak = peaks.length ? Math.round(peaks.reduce((a, b) => a + b, 0) / peaks.length) : null;
  const avgRecov = recovs.length ? Math.round(recovs.reduce((a, b) => a + b, 0) / recovs.length) : null;
  const tp = Number(last.targetPeakHR) || 155,
    tr = Number(last.targetRecovHR) || 137;
  return {
    last,
    avgPeak,
    avgRecov,
    allReached: peaks.length && peaks.every(p => p >= tp),
    recovOnTarget: avgRecov && avgRecov <= tr,
    targetPeak: tp,
    targetRecov: tr,
    intervalCount: last.intervals?.length || 0,
    sessionCount: sessions.length
  };
}
function AICoach() {
  return null;
}
function TabCoach() {
  return null;
}
function MfCoachFail({ info, onRetry }) {
  const [open, setOpen] = useState(false);
  const x = info || { message: "The coach could not answer.", next: "Tap Retry.", detail: "" };
  return React.createElement("div", {
    "data-testid": "coach-error",
    style: { background: "#1a1208", border: "1px solid #f0d090", borderRadius: 8, padding: "12px 14px", margin: "8px 0" }
  }, React.createElement("div", { style: { fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text)", lineHeight: 1.45 } }, x.message), React.createElement("div", { style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--label)", lineHeight: 1.45, marginTop: 6 } }, x.next), React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 10, alignItems: "center" } }, React.createElement("button", {
    type: "button", className: "btn btn-yellow", "data-testid": "coach-retry", style: { minHeight: 48 }, onClick: onRetry
  }, "Retry"), React.createElement("button", {
    type: "button", className: "btn btn-ghost btn-sm", "data-testid": "coach-details", onClick: () => setOpen(v => !v)
  }, open ? "Hide details" : "Details")), open && React.createElement("div", {
    "data-testid": "coach-detail",
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginTop: 8, wordBreak: "break-word" }
  }, x.detail || x.kind || "No extra detail."));
}
function mfBackupStatus() {
  const cfg = window.mfSync && window.mfSync.get ? window.mfSync.get() : null;
  const ready = cfg && cfg.enabled && cfg.url && cfg.token;
  if (!ready) return { tone: "bad", text: "Drive Sync not set up, tap to set up" };
  if (!cfg.lastOkAt) return { tone: "bad", text: "Drive backup: not yet" };
  const t = new Date(cfg.lastOkAt);
  if (isNaN(t.getTime())) return { tone: "bad", text: "Drive backup: not yet" };
  const age = Date.now() - t.getTime();
  const time = t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  const when = day === todayStr() ? "today " + time : day === yday ? "yesterday " + time : t.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " " + time;
  const tone = age > 3 * 86400000 ? "bad" : age > 86400000 ? "old" : "ok";
  return { tone, text: "Drive backup: " + when };
}
function mfParseBuildLabel(html) {
  const needle = "const MF_BUILD_" + "LABEL = \"";
  const src = String(html || "");
  let from = 0, found = "";
  for (;;) {
    const i = src.indexOf(needle, from);
    if (i < 0) break;
    const start = i + needle.length;
    const end = src.indexOf("\"", start);
    const value = end > start ? src.slice(start, end) : "";
    if (value.indexOf("Build ") === 0) found = value;
    from = start;
  }
  return found;
}
async function mfSafeReload() {
  const cfg = window.mfSync && window.mfSync.get ? window.mfSync.get() : null;
  if (cfg && cfg.enabled && cfg.url && window.mfSync.syncNow) {
    try { await window.mfSync.syncNow(); } catch (e) {}
  }
  try {
    if (navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
      else if (reg && reg.update) await reg.update();
    }
  } catch (e) {}
  location.reload();
}
window.mfExplainAIError = window.mfExplainAIError || function () { return { kind: "server", message: "The coach could not answer.", next: "Tap Retry.", detail: "" }; };
window.mfBackupStatus = mfBackupStatus;
window.mfParseBuildLabel = mfParseBuildLabel;
window.mfSafeReload = mfSafeReload;
function analyzeBodyMetrics(entries, profile) {
  if (!entries || entries.length < 2) return null;
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = sorted[sorted.length - 1];
  const oldest = sorted[0];
  const daySpan = Math.round((new Date(latest.date) - new Date(oldest.date)) / (1000 * 60 * 60 * 24));
  const weekSpan = Math.max(1, daySpan / 7);
  const series = key => sorted.filter(e => e[key]).map(e => ({
    date: e.date,
    v: parseFloat(e[key])
  }));
  const ratePerWeek = key => {
    const s = series(key);
    if (s.length < 2) return null;
    const days = Math.max(1, (new Date(s[s.length - 1].date) - new Date(s[0].date)) / (1000 * 60 * 60 * 24));
    const rate = (s[s.length - 1].v - s[0].v) / days * 7;
    return isNaN(rate) ? null : rate;
  };
  const recentTrend = key => {
    const s = series(key);
    if (s.length < 3) return null;
    const recent = s.slice(-Math.ceil(s.length / 2));
    const prior = s.slice(0, Math.floor(s.length / 2));
    if (!recent.length || !prior.length) return null;
    const rAvg = recent.reduce((a, x) => a + x.v, 0) / recent.length;
    const pAvg = prior.reduce((a, x) => a + x.v, 0) / prior.length;
    return rAvg - pAvg;
  };
  const weightRate = ratePerWeek("weight");
  const waistRate = ratePerWeek("waist");
  const armRate = ratePerWeek("arm");
  const thighRate = ratePerWeek("thigh");
  const bfRate = ratePerWeek("bodyFat");
  const mmRate = ratePerWeek("muscleMass");
  const totalWeightChange = latest.weight && oldest.weight ? parseFloat(latest.weight) - parseFloat(oldest.weight) : null;
  const totalWaistChange = latest.waist && oldest.waist ? parseFloat(latest.waist) - parseFloat(oldest.waist) : null;
  const totalArmChange = latest.arm && oldest.arm ? parseFloat(latest.arm) - parseFloat(oldest.arm) : null;
  const signals = [];
  const weightStable = totalWeightChange !== null && Math.abs(totalWeightChange) < weekSpan * 0.5;
  const waistDown = totalWaistChange !== null && totalWaistChange < -0.3;
  const armUp = totalArmChange !== null && totalArmChange > 0.1;
  const bfDown = bfRate !== null && bfRate < -0.05;
  const mmUp = mmRate !== null && mmRate > 0.02;
  if (waistDown && armUp && (weightStable || mmUp)) {
    signals.push({
      type: "recomp",
      priority: 1,
      color: "var(--green)",
      icon: "⚡",
      title: "Body Recomposition Detected",
      body: `Your waist has ${totalWaistChange !== null ? `decreased ${Math.abs(totalWaistChange).toFixed(1)}" ` : "shrunk "}while your arm measurement ${totalArmChange !== null ? `increased ${totalArmChange.toFixed(1)}" ` : "grew "}${totalWeightChange !== null ? `and your weight ${Math.abs(totalWeightChange) < 0.5 ? "held steady" : `changed only ${totalWeightChange > 0 ? "+" : ""}${totalWeightChange.toFixed(1)} lbs`}.` : "."} This is body recomposition — you're simultaneously losing fat and building muscle. The scale is the worst metric to watch right now.`
    });
  }
  if (glp1 && weightRate !== null && weightRate < -1 && mmRate !== null && mmRate < 0) {
    signals.push({
      type: "glp1_muscle",
      priority: 1,
      color: "#f87171",
      icon: "⚠",
      title: "GLP-1: Muscle Preservation Alert",
      body: `You're losing weight at approximately ${Math.abs(weightRate).toFixed(1)} lbs/week while muscle mass percentage is declining. On GLP-1, aggressive weight loss without adequate protein and strength training accelerates muscle loss. Your protein floor and training frequency are not optional at this rate.`
    });
  }
  if (weightRate !== null && weightRate < -2 && !glp1) {
    signals.push({
      type: "rapid_loss",
      priority: 2,
      color: "var(--yellow)",
      icon: "⚠",
      title: "Rapid Weight Loss Detected",
      body: `You're losing approximately ${Math.abs(weightRate).toFixed(1)} lbs/week. Rates above 1.5-2 lbs/week significantly increase muscle loss risk even with adequate protein. Consider whether training volume and protein intake are keeping pace with the deficit.`
    });
  }
  if (bfDown && (weightRate === null || weightRate < 0) && !signals.find(s => s.type === "recomp")) {
    const weeklyBfLoss = Math.abs(bfRate).toFixed(2);
    signals.push({
      type: "fat_loss",
      priority: 3,
      color: "var(--teal)",
      icon: "↓",
      title: "Consistent Fat Loss",
      body: `Body fat percentage is declining at approximately ${weeklyBfLoss}% per week. This is a meaningful signal — body fat percentage is more informative than scale weight for assessing composition changes. Keep protein on target and training frequency consistent.`
    });
  }
  if (weightStable && waistDown && !armUp && !signals.find(s => s.type === "recomp")) {
    signals.push({
      type: "plateau_recomp",
      priority: 3,
      color: "var(--teal)",
      icon: "→",
      title: "Scale Plateau — But Progress Is Happening",
      body: `Your weight has held steady while your waist continues to decrease. The scale isn't moving but your body composition is improving. This is a common and positive pattern — fat is being replaced by denser muscle tissue. Don't chase scale movement here.`
    });
  }
  if (mmUp && (weightRate === null || weightRate <= 0.5)) {
    signals.push({
      type: "muscle_gain",
      priority: 3,
      color: "var(--green)",
      icon: "↑",
      title: "Muscle Mass Increasing",
      body: `Muscle mass percentage is trending upward${weightRate !== null && weightRate <= 0 ? " while weight is stable or decreasing" : " with minimal weight gain"}. This reflects the direct effect of your strength training and protein intake working together. This is the hardest adaptation to achieve — protect it.`
    });
  }
  const rates = [];
  if (weightRate !== null) rates.push({
    label: "Weight",
    rate: weightRate,
    unit: "lbs/wk",
    key: "weight",
    positive: weightRate < 0
  });
  if (waistRate !== null) rates.push({
    label: "Waist",
    rate: waistRate,
    unit: "in/wk",
    key: "waist",
    positive: waistRate < 0
  });
  if (armRate !== null) rates.push({
    label: "Arm",
    rate: armRate,
    unit: "in/wk",
    key: "arm",
    positive: armRate > 0
  });
  if (bfRate !== null) rates.push({
    label: "Body Fat",
    rate: bfRate,
    unit: "%/wk",
    key: "bodyFat",
    positive: bfRate < 0
  });
  if (mmRate !== null) rates.push({
    label: "Muscle %",
    rate: mmRate,
    unit: "%/wk",
    key: "muscleMass",
    positive: mmRate > 0
  });
  return {
    signals: signals.sort((a, b) => a.priority - b.priority),
    rates,
    daySpan,
    weekSpan: Math.round(weekSpan),
    totalWeightChange,
    totalWaistChange,
    totalArmChange,
    entryCount: entries.length
  };
}
function BodyMetricsIntelligence({
  entries,
  profile
}) {
  const analysis = analyzeBodyMetrics(entries, profile);
  if (!analysis || !analysis.signals.length && !analysis.rates.length) return null;
  const {
    signals,
    rates,
    daySpan,
    weekSpan,
    entryCount
  } = analysis;
  const [showRates, setShowRates] = useState(false);
  return React.createElement("div", {
    style: {
      marginBottom: 20
    }
  }, signals.map((sig, i) => React.createElement("div", {
    key: i,
    style: {
      background: sig.type === "glp1_muscle" || sig.type === "rapid_loss" ? "#1a0a0a" : "var(--card)",
      border: `2px solid ${sig.color}`,
      borderRadius: 10,
      padding: "16px 18px",
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 12
    }
  }, React.createElement("div", {
    style: {
      fontSize: 26,
      lineHeight: 1,
      flexShrink: 0,
      marginTop: 2
    }
  }, sig.icon), React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 1,
      color: sig.color,
      marginBottom: 8,
      textTransform: "uppercase"
    }
  }, sig.title), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, sig.body))))), rates.length > 0 && React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 8,
      padding: "14px 16px"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: showRates ? 12 : 0
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--label)"
    }
  }, "Rate of Change"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 2
    }
  }, entryCount, " measurements over ", weekSpan, " week", weekSpan !== 1 ? "s" : "")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    },
    onClick: () => setShowRates(s => !s)
  }, showRates ? "▲ Hide" : "▼ Show", " rates")), showRates && React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, rates.map((r, i) => {
    const absRate = Math.abs(r.rate);
    const fmt = absRate < 0.01 ? "<0.01" : absRate.toFixed(2);
    const color = r.positive ? "var(--green)" : "#f87171";
    return React.createElement("div", {
      key: i,
      style: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "8px 12px",
        background: "var(--surface)",
        borderRadius: 4,
        borderLeft: `3px solid ${color}`
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--label)"
      }
    }, r.label), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 8
      }
    }, React.createElement("span", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 15,
        fontWeight: 700,
        color
      }
    }, r.rate > 0 ? "+" : "", r.rate.toFixed(2)), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, r.unit)));
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: "6px 2px",
      lineHeight: 1.6
    }
  }, "Rates computed across all ", entryCount, " measurements. Weekly velocity reflects your full measurement window."))));
}
function compressImage(file, maxWidth = 800, quality = 0.7) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
function BodyProgress({
  profileId,
  profile
}) {
  const bodyKey = profileId ? pk(profileId, "body_entries") : "mf_body_entries";
  const photosKey = profileId ? pk(profileId, "body_photos") : "mf_body_photos";
  const [entries, setEntries] = useState(() => loadLS(bodyKey, []));
  const [photos, setPhotos] = useState(() => loadLS(photosKey, []));
  const [showAdd, setShowAdd] = useState(false);
  const [useMetric, setUseMetric] = useState(false);
  const [modalPhoto, setModalPhoto] = useState(null);
  const [chartMetric, setChartMetric] = useState("weight");
  const [storageWarn, setStorageWarn] = useState(false);
  const [newEntry, setNewEntry] = useState({
    date: todayStr()
  });
  const [newNote, setNewNote] = useState("");
  const photoInputRef = useRef(null);
  useEffect(() => {
    saveLS(bodyKey, entries);
  }, [entries]);
  useEffect(() => {
    try {
      saveLS(photosKey, photos);
    } catch (e) {
      setStorageWarn(true);
    }
  }, [photos]);
  const addEntry = () => {
    const hasData = BODY_METRICS.some(m => newEntry[m.key]);
    if (!hasData) return;
    const entry = {
      ...newEntry,
      id: Date.now(),
      note: newNote
    };
    setEntries(prev => [...prev, entry].sort((a, b) => new Date(a.date) - new Date(b.date)));
    setNewEntry({
      date: todayStr()
    });
    setNewNote("");
    setShowAdd(false);
  };
  const deleteEntry = id => {
    setEntries(prev => prev.filter(e => e.id !== id));
    setPhotos(prev => prev.filter(p => p.entryId !== id));
  };
  const handlePhotoUpload = async (e, entryId) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      const photo = {
        id: Date.now(),
        entryId,
        date: todayStr(),
        src: compressed
      };
      setPhotos(prev => [...prev, photo]);
    } catch {
      setStorageWarn(true);
    }
    e.target.value = "";
  };
  const deletePhoto = id => setPhotos(prev => prev.filter(p => p.id !== id));
  const display = (val, metric) => {
    if (!val) return "—";
    const m = BODY_METRICS.find(x => x.key === metric);
    if (!m) return val;
    if (useMetric && m.unit !== "%") return (parseFloat(val) * m.factor).toFixed(1) + m.unitAlt;
    return parseFloat(val).toFixed(1) + m.unit;
  };
  const trend = metric => {
    const vals = entries.filter(e => e[metric]).map(e => parseFloat(e[metric]));
    if (vals.length < 2) return null;
    const diff = vals[vals.length - 1] - vals[vals.length - 2];
    const goodDown = ["weight", "bodyFat", "waist", "hips", "neck", "thigh"].includes(metric);
    if (Math.abs(diff) < 0.1) return {
      arrow: "→",
      cls: "trend-sm",
      val: "stable"
    };
    if (diff > 0) return {
      arrow: "↑",
      cls: goodDown ? "trend-up" : "trend-dn",
      val: `+${diff.toFixed(1)}`
    };
    return {
      arrow: "↓",
      cls: goodDown ? "trend-dn" : "trend-up",
      val: `${diff.toFixed(1)}`
    };
  };
  const injWeights = chartMetric === "weight" && profileId ? loadInjections(profileId).filter(i => i.weight && i.date && !entries.some(e => e.date === i.date && e.weight)).map(i => ({
    date: i.date,
    weight: i.weight
  })) : [];
  const chartData = [...entries, ...injWeights].filter(e => e[chartMetric]).sort((a, b) => new Date(a.date) - new Date(b.date)).map(e => ({
    date: e.date,
    value: parseFloat(e[chartMetric])
  }));
  const latest = {};
  [...entries].reverse().forEach(e => {
    BODY_METRICS.forEach(m => {
      if (e[m.key] && !latest[m.key]) latest[m.key] = e[m.key];
    });
  });
  const unitLabel = m => useMetric && m.unit !== "%" ? m.unitAlt : m.unit;
  return React.createElement("div", null, storageWarn && React.createElement("div", {
    style: {
      background: "#1a1400",
      border: "1px solid var(--yellow)",
      borderRadius: 6,
      padding: "10px 14px",
      marginBottom: 12,
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--yellow)"
    }
  }, "⚠ Storage is getting full. Photos may not save. Consider clearing old photos or using a device with more storage."), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      flexWrap: "wrap",
      gap: 8
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 18,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--accent)"
    }
  }, "Body & Progress"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center"
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setUseMetric(m => !m)
  }, useMetric ? "Metric" : "Imperial"), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "var(--accent)",
      color: "#fff"
    },
    onClick: () => setShowAdd(s => !s)
  }, React.createElement(IconPlus, null), " ", showAdd ? "Cancel" : "Log Measurement"))), entries.length >= 2 && React.createElement(BodyMetricsIntelligence, {
    entries: entries,
    profile: profile
  }), Object.keys(latest).length > 0 && React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))",
      gap: 8,
      marginBottom: 16
    }
  }, BODY_METRICS.filter(m => latest[m.key]).map(m => {
    const t = trend(m.key);
    return React.createElement("div", {
      key: m.key,
      style: {
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "12px 14px"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 6
      }
    }, m.label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 22,
        fontWeight: 900,
        color: "var(--accent)",
        lineHeight: 1
      }
    }, display(latest[m.key], m.key)), t && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        marginTop: 4
      },
      className: t.cls
    }, t.arrow, " ", t.val, " ", unitLabel(m)));
  })), chartData.length > 1 && React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: 16,
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      flexWrap: "wrap",
      gap: 8
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--label)"
    }
  }, "Trend"), React.createElement("select", {
    value: chartMetric,
    onChange: e => setChartMetric(e.target.value),
    style: {
      width: "auto",
      padding: "4px 8px",
      fontSize: 12
    }
  }, BODY_METRICS.filter(m => entries.some(e => e[m.key])).map(m => React.createElement("option", {
    key: m.key,
    value: m.key
  }, m.label)))), (() => {
    const vals = chartData.map(d => d.value);
    const min = Math.min(...vals) * 0.98;
    const max = Math.max(...vals) * 1.02;
    const range = max - min || 1;
    const W = 300,
      H = 80,
      pad = 8;
    const x = i => pad + i / (chartData.length - 1 || 1) * (W - pad * 2);
    const y = v => H - pad - (v - min) / range * (H - pad * 2);
    const points = chartData.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
    const areaPoints = `${x(0)},${H - pad} ${points} ${x(chartData.length - 1)},${H - pad}`;
    const metric = BODY_METRICS.find(m => m.key === chartMetric);
    const injections = chartMetric === "weight" && profileId ? loadInjections(profileId) : [];
    const injDates = new Set(injections.map(inj => inj.date));
    return React.createElement("div", {
      style: {
        overflowX: "auto"
      }
    }, React.createElement("svg", {
      viewBox: `0 0 ${W} ${H}`,
      style: {
        width: "100%",
        maxWidth: W,
        display: "block"
      }
    }, React.createElement("defs", null, React.createElement("linearGradient", {
      id: "chartGrad",
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "1"
    }, React.createElement("stop", {
      offset: "0%",
      stopColor: "var(--accent)",
      stopOpacity: ".3"
    }), React.createElement("stop", {
      offset: "100%",
      stopColor: "var(--accent)",
      stopOpacity: "0"
    }))), React.createElement("polygon", {
      points: areaPoints,
      fill: "url(#chartGrad)"
    }), React.createElement("polyline", {
      points: points,
      fill: "none",
      stroke: "var(--accent)",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }), chartData.map((d, i) => React.createElement("g", {
      key: i
    }, React.createElement("circle", {
      cx: x(i),
      cy: y(d.value),
      r: "3",
      fill: "var(--accent)"
    }), injDates.has(d.date) && React.createElement("g", null, React.createElement("polygon", {
      points: `${x(i)},${H - pad + 4} ${x(i) + 5},${H - pad + 10} ${x(i)},${H - pad + 16} ${x(i) - 5},${H - pad + 10}`,
      fill: "var(--green)",
      opacity: "0.85"
    }), React.createElement("line", {
      x1: x(i),
      y1: y(d.value) + 4,
      x2: x(i),
      y2: H - pad + 4,
      stroke: "var(--green)",
      strokeWidth: "1",
      strokeDasharray: "2,2",
      opacity: "0.5"
    })), (i === 0 || i === chartData.length - 1) && React.createElement("text", {
      x: x(i),
      y: y(d.value) - 6,
      textAnchor: i === 0 ? "start" : "end",
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        fill: "var(--muted)"
      }
    }, display(d.value, chartMetric))))), injections.length > 0 && chartMetric === "weight" && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--green)",
        marginTop: 4,
        display: "flex",
        alignItems: "center",
        gap: 4
      }
    }, React.createElement("span", {
      style: {
        fontSize: 8
      }
    }, "◆"), " Injection date"), React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        marginTop: 2
      }
    }, React.createElement("span", null, fmtDate(chartData[0].date)), React.createElement("span", null, fmtDate(chartData[chartData.length - 1].date))));
  })()), showAdd && React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 16,
      borderColor: "var(--accent)"
    }
  }, React.createElement("div", {
    className: "card-head",
    style: {
      color: "var(--accent)"
    }
  }, "New Measurement"), React.createElement("div", {
    style: {
      marginBottom: 12
    }
  }, React.createElement("label", null, "Date"), React.createElement("input", {
    type: "date",
    value: newEntry.date || todayStr(),
    onChange: e => setNewEntry(n => ({
      ...n,
      date: e.target.value
    }))
  })), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
      gap: 10,
      marginBottom: 12
    }
  }, BODY_METRICS.map(m => React.createElement("div", {
    key: m.key
  }, React.createElement("label", null, m.label, " (", useMetric && m.unit !== "%" ? m.unitAlt : m.unit, ")"), React.createElement("input", {
    type: "number",
    min: "0",
    step: "0.1",
    placeholder: "—",
    value: newEntry[m.key] || "",
    onChange: e => setNewEntry(n => ({
      ...n,
      [m.key]: e.target.value
    }))
  })))), React.createElement("div", {
    style: {
      marginBottom: 12
    }
  }, React.createElement("label", null, "Notes (optional)"), React.createElement("input", {
    type: "text",
    placeholder: "How you're feeling, context...",
    value: newNote,
    onChange: e => setNewNote(e.target.value)
  })), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", null, "Progress Photo (optional)"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 6,
      lineHeight: 1.6
    }
  }, "Photos stored locally on this device only. Not backed up to any server."), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => photoInputRef.current?.click()
  }, "📷 Add Photo"), React.createElement("input", {
    ref: photoInputRef,
    type: "file",
    accept: "image/*",
    style: {
      display: "none"
    },
    onChange: e => handlePhotoUpload(e, "pending")
  })), React.createElement("button", {
    className: "btn btn-green",
    onClick: addEntry
  }, React.createElement(IconCheck, null), " Save Measurement")), entries.length === 0 ? React.createElement("div", {
    className: "empty"
  }, React.createElement("div", {
    className: "empty-icon"
  }, "📏"), "No measurements logged yet. Tap Log Measurement to start tracking.") : React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 14,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--label)",
      marginBottom: 10
    }
  }, "History"), [...entries].reverse().map(entry => {
    const entryPhotos = photos.filter(p => p.entryId === entry.id || p.entryId === "pending");
    return React.createElement("div", {
      key: entry.id,
      style: {
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: 14,
        marginBottom: 8
      }
    }, React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "var(--text)",
        fontWeight: 600
      }
    }, fmtDate(entry.date)), React.createElement("div", {
      style: {
        display: "flex",
        gap: 6
      }
    }, React.createElement("button", {
      className: "btn btn-secondary btn-sm",
      onClick: () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = async e => {
          const file = e.target.files[0];
          if (!file) return;
          const compressed = await compressImage(file);
          setPhotos(prev => [...prev, {
            id: Date.now(),
            entryId: entry.id,
            date: entry.date,
            src: compressed
          }]);
        };
        input.click();
      }
    }, "📷"), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      onClick: () => deleteEntry(entry.id)
    }, React.createElement(IconTrash, null)))), React.createElement("div", {
      style: {
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: entryPhotos.length ? 10 : 0
      }
    }, BODY_METRICS.filter(m => entry[m.key]).map(m => React.createElement("div", {
      key: m.key,
      style: {
        textAlign: "center",
        minWidth: 60
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: .5,
        marginBottom: 2
      }
    }, m.label), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 16,
        fontWeight: 700,
        color: "var(--accent)"
      }
    }, display(entry[m.key], m.key))))), entry.note && React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        marginBottom: entryPhotos.length ? 8 : 0
      }
    }, entry.note), entryPhotos.length > 0 && React.createElement("div", {
      className: "body-photo-grid"
    }, entryPhotos.map(photo => React.createElement("div", {
      key: photo.id,
      style: {
        position: "relative"
      }
    }, React.createElement("img", {
      src: photo.src,
      className: "body-photo-thumb",
      alt: "Progress",
      onClick: () => setModalPhoto(photo.src)
    }), React.createElement("button", {
      onClick: () => deletePhoto(photo.id),
      style: {
        position: "absolute",
        top: 2,
        right: 2,
        background: "rgba(0,0,0,.6)",
        border: "none",
        color: "#fff",
        borderRadius: "50%",
        width: 18,
        height: 18,
        fontSize: 10,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }
    }, "✕")))));
  })), modalPhoto && React.createElement("div", {
    className: "body-photo-modal",
    onClick: () => setModalPhoto(null)
  }, React.createElement("img", {
    src: modalPhoto,
    alt: "Progress"
  }), React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      marginTop: 16
    },
    onClick: () => setModalPhoto(null)
  }, "✕ Close")));
}
