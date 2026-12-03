const INJECTION_LOG_KEY = id => `mf_${id}_injection_log`;
const INJECTION_SITES = ["Left Abdomen", "Right Abdomen", "Left Thigh", "Right Thigh", "Left Arm", "Right Arm"];
function loadInjections(profileId) {
  try {
    const raw = mfStore.getItem(INJECTION_LOG_KEY(profileId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveInjections(profileId, data) {
  try {
    mfStore.setItem(INJECTION_LOG_KEY(profileId), JSON.stringify(data));
  } catch {}
}
function getInjectionStatus(profile, injections) {
  if (!injections.length) return {
    nextDate: null,
    daysSinceLast: null,
    lastSite: null,
    suggestedSite: null,
    isOverdue: false,
    isDueToday: false,
    isDueSoon: false
  };
  const sorted = [...injections].sort((a, b) => new Date(b.date) - new Date(a.date));
  const last = sorted[0];
  const lastDate = new Date(last.date + "T12:00:00");
  const now = new Date();
  const daysSince = Math.round((now - lastDate) / 86400000);
  const nextDate = new Date(lastDate);
  nextDate.setDate(lastDate.getDate() + 7);
  const nextStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(nextDate.getDate()).padStart(2, "0")}`;
  const todayS = todayStr();
  const isOverdue = nextStr < todayS;
  const isDueToday = nextStr === todayS;
  const tmrw = new Date(now);
  tmrw.setDate(now.getDate() + 1);
  const tmrwStr = `${tmrw.getFullYear()}-${String(tmrw.getMonth() + 1).padStart(2, "0")}-${String(tmrw.getDate()).padStart(2, "0")}`;
  const isDueSoon = nextStr === tmrwStr;
  const lastSite = last.site || "";
  const lastIdx = INJECTION_SITES.indexOf(lastSite);
  const suggestedSite = INJECTION_SITES[(lastIdx + 1) % INJECTION_SITES.length];
  return {
    nextDate: nextStr,
    daysSinceLast: daysSince,
    lastSite,
    suggestedSite,
    isOverdue,
    isDueToday,
    isDueSoon,
    lastDose: last.dose,
    lastMed: last.medication
  };
}
const CHECKIN_KEY = id => `mf_checkin_${id}`;
const CHECKIN_AM_KEY = id => `mf_checkin_am_${id}`;
const CHECKIN_LOG_KEY = id => `mf_${id}_checkin_log`;
const SORE_AREAS = ["Left arm", "Right arm", "Shoulders", "Neck", "Chest", "Upper back", "Lower back", "Core", "Hips / glutes", "Quads", "Hamstrings", "Calves", "Knees", "Ankles / feet"];
function saveCheckinLog(id, rec) {
  if (!id) return;
  const keep = {
    date: rec.date,
    sleep: rec.sleep,
    soreness: rec.soreness,
    readiness: rec.readiness,
    areas: rec.areas || {},
    restHR: rec.restHR || "",
    hrv: rec.hrv || "",
    sleepHrs: rec.sleepHrs || "",
    weight: rec.weight || "",
    waist: rec.waist || "",
    bpSys: rec.bpSys || "",
    bpDia: rec.bpDia || ""
  };
  const all = loadLS(CHECKIN_LOG_KEY(id), []).filter(r => r.date !== rec.date);
  saveLS(CHECKIN_LOG_KEY(id), [...all, keep].sort((a, b) => a.date < b.date ? -1 : 1).slice(-400));
}
function mfWeights(id) {
  if (!id) return [];
  const body = loadLS(pk(id, "body_entries"), []).filter(e => e.weight && e.date).map(e => ({
    date: e.date,
    w: parseFloat(e.weight)
  }));
  const have = new Set(body.map(e => e.date));
  const inj = loadInjections(id).filter(i => i.weight && i.date && !have.has(i.date)).map(i => ({
    date: i.date,
    w: parseFloat(i.weight)
  }));
  return [...body, ...inj].filter(e => !isNaN(e.w)).sort((a, b) => a.date < b.date ? -1 : 1);
}
function mfWeightTrend(id) {
  const all = mfWeights(id);
  if (!all.length) return null;
  const day = d => Math.round((new Date(todayStr() + "T12:00:00") - new Date(d + "T12:00:00")) / 86400000);
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y.w, 0) / a.length * 10) / 10 : null;
  const now = all.filter(e => day(e.date) >= 0 && day(e.date) < 7),
    prev = all.filter(e => day(e.date) >= 7 && day(e.date) < 14);
  return {
    last: all[all.length - 1],
    now: avg(now),
    nowN: now.length,
    prev: avg(prev),
    prevN: prev.length
  };
}
function mfSaveBodyFromCheckin(id, rec) {
  if (!id) return;
  const add = {};
  ["weight", "waist", "bpSys", "bpDia"].forEach(k => {
    if (rec[k] !== undefined && rec[k] !== "") add[k] = String(rec[k]);
  });
  if (!Object.keys(add).length) return;
  const all = loadLS(pk(id, "body_entries"), []);
  const i = all.findIndex(e => e.date === rec.date);
  saveLS(pk(id, "body_entries"), i >= 0 ? all.map((e, j) => j === i ? {
    ...e,
    ...add
  } : e) : [...all, {
    date: rec.date,
    id: Date.now(),
    note: "",
    ...add
  }]);
}
function mfRecoveryLine(id) {
  if (!id) return "";
  const recs = mfRecoveryRecords(id).slice(-7);
  if (!recs.length) return "";
  return "\nMORNING CHECK-INS (last " + recs.length + "): " + recs.map(r => {
    const ar = Object.entries(r.areas || {}).filter(([, v]) => v !== "" && v != null).map(([k, v]) => `${k} ${v}/10`).join(", ");
    return `${r.date}: sleep ${r.sleep || "?"}${r.sleepHrs ? ` (${r.sleepHrs}h)` : ""}, soreness ${r.soreness || "?"}${ar ? ` [${ar}]` : ""}${r.restHR ? `, resting HR ${r.restHR}` : ""}${r.hrv ? `, HRV ${r.hrv}` : ""}${r.weight ? `, weight ${r.weight}lb` : ""}${r.waist ? `, waist ${r.waist}in` : ""}${r.bpSys && r.bpDia ? `, BP ${r.bpSys}/${r.bpDia}` : ""}, feeling ${r.readiness || "?"}${r.watch ? ` [resting HR, HRV and sleep measured by the watch${r.watch.sleepScore ? `; sleep score ${r.watch.sleepScore}` : ""}${r.watch.deepPct != null ? `, deep ${r.watch.deepPct}%, REM ${r.watch.remPct}%` : ""}]` : ""}`;
  }).join(" | ");
}
const CHECKIN_PM_KEY = id => `mf_checkin_pm_${id}`;
const FAST_LOG_KEY = id => `mf_fast_log_${id}`;
const FAST_DAY_KEY = id => `mf_fast_day_${id}`;
const WATCH_DAILY_KEY = id => `mf_${id}_watch_daily`;
const WATCH_ACTS_KEY = id => `mf_${id}_watch_acts`;
function mfWatchDay(id, date) {
  const w = id ? loadLS(WATCH_DAILY_KEY(id), {}) : {};
  return w && typeof w === "object" && w[date] || null;
}
function mfHrsTxt(min) {
  if (!(min > 0)) return "";
  return `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} m`;
}
function mfMergeRecovery(rec, w) {
  if (!w) return rec;
  const out = {
    ...(rec || {})
  };
  if (rec && (rec.restHR || rec.hrv || rec.sleepHrs)) out.manual = {
    restHR: rec.restHR || "",
    hrv: rec.hrv || "",
    sleepHrs: rec.sleepHrs || ""
  };
  if (w.restHR) out.restHR = String(w.restHR);
  if (w.hrv) out.hrv = String(w.hrv);
  if (w.sleepMin) out.sleepHrs = String(Math.round(w.sleepMin / 60 * 100) / 100);
  out.watch = w;
  return out;
}
function mfRecoveryRecords(id) {
  if (!id) return [];
  const log = loadLS(CHECKIN_LOG_KEY(id), []),
    wd = loadLS(WATCH_DAILY_KEY(id), {}) || {},
    by = {};
  (Array.isArray(log) ? log : []).forEach(r => {
    if (r && r.date) by[r.date] = r;
  });
  if (typeof wd === "object") Object.keys(wd).forEach(d => {
    if (!by[d]) by[d] = {
      date: d
    };
  });
  return Object.keys(by).sort().map(d => mfMergeRecovery(by[d], wd[d]));
}
const MF_WATCH_FITS = {
  cardio: ["cardio", "hiit"],
  strength: ["strength", "kb"]
};
const MF_WATCH_ANY = ["cardio", "hiit", "strength", "kb"];
const MF_WATCH_GROUPS = [/bike|cycl/i, /row/i, /tread|walk|run|hike|incline/i, /ellip/i, /stair|climb/i, /ski/i];
function mfApplyWatch(e, a) {
  const w = {
    labelId: a.labelId,
    sport: a.sport,
    sportName: a.sportName,
    start: a.start,
    end: a.end,
    durSec: a.durSec,
    distM: a.distM,
    avgHR: a.avgHR,
    maxHR: a.maxHR,
    minHR: a.minHR,
    startHR: a.startHR,
    endHR: a.endHR,
    cap: a.cap,
    overCapSec: a.overCapSec,
    hrMin: a.hrMin,
    cal: a.cal
  };
  if (e.type !== "cardio") return {
    ...e,
    watch: w
  };
  const typed = [e.avgHR, e.peakHR, e.startHR, e.endHR, e.distance].some(v => v !== undefined && v !== null && v !== "");
  const n = {
    ...e,
    watch: w
  };
  const keepDist = !!e.distance && /tread|incline/i.test(`${e.exercise || ""} ${e.machine || ""}`);
  const useDist = a.distM > 0 && !keepDist;
  if (typed && !e.manual) n.manual = {
    duration: e.duration,
    avgHR: e.avgHR,
    peakHR: e.peakHR,
    startHR: e.startHR,
    endHR: e.endHR,
    drift: e.drift,
    ...(useDist ? {
      distance: e.distance,
      distanceUnit: e.distanceUnit
    } : {})
  };
  if (useDist) {
    n.distance = (a.distM / 1609.344).toFixed(2);
    n.distanceUnit = "mi";
  }
  if (a.durSec) n.duration = Math.round(a.durSec / 60);
  if (a.avgHR) n.avgHR = String(a.avgHR);
  if (a.maxHR) n.peakHR = String(a.maxHR);
  if (a.startHR) n.startHR = String(a.startHR);
  if (a.endHR) n.endHR = String(a.endHR);
  if (a.startHR && a.endHR) n.drift = a.endHR - a.startHR;
  return n;
}
function mfDetachWatch(e) {
  const n = {
    ...e
  };
  if (n.manual) {
    Object.keys(n.manual).forEach(k => {
      n[k] = n.manual[k];
    });
    delete n.manual;
  }
  delete n.watch;
  return n;
}
function mfWatchAttach(log, acts) {
  const L = [...(log || [])];
  let changed = false;
  const linked = new Set(L.filter(e => e && e.watch && e.watch.labelId).map(e => e.watch.labelId));
  [...(acts || [])].filter(a => a && a.labelId && !a.dismissed && !linked.has(a.labelId)).sort((x, y) => (x.startTs || 0) - (y.startTs || 0)).forEach(a => {
    const fits = MF_WATCH_FITS[a.kind] || [],
      skip = a.skip || [];
    const ad = (a.durSec || 0) / 60;
    const lenOk = e => !(e.type === "cardio" && Number(e.duration) > 0 && ad > 0 && Math.abs(Number(e.duration) - ad) / Math.max(Number(e.duration), ad) > 0.5);
    const cross = a.kind === "cardio" || a.kind === "strength" ? MF_WATCH_ANY : fits;
    const c = L.map((e, i) => ({
      e,
      i
    })).filter(({
      e
    }) => e && e.date === a.date && cross.includes(e.type) && !(e.watch && e.watch.labelId) && !skip.includes(e.id) && lenOk(e));
    if (!c.length) return;
    const grp = MF_WATCH_GROUPS.find(r => r.test(a.sportName || ""));
    const named = x => grp && grp.test(`${x.e.exercise || ""} ${x.e.machine || ""}`) ? 0 : 1;
    const dt = x => Math.abs((Number(x.e.id) || 0) / 1000 - (a.endTs || 0));
    const liftRec = /hybrid|strength|gym/i.test(a.sportName || "");
    const liftFirst = x => liftRec ? ["strength", "kb"].includes(x.e.type) ? 0 : 1 : 0;
    const sameKind = x => fits.includes(x.e.type) ? 0 : 1;
    c.sort((x, y) => liftFirst(x) - liftFirst(y) || sameKind(x) - sameKind(y) || named(x) - named(y) || dt(x) - dt(y));
    L[c[0].i] = mfApplyWatch(c[0].e, a);
    linked.add(a.labelId);
    changed = true;
  });
  return {
    log: L,
    changed
  };
}
function mfWatchPending(id, log) {
  const acts = id ? loadLS(WATCH_ACTS_KEY(id), []) : [];
  const linked = new Set((log || []).filter(e => e && e.watch && e.watch.labelId).map(e => e.watch.labelId));
  return (Array.isArray(acts) ? acts : []).filter(a => a && a.labelId && !a.dismissed && !linked.has(a.labelId)).sort((x, y) => (y.startTs || 0) - (x.startTs || 0));
}
function mfEntryFromWatch(a) {
  const base = a.kind === "strength" ? {
    type: "strength",
    date: a.date,
    exercise: "Strength (from watch)",
    circuitItems: [],
    notes: "Added from your watch. Sets were not logged.",
    isZ2: false,
    sets: []
  } : {
    type: "cardio",
    date: a.date,
    exercise: a.sportName || "Cardio",
    duration: Math.round((a.durSec || 0) / 60),
    distance: "",
    distanceUnit: "mi",
    verticalFt: null,
    rpe: "",
    notes: "Added from your watch.",
    isZ2: a.kind === "cardio" && !!(a.avgHR && a.cap && a.avgHR <= a.cap),
    sets: []
  };
  return mfApplyWatch(base, a);
}
function mfWatchLine(e) {
  const w = e && e.watch;
  if (!w) return "";
  const dur = Math.round((w.durSec || 0) / 60);
  const wmi = w.distM > 0 ? w.distM / 1609.344 : 0,
    emi = Number(e.distance) || 0;
  const differs = wmi > 0 && emi > 0 && (e.distanceUnit || "mi") === "mi" && Math.abs(wmi - emi) / emi > 0.1;
  return `Watch ${w.start || ""}${w.end ? `–${w.end}` : ""} · ${dur} min${differs ? ` · distance from your treadmill` : wmi > 0 ? ` · ${wmi.toFixed(2)} mi` : ""}${w.avgHR ? ` · avg ${w.avgHR}` : ""}${w.maxHR ? ` · max ${w.maxHR}` : ""}${w.minHR ? ` · min ${w.minHR}` : ""}${e.type === "cardio" && w.cap && w.overCapSec != null ? ` · ${Math.round(w.overCapSec / 60)} of ${dur} min over ${w.cap}` : ""}`;
}
function mfManualLine(e) {
  const m = e && e.manual;
  if (!m) return "";
  const p = [];
  if (m.avgHR) p.push(`avg ${m.avgHR}`);
  if (m.peakHR) p.push(`peak ${m.peakHR}`);
  if (m.startHR) p.push(`start ${m.startHR}`);
  if (m.endHR) p.push(`end ${m.endHR}`);
  if (m.duration) p.push(`${m.duration} min`);
  if (m.distance) p.push(`${m.distance} ${m.distanceUnit || "mi"}`);
  return p.length ? `You entered: ${p.join(", ")}` : "";
}
const WATCH_DAYS_KEY = id => `mf_${id}_watch_days`;
const WATCH_UPDATED_KEY = id => `mf_${id}_watch_updated`;
const TRIPS_KEY = id => `mf_${id}_trips`;
function mfNumOrNull(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}
function mfWatchDayRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const date = String(raw.date || raw.id || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const day = { date };
  ["sleepMin", "deepMin", "lightMin", "remMin", "awakeMin", "restHR", "hrv", "hrvLow", "hrvHigh", "sleepScore", "deepPct", "remPct", "trainingLoad", "vo2max"].forEach(k => {
    const n = mfNumOrNull(raw[k]);
    if (n != null) day[k] = n;
  });
  ["bed", "wake"].forEach(k => {
    if (raw[k]) day[k] = String(raw[k]);
  });
  const stages = (day.deepMin || 0) + (day.lightMin || 0) + (day.remMin || 0);
  if (day.sleepMin == null && stages > 0) day.sleepMin = stages + (day.awakeMin || 0);
  if (day.deepPct == null && day.deepMin > 0 && day.sleepMin > 0) day.deepPct = Math.round(day.deepMin / day.sleepMin * 100);
  if (day.remPct == null && day.remMin > 0 && day.sleepMin > 0) day.remPct = Math.round(day.remMin / day.sleepMin * 100);
  return day;
}
function mfEntryIsManual(e) {
  if (!e || e.fromWatch) return false;
  return true;
}
function mfLogFromAct(a) {
  const entry = mfEntryFromWatch(a);
  entry.fromWatch = true;
  entry.id = a.id && String(a.id).indexOf("watch:") === 0 ? a.id : "watch:" + a.labelId;
  if (a.verticalFt) entry.verticalFt = Number(a.verticalFt);
  if (a.notes) entry.notes = a.notes;
  return entry;
}
function mfMergeWatchDays(daily, rows) {
  const out = { ...(daily && typeof daily === "object" && !Array.isArray(daily) ? daily : {}) };
  let changed = false;
  (Array.isArray(rows) ? rows : []).forEach(raw => {
    const day = mfWatchDayRecord(raw);
    if (!day) return;
    const prev = out[day.date] && typeof out[day.date] === "object" ? out[day.date] : {};
    const next = { ...prev };
    Object.keys(day).forEach(k => {
      if (day[k] != null && day[k] !== "") next[k] = day[k];
    });
    if (JSON.stringify(prev) !== JSON.stringify(next)) {
      out[day.date] = next;
      changed = true;
    }
  });
  return { daily: out, changed };
}
function mfMergeWatchActs(acts, rows) {
  const out = Array.isArray(acts) ? acts.map(a => ({ ...a })) : [];
  const at = {};
  out.forEach((a, i) => {
    if (a && a.labelId && at[a.labelId] == null) at[a.labelId] = i;
  });
  let changed = false;
  (Array.isArray(rows) ? rows : []).forEach(raw => {
    if (!raw || !raw.labelId) return;
    const i = at[raw.labelId];
    if (i == null) {
      at[raw.labelId] = out.length;
      out.push({ ...raw });
      changed = true;
      return;
    }
    const prev = out[i];
    const next = { ...prev, ...raw, dismissed: prev.dismissed || raw.dismissed || false };
    if (JSON.stringify(prev) !== JSON.stringify(next)) {
      out[i] = next;
      changed = true;
    }
  });
  return { acts: out, changed };
}
function mfMergeWatchLog(log, incoming) {
  let out = [...(log || [])];
  let changed = false;
  const apply = raw => {
    if (!raw || !raw.watch || !raw.watch.labelId) return;
    const label = raw.watch.labelId;
    let idx = out.findIndex(e => e && e.watch && e.watch.labelId === label);
    if (idx < 0 && raw.id != null) idx = out.findIndex(e => e && String(e.id) === String(raw.id));
    if (idx >= 0) {
      const cur = out[idx];
      if (mfEntryIsManual(cur)) {
        const next = { ...cur, watch: { ...(cur.watch || {}), ...raw.watch, labelId: label } };
        if (JSON.stringify(next.watch) !== JSON.stringify(cur.watch)) {
          out[idx] = next;
          changed = true;
        }
      } else {
        const keepNotes = cur.notes && raw.notes && cur.notes !== raw.notes && !/Added from your watch/i.test(cur.notes);
        const next = {
          ...raw,
          id: cur.id,
          fromWatch: true,
          notes: keepNotes ? cur.notes : raw.notes || cur.notes || "",
          watch: { ...(cur.watch || {}), ...raw.watch, labelId: label }
        };
        if (JSON.stringify(next) !== JSON.stringify(cur)) {
          out[idx] = next;
          changed = true;
        }
      }
      return;
    }
    const act = {
      ...raw.watch,
      labelId: label,
      date: raw.date,
      kind: raw.type === "strength" || raw.type === "kb" ? "strength" : "cardio",
      sportName: raw.exercise || raw.watch.sportName,
      durSec: raw.watch.durSec || (Number(raw.duration) > 0 ? Number(raw.duration) * 60 : 0)
    };
    const attached = mfWatchAttach(out, [act]);
    if (attached.changed) {
      out = attached.log;
      changed = true;
      return;
    }
    const win = mfEntryWindow(raw);
    const hit = out.findIndex(e => e && e.date === raw.date && (e.type === "cardio" || e.type === "hiit") && mfWindowsOverlap(mfEntryWindow(e), win));
    if (hit >= 0) {
      const cur = out[hit];
      const keep = mfEntryIsManual(cur) || cur.liveHr ? cur : raw;
      out[hit] = mfFillFromOther(keep, keep === cur ? raw : cur);
      changed = true;
      return;
    }
    out.push({
      ...raw,
      fromWatch: true,
      id: raw.id || "watch:" + label
    });
    changed = true;
  };
  (incoming || []).forEach(apply);
  const seen = new Set();
  const deduped = [];
  out.forEach(e => {
    const label = e && e.watch && e.watch.labelId;
    if (!label) {
      deduped.push(e);
      return;
    }
    if (seen.has(label)) {
      changed = true;
      const prev = deduped.findIndex(x => x.watch && x.watch.labelId === label);
      if (prev >= 0 && mfEntryIsManual(e) && !mfEntryIsManual(deduped[prev])) deduped[prev] = e;
      return;
    }
    seen.add(label);
    deduped.push(e);
  });
  return { log: deduped, changed };
}
function mfDedupeActs(acts) {
  const list = Array.isArray(acts) ? acts : [];
  const r = mfMergeWatchActs([], list);
  return { acts: r.acts, changed: JSON.stringify(r.acts) !== JSON.stringify(list) };
}
function mfAbsorbWatchInbox(profileId) {
  if (!profileId) return { changed: false, log: [] };
  const days = mfMergeWatchDays(loadLS(WATCH_DAILY_KEY(profileId), {}), loadLS(WATCH_DAYS_KEY(profileId), []));
  if (days.changed) saveLS(WATCH_DAILY_KEY(profileId), days.daily);
  const dates = Object.keys(days.daily || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  if (dates.length) saveLS(WATCH_UPDATED_KEY(profileId), dates[dates.length - 1]);
  const acts = mfDedupeActs(loadLS(WATCH_ACTS_KEY(profileId), []));
  if (acts.changed) saveLS(WATCH_ACTS_KEY(profileId), acts.acts);
  const current = loadLS(pk(profileId, "log"), []) || [];
  const deduped = mfMergeWatchLog(current, []);
  const have = new Set((deduped.log || []).filter(e => e && e.watch && e.watch.labelId).map(e => e.watch.labelId));
  const missing = (acts.acts || []).filter(a => a && a.labelId && !a.dismissed && !have.has(a.labelId)).map(mfLogFromAct);
  const merged = mfMergeWatchLog(deduped.log, missing);
  const collapsed = mfCollapseOverlappingCardio(merged.log);
  const changedLog = deduped.changed || merged.changed || collapsed.changed;
  if (changedLog) saveLS(pk(profileId, "log"), collapsed.log);
  return { changed: days.changed || acts.changed || changedLog, log: collapsed.log, daily: days.daily };
}
function mfWatchUpdated(profileId) {
  const wd = profileId ? loadLS(WATCH_DAILY_KEY(profileId), {}) || {} : {};
  const days = Object.keys(wd).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  if (!days.length) return null;
  const last = days[days.length - 1];
  const age = Math.round((new Date(todayStr() + "T12:00:00") - new Date(last + "T12:00:00")) / 86400000);
  return { last, age };
}
function mfSpark(values, marks, color, w, h) {
  const nums = (values || []).map(Number);
  if (nums.filter(n => !isNaN(n)).length < 2) return null;
  w = w || 320;
  h = h || 72;
  const min = Math.min(...nums), max = Math.max(...nums), span = max - min || 1;
  const pts = nums.map((v, i) => {
    const x = 6 + i / (nums.length - 1) * (w - 12);
    const y = h - 10 - (v - min) / span * (h - 20);
    return [x, y];
  });
  return React.createElement("svg", {
    className: "mf-spark",
    viewBox: `0 0 ${w} ${h}`,
    role: "img",
    width: "100%",
    height: h
  }, React.createElement("polyline", {
    fill: "none",
    stroke: color || "var(--teal)",
    strokeWidth: "2.5",
    strokeLinejoin: "round",
    strokeLinecap: "round",
    points: pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")
  }), pts.map((p, i) => marks && marks[i] ? React.createElement("circle", {
    key: i,
    cx: p[0],
    cy: p[1],
    r: "4",
    fill: "var(--yellow)"
  }) : null));
}
function mfSessionE1rm(sets) {
  const b = mfBestSet(sets);
  return b.bestE || 0;
}
function mfLiftSeries(log, name, id) {
  const ss = [...mfLiftSessions(log, name, id, 24)].reverse();
  let best = 0;
  return ss.map(s => {
    const e = mfSessionE1rm(s.sets);
    const pr = e > best + 0.05;
    if (e > best) best = e;
    return { date: s.date, e1: e, pr };
  }).filter(p => p.e1 > 0);
}
function mfWeekZ2(log, weekStart) {
  const end = mfDayShift(weekStart, 6);
  return (log || []).filter(e => e && e.date >= weekStart && e.date <= end && e.isZ2).reduce((a, e) => a + (Number(e.duration) || 0), 0);
}
function mfWeekHiit(log, weekStart) {
  const end = mfDayShift(weekStart, 6);
  return (log || []).filter(e => e && e.type === "hiit" && e.date >= weekStart && e.date <= end).length;
}
function mfAvg(nums) {
  const v = nums.filter(n => n > 0);
  if (!v.length) return null;
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}
function mfLongevitySnapshot(log, profileId) {
  const today = todayStr();
  const recentStart = mfDayShift(today, -28), priorStart = mfDayShift(today, -56);
  const names = ["Zercher Squat", "Barbell RDL", "Split Squat", "Neutral-Grip DB Bench", "Neutral-Grip Pulldown", "Step-Up (Slow Step-Down)"];
  const dirs = names.map(name => {
    const s = mfLiftSeries(log, name, profileId).filter(p => p.date >= priorStart);
    if (s.length < 2) return null;
    const a = s[s.length - 1].e1, b = s[0].e1;
    if (!(a > 0 && b > 0)) return null;
    return a > b * 1.02 ? "up" : a < b * 0.98 ? "down" : "steady";
  }).filter(Boolean);
  const up = dirs.filter(d => d === "up").length, down = dirs.filter(d => d === "down").length;
  const strength = !dirs.length ? "Not enough lift history this month to call a strength trend." : up > down ? "Strength is trending up on the lifts with enough history." : down > up ? "Strength is a bit lighter than the month before." : "Strength is about steady compared with the month before.";
  const wd = loadLS(WATCH_DAILY_KEY(profileId), {}) || {};
  const vo2 = Object.keys(wd).sort().map(d => Number(wd[d] && wd[d].vo2max)).filter(n => n > 0);
  const cardio = vo2.length ? `Latest watch VO2max estimate is ${vo2[vo2.length - 1]}.` : `Zone 2 over the last 4 weeks is ${ (log || []).filter(e => e && e.isZ2 && e.date >= recentStart).reduce((a, e) => a + (Number(e.duration) || 0), 0) } minutes.`;
  const weights = mfWeights(profileId).filter(w => w.date >= priorStart);
  const body = weights.length >= 2 ? `Weight went from ${weights[0].w} lb to ${weights[weights.length - 1].w} lb.` : "Not enough weigh-ins this month to talk about the scale.";
  const waist = loadLS(pk(profileId, "body_entries"), []).filter(e => e && e.waist && e.date >= priorStart);
  const waistLine = waist.length >= 2 ? ` Waist went from ${waist[0].waist} to ${waist[waist.length - 1].waist}.` : "";
  return { strength, cardio, body: body + waistLine };
}
function mfTripReadiness(trip, log, profileId) {
  const today = todayStr();
  const daysOut = Math.round((new Date(trip.date + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000);
  const recent = (log || []).filter(e => e && e.type === "cardio" && e.date <= today && e.date >= mfDayShift(today, -21) && /pack|incline|tread|hike|walk/i.test(`${e.exercise || ""} ${e.notes || ""}`));
  const longest = recent.reduce((m, e) => Math.max(m, Number(e.duration) || 0), 0);
  const bestVert = recent.reduce((m, e) => Math.max(m, Number(e.verticalFt) || 0), 0);
  const wantMin = Math.round((Number(trip.miles) || 0) * 20);
  const wantVert = Number(trip.elevFt) || 0;
  let score = 45;
  const bits = [];
  if (!recent.length) {
    score -= 12;
    bits.push("No pack walk or incline walk in the last 3 weeks.");
  } else {
    bits.push(`Longest recent walk is ${longest} min${wantMin ? `. A ${trip.miles} mile day is roughly ${wantMin} minutes of walking` : ""}.`);
    if (wantMin) score += Math.round(Math.min(1, longest / wantMin) * 18) - 6;
    if (wantVert) {
      bits.push(bestVert ? `Most climbing lately is ${bestVert.toLocaleString()} ft. The trip day is about ${Number(wantVert).toLocaleString()} ft.` : "No climbing logged on those walks.");
      if (bestVert >= wantVert * 0.75) score += 12;
      else if (bestVert > 0) score += 4;
    }
  }
  const legs = ["Zercher Squat", "Barbell RDL", "Split Squat", "Step-Up (Slow Step-Down)", "Step-Up (Light)"].map(name => {
    const s = mfLiftSeries(log, name, profileId);
    if (s.length < 2) return null;
    const a = s[s.length - 1].e1, b = s[0].e1;
    return { name, dir: a > b * 1.02 ? "up" : a < b * 0.98 ? "down" : "steady" };
  }).filter(Boolean);
  if (!legs.length) bits.push("Not enough recent leg lifts to see a trend yet.");
  else {
    const up = legs.filter(t => t.dir === "up").length, down = legs.filter(t => t.dir === "down").length;
    if (up && !down) score += 10;
    if (down && !up) score -= 6;
    bits.push(`Legs look ${up && !down ? "a little stronger" : down && !up ? "a little lighter" : "about steady"} on ${legs.map(t => t.name.replace(" (Slow Step-Down)", "").replace(" (Light)", "")).slice(0, 3).join(", ")}.`);
  }
  const z2 = (log || []).filter(e => e && e.isZ2 && e.date >= mfDayShift(today, -6) && e.date <= today).reduce((a, e) => a + (Number(e.duration) || 0), 0);
  bits.push(`Zone 2 over the last 7 days is ${z2} min. The week's aim is about 210.`);
  if (z2 >= 180) score += 8;
  else if (z2 < 80) score -= 6;
  score = Math.max(0, Math.min(100, Math.round(score)));
  const weeks = Math.max(0, Math.round(daysOut / 7));
  const plan = [];
  if (daysOut < 0) plan.push("That date has passed.");
  else if (daysOut <= 7) plan.push("Last week: keep the walks a little easier and a little shorter. Same pack, or lighter. Add time or add 5 lb, not both.");
  else plan.push(`About ${weeks} week${weeks === 1 ? "" : "s"} out. Every 1–2 weeks, add 5 lb to the pack or add 15 minutes. Not both in the same step. Ease off the last week.`);
  return { score, bits, plan, daysOut, longest, bestVert, z2 };
}
