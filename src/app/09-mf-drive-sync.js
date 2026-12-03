function MfDriveSync({
  onClose
}) {
  const saved = window.mfSync ? window.mfSync.get() : { url: "", token: "", enabled: false, lastOkAt: "", lastError: "", lastSavedAt: "" };
  const [url, setUrl] = useState(saved.url || "");
  const [token, setToken] = useState("");
  const [cfg, setCfg] = useState(saved);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    const refresh = () => { if (window.mfSync) setCfg(window.mfSync.get()); };
    window.addEventListener("mf-sync-changed", refresh);
    return () => window.removeEventListener("mf-sync-changed", refresh);
  }, []);
  const inp = { width: "100%", boxSizing: "border-box", marginBottom: 10 };
  const save = async () => {
    setMsg("");
    const result = window.mfSync.save({ url: url, token: token });
    setCfg(window.mfSync.get());
    if (!result.ok) { setMsg(result.error); return; }
    setToken("");
    setUrl(result.config.url);
    setBusy("sync");
    const sent = await window.mfSync.syncNow();
    setBusy("");
    setCfg(window.mfSync.get());
    setMsg(sent && sent.skipped ? "Saved." : sent && sent.ok ? "Saved and synced." : "Saved. Sync did not finish: " + ((sent && sent.error) || "try Sync now"));
  };
  const test = async () => {
    setBusy("test");
    setMsg("");
    const result = await window.mfSync.test({ url: url, token: token });
    setBusy("");
    setMsg(result && result.ok ? "Connected. Drive sync can reach your Web app." : (result && result.error) || "Could not connect");
  };
  const syncNow = async () => {
    setBusy("sync");
    setMsg("");
    const result = await window.mfSync.syncNow();
    setBusy("");
    setCfg(window.mfSync.get());
    if (result && result.skipped) setMsg("Save the URL and token first.");
    else if (result && result.ok) setMsg(result.confirmed === false ? "Sent. The reply could not be read, but the Web app answered the test." : "Synced.");
    else setMsg((result && result.error) || "Sync failed");
  };
  const turnOff = () => {
    window.mfSync.disable();
    setCfg(window.mfSync.get());
    setMsg("Drive sync is off. Your URL and token stay on this device.");
  };
  const when = cfg.lastOkAt ? new Date(cfg.lastOkAt).toLocaleString() : "";
  return React.createElement("div", {
    className: "card mf-ai-panel",
    style: { marginBottom: 16 }
  }, React.createElement("div", {
    style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }
  }, React.createElement("b", {
    style: { color: "var(--accent)" }
  }, "Drive Sync"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onClose
  }, "✕ Close")), React.createElement("div", {
    style: { fontSize: 13, color: "var(--label)", marginBottom: 10, lineHeight: 1.5 }
  }, "Copies your workouts, meals, and check-ins to a private folder in your Google Drive. Nothing is sent until you save a Web app URL and token from the one-time setup."), React.createElement("label", null, "Web app URL"), React.createElement("input", {
    value: url,
    inputMode: "url",
    autoComplete: "off",
    spellCheck: false,
    placeholder: "https://script.google.com/macros/s/…/exec",
    onChange: e => setUrl(e.target.value),
    style: inp
  }), React.createElement("label", null, "Sync token"), React.createElement("input", {
    type: "password",
    autoComplete: "off",
    spellCheck: false,
    value: token,
    placeholder: cfg.token ? "Saved on this device (type to replace)" : "paste the SYNC_TOKEN",
    onChange: e => setToken(e.target.value),
    style: inp
  }), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginBottom: 10 }
  }, "The URL and token stay in this browser only. They are not included in backups or sent to GitHub."), React.createElement("div", {
    style: { display: "flex", gap: 8, flexWrap: "wrap" }
  }, React.createElement("button", {
    className: "btn btn-primary btn-sm",
    onClick: save,
    disabled: !!busy
  }, "Save"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: test,
    disabled: !!busy
  }, busy === "test" ? "Testing…" : "Test"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: syncNow,
    disabled: !!busy || !cfg.enabled
  }, busy === "sync" ? "Syncing…" : "Sync now"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: turnOff,
    disabled: !cfg.enabled
  }, "Turn off")), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginTop: 8 }
  }, cfg.enabled ? "Sync is on." : cfg.url ? "Sync is off." : "Not set up yet.", when ? " Last sync: " + when + "." : ""), cfg.lastError ? React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", marginTop: 4 }
  }, "Last error: " + cfg.lastError) : null, msg ? React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--teal)", marginTop: 8 }
  }, msg) : null);
}

function MfAISettings({
  onClose
}) {
  const [cfg, setCfg] = useState(() => window.mfAIConfig ? window.mfAIConfig.get() : {});
  const [provider, setProvider] = useState(cfg.provider || "anthropic");
  const [model, setModel] = useState(cfg.model || "");
  const [baseUrl, setBaseUrl] = useState(cfg.baseUrl || "");
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  const [testing, setTesting] = useState(false);
  const P = window.mfAIProviders || {};
  const state = window.mfAIState ? window.mfAIState() : "off";
  const refresh = () => setCfg(window.mfAIConfig.get());
  const save = () => {
    const patch = { provider, model: model.trim(), baseUrl: baseUrl.trim() };
    if (key.trim()) patch.key = key.trim();
    window.mfAIConfig.save(patch);
    setKey("");
    refresh();
    setMsg(key.trim() ? "Saved. Key stored on this device only." : "Settings saved.");
  };
  const clear = () => {
    window.mfAIConfig.clearKey();
    refresh();
    setMsg("Key removed from this device.");
  };
  const test = async () => {
    setTesting(true);
    setMsg("");
    try {
      const t = await window.mfByoChat(null, [{ role: "user", content: "Reply with just the word OK." }], 10, null);
      setMsg("Connected ✓ (" + String(t).trim().slice(0, 30) + ")");
    } catch (e) {
      setMsg(e && e.code === "bad_key" ? "Key rejected by the provider." : e && e.code === "no_key" ? "Save a key first." : "Could not connect: " + (e && (e.detail || e.message || e.code) || "network error"));
    }
    setTesting(false);
  };
  const inp = {
    width: "100%",
    boxSizing: "border-box",
    marginBottom: 10
  };
  const p = P[provider] || {};
  return React.createElement("div", {
    className: "card mf-ai-panel",
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8
    }
  }, React.createElement("b", {
    style: {
      color: "var(--accent)"
    }
  }, "🤖 AI Coach"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onClose
  }, "✕ Close")), React.createElement("div", {
    style: {
      fontSize: 13,
      color: "var(--label)",
      marginBottom: 10,
      lineHeight: 1.5
    }
  }, state === "claude" ? "Running inside Claude — the coach uses Claude automatically. A key here is only used when you open this file outside Claude." : state === "byo" ? "Using your own API key." : "AI is off. Add your own API key to turn on the coach, workout generator, food lookup and evals. Everything else works without it."), React.createElement("label", null, "Provider"), React.createElement("select", {
    value: provider,
    onChange: e => setProvider(e.target.value),
    style: inp
  }, Object.keys(P).map(k => React.createElement("option", {
    key: k,
    value: k
  }, P[k].label))), React.createElement("label", null, "Model"), React.createElement("input", {
    value: model,
    placeholder: p.model || "model name",
    onChange: e => setModel(e.target.value),
    style: inp
  }), (provider === "custom" || baseUrl) && React.createElement(React.Fragment, null, React.createElement("label", null, "Endpoint URL"), React.createElement("input", {
    value: baseUrl,
    placeholder: p.url || "https://…/v1/chat/completions",
    onChange: e => setBaseUrl(e.target.value),
    style: inp
  })), React.createElement("label", null, "API key"), React.createElement("input", {
    type: "password",
    autoComplete: "off",
    className: "mf-ai-key",
    value: key,
    placeholder: cfg.hasKey ? "Saved: " + cfg.masked + " (type to replace)" : provider === "anthropic" ? "sk-ant-…" : "paste key",
    onChange: e => setKey(e.target.value),
    style: inp
  }), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 10
    }
  }, "🔒 Your key is stored on this device only (this browser's local storage). It is never included in backups."), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    className: "btn btn-primary btn-sm",
    onClick: save
  }, "Save"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: test,
    disabled: testing || !cfg.hasKey
  }, testing ? "Testing…" : "Test"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: clear,
    disabled: !cfg.hasKey
  }, "Clear key")), msg && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--teal)",
      marginTop: 8
    }
  }, msg));
}
function BackupPanel({
  onClose
}) {
  const [txt] = useState(() => mfBackupText());
  const [msg, setMsg] = useState("");
  const n = Object.keys(JSON.parse(txt).keys).filter(k => k.startsWith("mf_")).length;
  const copy = () => {
    const f = () => setMsg("Copy is blocked here. Press and hold inside the box, Select all, then Copy.");
    try {
      navigator.clipboard.writeText(txt).then(() => setMsg("Copied. Paste it somewhere safe."), f);
    } catch {
      f();
    }
  };
  const save = async () => {
    const r = await mfSaveFile("mitoforge-backup-" + todayStr() + ".json", txt);
    setMsg(r === "saved" ? "Backup file saved." : r === "started" ? "Download started. Check your Downloads." : r === "declined" ? "Save cancelled." : "Saving a file is blocked here. Use Copy text.");
  };
  return React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8
    }
  }, React.createElement("b", {
    style: {
      color: "var(--accent)"
    }
  }, "Back Up My Data"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: onClose
  }, "✕ Close")), React.createElement("div", {
    style: {
      fontSize: 13,
      color: "var(--label)",
      marginBottom: 10
    }
  }, n, " MitoForge records · ", Math.round(txt.length / 1024), " KB · ", mfStoreMode() === "db" ? "stored in your Claude account" : "stored on this device only", ". A backup only reads your data."), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginBottom: 10,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    onClick: save
  }, "Save backup file"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: copy
  }, "Copy text"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => {
      onClose();
      mfOpenRestore(false, ok => {
        if (ok) mfRemount();
      });
    }
  }, "Restore from a backup…")), msg && React.createElement("div", {
    style: {
      fontSize: 12,
      color: "var(--teal)",
      marginBottom: 8
    }
  }, msg), React.createElement("textarea", {
    id: "mf-backup-text",
    readOnly: true,
    value: txt,
    onFocus: e => e.target.select(),
    style: {
      width: "100%",
      height: 110,
      fontSize: 10,
      fontFamily: "var(--font-mono)"
    }
  }));
}
function mfWorkoutDeleteLabel(entry) {
  const name = entry && (entry.exercise || entry.machine) || "Workout";
  let date = "—";
  if (entry && entry.date) {
    const d = new Date(entry.date + "T12:00:00");
    const opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    date = d.toLocaleDateString("en-US", opts);
  }
  const mins = Number(entry && (entry.duration || entry.totalMin)) || 0;
  const parts = [name, date];
  if (mins > 0) parts.push(mins + " min");
  return parts.join(" · ");
}
function mfRemoveOneLogEntry(log, entry) {
  if (!Array.isArray(log) || !entry) return null;
  let index = log.indexOf(entry);
  if (index < 0 && entry.id != null && entry.id !== "") index = log.findIndex(e => e && e.id === entry.id);
  if (index < 0) return null;
  const next = log.slice();
  const removed = next.splice(index, 1)[0];
  return { index, removed, next };
}
function MfDeleteConfirm({ label, title, onCancel, onConfirm }) {
  return React.createElement("div", {
    "data-testid": "delete-confirm",
    role: "dialog",
    "aria-modal": "true",
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 1000,
      background: "rgba(0,0,0,.72)",
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "center",
      padding: 16
    },
    onClick: onCancel
  }, React.createElement("div", {
    style: {
      width: "100%",
      maxWidth: 420,
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 10,
      padding: 16
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 22,
      fontWeight: 800,
      marginBottom: 8
    }
  }, title || "Delete this workout?"), React.createElement("div", {
    "data-testid": "delete-confirm-label",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 15,
      color: "var(--text)",
      marginBottom: 16,
      lineHeight: 1.45
    }
  }, label), React.createElement("div", {
    style: { display: "flex", gap: 10 }
  }, React.createElement("button", {
    type: "button",
    className: "btn btn-secondary",
    "data-testid": "delete-cancel",
    style: { flex: 1, minHeight: 48 },
    onClick: onCancel
  }, "Cancel"), React.createElement("button", {
    type: "button",
    className: "btn",
    "data-testid": "delete-confirm-yes",
    style: { flex: 1, minHeight: 48, background: "var(--accent)", color: "#fff", border: "none" },
    onClick: onConfirm
  }, "Delete"))));
}
window.mfWorkoutDeleteLabel = mfWorkoutDeleteLabel;
window.mfRemoveOneLogEntry = mfRemoveOneLogEntry;
function App() {
  const [profiles, setProfiles] = useState(() => loadLS("mf_profiles", []));
  const [activeProfileId, setActiveProfileId] = useState(() => loadLS("mf_active_profile", null));
  const [tab, setTab] = useState("today");
  const [toast, setToast] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const undoRef = useRef(null);
  const toastTimer = useRef(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [showBodyComp, setShowBodyComp] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showAISet, setShowAISet] = useState(false);
  const [showDriveSync, setShowDriveSync] = useState(false);
  useEffect(() => {
    window.mfOpenAISettings = () => {
      setShowAISet(true);
      try {
        window.scrollTo(0, 0);
      } catch {}
    };
  }, []);
  const [showCoachPanel, setShowCoachPanel] = useState(false);
  const openCoach = () => {};
  const [showGlpGuide, setShowGlpGuide] = useState(false);
  const [showWorkoutMenu, setShowWorkoutMenu] = useState(false);
  const [showInsightsMenu, setShowInsightsMenu] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !mfStore.getItem(ONBOARDING_KEY) && loadLS("mf_profiles", []).length === 0);
  const [glp1Milestone, setGlp1Milestone] = useState(null);
  const [showViewOnboard, setShowViewOnboard] = useState(false);
  const [wakeLockOn, setWakeLockOn] = useState(false);
  const [wakeLockFailed, setWakeLockFailed] = useState(false);
  const GUIDE_MODE_KEY = "mf_interface_mode";
  const [interfaceMode, setInterfaceMode] = useState(() => {
    const saved = mfStore.getItem(GUIDE_MODE_KEY);
    if (saved) return saved;
    const profs = loadLS("mf_profiles", []);
    const active = loadLS("mf_active_profile", null);
    const prof = profs.find(p => p.id === active);
    return prof?.glp1 === "yes" || prof?.glp1 === "maintaining" ? "guided" : "advanced";
  });
  const isGuided = interfaceMode === "guided";
  const toggleMode = () => {
    const next = isGuided ? "advanced" : "guided";
    setInterfaceMode(next);
    mfStore.setItem(GUIDE_MODE_KEY, next);
  };
  const toggleWakeLock = async () => {
    if (wakeLockOn) {
      releaseWakeLock();
      setWakeLockOn(false);
      setWakeLockFailed(false);
    } else {
      setWakeLockFailed(false);
      const granted = await requestWakeLock();
      if (granted) {
        setWakeLockOn(true);
      } else {
        setWakeLockFailed(true);
        setWakeLockOn(false);
      }
    }
  };
  useEffect(() => {
    const onVisible = async () => {
      if (wakeLockOn && document.visibilityState === "visible") {
        await requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [wakeLockOn]);
  useEffect(() => {
    saveLS("mf_profiles", profiles);
  }, [profiles]);
  useEffect(() => {
    setProfiles(prev => {
      let changed = false;
      const next = prev.map(p => {
        if (p && typeof p.avoid === "string" && p.avoid.trim() === OLD_DEFAULT_AVOID) {
          changed = true;
          return {
            ...p,
            avoid: DEFAULT_AVOID
          };
        }
        return p;
      });
      return changed ? next : prev;
    });
  }, []);
  useEffect(() => {
    saveLS("mf_active_profile", activeProfileId);
  }, [activeProfileId]);
  const activeProfile = profiles.find(p => p.id === activeProfileId) || null;
  const [log, setLog] = useState(() => loadLS(activeProfileId ? pk(activeProfileId, "log") : [], []));
  const logRef = useRef(log);
  logRef.current = log;
  const [strEx, setStrEx] = useState(() => loadLS(activeProfileId ? pk(activeProfileId, "str") : "_", DEFAULT_STR_EX));
  const [kbEx, setKbEx] = useState(() => loadLS(activeProfileId ? pk(activeProfileId, "kb") : "_", DEFAULT_KB_EX));
  const [crdEx, setCrdEx] = useState(() => {
    const saved = loadLS(activeProfileId ? pk(activeProfileId, "crd") : "_", DEFAULT_CRD_EX);
    const wy = saved.includes("Yoga") ? saved : [...saved, "Yoga"];
    return wy.includes("Sauna") ? wy : [...wy, "Sauna"];
  });
  const [hiitMx, setHiitMx] = useState(() => loadLS(activeProfileId ? pk(activeProfileId, "hiit") : "_", DEFAULT_HIIT_MX));
  const [manageOpen, setManageOpen] = useState(false);
  useEffect(() => {
    if (!activeProfileId) return;
    const absorbed = mfAbsorbWatchInbox(activeProfileId);
    setLog(absorbed.log && absorbed.log.length ? absorbed.log : loadLS(pk(activeProfileId, "log"), []));
    setStrEx(loadLS(pk(activeProfileId, "str"), DEFAULT_STR_EX));
    setKbEx(loadLS(pk(activeProfileId, "kb"), DEFAULT_KB_EX));
    setSessionOn(false);
    setSessionSec(0);
    setRestOn(false);
    setRestDone(false);
    mfMigrateScheduleV2(activeProfileId);
    const savedCrd0 = loadLS(pk(activeProfileId, "crd"), DEFAULT_CRD_EX);
    const crdFront = ["Recumbent Bike", "Pack Walk"];
    const crdRest = savedCrd0.filter(e => !crdFront.includes(e) && e !== "Incline Treadmill");
    const crdAll = [...crdFront, ...crdRest];
    ["Stationary Bike", "Stair Stepper", "Yoga", "Sauna"].forEach(e => { if (!crdAll.includes(e)) crdAll.push(e); });
    crdAll.push("Incline Treadmill");
    setCrdEx(crdAll);
    setHiitMx(loadLS(pk(activeProfileId, "hiit"), DEFAULT_HIIT_MX));
  }, [activeProfileId]);
  useEffect(() => {
    if (activeProfileId) saveLS(pk(activeProfileId, "log"), log);
  }, [log, activeProfileId]);
  useEffect(() => {
    if (activeProfileId) saveLS(pk(activeProfileId, "str"), strEx);
  }, [strEx, activeProfileId]);
  useEffect(() => {
    if (activeProfileId) saveLS(pk(activeProfileId, "kb"), kbEx);
  }, [kbEx, activeProfileId]);
  useEffect(() => {
    if (activeProfileId) saveLS(pk(activeProfileId, "crd"), crdEx);
  }, [crdEx, activeProfileId]);
  useEffect(() => {
    if (activeProfileId) saveLS(pk(activeProfileId, "hiit"), hiitMx);
  }, [hiitMx, activeProfileId]);
  useEffect(() => {
    if (!activeProfileId) return;
    const fk = pk(activeProfileId, "exmig2");
    if (loadLS(fk, false)) return;
    const words = n => String(n).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w => w.replace(/s$/, ""));
    setStrEx(l => [...l, ...NEW_STR_EX_V2.filter(x => !l.some(y => {
      const have = words(y);
      return words(x).every(w => have.includes(w));
    }))]);
    saveLS(fk, true);
  }, [activeProfileId]);
  const showToast = (msg, ms) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    undoRef.current = null;
    const text = typeof msg === "string" ? msg : msg && msg.text;
    const undo = !!(msg && typeof msg === "object" && msg.undo);
    setToast(text ? { text, undo } : null);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      undoRef.current = null;
    }, ms || 2800);
  };
  useEffect(() => {
    if (window.__mfPkgRepaired) {
      window.__mfPkgRepaired = false;
      showToast("Workout packages fixed ✓", 4000);
    }
  }, []);
  const addEntry = entry => {
    const {
      __also,
      ...main
    } = entry;
    const t = Date.now();
    const extra = (__also || []).map((x, i) => ({
      ...x,
      id: t + 1 + i
    }));
    setLog(prev => mfCollapseOverlappingCardio([{
      ...main,
      id: t
    }, ...extra, ...prev]).log);
    showToast(extra.length ? `Session logged ✓ (+${extra.length} Zone 2 cardio)` : "Session logged ✓");
  };
  const deleteEntry = entry => {
    const hit = mfRemoveOneLogEntry(logRef.current, entry);
    if (!hit) return;
    setLog(hit.next);
    showToast({ text: "Workout deleted", undo: true }, 8000);
    undoRef.current = { entry: hit.removed, index: hit.index };
  };
  const undoDelete = () => {
    const saved = undoRef.current;
    if (!saved) return;
    undoRef.current = null;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
    setLog(prev => {
      if (saved.entry && saved.entry.id != null && saved.entry.id !== "" && prev.some(e => e && e.id === saved.entry.id)) return prev;
      const next = prev.slice();
      next.splice(Math.max(0, Math.min(saved.index, next.length)), 0, saved.entry);
      return next;
    });
  };
  const editEntry = (id, updated) => setLog(prev => prev.map(e => e.id === id ? {
    ...e,
    ...updated
  } : e));
  useEffect(() => {
    if (!activeProfileId) return;
    const acts = loadLS(WATCH_ACTS_KEY(activeProfileId), []);
    if (!Array.isArray(acts) || !acts.length) return;
    const r = mfWatchAttach(log, acts);
    if (r.changed) setLog(r.log);
  }, [log, activeProfileId]);
  const [sessionSec, setSessionSec] = useState(0);
  const [sessionOn, setSessionOn] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [updateHold, setUpdateHold] = useState(false);
  const [workoutTick, setWorkoutTick] = useState(0);
  const [restSec, setRestSec] = useState(120);
  const [restInput, setRestInput] = useState("2");
  const [restOn, setRestOn] = useState(false);
  const [restDone, setRestDone] = useState(false);
  const restWarnedRef = useRef(false);
  const sessionHideRef = useRef(null);
  const restHideRef = useRef(null);
  const sessionSecRef = useRef(0);
  const restSecRef = useRef(120);
  useEffect(() => {
    sessionSecRef.current = sessionSec;
  }, [sessionSec]);
  useEffect(() => {
    restSecRef.current = restSec;
  }, [restSec]);
  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden) {
        if (sessionOn) sessionHideRef.current = Date.now();
        if (restOn) restHideRef.current = Date.now();
      } else {
        if (sessionOn && sessionHideRef.current !== null) {
          const elapsed = Math.floor((Date.now() - sessionHideRef.current) / 1000);
          setSessionSec(s => s + elapsed);
          sessionHideRef.current = null;
        }
        if (restOn && restHideRef.current !== null) {
          const elapsed = Math.floor((Date.now() - restHideRef.current) / 1000);
          const remaining = restSecRef.current - elapsed;
          restHideRef.current = null;
          if (remaining <= 0) {
            setRestSec(0);
            setRestOn(false);
            setRestDone(true);
            alertDone();
            restWarnedRef.current = false;
          } else {
            setRestSec(remaining);
            if (remaining <= 3 && !restWarnedRef.current) {
              alertWarning();
              restWarnedRef.current = true;
            }
          }
        }
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [sessionOn, restOn]);
  useEffect(() => {
    if (!sessionOn) return;
    const t = setInterval(() => setSessionSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [sessionOn]);
  useEffect(() => {
    window.__mfSessionOn = !!(sessionOn || restOn);
  }, [sessionOn, restOn]);
  useEffect(() => {
    const on = () => setWorkoutTick(n => n + 1);
    window.addEventListener("mf-workout", on);
    return () => window.removeEventListener("mf-workout", on);
  }, []);
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const res = await fetch("index.html", { cache: "no-store" });
        if (!res.ok) return;
        const live = mfParseBuildLabel(await res.text());
        if (!stop && live && live !== MF_BUILD_LABEL) setUpdateReady(true);
      } catch (e) {}
    })();
    return () => { stop = true; };
  }, []);
  useEffect(() => {
    if (!updateHold) return;
    if (sessionOn || restOn || window.__mfHiitOn) return;
    setUpdateHold(false);
    mfSafeReload();
  }, [updateHold, sessionOn, restOn, workoutTick]);
  useEffect(() => {
    if (!restOn) return;
    if (restSec <= 0) {
      setRestOn(false);
      setRestDone(true);
      alertDone();
      restWarnedRef.current = false;
      return;
    }
    if (restSec === 3 && !restWarnedRef.current) {
      alertWarning();
      restWarnedRef.current = true;
    }
    const t = setInterval(() => setRestSec(s => s - 1), 1000);
    return () => clearInterval(t);
  }, [restOn, restSec]);
  const timerProps = {
    sessionSec,
    setSessionSec,
    sessionOn,
    setSessionOn,
    restSec,
    setRestSec,
    restInput,
    setRestInput,
    restOn,
    setRestOn,
    restDone,
    setRestDone,
    restWarnedRef
  };
  const saveProfile = p => {
    const existing = profiles.find(x => x.id === p.id);
    const wasGlp1 = existing?.glp1 === "yes" || existing?.glp1 === "maintaining";
    const nowGlp1 = p.glp1 === "yes" || p.glp1 === "maintaining";
    if (wasGlp1 && !nowGlp1 && existing) {
      const nutSettings = loadLS(pk(p.id, "nutri_settings"), {});
      if (nutSettings.goalWeight) {
        const nt = calcTargets(parseFloat(nutSettings.goalWeight), nutSettings.proteinMultiplier || 0.9, nutSettings.goalMode || "recomp", false, nutSettings);
        setGlp1Milestone({
          newTargets: nt
        });
      } else {
        setGlp1Milestone({
          newTargets: null
        });
      }
    }
    setProfiles(prev => {
      const exists = prev.find(x => x.id === p.id);
      return exists ? prev.map(x => x.id === p.id ? p : x) : [...prev, p];
    });
    setActiveProfileId(p.id);
    setCreatingProfile(false);
    setEditingProfile(null);
  };
  const renameExercise = (from, toRaw) => {
    const to = String(toRaw || "").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
    if (!to || to === from) return;
    const swap = l => {
      const out = [];
      (l || []).forEach(x => {
        const v = x === from ? to : x;
        if (!out.includes(v)) out.push(v);
      });
      return out;
    };
    setStrEx(swap);
    setKbEx(swap);
    setLog(l => l.map(e => {
      if (Array.isArray(e.circuitItems) && e.circuitItems.some(i => i.exercise === from)) return {
        ...e,
        circuitItems: e.circuitItems.map(i => i.exercise === from ? {
          ...i,
          exercise: to
        } : i)
      };
      return (e.type === "strength" || e.type === "kb") && e.exercise === from ? {
        ...e,
        exercise: to
      } : e;
    }));
    [STORAGE_KEY_STR_TEMPLATES, STORAGE_KEY_KB_TEMPLATES].forEach(k => {
      const t = loadLS(k, []);
      if (Array.isArray(t)) saveLS(k, t.map(x => Array.isArray(x.exercises) ? {
        ...x,
        exercises: swap(x.exercises)
      } : x));
    });
    if (activeProfileId) {
      const fixPlan = pl => pl && Array.isArray(pl.blocks) ? {
        ...pl,
        blocks: pl.blocks.map(b => ({
          ...b,
          ex: (b.ex || []).map(x => x.name === from ? {
            ...x,
            name: to
          } : x)
        }))
      } : pl;
      const hp = loadLS(HYBRID_PLAN_KEY(activeProfileId), null);
      if (hp) saveLS(HYBRID_PLAN_KEY(activeProfileId), fixPlan(hp));
      const hps = loadLS(HYBRID_PLANS_KEY(activeProfileId), null);
      if (Array.isArray(hps)) saveLS(HYBRID_PLANS_KEY(activeProfileId), hps.map(fixPlan));
      const rr = loadLS(REP_RANGE_KEY(activeProfileId), null);
      if (rr && rr[from]) {
        const n = {
          ...rr
        };
        if (!n[to]) n[to] = n[from];
        delete n[from];
        saveLS(REP_RANGE_KEY(activeProfileId), n);
      }
    }
  };
  const isGlpMode = activeProfile?.glp1 === "yes" || activeProfile?.glp1 === "maintaining";
  const setGuidance = k => {
    if (!activeProfile) return;
    if (k === "glp1" && !isGlpMode) saveProfile({
      ...activeProfile,
      glp1: activeProfile.glp1Prev || "yes"
    });
    if (k === "insulin" && isGlpMode) saveProfile({
      ...activeProfile,
      glp1Prev: activeProfile.glp1,
      glp1: "no"
    });
  };
  const completeOnboarding = profileData => {
    const p = {
      ...profileData,
      id: Date.now().toString()
    };
    setProfiles([p]);
    setActiveProfileId(p.id);
    setShowOnboarding(false);
    mfStore.setItem(ONBOARDING_KEY, "complete");
    if (p.goalWeight) saveLS(pk(p.id, "nutri_settings"), {
      goalWeight: p.goalWeight,
      proteinMultiplier: p.glp1 === "yes" ? 1.1 : 0.9,
      goalMode: "recomp",
      setupComplete: true
    });
    saveSchedule(p.id, DEFAULT_SCHEDULE);
  };
  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  const avatarLetter = n => (n || "?")[0].toUpperCase();
  if (showOnboarding) return React.createElement(React.Fragment, null, React.createElement("style", null, styles), React.createElement(OnboardingFlow, {
    onComplete: completeOnboarding
  }));
  if (showViewOnboard) return React.createElement(React.Fragment, null, React.createElement("style", null, styles), React.createElement("div", {
    className: "app"
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "flex-end",
      padding: "12px 16px"
    }
  }, React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowViewOnboard(false)
  }, "✕ Close")), React.createElement(OnboardingFlow, {
    onComplete: () => setShowViewOnboard(false)
  })));
  if (profiles.length === 0) {
    return React.createElement(React.Fragment, null, React.createElement("style", null, styles), React.createElement("div", {
      className: "app"
    }, React.createElement(ProfileSetup, {
      onSave: saveProfile,
      existing: null,
      onCancel: null
    })));
  }
  if (editingProfile) {
    return React.createElement(React.Fragment, null, React.createElement("style", null, styles), React.createElement("div", {
      className: "app"
    }, React.createElement(ProfileSetup, {
      onSave: saveProfile,
      existing: editingProfile,
      onCancel: () => setEditingProfile(null)
    })));
  }
  if (!activeProfile) {
    setActiveProfileId(profiles[0].id);
    return null;
  }
  const WORKOUT_TABS = [["strength", "Training", React.createElement(IconDumbbell, null), ""], ["cardio", "Cardio", React.createElement(IconCardio, null), ""], ["hiit", "HIIT", React.createElement(IconHIIT, null), "hiit"]];
  const INSIGHTS_TABS = [["overview", "Overview", React.createElement(IconDash, null), ""], ["dashboard", "Dashboard", React.createElement(IconDash, null), ""], ["log", "Log", React.createElement(IconLog, null), ""], ["why", "Why It Works", React.createElement(IconWhy, null), "why"], ["body", "Body & Progress", null, ""]];
  const isWorkoutTab = WORKOUT_TABS.some(([key]) => key === tab);
  const isInsightsTab = INSIGHTS_TABS.some(([key]) => key === tab) || showBodyComp;
  const workoutLabel = WORKOUT_TABS.find(([key]) => key === tab)?.[1] || "Workout";
  const insightsLabel = showBodyComp ? "Body & Progress" : INSIGHTS_TABS.find(([key]) => key === tab)?.[1] || "Insights";
  const closeAllMenus = () => {
    setShowProfileMenu(false);
    setShowWorkoutMenu(false);
    setShowInsightsMenu(false);
  };
  const todayFoodLog = activeProfileId ? loadLS(pk(activeProfileId, "nutri_log"), []).filter(e => e.date === todayStr()) : [];
  const todayNutriSettings = activeProfileId ? loadLS(pk(activeProfileId, "nutri_settings"), {}) : {};
  const todayNutriTargets = todayNutriSettings.goalWeight ? calcTargets(parseFloat(todayNutriSettings.goalWeight), todayNutriSettings.proteinMultiplier || 0.9, todayNutriSettings.goalMode || "recomp", activeProfile?.glp1 === "yes" || activeProfile?.glp1 === "maintaining", todayNutriSettings) : null;
  const todayProtein = todayFoodLog.reduce((a, e) => a + (e.protein || 0), 0);
  const proteinTarget = todayNutriTargets?.protein || 0;
  const proteinPct = proteinTarget > 0 ? Math.min(1, todayProtein / proteinTarget) : 0;
  const todayFastDay = (() => {
    try {
      const d = mfStore.getItem(FAST_DAY_KEY(activeProfileId));
      if (!d) return null;
      const p = JSON.parse(d);
      return p.date === todayStr() ? p : null;
    } catch {
      return null;
    }
  })();
  const isTodayFastDay = !!todayFastDay;
  const proteinCritical = !isTodayFastDay && (activeProfile?.glp1 === "yes" || activeProfile?.glp1 === "maintaining") && proteinTarget > 0 && todayProtein < proteinTarget * 0.5;
  const proteinColor = proteinCritical ? "#f87171" : proteinPct >= 0.9 ? "var(--green)" : proteinPct >= 0.5 ? "var(--yellow)" : "var(--muted)";
  const todayTraining = log.find(e => e.date === todayStr() && !mfIsSauna(e));
  const trainingColor = todayTraining ? "var(--green)" : "var(--muted)";
  const trainingLabel = todayTraining ? todayTraining.type === "strength" ? "STR" : todayTraining.type === "kb" ? "KB" : todayTraining.type === "hiit" ? "HIIT" : "CRD" : "—";
  return React.createElement(React.Fragment, null, React.createElement("style", null, styles), glp1Milestone && React.createElement(GLP1MilestoneScreen, {
    profile: activeProfile,
    newTargets: glp1Milestone.newTargets,
    onContinue: () => setGlp1Milestone(null)
  }), showGlpGuide && React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 200,
      background: "rgba(0,0,0,.75)",
      overflowY: "auto",
      padding: "20px 16px"
    },
    onClick: e => {
      if (e.target === e.currentTarget) setShowGlpGuide(false);
    }
  }, React.createElement("div", {
    style: {
      maxWidth: 520,
      margin: "0 auto"
    }
  }, React.createElement(GlpGuide, {
    onClose: () => setShowGlpGuide(false)
  }))), React.createElement("div", {
    className: "app"
  }, React.createElement("div", {
    className: "header"
  }, React.createElement("div", null, React.createElement("div", {
    className: "logo"
  }, "Mito", React.createElement("span", null, "Forge")), React.createElement("div", {
    className: "logo-sub",
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      flexWrap: "wrap"
    }
  }, React.createElement("span", {
    style: {
      opacity: .7
    }
  }, "Own your longevity."), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center"
    }
  }, React.createElement("div", {
    className: "status-dot-wrap",
    onClick: () => {
      setTab("nutrition");
      closeAllMenus();
      setShowBodyComp(false);
    },
    title: `Protein: ${Math.round(todayProtein)}/${proteinTarget}g`
  }, React.createElement("div", {
    className: "status-dot",
    style: {
      background: proteinColor
    }
  }), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: proteinColor,
      letterSpacing: .5
    }
  }, proteinTarget > 0 ? `${Math.round(todayProtein)}g` : "P")), React.createElement("div", {
    className: "status-dot-wrap",
    onClick: () => {
      setTab("dashboard");
      closeAllMenus();
      setShowBodyComp(false);
    },
    title: `Training today: ${todayTraining ? todayTraining.type : "none"}`
  }, React.createElement("div", {
    className: "status-dot",
    style: {
      background: trainingColor
    }
  }), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: trainingColor,
      letterSpacing: .5
    }
  }, trainingLabel)), proteinCritical && React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "#f87171",
      fontWeight: 700
    }
  }, "⚠ protein"), (sessionOn || restOn) && React.createElement("button", {
    onClick: () => {
      setTab(isWorkoutTab ? tab : "kb");
      closeAllMenus();
    },
    style: {
      background: "none",
      border: "1px solid var(--green)",
      borderRadius: 10,
      padding: "1px 7px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--green)",
      letterSpacing: .5,
      animation: "pulse 1.5s infinite"
    }
  }, "⏱ ", sessionOn ? `${String(Math.floor(sessionSec / 60)).padStart(2, "0")}:${String(sessionSec % 60).padStart(2, "0")}` : "rest")))), React.createElement("div", {
    className: "header-right"
  }, React.createElement("div", {
    style: {
      position: "relative"
    }
  }, React.createElement("div", {
    className: "profile-pill active-profile",
    onClick: () => setShowProfileMenu(m => !m)
  }, React.createElement("div", {
    className: "profile-avatar",
    style: {
      background: "var(--teal)",
      color: "#111318"
    }
  }, avatarLetter(activeProfile.name)), activeProfile.name, React.createElement("span", {
    style: {
      opacity: .5
    }
  }, "▾")), showProfileMenu && React.createElement("div", {
    style: {
      position: "fixed",
      right: 8,
      top: "calc(56px + 8px)",
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: 8,
      zIndex: 200,
      width: "calc(100vw - 16px)",
      maxWidth: 280
    }
  }, React.createElement("div", {
    style: {
      padding: "8px 12px",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--label)",
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement("div", {
    className: "profile-avatar",
    style: {
      width: 20,
      height: 20,
      fontSize: 11,
      background: "var(--teal)",
      color: "#111318"
    }
  }, avatarLetter(activeProfile.name)), activeProfile.name, activeProfile.glp1 === "yes" && React.createElement("span", {
    style: {
      background: "var(--green)",
      color: "#111318",
      borderRadius: 10,
      padding: "1px 6px",
      fontSize: 9,
      fontWeight: 700
    }
  }, "GLP-1"), activeProfile.glp1 === "maintaining" && React.createElement("span", {
    style: {
      background: "var(--teal)",
      color: "#111318",
      borderRadius: 10,
      padding: "1px 6px",
      fontSize: 9,
      fontWeight: 700
    }
  }, "Maintaining"), activeProfile.glp1 !== "yes" && activeProfile.glp1 !== "maintaining" && React.createElement("span", {
    style: {
      border: "1px solid var(--teal)",
      color: "var(--teal)",
      borderRadius: 10,
      padding: "1px 6px",
      fontSize: 9,
      fontWeight: 700
    }
  }, "Insulin-focused")), React.createElement("div", {
    style: {
      borderTop: "1px solid var(--border)",
      margin: "8px 0"
    }
  }), React.createElement("div", {
    style: {
      padding: "4px 12px 10px"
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
  }, "Guidance"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, [["insulin", "Insulin-focused"], ["glp1", "GLP-1 support"]].map(([k, l]) => {
    const on = k === "glp1" === isGlpMode;
    return React.createElement("button", {
      key: k,
      className: "btn btn-sm",
      onClick: () => {
        setGuidance(k);
        setShowProfileMenu(false);
      },
      style: {
        flex: 1,
        justifyContent: "center",
        background: on ? "var(--teal)" : "var(--surface)",
        border: `1px solid ${on ? "var(--teal)" : "var(--border)"}`,
        color: on ? "#111318" : "var(--muted)"
      }
    }, l);
  }))), React.createElement("div", {
    style: {
      borderTop: "1px solid var(--border)",
      margin: "0 0 8px"
    }
  }), React.createElement("div", {
    onClick: () => {
      setShowViewOnboard(true);
      setShowProfileMenu(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--teal)",
      display: "flex",
      alignItems: "center",
      gap: 6
    }
  }, "✦ View Onboarding"), React.createElement("div", {
    onClick: () => {
      toggleMode();
      setShowProfileMenu(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: isGuided ? "var(--accent)" : "var(--green)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6
    }
  }, React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 6
    }
  }, isGuided ? "🎯" : "⚙️", " ", isGuided ? "Guided Mode" : "Advanced Mode"), React.createElement("span", {
    style: {
      fontSize: 9,
      color: "var(--muted)",
      fontWeight: 400
    }
  }, "tap to switch → ", isGuided ? "Advanced" : "Guided")), React.createElement("div", {
    onClick: () => {
      setShowBackup(true);
      setShowProfileMenu(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--teal)"
    }
  }, "💾 Back Up My Data"), React.createElement("div", {
    onClick: () => {
      setShowAISet(true);
      setShowProfileMenu(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "#c084fc"
    }
  }, "🤖 AI Coach (API key)"), React.createElement("div", {
    onClick: () => {
      setShowDriveSync(true);
      setShowProfileMenu(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--accent2)"
    }
  }, "☁ Drive Sync"), React.createElement("div", {
    onClick: () => {
      setEditingProfile(activeProfile);
      setShowProfileMenu(false);
      setShowBodyComp(false);
    },
    style: {
      padding: "8px 12px",
      cursor: "pointer",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)",
      display: "flex",
      alignItems: "center",
      gap: 6
    }
  }, React.createElement(IconSettings, null), " Edit Profile"))))), isGuided ? React.createElement(React.Fragment, null, React.createElement("nav", {
    className: "nav"
  }, React.createElement("button", {
    className: `nav-btn${tab === "today" ? " active" : ""}`,
    onClick: () => {
      setTab("today");
      closeAllMenus();
      setShowBodyComp(false);
    }
  }, "⚡ Today"), React.createElement("button", {
    className: `nav-btn${tab === "strength" || tab === "cardio" ? " workout-active" : ""}`,
    onClick: () => {
      setTab("strength");
      closeAllMenus();
      setShowBodyComp(false);
    }
  }, React.createElement(IconDumbbell, null), " Workout"), React.createElement("button", {
    className: `nav-btn${tab === "nutrition" ? " nutrition-active" : ""}`,
    onClick: () => {
      setTab("nutrition");
      closeAllMenus();
      setShowBodyComp(false);
    }
  }, React.createElement(IconNutrition, null), " Nutrition"), React.createElement("button", {
    className: `nav-btn${tab === "why" ? " why-active" : tab === "dashboard" || showBodyComp ? " active" : ""}`,
    onClick: () => {
      setShowInsightsMenu(m => !m);
      setShowWorkoutMenu(false);
      setShowProfileMenu(false);
    }
  }, React.createElement(IconDash, null), " ", tab === "why" ? "Learn" : showBodyComp ? "Body" : "Progress", React.createElement("span", {
    style: {
      fontSize: 9,
      opacity: .6,
      marginLeft: 2
    }
  }, showInsightsMenu ? "▲" : "▼"))), showInsightsMenu && React.createElement("div", {
    className: "workout-submenu"
  }, React.createElement("button", {
    className: `workout-sub-btn${tab === "dashboard" && !showBodyComp ? " active" : ""}`,
    onClick: () => {
      setTab("dashboard");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, React.createElement(IconDash, null), "Progress"), React.createElement("button", {
    className: `workout-sub-btn${tab === "overview" ? " active" : ""}`,
    onClick: () => {
      setTab("overview");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, "Overview"), React.createElement("button", {
    className: `workout-sub-btn${tab === "why" && !showBodyComp ? " why-active" : ""}`,
    onClick: () => {
      setTab("why");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, React.createElement(IconWhy, null), "Learn"), React.createElement("button", {
    className: `workout-sub-btn${showBodyComp ? " active" : ""}`,
    onClick: () => {
      setShowBodyComp(true);
      setShowInsightsMenu(false);
    }
  }, "📏 Body"))) : React.createElement(React.Fragment, null, React.createElement("nav", {
    className: "nav",
    style: {
      borderRadius: showWorkoutMenu || showInsightsMenu ? "6px 6px 0 0" : "6px"
    }
  }, React.createElement("button", {
    className: `nav-btn${tab === "today" ? " active" : ""}`,
    onClick: () => {
      setTab("today");
      closeAllMenus();
      setShowBodyComp(false);
    }
  }, "⚡ Today"), React.createElement("button", {
    className: `nav-btn${isWorkoutTab ? " workout-active" : ""}`,
    onClick: () => {
      setShowWorkoutMenu(m => !m);
      setShowInsightsMenu(false);
      setShowProfileMenu(false);
    }
  }, React.createElement(IconDumbbell, null), isWorkoutTab ? workoutLabel : "Workout", React.createElement("span", {
    style: {
      fontSize: 9,
      opacity: .6,
      marginLeft: 2
    }
  }, showWorkoutMenu ? "▲" : "▼")), React.createElement("button", {
    className: `nav-btn${tab === "nutrition" ? " nutrition-active" : ""}`,
    onClick: () => {
      setTab("nutrition");
      closeAllMenus();
      setShowBodyComp(false);
    }
  }, React.createElement(IconNutrition, null), "Nutrition"), React.createElement("button", {
    className: `nav-btn${isInsightsTab ? " active" : ""}`,
    onClick: () => {
      setShowInsightsMenu(m => !m);
      setShowWorkoutMenu(false);
      setShowProfileMenu(false);
    }
  }, React.createElement(IconDash, null), isInsightsTab ? insightsLabel : "Insights", React.createElement("span", {
    style: {
      fontSize: 9,
      opacity: .6,
      marginLeft: 2
    }
  }, showInsightsMenu ? "▲" : "▼"))), showWorkoutMenu && React.createElement("div", {
    className: "workout-submenu"
  }, WORKOUT_TABS.map(([key, label, icon, extra]) => React.createElement("button", {
    key: key,
    className: `workout-sub-btn${tab === key ? extra === "hiit" ? " hiit-sub" : " active" : ""}`,
    onClick: () => {
      setTab(key);
      setShowWorkoutMenu(false);
      setShowBodyComp(false);
    }
  }, icon, label))), showInsightsMenu && React.createElement("div", {
    className: "workout-submenu"
  }, React.createElement("button", {
    className: `workout-sub-btn${tab === "overview" ? " active" : ""}`,
    "data-testid": "nav-overview",
    onClick: () => {
      setTab("overview");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, "Overview"), React.createElement("button", {
    className: `workout-sub-btn${tab === "dashboard" && !showBodyComp ? " active" : ""}`,
    onClick: () => {
      setTab("dashboard");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, React.createElement(IconDash, null), "Dashboard"), React.createElement("button", {
    className: `workout-sub-btn${tab === "log" && !showBodyComp ? " active" : ""}`,
    onClick: () => {
      setTab("log");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, React.createElement(IconLog, null), "Log"), React.createElement("button", {
    className: `workout-sub-btn${tab === "why" && !showBodyComp ? " why-active" : ""}`,
    onClick: () => {
      setTab("why");
      setShowInsightsMenu(false);
      setShowBodyComp(false);
    }
  }, React.createElement(IconWhy, null), "Why It Works"), React.createElement("button", {
    className: `workout-sub-btn${showBodyComp ? " active" : ""}`,
    onClick: () => {
      setShowBodyComp(true);
      setShowInsightsMenu(false);
    }
  }, "📏 Body"))), isGuided && React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      padding: "4px 12px",
      marginBottom: 8
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--teal)",
      letterSpacing: 1,
      opacity: .7
    }
  }, "🎯 GUIDED MODE"), React.createElement("button", {
    onClick: toggleMode,
    style: {
      background: "none",
      border: "none",
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      cursor: "pointer",
      textDecoration: "underline",
      padding: 0
    }
  }, "Switch to Advanced")), manageOpen && React.createElement(MfGuard, {
    name: "Manage Exercises"
  }, React.createElement(ManageExercises, {
    strEx: strEx,
    setStrEx: setStrEx,
    kbEx: kbEx,
    setKbEx: setKbEx,
    crdEx: crdEx,
    setCrdEx: setCrdEx,
    hiitMx: hiitMx,
    setHiitMx: setHiitMx,
    log: log,
    onRename: renameExercise,
    onClose: () => setManageOpen(false)
  })), (isWorkoutTab || wakeLockOn) && React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "8px 14px",
      marginBottom: 8,
      background: wakeLockOn ? "#1a1400" : "var(--surface)",
      border: `1px solid ${wakeLockOn ? "var(--yellow)" : "var(--border)"}`,
      borderRadius: 6,
      transition: "all .2s"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: wakeLockOn ? "var(--yellow)" : "var(--muted)"
    }
  }, wakeLockOn ? "☀ Screen stay-on is active" : wakeLockFailed ? "⚠ Screen stay-on not supported on this browser" : "Screen stay-on — keeps screen awake during your workout"), !wakeLockFailed && React.createElement("button", {
    onClick: toggleWakeLock,
    style: {
      padding: "6px 16px",
      border: `1px solid ${wakeLockOn ? "var(--yellow)" : "var(--border)"}`,
      borderRadius: 4,
      background: wakeLockOn ? "var(--yellow)" : "var(--surface)",
      color: wakeLockOn ? "#111318" : "var(--muted)",
      fontFamily: "var(--font-head)",
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 1,
      cursor: "pointer",
      transition: "all .2s",
      flexShrink: 0
    }
  }, wakeLockOn ? "Turn Off" : "Turn On")), showBackup && React.createElement(BackupPanel, {
    onClose: () => setShowBackup(false)
  }), showAISet && React.createElement(MfAISettings, {
    onClose: () => setShowAISet(false)
  }), showDriveSync && React.createElement(MfDriveSync, {
    onClose: () => setShowDriveSync(false)
  }), showCoachPanel && activeProfile && React.createElement(MfGuard, {
    name: "Coach"
  }, React.createElement("div", {
    className: "card",
    style: {
      borderColor: "var(--teal)",
      marginBottom: 16
    }
  }, React.createElement("div", {
    className: "card-head",
    style: {
      justifyContent: "space-between",
      color: "var(--teal)"
    }
  }, React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement(IconBot, null), " Coach"), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowCoachPanel(false)
  }, "✕ Close")), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 10,
      lineHeight: 1.6
    }
  }, "One conversation that stays with you on every screen. The coach sees your training, nutrition, check-ins and your own targets."), React.createElement(TabCoach, {
    profile: activeProfile,
    log: log,
    tabType: "dashboard",
    profileId: activeProfileId,
    onNewExercise: null,
    onLoadWorkout: suggestion => {
      const tpl = {
        id: Date.now(),
        name: suggestion.templateName,
        exercises: suggestion.exercises
      };
      const existing = loadLS(STORAGE_KEY_STR_TEMPLATES, []);
      saveLS(STORAGE_KEY_STR_TEMPLATES, [...existing.filter(x => x.name !== tpl.name), tpl]);
    }
  }))), showBodyComp ? React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 20
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 22,
      fontWeight: 900,
      letterSpacing: 2,
      textTransform: "uppercase",
      color: "var(--accent)",
      borderLeft: "4px solid var(--accent)",
      paddingLeft: 12
    }
  }, "Body & Progress — ", activeProfile?.name), React.createElement("button", {
    className: "btn btn-secondary btn-sm",
    onClick: () => setShowBodyComp(false)
  }, "✕ Close")), React.createElement(BodyProgress, {
    profileId: activeProfileId,
    profile: activeProfile
  })) : React.createElement(React.Fragment, null, updateReady && React.createElement("div", {
    "data-testid": "update-banner",
    style: { margin: "8px 12px", padding: "12px 14px", background: "#1a1408", border: "1px solid #f0d090", borderRadius: 8, display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }
  }, React.createElement("div", { style: { fontFamily: "var(--font-body)", fontSize: 15 } }, updateHold ? "A newer version is ready. It will update after you log this session." : "A newer version is ready."), React.createElement("button", {
    type: "button",
    className: "btn btn-yellow",
    "data-testid": "update-now",
    style: { minHeight: 48 },
    onClick: () => {
      if (sessionOn || restOn || window.__mfHiitOn) { setUpdateHold(true); return; }
      mfSafeReload();
    }
  }, updateHold ? "Waiting" : "Update")), tab === "today" && React.createElement(MfGuard, {
    name: "Today"
  }, React.createElement(TodayScreen, {
    profile: activeProfile,
    profileId: activeProfileId,
    log: log,
    onAskDelete: setPendingDelete,
    onOpenSync: () => { setShowDriveSync(true); closeAllMenus(); },
    onNavigate: t => {
      if (t === "body") {
        setShowBodyComp(true);
        closeAllMenus();
        setTab("dashboard");
      } else if (t === "editprofile") {
        setEditingProfile(activeProfile);
        closeAllMenus();
      } else if (t === "glpguide") {
        setShowGlpGuide(true);
      } else {
        setTab(t);
        closeAllMenus();
        setShowBodyComp(false);
      }
      if (["strength", "kb", "cardio", "hiit"].includes(t)) setShowWorkoutMenu(false);
    }
  })), tab === "strength" && React.createElement(MfGuard, {
    name: "Training"
  }, React.createElement(TrainingTab, {
    profile: activeProfile,
    renderStrength: () => React.createElement(StrengthTab, {
      exercises: strEx,
      onLog: addEntry,
      onManage: () => setManageOpen(true),
      onNewExercise: ex => setStrEx(prev => [...prev.filter(e => e !== ex), ex]),
      profile: activeProfile,
      log: log,
      profileId: activeProfileId,
      timerProps: timerProps
    }),
    renderKb: isGuided ? null : layout => React.createElement(KBTab, {
      exercises: kbEx,
      onLog: addEntry,
      onManage: () => setManageOpen(true),
      onNewExercise: ex => setKbEx(prev => [...prev.filter(e => e !== ex), ex]),
      log: log,
      profile: activeProfile,
      timerProps: timerProps,
      forceLayout: layout
    })
  })), !isGuided && tab === "kb" && React.createElement(MfGuard, {
    name: "KB"
  }, React.createElement(KBTab, {
    exercises: kbEx,
    onLog: addEntry,
    onManage: () => setManageOpen(true),
    onNewExercise: ex => setKbEx(prev => [...prev.filter(e => e !== ex), ex]),
    log: log,
    profile: activeProfile,
    timerProps: timerProps
  })), !isGuided && tab === "cardio" && React.createElement(MfGuard, {
    name: "Cardio"
  }, React.createElement(CardioTab, {
    exercises: crdEx,
    onLog: addEntry,
    onManage: () => setManageOpen(true),
    onNewExercise: ex => {
      setCrdEx(prev => [...prev.filter(e => e !== ex), ex]);
    },
    profile: activeProfile,
    log: log
  })), !isGuided && tab === "hiit" && React.createElement(MfGuard, {
    name: "HIIT"
  }, React.createElement(HIITTab, {
    machines: hiitMx,
    onLog: addEntry,
    onManage: () => setManageOpen(true),
    profile: activeProfile,
    log: log
  })), tab === "nutrition" && React.createElement(MfGuard, {
    name: "Nutrition"
  }, React.createElement(NutritionTab, {
    profile: activeProfile,
    profileId: activeProfileId
  })), !isGuided && tab === "log" && React.createElement(MfGuard, {
    name: "Log"
  }, React.createElement(LogTab, {
    log: log,
    onDelete: deleteEntry,
    onAskDelete: setPendingDelete,
    onEdit: editEntry,
    profileId: activeProfileId,
    onAddEntry: addEntry
  })), tab === "overview" && React.createElement(MfGuard, {
    name: "Overview"
  }, React.createElement(ProgressOverview, {
    log: log,
    profile: activeProfile,
    profileId: activeProfileId
  })), tab === "dashboard" && React.createElement(MfGuard, {
    name: "Dashboard"
  }, React.createElement(DashboardTab, {
    log: log,
    profile: activeProfile,
    profileId: activeProfileId,
    onOpenCoach: openCoach
  })), tab === "why" && React.createElement(MfGuard, {
    name: "Why It Works"
  }, React.createElement(WhyItWorks, {
    profile: activeProfile,
    log: log,
    onOpenCoach: openCoach
  })), isGuided && (tab === "kb" || tab === "cardio" || tab === "hiit" || tab === "log") && (() => {
    setTab("strength");
    return null;
  })())), toast && React.createElement("div", {
    className: "toast",
    "data-testid": "toast",
    style: toast.undo ? { left: 12, right: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 } : null
  }, React.createElement("span", null, toast.undo ? null : React.createElement(IconCheck, null), toast.undo ? "" : " ", toast.text || toast), toast.undo && React.createElement("button", {
    type: "button",
    "data-testid": "undo-delete",
    onClick: undoDelete,
    style: { minHeight: 44, padding: "8px 14px", background: "#0d1a10", color: "#fff", border: "none", borderRadius: 4, fontFamily: "var(--font-head)", fontWeight: 700 }
  }, "Undo")), pendingDelete && React.createElement(MfDeleteConfirm, {
    label: mfWorkoutDeleteLabel(pendingDelete),
    onCancel: () => setPendingDelete(null),
    onConfirm: () => {
      deleteEntry(pendingDelete);
      setPendingDelete(null);
    }
  }));
}
