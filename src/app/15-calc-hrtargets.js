function calcHRTargets(age, rhrIn) {
  const a = Number(age) || 50;
  const maxHR = Math.round(208 - 0.7 * a);
  let rhr = Number(rhrIn) || 0;
  if (!rhr) {
    try {
      const p = mfActiveProfile();
      rhr = Number(p && loadHRSet(p.id).restHR) || 0;
    } catch {}
  }
  const rhrAssumed = !rhr;
  if (!rhr) rhr = 60;
  // Zone 2 is a fixed band. Zone 1 is below Z2_LO. Zone 3 starts at Z2_HI + 1.
  const z2Low = Z2_LO;
  const z2High = Z2_HI;
  const hiitTarget = Math.round(maxHR * 0.88);
  const recovTarget = Math.round(maxHR * 0.72);
  return {
    maxHR,
    z2Low,
    z2High,
    hiitTarget,
    recovTarget,
    restHR: rhr,
    rhrAssumed,
    method: "karvonen"
  };
}
const HR_SET_KEY = id => `mf_${id}_hr_settings`;
function mfProtocolLine(id) {
  if (!id) return "";
  const st = loadLS(pk(id, "nutri_settings"), {}),
    parts = [];
  if (Number(st.netCarbCap) > 0) parts.push(`net carb ceiling ${st.netCarbCap}g per day`);
  if (Number(st.fatTarget) > 0) parts.push(`fat target ${st.fatTarget}g per day`);
  if (st.eatingWindow && st.eatingWindow !== "none") parts.push(`eating window ${String(st.eatingWindow).replace("_", ":")}${st.windowOpen ? ` opening ${st.windowOpen}` : ""}${st.windowClose ? `, closing ${st.windowClose}` : ""}`);
  return parts.length ? `\nATHLETE'S OWN NUTRITION SETTINGS: ${parts.join("; ")}.` : "";
}
function mfHrLine(id) {
  const h = loadHRSet(id),
    parts = [];
  if (h.restHR) parts.push(`resting HR ${h.restHR}bpm`);
  if (h.z2High || h.z2Low) parts.push(`Zone 2 heart-rate cap ${h.z2High || Z2_HI}bpm (works between ${h.z2Low || Z2_LO} and ${h.z2High || Z2_HI})`);
  else parts.push(`Zone 2 is ${Z2_RANGE} bpm (Zone 1 tops out at ${Z2_LO - 1}, Zone 3 starts at ${Z2_HI + 1})`);
  if (h.boostStart) parts.push(`HIIT boost clock starts at ${h.boostStart}bpm`);
  if (h.recoverTo) parts.push(`recovers to ${h.recoverTo}bpm before the next boost`);
  if (h.holdSec) parts.push(`${h.holdSec}s boost holds`);
  return parts.length ? `\nATHLETE'S OWN HR TARGETS (use these, not age-formula zones): ${parts.join("; ")}.` : "";
}
function loadHRSet(id) {
  return id ? loadLS(HR_SET_KEY(id), {}) : {};
}

const MF_HR_DEVICE_KEY = "mitoforge_hr_device";
const MF_HR_HELP = "Wear your Myzone strap (or turn on Heart Rate Broadcast on your watch) and tap Connect. If it doesn't appear, close the Myzone app or disconnect the strap from your watch, since some straps allow only one or two connections.";
function mfParseHeartRate(value) {
  if (!value) return null;
  let view = value;
  if (typeof DataView !== "undefined" && !(value instanceof DataView)) {
    const buf = value.buffer || value;
    view = new DataView(buf, value.byteOffset || 0, value.byteLength || buf.byteLength);
  }
  if (view.byteLength < 2) return null;
  const flags = view.getUint8(0);
  const bpm = flags & 0x01 ? view.byteLength >= 3 ? view.getUint16(1, true) : null : view.getUint8(1);
  if (!(bpm >= 30 && bpm <= 240)) return null;
  return bpm;
}
function mfHrZones(profile) {
  const id = profile && profile.id;
  const saved = id ? loadHRSet(id) : {};
  const calc = calcHRTargets(profile && profile.age, saved.restHR);
  const maxHR = Number(saved.maxHR) || calc.maxHR;
  const z2Low = Number(saved.z2Low) || calc.z2Low;
  const z2High = Number(saved.z2High) || calc.z2High;
  const z3 = Math.round(maxHR * 0.8);
  const z4 = Math.round(maxHR * 0.9);
  return { maxHR, z2Low, z2High, z3: Math.max(z2High + 1, z3), z4: Math.max(z3 + 1, z4) };
}
function mfWhichZone(bpm, zones) {
  const n = Number(bpm);
  if (!(n > 0) || !zones) return 0;
  if (n < zones.z2Low) return 1;
  if (n <= zones.z2High) return 2;
  if (n < zones.z3) return 3;
  if (n < zones.z4) return 4;
  return 5;
}
const MF_ZONE_COLOR = { 1: "var(--blue)", 2: "var(--green)", 3: "var(--teal)", 4: "var(--yellow)", 5: "var(--accent)" };
const MF_ZONE_NAME = { 1: "Zone 1", 2: "Zone 2", 3: "Zone 3", 4: "Zone 4", 5: "Zone 5" };
function mfEntryWindow(e) {
  if (!e) return null;
  if (e.liveHr && e.liveHr.startedAt && e.liveHr.endedAt) return [Number(e.liveHr.startedAt), Number(e.liveHr.endedAt)];
  const w = e.watch || {};
  if (w.startTs && w.endTs) return [Number(w.startTs), Number(w.endTs)];
  if (!e.date) return null;
  const base = new Date(e.date + "T00:00:00").getTime();
  const mins = t => {
    const m = String(t || "").match(/(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const a = mins(w.start);
  if (a == null) return null;
  let end = mins(w.end);
  if (end == null && w.durSec) end = a + Math.round(Number(w.durSec) / 60);
  if (end == null) return null;
  if (end < a) end += 1440;
  return [base + a * 60000, base + end * 60000];
}
function mfWindowsOverlap(a, b) {
  return !!(a && b && a[0] < b[1] && b[0] < a[1]);
}
function mfFillFromOther(keep, other) {
  const next = { ...keep };
  if (other && other.watch) next.watch = { ...(keep.watch || {}), ...other.watch };
  ["avgHR", "peakHR", "startHR", "endHR"].forEach(k => {
    if ((next[k] === "" || next[k] == null) && other && other[k]) next[k] = other[k];
  });
  if (next.hrZones == null && other && other.hrZones) next.hrZones = other.hrZones;
  if ((next.z2Min == null || next.z2Min === "") && other && other.z2Min != null) next.z2Min = other.z2Min;
  if (!next.liveHr && other && other.liveHr) next.liveHr = other.liveHr;
  if (other && other.verticalFt && !next.verticalFt) next.verticalFt = other.verticalFt;
  if (other && other.distance && !next.distance) {
    next.distance = other.distance;
    next.distanceUnit = other.distanceUnit || next.distanceUnit;
  }
  return next;
}
function mfCollapseOverlappingCardio(log) {
  const out = [];
  let changed = false;
  (log || []).forEach(e => {
    if (!e || e.type !== "cardio" && e.type !== "hiit") {
      out.push(e);
      return;
    }
    const win = mfEntryWindow(e);
    const idx = out.findIndex(x => x && x.date === e.date && (x.type === "cardio" || x.type === "hiit") && mfWindowsOverlap(mfEntryWindow(x), win));
    if (idx < 0 || !win) {
      out.push(e);
      return;
    }
    changed = true;
    const cur = out[idx];
    const keep = mfEntryIsManual(cur) || cur.liveHr ? cur : e;
    const other = keep === cur ? e : cur;
    out[idx] = mfFillFromOther(keep, other);
  });
  return { log: out, changed };
}
function mfApplyLiveHr(entry) {
  const s = window.mfHrTakeSummary && window.mfHrTakeSummary();
  if (!entry || !s) return entry;
  const next = { ...entry };
  if (next.avgHR === "" || next.avgHR == null) next.avgHR = String(s.avg);
  if (next.peakHR === "" || next.peakHR == null) next.peakHR = String(s.peak);
  next.hrZones = s.zoneSec;
  next.z2Min = s.z2Min;
  next.liveHr = {
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    avg: s.avg,
    peak: s.peak,
    z2Min: s.z2Min,
    zoneSec: s.zoneSec
  };
  if (next.type === "cardio") {
    next.isZ2 = !!s.mostlyZ2;
    if (!next.duration && s.minutes) next.duration = s.minutes;
  }
  return next;
}
const mfHr = {
  supported: typeof navigator !== "undefined" && !!(navigator.bluetooth && navigator.bluetooth.requestDevice),
  status: "off",
  bpm: null,
  name: "",
  message: "",
  attempts: 0,
  zoneMs: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  sumBpm: 0,
  samples: 0,
  peak: 0,
  startedAt: 0,
  recovery: null,
  trace: [],
  spans: [],
  boostRows: [],
  openBoost: null,
  resting: null,
  armed: null,
  onCross: null,
  recoverRule: { mode: "under", under: 130, drop: 20 },
  device: null,
  stopping: false,
  wakeHeld: false,
  listeners: new Set(),
  remembered: null,
  tick: null,
  retry: null,
  zones: null
};
function mfHrEmit() {
  const snap = mfHr.snapshot();
  mfHr.listeners.forEach(fn => fn(snap));
}
mfHr.snapshot = function () {
  return {
    supported: this.supported,
    status: this.status,
    bpm: this.bpm,
    name: this.name,
    message: this.message,
    attempts: this.attempts,
    z2Ms: this.zoneMs[2],
    zoneMs: { ...this.zoneMs },
    recovery: this.recovery,
    remembered: this.remembered,
    trace: this.trace.slice(-240),
    spans: this.spans.slice(-12),
    boostRows: this.boostRows.slice(),
    resting: this.resting,
    armed: this.armed,
    openBoost: this.openBoost,
    ready: mfHrIsReady()
  };
};
mfHr.subscribe = function (fn) {
  this.listeners.add(fn);
  return () => this.listeners.delete(fn);
};
function mfHrRemembered() {
  try {
    const raw = localStorage.getItem(MF_HR_DEVICE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function mfHrSaveDevice(device) {
  const rec = { id: device && device.id, name: device && device.name || "" };
  try { localStorage.setItem(MF_HR_DEVICE_KEY, JSON.stringify(rec)); } catch {}
  mfHr.remembered = rec;
  mfHr.name = rec.name || mfHr.name;
}
async function mfHrRefreshDevices() {
  mfHr.remembered = mfHrRemembered();
  if (!mfHr.supported || !navigator.bluetooth || !navigator.bluetooth.getDevices) return;
  try {
    const list = await navigator.bluetooth.getDevices();
    const saved = mfHr.remembered;
    const found = saved && list.find(d => d.id === saved.id);
    if (found) mfHr.device = found;
  } catch {}
  mfHrEmit();
}
function mfHrHoldWake() {
  if (mfHr.wakeHeld) return;
  if (typeof requestWakeLock === "function") {
    requestWakeLock().then(ok => { mfHr.wakeHeld = !!ok; }).catch(() => {});
  }
}
function mfHrReleaseWake() {
  if (!mfHr.wakeHeld) return;
  mfHr.wakeHeld = false;
  if (typeof releaseWakeLock === "function") releaseWakeLock();
}
function mfHrApplySample(bpm, zones) {
  const n = Number(bpm);
  if (!(n >= 30 && n <= 240)) return;
  const now = Date.now();
  if (!mfHr.startedAt) mfHr.startedAt = now;
  mfHr.bpm = n;
  mfHr.peak = Math.max(mfHr.peak || 0, n);
  mfHr.sumBpm += n;
  mfHr.samples += 1;
  mfHr.lastSample = now;
  const last = mfHr.trace[mfHr.trace.length - 1];
  if (!last || now - last.t >= 1000) mfHr.trace.push({ t: now, bpm: n });
  else last.bpm = n;
  if (mfHr.trace.length > 1200) mfHr.trace.splice(0, mfHr.trace.length - 1200);
  if (mfHr.openBoost && n >= (mfHr.openBoost.peak || 0)) {
    if (n > mfHr.openBoost.peak) mfHr.openBoost.peakAt = now;
    mfHr.openBoost.peak = n;
  }
  if (mfHr.resting && !mfHr.resting.readyAt && mfHrIsReady()) {
    mfHr.resting.readyAt = now;
    mfHr.resting.readyHr = n;
  }
  if (mfHr.armed && n >= mfHr.armed.target) {
    const a = mfHr.armed;
    mfHr.armed = null;
    try { mfHr.onCross && mfHr.onCross(a.idx); } catch (e) {}
  }
  if (mfHr.resting && mfHr.resting.drop60 == null && now - mfHr.resting.restT0 >= 60000) {
    mfHr.resting.drop60 = Math.max(0, (mfHr.resting.peak || n) - n);
  }
  if (mfHr.resting && mfHrIsReady() && !mfHr.resting.beeped) {
    mfHr.resting.beeped = true;
    try { playBeep(880, 0.18, 0.45); } catch (e) {}
    try { vibrateAlert([180, 80, 180]); } catch (e) {}
  }
  mfHrEmit();
}
function mfHrIsReady() {
  const r = mfHr.resting;
  if (!r || !mfHr.bpm) return false;
  const rule = mfHr.recoverRule || { mode: "under", under: 130, drop: 20 };
  if (rule.mode === "drop") return (r.peak || mfHr.bpm) - mfHr.bpm >= (Number(rule.drop) || 20);
  return mfHr.bpm <= (Number(rule.under) || 130);
}
function mfHrBeginBoost(idx) {
  if (mfHr.resting) mfHrFinishRest();
  const now = Date.now();
  mfHr.openBoost = { idx, t0: now, peak: mfHr.bpm || 0, peakAt: now };
  const span = { t0: now, t1: null };
  mfHr.spans.push(span);
  mfHr.openSpan = span;
  mfHrEmit();
}
function mfHrArm(idx, target) {
  mfHr.armed = { idx, target: Number(target) || 150, since: Date.now() };
  mfHrEmit();
}
function mfHrDisarm() {
  if (!mfHr.armed) return;
  mfHr.armed = null;
  mfHrEmit();
}
function mfHrEndBoost() {
  if (!mfHr.openBoost) return;
  const now = Date.now();
  if (mfHr.openSpan) mfHr.openSpan.t1 = now;
  mfHr.resting = {
    idx: mfHr.openBoost.idx,
    t0: mfHr.openBoost.t0,
    peak: mfHr.openBoost.peak || mfHr.bpm || 0,
    peakAt: mfHr.openBoost.peakAt || now,
    restT0: now,
    drop60: null,
    beeped: false
  };
  mfHr.openBoost = null;
  mfHr.openSpan = null;
  if (mfHr.bpm) mfHr.recovery = { t0: now, bpm0: mfHr.bpm };
  mfHrEmit();
}
function mfHrFinishRest() {
  const r = mfHr.resting;
  if (!r) return null;
  const now = Date.now();
  // Recovery ends when the heart rate reached the recovery target, not when the next boost was started.
  const restEnd = r.readyAt || now;
  const restSec = Math.max(0, Math.round((restEnd - r.restT0) / 1000));
  const endHr = r.readyHr || mfHr.bpm || 0;
  const drop60 = r.drop60 != null ? r.drop60 : restSec >= 60 ? Math.max(0, (r.peak || endHr) - endHr) : null;
  const row = {
    n: r.idx + 1,
    peak: r.peak || 0,
    timeToPeak: Math.max(0, Math.round(((r.peakAt || r.t0) - r.t0) / 1000)),
    restEndHr: endHr,
    drop60,
    restSec
  };
  mfHr.boostRows.push(row);
  mfHr.resting = null;
  mfHr.recovery = null;
  mfHrEmit();
  return row;
}
function mfHiitSummary(rows, zoneMs) {
  const list = rows || [];
  const peaks = list.map(r => Number(r.peak) || 0).filter(n => n > 0);
  const drops = list.map(r => r.drop60).filter(n => n != null && n !== "" && !isNaN(Number(n))).map(Number);
  const above = zoneMs ? Math.round(((zoneMs[4] || 0) + (zoneMs[5] || 0)) / 1000) : 0;
  return {
    boosts: list,
    avgPeak: peaks.length ? Math.round(peaks.reduce((a, b) => a + b, 0) / peaks.length) : null,
    bestDrop: drops.length ? Math.max(...drops) : null,
    aboveSec: above
  };
}
function mfHrStartTick() {
  if (mfHr.tick) return;
  mfHr.tick = setInterval(() => {
    if (mfHr.status === "live" && mfHr.bpm && Date.now() - (mfHr.lastSample || 0) < 15000) {
      const z = mfWhichZone(mfHr.bpm, mfHr.zones);
      if (z) mfHr.zoneMs[z] += 1000;
    }
    if (mfHr.recovery && Date.now() - mfHr.recovery.t0 > 65000) mfHr.recovery = null;
    mfHrEmit();
  }, 1000);
}
async function mfHrAttach(device) {
  mfHr.device = device;
  mfHr.stopping = false;
  mfHr.status = "connecting";
  mfHr.message = "Connecting to " + (device.name || "heart rate monitor") + "…";
  mfHrEmit();
  if (!device.__mfHrHook) {
    device.addEventListener("gattserverdisconnected", mfHrOnDisconnect);
    device.__mfHrHook = true;
  }
  const server = await device.gatt.connect();
  const service = await server.getPrimaryService("heart_rate");
  const char = await service.getCharacteristic("heart_rate_measurement");
  mfHr.char = char;
  if (mfHr.onValue) char.removeEventListener("characteristicvaluechanged", mfHr.onValue);
  mfHr.onValue = ev => {
    const bpm = mfParseHeartRate(ev.target.value);
    mfHr.lastSample = Date.now();
    if (bpm) mfHrApplySample(bpm, mfHr.zones);
  };
  char.addEventListener("characteristicvaluechanged", mfHr.onValue);
  await char.startNotifications();
  mfHrSaveDevice(device);
  mfHr.status = "live";
  mfHr.message = "";
  mfHr.attempts = 0;
  mfHr.name = device.name || (mfHr.remembered && mfHr.remembered.name) || "Heart rate monitor";
  mfHrStartTick();
  mfHrHoldWake();
  mfHrEmit();
  try {
    const value = await char.readValue();
    const bpm = mfParseHeartRate(value);
    mfHr.lastSample = Date.now();
    if (bpm) mfHrApplySample(bpm, mfHr.zones);
  } catch {}
}
function mfHrOnDisconnect() {
  if (mfHr.stopping) return;
  mfHr.status = "reconnecting";
  mfHr.attempts += 1;
  mfHr.message = mfHr.attempts > 5 ? "Disconnected. Tap Connect to try again." : "Disconnected. Trying again… (" + mfHr.attempts + " of 5)";
  mfHrEmit();
  if (mfHr.attempts > 5 || !mfHr.device) {
    mfHr.status = "off";
    mfHrReleaseWake();
    mfHrEmit();
    return;
  }
  clearTimeout(mfHr.retry);
  mfHr.retry = setTimeout(() => {
    mfHrAttach(mfHr.device).catch(() => mfHrOnDisconnect());
  }, Math.min(8000, 1000 * mfHr.attempts));
}
async function mfHrConnect(profile) {
  if (!mfHr.supported) return;
  mfHr.zones = mfHrZones(profile);
  mfHr.stopping = false;
  mfHr.attempts = 0;
  try {
    if (mfHr.device && mfHr.remembered && mfHr.device.id === mfHr.remembered.id) {
      await mfHrAttach(mfHr.device);
      return;
    }
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: ["heart_rate"] }]
    });
    await mfHrAttach(device);
  } catch (err) {
    if (err && err.name === "NotFoundError") {
      mfHr.status = "off";
      mfHr.message = "";
    } else {
      mfHr.status = "off";
      mfHr.message = "Could not connect. " + MF_HR_HELP;
    }
    mfHrEmit();
  }
}
function mfHrDisconnect() {
  mfHr.stopping = true;
  clearTimeout(mfHr.retry);
  try { if (mfHr.device && mfHr.device.gatt.connected) mfHr.device.gatt.disconnect(); } catch {}
  mfHr.status = "off";
  mfHr.bpm = null;
  mfHr.message = "";
  mfHrReleaseWake();
  mfHrEmit();
}
function mfHrMarkRecovery() {
  if (!mfHr.bpm) return;
  mfHr.recovery = { t0: Date.now(), bpm0: mfHr.bpm };
  mfHrEmit();
}
function mfHrTakeSummary() {
  const total = Object.keys(mfHr.zoneMs).reduce((a, k) => a + mfHr.zoneMs[k], 0);
  if (mfHr.samples < 5 || total < 5000) return null;
  const zoneSec = {};
  Object.keys(mfHr.zoneMs).forEach(k => { zoneSec[k] = Math.round(mfHr.zoneMs[k] / 1000); });
  const z2 = zoneSec[2] || 0;
  const sec = Math.round(total / 1000);
  const summary = {
    count: mfHr.samples,
    avg: Math.round(mfHr.sumBpm / mfHr.samples),
    peak: mfHr.peak,
    zoneSec,
    z2Min: Math.round(z2 / 60),
    mostlyZ2: z2 * 1000 >= total / 2,
    minutes: Math.max(1, Math.round(sec / 60)),
    startedAt: mfHr.startedAt,
    endedAt: Date.now()
  };
  mfHr.zoneMs = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  mfHr.sumBpm = 0;
  mfHr.samples = 0;
  mfHr.peak = 0;
  mfHr.startedAt = mfHr.status === "live" ? Date.now() : 0;
  return summary;
}
function mfHrDebug(patch) {
  Object.assign(mfHr, patch || {});
  if (patch && patch.bpm) mfHrApplySample(patch.bpm, mfHr.zones || mfHrZones(null));
  mfHrEmit();
}
window.mfParseHeartRate = mfParseHeartRate;
window.mfHrConnect = mfHrConnect;
window.mfHrDisconnect = mfHrDisconnect;
window.mfHrTakeSummary = mfHrTakeSummary;
window.mfHrMarkRecovery = mfHrMarkRecovery;
window.mfHrApplySample = mfHrApplySample;
window.mfHrIsReady = mfHrIsReady;
window.mfHrBeginBoost = mfHrBeginBoost;
window.mfHrEndBoost = mfHrEndBoost;
window.mfHrArm = mfHrArm;
window.mfHrDisarm = mfHrDisarm;
window.mfHrFinishRest = mfHrFinishRest;
window.mfHiitSummary = mfHiitSummary;
window.mfHrDebug = mfHrDebug;
window.mfHr = mfHr;
window.mfApplyLiveHr = mfApplyLiveHr;
window.mfCollapseOverlappingCardio = mfCollapseOverlappingCardio;
window.mfWhichZone = mfWhichZone;
function MfHrGraph({ trace, spans }) {
  const now = Date.now();
  const win = 4 * 60 * 1000;
  const t0 = now - win;
  const pts = (trace || []).filter(p => p.t >= t0);
  if (pts.length < 2) return React.createElement("div", {
    "data-testid": "hr-graph-empty",
    style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)", marginTop: 8 }
  }, "The line fills in as your heart rate comes in.");
  const lo = Math.min(...pts.map(p => p.bpm)) - 4;
  const hi = Math.max(...pts.map(p => p.bpm)) + 4;
  const span = Math.max(8, hi - lo);
  const W = 320, H = 96;
  const x = t => Math.max(0, Math.min(W, (t - t0) / win * W));
  const y = b => 8 + (1 - (b - lo) / span) * (H - 16);
  const line = pts.map(p => x(p.t).toFixed(1) + "," + y(p.bpm).toFixed(1)).join(" ");
  return React.createElement("svg", {
    "data-testid": "hr-graph",
    viewBox: `0 0 ${W} ${H}`,
    width: "100%",
    height: "96",
    role: "img",
    style: { marginTop: 8, background: "#12151b", borderRadius: 6 }
  }, (spans || []).map((s, i) => {
    const a = x(s.t0), b = x(s.t1 || now);
    if (b < 0 || a > W) return null;
    return React.createElement("rect", { key: i, x: Math.max(0, a), y: 0, width: Math.max(2, Math.min(W, b) - Math.max(0, a)), height: H, fill: "rgba(245,158,11,0.28)" });
  }), React.createElement("polyline", { fill: "none", stroke: "var(--green)", strokeWidth: "2.5", points: line }));
}
function LiveHrCard({ profile, mode, compact, graphOnly }) {
  const [s, setS] = useState(() => mfHr.snapshot());
  const [, setNow] = useState(0);
  useEffect(() => mfHr.subscribe(setS), []);
  useEffect(() => { mfHr.zones = mfHrZones(profile); mfHrRefreshDevices(); }, [profile && profile.id]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const zones = mfHrZones(profile);
  const zone = s.bpm ? mfWhichZone(s.bpm, zones) : 0;
  const color = MF_ZONE_COLOR[zone] || "var(--muted)";
  const z2 = s.z2Ms || 0;
  const z2Label = `${String(Math.floor(z2 / 60000)).padStart(2, "0")}:${String(Math.floor(z2 / 1000) % 60).padStart(2, "0")}`;
  const rec = s.recovery;
  const recAge = rec ? Math.min(60, Math.round((Date.now() - rec.t0) / 1000)) : 0;
  const recShow = rec && Date.now() - rec.t0 < 65000 && s.bpm;
  if (graphOnly) return React.createElement("div", { className: "card", "data-testid": "hr-graph-card", style: { marginBottom: 8 } }, React.createElement(MfHrGraph, { trace: s.trace, spans: s.spans }));
  if (!s.supported && !compact) {
    return React.createElement("div", {
      className: "card mf-hr-card",
      "data-testid": "hr-unsupported"
    }, React.createElement("div", {
      style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--label)", lineHeight: 1.5 }
    }, "Live heart rate needs Chrome on this phone."));
  }
  return React.createElement("div", {
    className: "card mf-hr-card",
    "data-testid": "hr-card",
    style: { borderColor: s.status === "live" ? color : "var(--border)" }
  }, React.createElement("div", {
    style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: "var(--muted)" }
  }, s.status === "live" ? "Live heart rate" : "Heart rate"), s.status === "live" ? React.createElement("button", {
    type: "button",
    className: "btn btn-ghost",
    style: { minHeight: 48 },
    onClick: () => mfHrDisconnect()
  }, "Disconnect") : React.createElement("button", {
    type: "button",
    className: "btn btn-teal",
    "data-testid": "hr-connect",
    style: { minHeight: 48 },
    onClick: () => mfHrConnect(profile)
  }, s.remembered && s.remembered.name ? "Connect " + s.remembered.name : "Connect heart rate")), (s.status === "live" || compact) && React.createElement("div", {
    "data-testid": "hr-bpm",
    style: { fontFamily: "var(--font-head)", fontSize: compact ? 80 : 84, fontWeight: 900, lineHeight: 0.9, color, marginTop: 4, textAlign: compact ? "center" : "left" }
  }, s.bpm || "—"), s.status === "live" && React.createElement("div", {
    "data-testid": "hr-zone",
    style: { fontFamily: "var(--font-head)", fontSize: compact ? 18 : 22, fontWeight: 700, color, letterSpacing: 1, textAlign: compact ? "center" : "left" }
  }, MF_ZONE_NAME[zone] || "", !compact && s.name ? React.createElement("span", {
    "data-testid": "hr-device",
    style: { display: "block", fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 400, color: "var(--muted)", letterSpacing: 0, marginTop: 4 }
  }, s.name) : null), !compact && (s.status === "live" || z2 > 0) && React.createElement("div", {
    "data-testid": "hr-z2",
    style: { fontFamily: "var(--font-mono)", fontSize: 14, color: "var(--label)", marginTop: 6 }
  }, "Time in Zone 2  ", z2Label), !compact && mode === "hiit" && React.createElement(MfHrGraph, {
    trace: s.trace,
    spans: s.spans
  }), recShow && mode !== "hiit" && React.createElement("div", {
    "data-testid": "hr-recovery",
    style: { fontFamily: "var(--font-mono)", fontSize: 14, color: "var(--teal)", marginTop: 6 }
  }, "Recovery: ", rec.bpm0, " → ", s.bpm, ", down ", Math.max(0, rec.bpm0 - s.bpm), " in ", recAge, "s"), s.message && React.createElement("div", {
    "data-testid": "hr-status",
    style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--yellow)", marginTop: 8, lineHeight: 1.45 }
  }, s.message), !compact && s.status !== "live" && React.createElement("div", {
    "data-testid": "hr-help",
    style: { fontFamily: "var(--font-body)", fontSize: 14, color: "var(--label)", lineHeight: 1.5, marginTop: 8 }
  }, MF_HR_HELP));
}

const NEW_STR_EX_V2 = ["Zercher Squat", "Zercher Split Squat", "Neutral-Grip DB Bench", "Straight-Arm Pulldown", "Rope Pushdown", "Step-Up (Slow Step-Down)"];
function mfDraftDate(draft) {
  const t = todayStr();
  if (!draft || !draft.date || !draft._savedAt) return t;
  const d = new Date(draft._savedAt);
  const saved = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return saved === t ? draft.date : t;
}
function mfUseFreshDate(date, setDate) {
  const seen = React.useRef(todayStr());
  React.useEffect(() => {
    const check = () => {
      const t = todayStr();
      if (t !== seen.current) {
        if (date === seen.current) setDate(t);
        seen.current = t;
      }
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    const iv = setInterval(check, 60000);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      clearInterval(iv);
    };
  }, [date]);
}
