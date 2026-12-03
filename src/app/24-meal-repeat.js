function MealRepeat({
  foodLog,
  viewDate,
  onCopy
}) {
  const yest = mfDayShift(viewDate, -1);
  const [day, setDay] = useState(yest);
  const rows = (foodLog || []).filter(e => e && e.date === day && e.date !== viewDate);
  const blocks = ["morning", "midday", "afternoon", "evening", "untimed"].map(b => ({
    b,
    n: rows.filter(e => mfMealBlock(e.time) === b).length
  })).filter(x => x.n);
  return React.createElement("div", {
    "data-testid": "meal-repeat",
    style: {
      margin: "8px 0 10px"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      marginBottom: 8
    }
  }, React.createElement("label", {
    style: {
      margin: 0
    }
  }, "Repeat a meal from"), React.createElement("input", {
    "data-testid": "repeat-date",
    type: "date",
    value: day,
    onChange: e => setDay(e.target.value || yest),
    style: {
      width: "auto",
      minHeight: 48
    }
  })), rows.length > 0 && React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    type: "button",
    className: "btn btn-secondary",
    "data-testid": "same-as-day",
    style: {
      minHeight: 48
    },
    onClick: () => onCopy(rows.map(e => ({
      ...e,
      id: Date.now() + Math.random(),
      date: viewDate
    })))
  }, day === yest ? "Same as yesterday" : "Same as that day", " (", rows.length, ")"), blocks.map(x => React.createElement("button", {
    key: x.b,
    type: "button",
    className: "btn btn-secondary",
    "data-testid": "repeat-" + x.b,
    style: {
      minHeight: 48
    },
    onClick: () => onCopy(rows.filter(e => mfMealBlock(e.time) === x.b).map(e => ({
      ...e,
      id: Date.now() + Math.random(),
      date: viewDate
    })))
  }, MF_BLOCK_LABEL[x.b], " · ", x.n))));
}
function NutritionTab({
  profile,
  profileId
}) {
  const today = todayStr();
  const glp1 = profile?.glp1 === "yes" || profile?.glp1 === "maintaining";
  const sKey = profileId ? pk(profileId, "nutri_settings") : "mf_nutri_settings";
  const lKey = profileId ? pk(profileId, "nutri_log") : "mf_nutri_log";
  const cKey = profileId ? pk(profileId, "nutri_custom") : "mf_nutri_custom";
  const tKey = profileId ? pk(profileId, "nutri_transition") : "mf_nutri_transition";
  const [settings, setSettings] = useState(() => loadLS(sKey, {
    goalWeight: "",
    proteinMultiplier: glp1 ? 1.1 : 0.9,
    goalMode: "recomp",
    setupComplete: false
  }));
  const [foodLog, setFoodLog] = useState(() => loadLS(lKey, []));
  const [customFoods, setCustomFoods] = useState(() => {
    const raw = loadLS(cKey, []);
    const seen = new Set();
    return raw.filter(f => {
      const k = f.name.toLowerCase().trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  });
  const [transition, setTransition] = useState(() => loadLS(tKey, null));
  const [viewDate, setViewDate] = useState(today);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const [showQuick, setShowQuick] = useState(() => {
    try {
      const v = mfStore.getItem("mf_quicklog_open");
      return v === null ? true : v === "1";
    } catch {
      return true;
    }
  });
  const toggleQuick = () => setShowQuick(v => {
    const n = !v;
    try {
      mfStore.setItem("mf_quicklog_open", n ? "1" : "0");
    } catch {}
    return n;
  });
  const [showCustMgr, setShowCustMgr] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [showMoreDays, setShowMoreDays] = useState(false);
  const [foodSearch, setFoodSearch] = useState("");
  const [usdaRes, setUsdaRes] = useState(null);
  const [usdaLoading, setUsdaLoading] = useState(false);
  const [usdaErr, setUsdaErr] = useState("");
  const [usdaKeyDraft, setUsdaKeyDraft] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanCode, setScanCode] = useState("");
  const [scanMsg, setScanMsg] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [scanLive, setScanLive] = useState(false);
  const scanVideoRef = useRef(null);
  const scanStreamRef = useRef(null);
  const scanTimerRef = useRef(null);
  const [selFood, setSelFood] = useState(null);
  const [serving, setServing] = useState("1");
  const [serveMode, setServeMode] = useState("unit");
  const [macroDraft, setMacroDraft] = useState(null);
  const [macroDirty, setMacroDirty] = useState(false);
  const [pendingFood, setPendingFood] = useState(null);
  const [foodToast, setFoodToast] = useState(false);
  const foodUndo = useRef(null);
  const foodToastTimer = useRef(null);
  const foodLogRef = useRef(foodLog);
  foodLogRef.current = foodLog;
  const chooseFood = (food, mode, qty) => {
    const applied = mfApplySavedLabel(profileId, food);
    setSelFood(applied);
    setServeMode(mode);
    setServing(qty);
    setMacroDraft(mfMacroDraft(applied, mode));
    setMacroDirty(false);
  };
  const selectFood = food => {
    const lookup = food && (food.source === "usda" || food.source === "openfoodfacts");
    const applied = mfApplySavedLabel(profileId, food);
    if (lookup && Number(applied.servingGrams) > 0) chooseFood(food, "serving", "1");
    else if (lookup) chooseFood(food, "grams", "100");
    else chooseFood(food, "unit", "1");
  };
  const patchDraft = next => {
    setMacroDraft(next);
    setMacroDirty(true);
  };
  const [entryTime, setEntryTime] = useState(currentTimeStr());
  const [addMode, setAddMode] = useState("search");
  const [ce, setCe] = useState({
    name: "",
    protein: "",
    fat: "",
    carbs: "",
    fiber: "",
    cal: ""
  });
  const [ceTime, setCeTime] = useState(currentTimeStr());
  const [aiQuery, setAiQuery] = useState("");
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const mealsKey = profileId ? pk(profileId, "quick_meals") : "mf_quick_meals";
  const [savedMeals, setSavedMeals] = useState(() => loadLS(mealsKey, []));
  const [showSavedMeals, setShowSavedMeals] = useState(false);
  const [savingMealName, setSavingMealName] = useState("");
  const [showSaveMealUI, setShowSaveMealUI] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [copyYestDone, setCopyYestDone] = useState(false);
  const [showMeals, setShowMeals] = useState(false);
  const [saveMealName, setSaveMealName] = useState("");
  const [showSaveMeal, setShowSaveMeal] = useState(false);
  useEffect(() => {
    saveLS(mealsKey, savedMeals);
  }, [savedMeals]);
  const copyYesterday = () => {
    const yest = new Date(today + "T12:00:00");
    yest.setDate(yest.getDate() - 1);
    const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;
    const yestEntries = foodLog.filter(e => e.date === yestStr);
    if (!yestEntries.length) return;
    const now = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit"
    });
    setFoodLog(prev => [...prev, ...yestEntries.map(e => ({
      ...e,
      id: Date.now() + Math.random(),
      date: today,
      time: now
    }))]);
    setCopyYestDone(true);
    setTimeout(() => setCopyYestDone(false), 2000);
  };
  const saveMealFromSelection = () => {
    if (!savingMealName.trim() || !selectedIds.size) return;
    const items = todayE.filter(e => selectedIds.has(e.id));
    const meal = {
      id: Date.now(),
      name: savingMealName.trim(),
      items: items.map(e => ({
        ...e
      })),
      totalProtein: Math.round(items.reduce((s, e) => s + e.protein, 0)),
      totalCal: Math.round(items.reduce((s, e) => s + e.calories, 0))
    };
    setSavedMeals(prev => [meal, ...prev]);
    setSavingMealName("");
    setShowSaveMealUI(false);
    setSelectMode(false);
    setSelectedIds(new Set());
  };
  const toggleSelect = id => setSelectedIds(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
    setShowSaveMealUI(false);
    setSavingMealName("");
  };
  const deleteSavedMeal = id => setSavedMeals(prev => prev.filter(m => m.id !== id));
  const loadSavedMeal = meal => {
    const now = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit"
    });
    setFoodLog(prev => [...prev, ...meal.items.map(e => ({
      ...e,
      id: Date.now() + Math.random(),
      date: viewDate,
      time: now
    }))]);
  };
  useEffect(() => {
    saveLS(sKey, settings);
  }, [settings]);
  useEffect(() => {
    saveLS(lKey, foodLog);
  }, [foodLog]);
  useEffect(() => {
    saveLS(cKey, customFoods);
  }, [customFoods]);
  useEffect(() => {
    saveLS(tKey, transition);
  }, [transition]);
  useEffect(() => {
    if (showAdd) {
      setEntryTime(currentTimeStr());
      setCeTime(currentTimeStr());
    }
  }, [showAdd]);
  const prevGlp1 = useRef(glp1);
  useEffect(() => {
    if (prevGlp1.current !== glp1 && settings.setupComplete) setTransition({
      from: prevGlp1.current ? "glp1" : "standard",
      to: glp1 ? "glp1" : "standard",
      date: today,
      acknowledged: false
    });
    prevGlp1.current = glp1;
  }, [glp1]);
  const popts = glp1 ? PROTEIN_OPTIONS_GLP1 : PROTEIN_OPTIONS_STANDARD;
  const targets = settings.goalWeight ? calcTargets(parseFloat(settings.goalWeight), settings.proteinMultiplier, settings.goalMode, glp1, settings) : null;
  const todayE = foodLog.filter(e => e.date === viewDate);
  const totals = todayE.reduce((a, e) => ({
    protein: a.protein + (e.protein || 0),
    fat: a.fat + (e.fat || 0),
    netCarbs: a.netCarbs + (e.netCarbs || 0),
    calories: a.calories + (e.calories || 0)
  }), {
    protein: 0,
    fat: 0,
    netCarbs: 0,
    calories: 0
  });
  const allF = [...COMMON_FOODS, ...customFoods];
  const filtF = foodSearch ? allF.filter(f => f.name.toLowerCase().includes(foodSearch.toLowerCase())) : allF;
  // ---- USDA FoodData Central search. Values from USDA are per 100 g. Nutrients are read by nutrient id: 1003 protein, 1004 fat, 1005 carbs, 1079 fiber, 1008 energy (kcal), 1062 energy (kJ).
  const usdaKey = () => { try { return localStorage.getItem("mitoforge_usda_key") || "DEMO_KEY"; } catch (e) { return "DEMO_KEY"; } };
  const usdaHasOwnKey = () => { try { return !!localStorage.getItem("mitoforge_usda_key"); } catch (e) { return false; } };
  const usdaParse = (f, brandedFlag) => {
    const n = {};
    (f.foodNutrients || []).forEach(x => { if (x && x.nutrientId != null && typeof x.value === "number") n[x.nutrientId] = x.value; });
    let cal = n[1008];
    if (cal == null && n[1062] != null) cal = n[1062] / 4.184;
    if (cal == null) return null;
    const r = v => Math.round((v || 0) * 100) / 100;
    const brand = f.brandName || f.brandOwner || "";
    return {
      name: `${f.description}${brand ? " — " + brand : ""} (USDA, per 100 g)`,
      protein: r(n[1003]), fat: r(n[1004]), carbs: r(n[1005]), fiber: r(n[1079]), cal: Math.round(cal),
      unit: "100 g", source: "usda", fdcId: f.fdcId, branded: !!brandedFlag,
      servingGrams: mfParseServingGrams(f.householdServingFullText, f.servingSize, f.servingSizeUnit),
      servingText: brandedFlag && f.householdServingFullText ? `${f.householdServingFullText}${f.servingSize ? " = " + Math.round(f.servingSize * 10) / 10 + " " + String(f.servingSizeUnit || "g").toLowerCase().replace("grm", "g") : ""}` : (f.servingSize ? `${Math.round(f.servingSize * 10) / 10} ${String(f.servingSizeUnit || "g").toLowerCase().replace("grm", "g")}` : "")
    };
  };
  const searchUsda = async () => {
    const q = foodSearch.trim();
    if (q.length < 2) return;
    setUsdaLoading(true); setUsdaErr(""); setUsdaRes(null);
    const get = async types => {
      const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&dataType=${encodeURIComponent(types)}&pageSize=8&api_key=${encodeURIComponent(usdaKey())}`;
      const res = await fetch(url);
      if (!res.ok) { const e = new Error("http " + res.status); e.status = res.status; throw e; }
      const data = await res.json();
      return (data.foods || []).map(f => usdaParse(f, types === "Branded")).filter(Boolean);
    };
    try {
      const [whole, packaged] = await Promise.all([get("Foundation,SR Legacy"), get("Branded")]);
      setUsdaRes({ whole, packaged });
    } catch (e) {
      setUsdaErr(e && e.status === 429 ? "USDA says too many searches. The shared test key allows 30 per hour and 50 per day. Add your own free key below." : e && e.status ? `USDA search failed (${e.status}).` : "Could not reach USDA from the app (offline or blocked).");
    }
    setUsdaLoading(false);
  };
  // ---- Barcode lookup: USDA Branded first (matched on gtinUpc), then Open Food Facts. Both give values per 100 g.
  const bcStop = () => {
    if (scanTimerRef.current) { clearInterval(scanTimerRef.current); scanTimerRef.current = null; }
    if (scanStreamRef.current) { try { scanStreamRef.current.getTracks().forEach(t => t.stop()); } catch (e) {} scanStreamRef.current = null; }
    setScanLive(false);
  };
  const bcLookup = async raw => {
    const code = String(raw || "").replace(/\D/g, "");
    if (code.length < 8) { setScanMsg("Enter the full barcode number (8 to 14 digits)."); return; }
    setScanBusy(true); setScanMsg(""); setSelFood(null);
    const norm = c => String(c || "").replace(/^0+/, "");
    const r = v => Math.round((v || 0) * 100) / 100;
    try {
      // 1) USDA Branded
      try {
        const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(code)}&dataType=Branded&pageSize=25&api_key=${encodeURIComponent(usdaKey())}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const hit = (data.foods || []).find(f => norm(f.gtinUpc) === norm(code));
          const food = hit && usdaParse(hit, true);
          if (food) { food.barcode = code; selectFood(food); setScanMsg("Found in USDA: " + food.name.replace(" (USDA, per 100 g)", "")); setScanBusy(false); return; }
        }
      } catch (e) {}
      // 2) Open Food Facts
      try {
        const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_size,serving_quantity`);
        if (res.ok) {
          const data = await res.json();
          const pr = data && data.status === 1 ? data.product : null;
          const nu = pr && pr.nutriments ? pr.nutriments : null;
          if (nu) {
            let cal = nu["energy-kcal_100g"];
            if (cal == null && nu["energy_100g"] != null) cal = nu["energy_100g"] / 4.184;
            if (cal != null && !isNaN(Number(cal))) {
              const brand = pr.brands ? String(pr.brands).split(",")[0].trim() : "";
              const food = {
                name: `${pr.product_name || "Product " + code}${brand ? " — " + brand : ""} (Open Food Facts, per 100 g)`,
                protein: r(Number(nu["proteins_100g"])), fat: r(Number(nu["fat_100g"])), carbs: r(Number(nu["carbohydrates_100g"])), fiber: r(Number(nu["fiber_100g"])), cal: Math.round(Number(cal)),
                sugarAlc: r(Number(nu["polyols_100g"] || nu["sugars-alcohol_100g"] || 0)),
                unit: "100 g", source: "openfoodfacts", fdcId: "off-" + code, branded: true, barcode: code,
                servingGrams: mfParseServingGrams(pr.serving_size, pr.serving_quantity, "g"),
                servingText: pr.serving_size ? String(pr.serving_size) : ""
              };
              selectFood(food); setScanMsg("Found in Open Food Facts: " + (pr.product_name || code)); setScanBusy(false); return;
            }
          }
        }
      } catch (e) {}
      setScanMsg("Barcode " + code + " was not found in USDA or Open Food Facts. Use Custom Entry and type it from the label.");
    } finally { setScanBusy(false); }
  };
  const bcStart = async () => {
    setScanOpen(true); setScanMsg("");
    if (!("BarcodeDetector" in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScanMsg("Camera scanning is not supported in this browser. Type the barcode number below.");
      return;
    }
    try {
      const det = new window.BarcodeDetector({ formats: ["ean_13", "upc_a", "ean_8", "upc_e"] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      scanStreamRef.current = stream; setScanLive(true);
      const v = scanVideoRef.current;
      if (v) { v.srcObject = stream; try { await v.play(); } catch (e) {} }
      scanTimerRef.current = setInterval(async () => {
        const vv = scanVideoRef.current;
        if (!vv || vv.readyState < 2) return;
        try {
          const codes = await det.detect(vv);
          if (codes && codes.length) { const c = codes[0].rawValue; bcStop(); setScanCode(c); bcLookup(c); }
        } catch (e) {}
      }, 400);
    } catch (e) {
      setScanMsg("Camera could not start (permission denied or no camera). Type the barcode number below.");
    }
  };
  const bcClose = () => { bcStop(); setScanOpen(false); };
  const addFood = () => {
    if (!selFood) return;
    const qty = parseFloat(serving) || (serveMode === "grams" ? 100 : 1);
    const native = macroDraft ? mfNativeFromDraft(selFood, macroDraft) : mfMacrosOf(selFood);
    const food = { ...selFood, ...native, cal: native.cal };
    const factor = mfFoodFactor(food, qty, serveMode);
    const shown = macroDraft ? mfShownFromDraft(macroDraft, qty) : null;
    const nc = shown ? shown.net : mfNetCarbs((food.carbs || 0) * factor, (food.fiber || 0) * factor, (food.sugarAlc || 0) * factor);
    const lookup = food.source === "usda" || food.source === "openfoodfacts";
    if (macroDirty) mfSaveFoodLabel(profileId, food);
    setFoodLog(p => [...p, {
      id: Date.now(),
      date: viewDate,
      time: entryTime,
      name: food.name,
      barcode: food.barcode || "",
      servingGrams: food.servingGrams || null,
      serving: Math.round(factor * 1000) / 1000,
      serveQty: qty,
      serveMode,
      ...(food.unit || lookup ? {
        unit: serveMode === "grams" ? "g" : serveMode === "serving" ? food.servingText || (food.servingGrams ? `${food.servingGrams} g serving` : "serving") : food.unit,
        source: food.source
      } : {}),
      protein: shown ? shown.protein : Math.round(food.protein * factor * 10) / 10,
      fat: shown ? shown.fat : Math.round(food.fat * factor * 10) / 10,
      carbs: shown ? shown.carbs : Math.round((food.carbs || 0) * factor * 10) / 10,
      fiber: shown ? shown.fiber : Math.round((food.fiber || 0) * factor * 10) / 10,
      sugarAlc: shown ? shown.sugarAlc : Math.round((food.sugarAlc || 0) * factor * 10) / 10,
      netCarbs: nc,
      calories: shown ? shown.cal : Math.round(food.cal * factor)
    }]);
    setCustomFoods(prev => {
      const key = selFood.name.toLowerCase().trim();
      if (prev.some(x => x.name.toLowerCase().trim() === key)) return prev;
      return [...prev, {
        name: selFood.name,
        protein: selFood.protein,
        fat: selFood.fat,
        carbs: selFood.carbs || 0,
        fiber: selFood.fiber || 0,
        cal: selFood.cal
      }];
    });
    setSelFood(null);
    setMacroDraft(null);
    setMacroDirty(false);
    setServing("1");
    setServeMode("unit");
    setFoodSearch("");
    setShowAdd(false);
  };
  const searchAIFood = async query => {
    if (!query.trim() || query.trim().length < 2) return;
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      const res = await mfAI({
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 200,
          system: `You are a nutrition database. Return ONLY valid JSON, no other text, no markdown:
{"name":"food name as user described it","protein":number,"fat":number,"carbs":number,"fiber":number,"calories":number,"serving":"serving size you used","note":"brief note if estimate"}
All values are per the serving size you specify. Be accurate — use standard nutrition data.`,
          messages: [{
            role: "user",
            content: `Nutrition data for: ${query}`
          }]
        })
      });
      const data = await res.json();
      const raw = data.content?.map(c => c.text || "").join("") || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      const netCarbs = Math.max(0, Math.round(((parsed.carbs || 0) - (parsed.fiber || 0)) * 10) / 10);
      setAiResult({
        ...parsed,
        netCarbs,
        source: "ai"
      });
    } catch (e) {
      setAiError("Lookup failed. Try My Foods or Custom Entry.");
    }
    setAiLoading(false);
  };
  const addAiFood = () => {
    if (!aiResult) return;
    const s = parseFloat(serving) || 1;
    setFoodLog(p => [...p, {
      id: Date.now(),
      date: viewDate,
      time: entryTime,
      name: aiResult.name,
      serving: s,
      unit: aiResult.serving || "serving",
      protein: Math.round(aiResult.protein * s * 10) / 10,
      fat: Math.round(aiResult.fat * s * 10) / 10,
      carbs: Math.round((aiResult.carbs || 0) * s * 10) / 10,
      fiber: Math.round((aiResult.fiber || 0) * s * 10) / 10,
      netCarbs: Math.round(aiResult.netCarbs * s * 10) / 10,
      calories: Math.round(aiResult.calories * s),
      source: "ai"
    }]);
    setCustomFoods(prev => {
      const key = aiResult.name.toLowerCase().trim();
      if (prev.some(x => x.name.toLowerCase().trim() === key)) return prev;
      return [...prev, {
        name: aiResult.name,
        protein: aiResult.protein,
        fat: aiResult.fat,
        carbs: aiResult.carbs || 0,
        fiber: aiResult.fiber || 0,
        cal: aiResult.calories
      }];
    });
    setAiResult(null);
    setAiQuery("");
    setServing("1");
    setShowAdd(false);
  };
  const addCustom = () => {
    if (!ce.name || !ce.protein && !ce.fat && !ce.carbs) return;
    const p = parseFloat(ce.protein) || 0,
      f = parseFloat(ce.fat) || 0,
      c = parseFloat(ce.carbs) || 0,
      fi = parseFloat(ce.fiber) || 0;
    const nc = Math.max(0, c - fi),
      cal = parseFloat(ce.cal) || Math.round(p * 4 + f * 9 + c * 4);
    setFoodLog(prev => [...prev, {
      id: Date.now(),
      date: viewDate,
      time: ceTime,
      name: ce.name,
      serving: 1,
      protein: p,
      fat: f,
      carbs: c,
      fiber: fi,
      netCarbs: nc,
      calories: Math.round(cal)
    }]);
    setCustomFoods(prev => {
      const key = ce.name.toLowerCase().trim();
      if (prev.some(x => x.name.toLowerCase().trim() === key)) return prev;
      return [...prev, {
        name: ce.name,
        protein: p,
        fat: f,
        carbs: c,
        fiber: fi,
        cal: Math.round(cal)
      }];
    });
    setCe({
      name: "",
      protein: "",
      fat: "",
      carbs: "",
      fiber: "",
      cal: ""
    });
    setShowAdd(false);
  };
  const delEntry = id => setFoodLog(p => p.filter(e => e.id !== id));
  const deleteFoodEntry = entry => {
    const hit = mfRemoveOneLogEntry(foodLogRef.current, entry);
    if (!hit) return;
    setFoodLog(hit.next);
    foodUndo.current = { entry: hit.removed, index: hit.index };
    setFoodToast(true);
    if (foodToastTimer.current) clearTimeout(foodToastTimer.current);
    foodToastTimer.current = setTimeout(() => {
      setFoodToast(false);
      foodUndo.current = null;
    }, 8000);
  };
  const undoFoodDelete = () => {
    const saved = foodUndo.current;
    if (!saved) return;
    foodUndo.current = null;
    if (foodToastTimer.current) clearTimeout(foodToastTimer.current);
    setFoodToast(false);
    setFoodLog(prev => {
      if (saved.entry && saved.entry.id != null && saved.entry.id !== "" && prev.some(e => e && e.id === saved.entry.id)) return prev;
      const next = prev.slice();
      next.splice(Math.max(0, Math.min(saved.index, next.length)), 0, saved.entry);
      return next;
    });
  };
  const [editFoodId, setEditFoodId] = useState(null);
  const [editServing, setEditServing] = useState("1");
  const [editMac, setEditMac] = useState(null);
  const [editBase, setEditBase] = useState(null);
  const [editUnit, setEditUnit] = useState("");
  const [editRemember, setEditRemember] = useState(true);
  if (transition && !transition.acknowledged) {
    const toG = transition.to === "glp1";
    return React.createElement("div", {
      style: {
        padding: "20px 0"
      }
    }, React.createElement("div", {
      style: {
        background: "#12101f",
        border: "2px solid #7c3aed",
        borderRadius: 8,
        padding: 28,
        textAlign: "center"
      }
    }, React.createElement("div", {
      style: {
        fontSize: 36,
        marginBottom: 12
      }
    }, toG ? "💊" : "🎯"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-head)",
        fontSize: 26,
        fontWeight: 900,
        letterSpacing: 2,
        textTransform: "uppercase",
        color: "#c084fc",
        marginBottom: 12
      }
    }, toG ? "GLP-1 Journey Starting" : "A Major Milestone"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-body)",
        fontSize: 14,
        color: "var(--label)",
        lineHeight: 1.9,
        maxWidth: 480,
        margin: "0 auto 20px"
      }
    }, toG ? React.createElement(React.Fragment, null, "Targets adjusted to ", React.createElement("strong", {
      style: {
        color: "var(--text)"
      }
    }, "protect your muscle mass"), ".", React.createElement("br", null), React.createElement("br", null), "GLP-1 suppresses your hunger signal. ", React.createElement("strong", {
      style: {
        color: "#f87171"
      }
    }, "Your muscles depend on hitting these numbers even when you don't feel like eating.")) : React.createElement(React.Fragment, null, "Transitioning off GLP-1 — a significant achievement.", React.createElement("br", null), React.createElement("br", null), React.createElement("strong", {
      style: {
        color: "var(--text)"
      }
    }, "Let your trained habits lead, not your returning appetite."), " The lifestyle you've built makes this permanent.")), targets && React.createElement("div", {
      style: {
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "14px 20px",
        marginBottom: 20,
        maxWidth: 360,
        margin: "0 auto 20px",
        textAlign: "left"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 10
      }
    }, "Updated Targets"), [[toG ? "Protein floor" : "Protein target", targets.protein + "g", "#ec4899"], [toG ? "Fat minimum" : "Fat target", targets.fat + "g", "var(--yellow)"], ["Net carbs ceiling", targets.netCarbs + "g", "var(--teal)"]].map(([l, v, c]) => React.createElement("div", {
      key: l,
      style: {
        display: "flex",
        justifyContent: "space-between",
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        marginBottom: 6
      }
    }, React.createElement("span", {
      style: {
        color: "var(--muted)"
      }
    }, l), React.createElement("span", {
      style: {
        color: c,
        fontWeight: 600
      }
    }, v)))), React.createElement("button", {
      className: "btn",
      style: {
        background: "#7c3aed",
        color: "#fff",
        justifyContent: "center"
      },
      onClick: () => setTransition(t => ({
        ...t,
        acknowledged: true
      }))
    }, React.createElement(IconCheck, null), " I understand — let's go")));
  }
  if (!settings.setupComplete) {
    return React.createElement("div", {
      style: {
        padding: "20px 0"
      }
    }, React.createElement("div", {
      className: "section-head",
      style: {
        color: "#ec4899",
        borderLeftColor: "#ec4899"
      }
    }, "Nutrition Setup"), glp1 && React.createElement("div", {
      style: {
        background: "#1a0a0a",
        border: "1px solid #4a1a1a",
        borderRadius: 6,
        padding: "12px 16px",
        marginBottom: 16,
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        color: "#f87171",
        lineHeight: 1.7
      }
    }, React.createElement("strong", null, "GLP-1 user detected."), " Hunger signal suppressed. These targets protect your muscle. Hit them regardless of how hungry you feel."), React.createElement("div", {
      className: "card"
    }, React.createElement("div", {
      className: "card-head"
    }, React.createElement(IconNutrition, null), " Your Goal Weight"), React.createElement("div", {
      style: {
        marginBottom: 16
      }
    }, React.createElement("label", null, "Goal / Ideal Body Weight (lbs)"), React.createElement("input", {
      type: "number",
      min: "80",
      max: "400",
      placeholder: "e.g. 180",
      value: settings.goalWeight,
      onChange: e => setSettings(s => ({
        ...s,
        goalWeight: e.target.value
      }))
    }), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        marginTop: 6,
        lineHeight: 1.6
      }
    }, "Your number — not a BMI calculation. Set based on goal physique including muscle mass.")), React.createElement("div", {
      style: {
        marginBottom: 16
      }
    }, React.createElement("label", {
      style: {
        marginBottom: 8
      }
    }, "Protein Intensity"), React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 8
      }
    }, popts.map(opt => React.createElement("button", {
      key: opt.value,
      onClick: () => setSettings(s => ({
        ...s,
        proteinMultiplier: opt.value
      })),
      style: {
        padding: "10px 14px",
        border: `1px solid ${settings.proteinMultiplier === opt.value ? "#ec4899" : "var(--border)"}`,
        borderRadius: 4,
        background: settings.proteinMultiplier === opt.value ? "#1e1018" : "var(--surface)",
        color: settings.proteinMultiplier === opt.value ? "#ec4899" : "var(--muted)",
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        cursor: "pointer",
        textAlign: "left",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }
    }, React.createElement("span", {
      style: {
        fontWeight: 600
      }
    }, opt.label), React.createElement("span", {
      style: {
        fontSize: 11,
        opacity: .8
      }
    }, opt.desc))))), React.createElement("div", {
      style: {
        marginBottom: 16
      }
    }, React.createElement("label", {
      style: {
        marginBottom: 8
      }
    }, "Goal Mode"), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, GOAL_MODES.map(m => React.createElement("button", {
      key: m.key,
      onClick: () => setSettings(s => ({
        ...s,
        goalMode: m.key
      })),
      className: "goal-btn",
      style: {
        borderColor: settings.goalMode === m.key ? "#ec4899" : "var(--border)",
        background: settings.goalMode === m.key ? "#1e1018" : "var(--surface)",
        color: settings.goalMode === m.key ? "#ec4899" : "var(--muted)"
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 600,
        fontSize: 12,
        marginBottom: 2
      }
    }, m.label), React.createElement("div", {
      style: {
        fontSize: 10,
        opacity: .7
      }
    }, glp1 ? m.carbsGlp1 : m.carbsStd, "g net carbs"))))), settings.goalWeight && (() => {
      const t = calcTargets(parseFloat(settings.goalWeight), settings.proteinMultiplier, settings.goalMode, glp1, settings);
      return React.createElement("div", {
        style: {
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          padding: "14px 18px",
          marginBottom: 16
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 10
        }
      }, "Your Targets"), React.createElement("div", {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 12
        }
      }, [[glp1 ? "Protein Floor" : "Protein", t.protein, "g", "#ec4899"], [glp1 ? "Fat Min" : "Fat", t.fat, "g", "var(--yellow)"], ["Net Carbs", t.netCarbs, "g", "var(--teal)"], ["Calories*", t.calories, "kcal", "var(--muted)"]].map(([l, v, u, c]) => React.createElement("div", {
        key: l,
        style: {
          textAlign: "center"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          textTransform: "uppercase",
          letterSpacing: .5,
          marginBottom: 4
        }
      }, l), React.createElement("div", {
        style: {
          fontFamily: "var(--font-head)",
          fontSize: 20,
          fontWeight: 900,
          color: c,
          lineHeight: 1
        }
      }, v, React.createElement("span", {
        style: {
          fontSize: 10
        }
      }, u))))), glp1 && React.createElement("div", {
        style: {
          marginTop: 10,
          padding: "8px 12px",
          background: "#1a0a0a",
          border: "1px solid #4a1a1a",
          borderRadius: 4,
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "#f87171",
          lineHeight: 1.6
        }
      }, "⚠ Protein and fat are floors — hit them every day regardless of hunger."), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          marginTop: 8
        }
      }, "*Calories are the result of your macros, not a target."));
    })(), React.createElement("button", {
      className: "btn",
      style: {
        background: "#ec4899",
        color: "#fff",
        width: "100%",
        justifyContent: "center"
      },
      onClick: () => {
        if (!settings.goalWeight) {
          alert("Please enter your goal weight.");
          return;
        }
        setSettings(s => ({
          ...s,
          setupComplete: true
        }));
      }
    }, React.createElement(IconCheck, null), " Set My Targets")));
  }
  const t = targets;
  return React.createElement("div", null, pendingFood && React.createElement(MfDeleteConfirm, {
    title: "Delete this food?",
    label: mfFoodDeleteLabel(pendingFood),
    onCancel: () => setPendingFood(null),
    onConfirm: () => {
      deleteFoodEntry(pendingFood);
      setPendingFood(null);
    }
  }), foodToast && React.createElement("div", {
    className: "toast",
    "data-testid": "food-toast",
    style: { left: 12, right: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }
  }, React.createElement("span", null, "Food deleted"), React.createElement("button", {
    type: "button",
    "data-testid": "food-undo",
    onClick: undoFoodDelete,
    style: { minHeight: 44, padding: "8px 14px", background: "#0d1a10", color: "#fff", border: "none", borderRadius: 4, fontFamily: "var(--font-head)", fontWeight: 700 }
  }, "Undo")), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      flexWrap: "wrap",
      gap: 10
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 0,
      color: "#ec4899",
      borderLeftColor: "#ec4899"
    }
  }, "Nutrition"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, React.createElement("input", {
    type: "date",
    value: viewDate,
    onChange: e => setViewDate(e.target.value),
    style: {
      padding: "6px 10px",
      fontSize: 12,
      width: "auto"
    }
  }), React.createElement("button", {
    className: "btn btn-sm btn-secondary",
    onClick: () => setShowSettings(s => !s)
  }, React.createElement(IconSettings, null), " ", showSettings ? "Hide" : "Settings"))), React.createElement(MfMacroMeter, {
    protein: totals.protein,
    proteinTarget: t ? t.protein : 0,
    netCarbs: totals.netCarbs,
    carbCap: t ? t.netCarbs : 0
  }), glp1 && React.createElement("div", {
    style: {
      background: "#1a0a0a",
      border: "1px solid #4a1a1a",
      borderRadius: 6,
      padding: "10px 16px",
      marginBottom: 16,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "#f87171",
      lineHeight: 1.7
    }
  }, React.createElement("strong", null, "GLP-1 Active"), " — Hunger suppressed. Track intentionally. Protein and fat are ", React.createElement("strong", null, "floors"), " — hit them regardless of appetite."), showSettings && React.createElement("div", {
    className: "card",
    style: {
      borderColor: "#3a1a2a",
      marginBottom: 16
    }
  }, React.createElement("div", {
    className: "card-head",
    style: {
      color: "#ec4899"
    }
  }, "Targets & Settings"), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", null, React.createElement("label", null, "Goal Weight (lbs)"), React.createElement("input", {
    type: "number",
    min: "80",
    max: "400",
    placeholder: "180",
    value: settings.goalWeight,
    onChange: e => setSettings(s => ({
      ...s,
      goalWeight: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Goal Mode"), React.createElement("select", {
    value: settings.goalMode,
    onChange: e => setSettings(s => ({
      ...s,
      goalMode: e.target.value
    }))
  }, GOAL_MODES.map(m => React.createElement("option", {
    key: m.key,
    value: m.key
  }, m.label))))), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 4
    }
  }, React.createElement("div", null, React.createElement("label", null, "Net carb ceiling (g/day)"), React.createElement("input", {
    type: "number",
    min: "0",
    max: "400",
    placeholder: String((GOAL_MODES.find(m => m.key === settings.goalMode) || GOAL_MODES[1])[glp1 ? "carbsGlp1" : "carbsStd"]),
    value: settings.netCarbCap || "",
    onChange: e => setSettings(s => ({
      ...s,
      netCarbCap: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Fat target (g/day)"), React.createElement("input", {
    type: "number",
    min: "0",
    max: "400",
    placeholder: String(Math.round(Math.round((parseFloat(settings.goalWeight) || 0) * (settings.proteinMultiplier || 0.9)) * (glp1 ? 0.55 : 1))),
    value: settings.fatTarget || "",
    onChange: e => setSettings(s => ({
      ...s,
      fatTarget: e.target.value
    }))
  }))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 12
    }
  }, "Leave either blank to use the value shown in grey. ", glp1 ? "" : "Blank fat follows your protein at 1 gram of fat per gram of protein, eaten with the protein. Treat it as a guide to fill up on, not a number to hit or a cap."), React.createElement(MfTrainCarbs, {
    settings,
    setSettings
  }), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 8
    }
  }, "Protein Intensity"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, popts.map(opt => React.createElement("button", {
    key: opt.value,
    onClick: () => setSettings(s => ({
      ...s,
      proteinMultiplier: opt.value
    })),
    className: "btn btn-sm",
    style: {
      flex: 1,
      background: settings.proteinMultiplier === opt.value ? "#1e1018" : "var(--surface)",
      border: `1px solid ${settings.proteinMultiplier === opt.value ? "#ec4899" : "var(--border)"}`,
      color: settings.proteinMultiplier === opt.value ? "#ec4899" : "var(--muted)"
    }
  }, opt.label)))), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 8
    }
  }, "Eating Window (optional)"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, [["none", "No window"], ["16_8", "16:8"], ["18_6", "18:6"], ["20_4", "20:4"], ["omad", "OMAD"]].map(([val, lbl]) => React.createElement("button", {
    key: val,
    onClick: () => setSettings(s => ({
      ...s,
      eatingWindow: val
    })),
    className: "btn btn-sm",
    style: {
      background: settings.eatingWindow === val || !settings.eatingWindow && val === "none" ? "var(--purple)" : "var(--surface)",
      color: settings.eatingWindow === val || !settings.eatingWindow && val === "none" ? "#fff" : "var(--muted)",
      border: `1px solid ${settings.eatingWindow === val || !settings.eatingWindow && val === "none" ? "var(--purple)" : "var(--border)"}`
    }
  }, lbl))), settings.eatingWindow && settings.eatingWindow !== "none" && React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 8,
      alignItems: "center"
    }
  }, React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Window opens"), React.createElement("input", {
    type: "time",
    value: settings.windowOpen || "12:00",
    onChange: e => setSettings(s => ({
      ...s,
      windowOpen: e.target.value
    })),
    style: {
      colorScheme: "dark"
    }
  })), React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("label", {
    style: {
      fontSize: 10
    }
  }, "Window closes"), React.createElement("input", {
    type: "time",
    value: settings.windowClose || "20:00",
    onChange: e => setSettings(s => ({
      ...s,
      windowClose: e.target.value
    })),
    style: {
      colorScheme: "dark"
    }
  }))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 6,
      lineHeight: 1.5
    }
  }, "Used by the coach to frame protein timing. Fast Day overrides this for one-off fasts.")), t && React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: 10,
      padding: "12px 14px",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, [[glp1 ? "Protein Floor" : "Protein", t.protein, "g", "#ec4899"], [glp1 ? "Fat Min" : "Fat", t.fat, "g", "var(--yellow)"], ["Net Carbs", t.netCarbs, "g", "var(--teal)"], ["Calories*", t.calories, "kcal", "var(--muted)"]].map(([l, v, u, c]) => React.createElement("div", {
    key: l,
    style: {
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: .5,
      marginBottom: 4
    }
  }, l), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 18,
      fontWeight: 900,
      color: c,
      lineHeight: 1
    }
  }, v, React.createElement("span", {
    style: {
      fontSize: 10
    }
  }, u))))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 8
    }
  }, "*Calories are the result of your macros — not a target.")), (() => {
    const viewFast = (() => {
      try {
        const d = mfStore.getItem(FAST_DAY_KEY(profileId));
        if (!d) return null;
        const p = JSON.parse(d);
        return p.date === viewDate ? p : null;
      } catch {
        return null;
      }
    })();
    if (!viewFast) return null;
    const FAST_TYPE_LABELS = {
      extended: "Extended Fast",
      "16_8": "16:8 Window",
      "18_6": "18:6 Window",
      "24h": "24-Hour Fast",
      custom: "Custom Fast"
    };
    return React.createElement("div", {
      style: {
        marginBottom: 12,
        padding: "10px 14px",
        background: "#12101f",
        border: "1px solid var(--purple)",
        borderRadius: 6,
        display: "flex",
        alignItems: "center",
        gap: 10
      }
    }, React.createElement("span", {
      style: {
        fontSize: 18
      }
    }, "🌙"), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        fontWeight: 700,
        color: "var(--purple)"
      }
    }, FAST_TYPE_LABELS[viewFast.type] || "Fast Day", " — Intentional Fast"), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)"
      }
    }, "Protein targets suspended · Nutrition data below reflects what was consumed")), viewFast.complete && React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--green)"
      }
    }, "✓"));
  })(), t && React.createElement("div", {
    className: "macro-rings"
  }, React.createElement(MacroRing, {
    label: glp1 ? "Protein Floor" : "Protein",
    current: totals.protein,
    target: t.protein,
    color: "#ec4899",
    isFloor: glp1,
    urgent: glp1
  }), React.createElement(MacroRing, {
    label: glp1 ? "Fat Minimum" : "Fat",
    current: totals.fat,
    target: t.fat,
    color: "var(--yellow)",
    isFloor: glp1,
    urgent: glp1
  }), React.createElement(MacroRing, {
    label: "Net Carbs",
    current: totals.netCarbs,
    target: t.netCarbs,
    color: "var(--teal)"
  }), React.createElement("div", {
    className: "macro-ring-card"
  }, React.createElement("div", {
    className: "ring-label"
  }, "Calories *result*"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 30,
      fontWeight: 900,
      color: "var(--muted)",
      lineHeight: 1,
      margin: "10px 0 6px"
    }
  }, Math.round(totals.calories)), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "of ", t.calories, " ref"), React.createElement("div", {
    className: "cal-bar-wrap"
  }, React.createElement("div", {
    className: "cal-bar",
    style: {
      width: `${Math.min(100, Math.round(totals.calories / t.calories * 100))}%`
    }
  })))), t && glp1 && React.createElement(GlpProteinExplainer, {
    protein: totals.protein,
    target: t.protein
  }), t && React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 16,
      padding: "12px 16px"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 10
    }
  }, glp1 ? "Still needed — hit these floors" : "Remaining today"), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(3,1fr)",
      gap: 12
    }
  }, [["Protein", Math.max(0, t.protein - Math.round(totals.protein)), "g", "#ec4899"], ["Fat", Math.max(0, t.fat - Math.round(totals.fat)), "g", "var(--yellow)"], ["Net Carbs", Math.max(0, t.netCarbs - Math.round(totals.netCarbs)), "g", "var(--teal)"]].map(([l, v, u, c]) => React.createElement("div", {
    key: l,
    style: {
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 4
    }
  }, l), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 24,
      fontWeight: 900,
      lineHeight: 1,
      color: glp1 && v > 0 ? "#f87171" : c
    }
  }, v, React.createElement("span", {
    style: {
      fontSize: 12
    }
  }, u)))))), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      marginBottom: 16,
      flexWrap: "wrap"
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff"
    },
    onClick: () => {
      setShowAdd(s => !s);
      setShowEval(false);
      setShowCustMgr(false);
    }
  }, React.createElement(IconPlus, null), " ", showAdd ? "Cancel" : "Log Food"), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#1a0d1a",
      border: "1px solid #7c3aed",
      color: "#c084fc"
    },
    onClick: () => {
      setShowEval(s => !s);
      setShowAdd(false);
      setShowCustMgr(false);
    }
  }, React.createElement(IconEval, null), " AI Eval"), React.createElement("button", {
    className: "btn btn-sm btn-secondary",
    onClick: () => {
      setShowCustMgr(s => !s);
      setShowAdd(false);
      setShowEval(false);
    }
  }, "My Custom Foods")), showCustMgr && React.createElement(CustomFoodsManager, {
    customFoods: customFoods,
    setCustomFoods: setCustomFoods,
    onClose: () => setShowCustMgr(false),
    viewDate: viewDate,
    onAddToLog: food => setFoodLog(p => [...p, {
      ...food,
      id: Date.now(),
      date: viewDate,
      time: new Date().toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit"
      })
    }])
  }), showAdd && React.createElement("div", {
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
      marginBottom: 14
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap"
    }
  }, [["search", "📋 My Foods"], ["ai", "✨ AI Lookup"], ["custom", "✏️ Custom Entry"]].map(([k, l]) => React.createElement("button", {
    key: k,
    className: "btn btn-sm",
    style: {
      background: addMode === k ? "#ec4899" : "var(--surface)",
      color: addMode === k ? "#fff" : "var(--muted)",
      border: `1px solid ${addMode === k ? "#ec4899" : "var(--border)"}`
    },
    onClick: () => setAddMode(k)
  }, l))), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      flexShrink: 0
    },
    onClick: () => setShowAdd(false)
  }, "✕")), addMode === "ai" && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginBottom: 10,
      lineHeight: 1.6,
      padding: "7px 10px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, "✨ AI Lookup — describe any food and get estimated macros instantly. Results auto-save to My Foods. For production, this will be replaced by a USDA server-side search."), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Describe the food"), React.createElement("input", {
    type: "text",
    placeholder: "e.g. 6oz grilled chicken breast, Greek yogurt 1 cup...",
    value: aiQuery,
    onChange: e => setAiQuery(e.target.value),
    onKeyDown: e => e.key === "Enter" && searchAIFood(aiQuery),
    autoFocus: true
  })), React.createElement("div", null, React.createElement("label", null, "Time"), React.createElement("div", {
    style: {
      position: "relative"
    }
  }, React.createElement("input", {
    type: "time",
    value: entryTime,
    onChange: e => setEntryTime(e.target.value),
    style: {
      width: "100%",
      colorScheme: "dark"
    }
  }), React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      display: "flex",
      alignItems: "center",
      paddingLeft: 10,
      fontFamily: "var(--font-mono)",
      fontSize: 13,
      color: "var(--text)",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, fmtTime(entryTime))))), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      marginBottom: 12,
      background: "var(--surface)",
      border: "1px solid #ec4899",
      color: "#ec4899",
      width: "100%",
      justifyContent: "center"
    },
    onClick: () => searchAIFood(aiQuery),
    disabled: aiLoading || aiQuery.trim().length < 2
  }, aiLoading ? "Looking up nutrition data..." : "🔍 Look Up Nutrition"), aiError && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--yellow)",
      padding: "8px 12px",
      background: "#1a1400",
      borderRadius: 4,
      marginBottom: 10
    }
  }, "⚠ ", aiError), aiResult && React.createElement("div", {
    style: {
      background: "var(--surface)",
      borderRadius: 6,
      padding: "12px 14px",
      marginBottom: 10,
      border: "1px solid #ec4899"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 10,
      gap: 8
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--text)",
      fontWeight: 600
    }
  }, aiResult.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "var(--muted)",
      marginTop: 2
    }
  }, "Per ", aiResult.serving || "serving", " · AI estimated", aiResult.note && React.createElement("span", {
    style: {
      marginLeft: 6,
      color: "var(--muted)"
    }
  }, "· ", aiResult.note))), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      flexShrink: 0
    },
    onClick: () => setAiResult(null)
  }, "✕")), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: 8,
      marginBottom: 12,
      padding: "8px 10px",
      background: "var(--card)",
      borderRadius: 4
    }
  }, [["Protein", Math.round(aiResult.protein * (parseFloat(serving) || 1) * 10) / 10 + "g", "#ec4899"], ["Fat", Math.round(aiResult.fat * (parseFloat(serving) || 1) * 10) / 10 + "g", "var(--yellow)"], ["Net Carbs", Math.round(aiResult.netCarbs * (parseFloat(serving) || 1) * 10) / 10 + "g", "var(--teal)"], ["Calories", Math.round(aiResult.calories * (parseFloat(serving) || 1)) + "kcal", "var(--muted)"]].map(([l, v, color]) => React.createElement("div", {
    key: l,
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
  }, l), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 16,
      fontWeight: 900,
      color,
      lineHeight: 1
    }
  }, v)))), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Servings (multiplier)"), React.createElement("input", {
    type: "number",
    min: "0.25",
    step: "0.25",
    value: serving,
    onChange: e => setServing(e.target.value)
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end"
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      width: "100%",
      justifyContent: "center"
    },
    onClick: addAiFood
  }, React.createElement(IconCheck, null), " Log — ", fmtTime(entryTime)))), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, "Auto-saves to My Foods for quick reuse."))), addMode === "search" && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Search My Foods"), React.createElement("input", {
    type: "text",
    placeholder: "Type to search...",
    value: foodSearch,
    onChange: e => {
      setFoodSearch(e.target.value);
      setSelFood(null);
    }
  })), React.createElement("div", null, React.createElement("label", null, "Time"), React.createElement("div", {
    style: {
      position: "relative"
    }
  }, React.createElement("input", {
    type: "time",
    value: entryTime,
    onChange: e => setEntryTime(e.target.value),
    style: {
      width: "100%",
      colorScheme: "dark"
    }
  }), React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      display: "flex",
      alignItems: "center",
      paddingLeft: 10,
      fontFamily: "var(--font-mono)",
      fontSize: 13,
      color: "var(--text)",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, fmtTime(entryTime))))), foodSearch && React.createElement("div", {
    style: {
      maxHeight: 200,
      overflowY: "auto",
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 4,
      marginBottom: 10
    }
  }, filtF.length === 0 ? React.createElement("div", {
    style: {
      padding: "10px 14px",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, "No match — try AI Lookup or Custom Entry.") : filtF.map((f, i) => React.createElement("div", {
    key: i,
    onClick: () => selectFood(f),
    style: {
      padding: "9px 14px",
      cursor: "pointer",
      borderBottom: "1px solid #1f2228",
      background: selFood?.name === f.name ? "#1e1018" : "transparent"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      color: "var(--text)"
    }
  }, f.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, "P:", f.protein, "g · F:", f.fat, "g · NC:", Math.max(0, (f.carbs || 0) - (f.fiber || 0)), "g · ", f.cal, "kcal")))), React.createElement("div", {
    className: "scan-panel",
    style: { marginBottom: 10 }
  }, !scanOpen ? React.createElement("button", {
    className: "btn btn-sm",
    style: { width: "100%", justifyContent: "center" },
    onClick: bcStart
  }, "📷 Scan barcode") : React.createElement("div", {
    style: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 4, padding: 10 }
  }, React.createElement("video", {
    ref: scanVideoRef, playsInline: true, muted: true,
    style: { width: "100%", maxHeight: 220, background: "#000", borderRadius: 4, display: scanLive ? "block" : "none" }
  }), React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, React.createElement("input", {
    type: "text", inputMode: "numeric", placeholder: "Or type barcode number", value: scanCode,
    onChange: e => setScanCode(e.target.value), style: { flex: 1 }
  }), React.createElement("button", {
    className: "btn btn-sm", "data-testid": "barcode-lookup", disabled: scanBusy, onClick: () => { bcStop(); bcLookup(scanCode); }
  }, scanBusy ? "..." : "Look up"), React.createElement("button", {
    className: "btn btn-sm", onClick: bcClose
  }, "✕")), scanMsg && React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginTop: 6 }
  }, scanMsg))), foodSearch.trim().length >= 2 && React.createElement("div", {
    className: "usda-panel",
    style: { marginBottom: 10 }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: { width: "100%", justifyContent: "center", marginBottom: 6 },
    disabled: usdaLoading,
    onClick: searchUsda
  }, usdaLoading ? "Searching USDA..." : "🔎 Search USDA food database"), usdaErr && React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--red, #ef4444)", marginBottom: 6 }
  }, usdaErr), usdaRes && [["Whole foods", usdaRes.whole], ["Packaged foods", usdaRes.packaged]].map(([label, list]) => React.createElement("div", {
    key: label,
    style: { marginBottom: 6 }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginBottom: 3 }
  }, label, " · values per 100 g"), React.createElement("div", {
    style: { maxHeight: 200, overflowY: "auto", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 4 }
  }, list.length === 0 ? React.createElement("div", {
    style: { padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)" }
  }, "No results.") : list.map((f, i) => React.createElement("div", {
    key: f.fdcId + "-" + i,
    onClick: () => selectFood(f),
    style: { padding: "9px 14px", cursor: "pointer", borderBottom: "1px solid #1f2228", background: selFood?.fdcId === f.fdcId ? "#1e1018" : "transparent" }
  }, React.createElement("div", {
    style: { fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text)" }
  }, f.name.replace(" (USDA, per 100 g)", "")), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginTop: 2 }
  }, "P:", f.protein, "g · F:", f.fat, "g · NC:", Math.max(0, Math.round((f.carbs - f.fiber) * 100) / 100), "g · ", f.cal, "kcal", f.servingText ? " · serving: " + f.servingText : "")))))), React.createElement("div", {
    style: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginTop: 4 }
  }, usdaHasOwnKey() ? "Using your USDA key." : "Using the shared test key (30 searches/hour, 50/day).", " Source: USDA FoodData Central."), !usdaHasOwnKey() && React.createElement("div", {
    style: { display: "flex", gap: 6, marginTop: 4 }
  }, React.createElement("input", {
    type: "text",
    placeholder: "Paste your free USDA key",
    value: usdaKeyDraft,
    onChange: e => setUsdaKeyDraft(e.target.value),
    style: { flex: 1 }
  }), React.createElement("button", {
    className: "btn btn-sm",
    onClick: () => { const k = usdaKeyDraft.trim(); if (!k) return; try { localStorage.setItem("mitoforge_usda_key", k); } catch (e) {} setUsdaKeyDraft(""); setUsdaErr(""); }
  }, "Save"))), selFood && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--label)",
      marginBottom: 10,
      padding: "8px 12px",
      background: "var(--surface)",
      borderRadius: 4
    }
  }, "Selected: ", React.createElement("strong", {
    style: {
      color: "var(--text)"
    }
  }, selFood.name.replace(" (USDA, per 100 g)", "").replace(" (Open Food Facts, per 100 g)", "")), (selFood.source === "usda" || selFood.source === "openfoodfacts") && React.createElement("div", {
    "data-testid": "serving-desc",
    style: {
      marginTop: 4,
      color: "var(--text)"
    }
  }, selFood.servingText ? "Package serving: " + selFood.servingText : selFood.servingGrams ? "Package serving: " + selFood.servingGrams + " g" : "No package serving listed. Use grams."), (selFood.source === "usda" || selFood.source === "openfoodfacts") && React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 8
    }
  }, [["serving", "Servings", !(selFood.servingGrams > 0)], ["grams", "Grams", false]].map(([mode, label, off]) => React.createElement("button", {
    key: mode,
    type: "button",
    "data-testid": "serve-" + mode,
    disabled: off,
    className: "btn btn-secondary",
    style: {
      minHeight: 48,
      flex: 1,
      justifyContent: "center",
      opacity: off ? .4 : 1,
      borderColor: serveMode === mode ? "var(--teal)" : "var(--border)",
      color: serveMode === mode ? "var(--teal)" : "var(--label)"
    },
    onClick: () => {
      if (off) return;
      setServeMode(mode);
      if (mode === "serving") setServing("1");
      if (mode === "grams") setServing(String((macroDraft && macroDraft.servingGrams) || selFood.servingGrams || 100));
      if (macroDraft) {
        const synced = { ...selFood, ...mfNativeFromDraft(selFood, macroDraft), cal: mfNativeFromDraft(selFood, macroDraft).cal };
        setSelFood(synced);
        setMacroDraft(mfMacroDraft(synced, mode));
      }
    }
  }, label))), selFood.fromLabel && React.createElement("div", {
    "data-testid": "label-tag",
    style: { marginTop: 8, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--teal)", display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }
  }, "your label values", React.createElement("button", {
    type: "button",
    className: "btn btn-ghost btn-sm",
    "data-testid": "label-revert",
    style: { minHeight: 44 },
    onClick: () => {
      mfForgetFoodLabel(profileId, selFood);
      const db = selFood.db || {};
      const restored = { ...selFood, ...db, protein: db.protein, fat: db.fat, carbs: db.carbs, fiber: db.fiber, sugarAlc: db.sugarAlc || 0, cal: db.cal, servingGrams: db.servingGrams, unit: db.unit || selFood.unit, fromLabel: false };
      setSelFood(restored);
      setMacroDraft(mfMacroDraft(restored, serveMode));
      setMacroDirty(false);
    }
  }, "Use database values")), !(selFood.source === "usda" || selFood.source === "openfoodfacts") && selFood.unit ? " — 1 = " + selFood.unit : ""), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, serveMode === "grams" ? "Grams" : "Servings"), React.createElement("input", {
    "data-testid": "serving-input",
    type: "number",
    min: "0.25",
    step: serveMode === "grams" ? "1" : "0.25",
    value: serving,
    onChange: e => setServing(e.target.value)
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end"
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      width: "100%",
      justifyContent: "center"
    },
    onClick: addFood
  }, React.createElement(IconCheck, null), " Add — ", fmtTime(entryTime)))), React.createElement(MfFoodMacros, {
    draft: macroDraft,
    qty: serving,
    onDraft: patchDraft
  }))), addMode === "custom" && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Food Name"), React.createElement("input", {
    type: "text",
    placeholder: "e.g. Homemade protein shake",
    value: ce.name,
    onChange: e => setCe(s => ({
      ...s,
      name: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Time"), React.createElement("div", {
    style: {
      position: "relative"
    }
  }, React.createElement("input", {
    type: "time",
    value: ceTime,
    onChange: e => setCeTime(e.target.value),
    style: {
      width: "100%",
      colorScheme: "dark"
    }
  }), React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      display: "flex",
      alignItems: "center",
      paddingLeft: 10,
      fontFamily: "var(--font-mono)",
      fontSize: 13,
      color: "var(--text)",
      background: "var(--surface)",
      borderRadius: 4,
      border: "1px solid var(--border)"
    }
  }, fmtTime(ceTime))))), React.createElement("div", {
    className: "form-row form-row-4"
  }, React.createElement("div", null, React.createElement("label", null, "Protein (g)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "0",
    value: ce.protein,
    onChange: e => setCe(s => ({
      ...s,
      protein: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Fat (g)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "0",
    value: ce.fat,
    onChange: e => setCe(s => ({
      ...s,
      fat: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Carbs (g)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "0",
    value: ce.carbs,
    onChange: e => setCe(s => ({
      ...s,
      carbs: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Fiber (g)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "0",
    value: ce.fiber,
    onChange: e => setCe(s => ({
      ...s,
      fiber: e.target.value
    }))
  }))), React.createElement("div", {
    className: "form-row form-row-2"
  }, React.createElement("div", null, React.createElement("label", null, "Calories (optional)"), React.createElement("input", {
    type: "number",
    min: "0",
    placeholder: "auto-calc",
    value: ce.cal,
    onChange: e => setCe(s => ({
      ...s,
      cal: e.target.value
    }))
  })), React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end"
    }
  }, React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      width: "100%",
      justifyContent: "center"
    },
    onClick: addCustom
  }, React.createElement(IconCheck, null), " Add — ", fmtTime(ceTime)))), (ce.protein || ce.fat || ce.carbs) && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginTop: 6
    }
  }, "Net carbs: ", Math.max(0, (parseFloat(ce.carbs) || 0) - (parseFloat(ce.fiber) || 0)), "g · Auto cal: ", Math.round((parseFloat(ce.protein) || 0) * 4 + (parseFloat(ce.fat) || 0) * 9 + (parseFloat(ce.carbs) || 0) * 4), "kcal"))), showEval && React.createElement(AIEval, {
    profile: profile,
    foodLog: foodLog,
    targets: t,
    glp1: glp1
  }), React.createElement("div", {
    onClick: toggleQuick,
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      cursor: "pointer",
      marginBottom: showQuick ? 12 : 16,
      padding: "6px 0",
      borderBottom: `2px solid ${showQuick ? "var(--accent)" : "var(--border)"}`
    }
  }, React.createElement("div", {
    className: "section-head",
    style: {
      fontSize: 16,
      marginBottom: 0,
      borderLeft: "none",
      paddingLeft: 0
    }
  }, "Quick Log"), React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      color: "var(--muted)"
    }
  }, showQuick ? "▲ collapse" : "▼ expand")), React.createElement("div", {
    style: {
      display: showQuick ? "block" : "none"
    }
  }, React.createElement(MfGuard, {
    name: "Quick log"
  }, React.createElement(QuickLog, {
    foodLog: foodLog,
    viewDate: viewDate,
    onAdd: entries => setFoodLog(p => [...p, ...entries]),
    onUndo: ids => setFoodLog(p => p.filter(e => !ids.includes(e.id))),
    onRemember: f => setCustomFoods(prev => prev.some(x => x.name.toLowerCase().trim() === f.name.toLowerCase().trim()) ? prev : [...prev, f])
  }))), React.createElement("div", {
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      marginBottom: 6,
      flexWrap: "wrap"
    }
  }, (() => {
    const yest = new Date(today + "T12:00:00");
    yest.setDate(yest.getDate() - 1);
    const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;
    const yestCount = foodLog.filter(e => e.date === yestStr).length;
    if (!yestCount) return null;
    return React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: copyYestDone ? "var(--green)" : "var(--surface)",
        border: `1px solid ${copyYestDone ? "var(--green)" : "var(--border)"}`,
        color: copyYestDone ? "#111318" : "var(--label)",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        flex: 1,
        justifyContent: "center"
      },
      onClick: copyYesterday
    }, copyYestDone ? "✓ Yesterday copied!" : "Copy all of yesterday (" + yestCount + ")");
  })(), savedMeals.length > 0 && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: showSavedMeals ? "var(--teal)" : "var(--surface)",
      border: `1px solid ${showSavedMeals ? "var(--teal)" : "var(--border)"}`,
      color: showSavedMeals ? "#111318" : "var(--label)",
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      flex: 1,
      justifyContent: "center"
    },
    onClick: () => setShowSavedMeals(s => !s)
  }, "🍽 Saved Meals (", savedMeals.length, ")")), React.createElement(MealRepeat, {
    foodLog: foodLog,
    viewDate: viewDate,
    onCopy: entries => setFoodLog(p => [...p, ...entries])
  }), todayE.length > 0 && React.createElement("div", {
    style: {
      marginBottom: 6
    }
  }, !selectMode ? React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    },
    onClick: () => {
      setSelectMode(true);
      setSelectedIds(new Set());
    }
  }, "💾 Save items as a meal") : React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 6,
      padding: "8px 12px",
      background: "var(--card)",
      border: "1px solid #ec4899",
      borderRadius: 6
    }
  }, React.createElement("span", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "#ec4899",
      flex: 1
    }
  }, selectedIds.size === 0 ? "Tap items to select them" : `${selectedIds.size} item${selectedIds.size !== 1 ? "s" : ""} selected`), selectedIds.size > 0 && !showSaveMealUI && React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      fontSize: 11
    },
    onClick: () => setShowSaveMealUI(true)
  }, "Name & Save"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      fontSize: 10
    },
    onClick: exitSelectMode
  }, "Cancel")), showSaveMealUI && React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center",
      marginBottom: 6
    }
  }, React.createElement("input", {
    type: "text",
    placeholder: "e.g. Morning Stack, Pre-workout...",
    value: savingMealName,
    onChange: e => setSavingMealName(e.target.value),
    onKeyDown: e => e.key === "Enter" && saveMealFromSelection(),
    style: {
      flex: 1,
      fontSize: 12
    },
    autoFocus: true
  }), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      flexShrink: 0
    },
    onClick: saveMealFromSelection,
    disabled: !savingMealName.trim()
  }, "Save"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      flexShrink: 0
    },
    onClick: () => {
      setShowSaveMealUI(false);
      setSavingMealName("");
    }
  }, "✕")))), showSavedMeals && savedMeals.length > 0 && React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      overflow: "hidden",
      marginBottom: 6
    }
  }, savedMeals.map(meal => React.createElement("div", {
    key: meal.id,
    style: {
      padding: "10px 14px",
      borderBottom: "1px solid var(--border)22",
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 13,
      fontWeight: 600,
      color: "var(--text)"
    }
  }, meal.name), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      marginTop: 2
    }
  }, meal.items.length, " items · ", meal.totalProtein, "g protein · ", meal.totalCal, " kcal")), React.createElement("button", {
    className: "btn btn-sm",
    style: {
      background: "#ec4899",
      color: "#fff",
      flexShrink: 0,
      fontSize: 11
    },
    onClick: () => loadSavedMeal(meal)
  }, "+ Add to ", viewDate === today ? "Today" : "Log"), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      color: "var(--muted)",
      flexShrink: 0
    },
    onClick: () => deleteSavedMeal(meal.id)
  }, React.createElement(IconTrash, null)))))), React.createElement("div", null, React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: "7px 12px"
    }
  }, React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12
    },
    onClick: () => {
      const d = new Date(viewDate + "T12:00:00");
      d.setDate(d.getDate() - 1);
      setViewDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
  }, "← Prev"), React.createElement("div", {
    style: {
      textAlign: "center"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      fontWeight: 600,
      color: viewDate === today ? "#ec4899" : "var(--label)"
    }
  }, viewDate === today ? "Today — " + new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  }) : fmtDate(viewDate)), viewDate !== today && React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      padding: "0 4px",
      marginTop: 2
    },
    onClick: () => setViewDate(today)
  }, "Back to today")), React.createElement("button", {
    className: "btn btn-ghost btn-sm",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      opacity: viewDate === today ? .3 : 1
    },
    onClick: () => {
      if (viewDate === today) return;
      const d = new Date(viewDate + "T12:00:00");
      d.setDate(d.getDate() + 1);
      setViewDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    },
    disabled: viewDate === today
  }, "Next →")), React.createElement("div", {
    id: "food-log-today",
    style: {
      marginBottom: 4
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 9,
      color: "#ec4899",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 8
    }
  }, viewDate === today ? "Today's Food Log" : fmtDate(viewDate) + " — Food Log"), todayE.length === 0 ? React.createElement("div", {
    className: "empty",
    style: {
      padding: "16px 0"
    }
  }, React.createElement("div", {
    className: "empty-icon"
  }, "🥩"), "No food logged ", viewDate === today ? "today" : "for this date", ".", glp1 && React.createElement("div", {
    style: {
      color: "#f87171",
      marginTop: 6,
      fontFamily: "var(--font-mono)",
      fontSize: 12
    }
  }, "Track even when you're not hungry. Your muscles depend on it.")) : React.createElement("div", {
    className: "card",
    style: {
      padding: 0,
      overflow: "hidden",
      marginBottom: 8
    }
  }, todayE.map(e => {
    const isEditing = editFoodId === e.id;
    const isSelected = selectedIds.has(e.id);
    const origServing = e.serving || 1;
    const perUnit = {
      protein: e.protein / origServing,
      fat: e.fat / origServing,
      netCarbs: e.netCarbs / origServing,
      calories: e.calories / origServing
    };
    return React.createElement("div", {
      key: e.id,
      "data-testid": "food-entry"
    }, React.createElement("div", {
      className: "food-entry",
      style: {
        cursor: "pointer",
        background: isSelected ? "#ec489922" : isEditing ? "var(--card)" : "transparent",
        borderLeft: isSelected ? "3px solid #ec4899" : "3px solid transparent"
      },
      onClick: () => {
        if (selectMode) {
          toggleSelect(e.id);
          return;
        }
        setEditFoodId(isEditing ? null : e.id);
        setEditServing(String(origServing));
        setEditBase(mfEntryPer(e, origServing));
        setEditUnit(e.unit || "");
        setEditMac(null);
      }
    }, React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 100
      }
    }, React.createElement("div", {
      className: "food-name"
    }, e.name, origServing !== 1 && React.createElement("span", {
      style: {
        color: "var(--muted)",
        fontSize: 11
      }
    }, " ×", origServing, e.unit ? " " + e.unit : "")), e.time && React.createElement("div", {
      className: "food-time"
    }, fmtTime(e.time) || e.time)), React.createElement("div", {
      className: "food-macros"
    }, React.createElement("span", {
      className: "food-p"
    }, "P:", e.protein, "g"), React.createElement("span", {
      className: "food-f"
    }, "F:", e.fat, "g"), React.createElement("span", {
      className: "food-c"
    }, "NC:", e.netCarbs, "g"), React.createElement("span", {
      className: "food-cal"
    }, e.calories, "kcal")), selectMode ? React.createElement("span", {
      style: {
        fontSize: 20,
        marginLeft: 6,
        flexShrink: 0,
        color: isSelected ? "#ec4899" : "var(--border)"
      }
    }, isSelected ? "☑" : "☐") : React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)",
        marginLeft: 4,
        flexShrink: 0
      }
    }, isEditing ? "▲" : "✏️")), isEditing && !selectMode && React.createElement("div", {
      style: {
        padding: "10px 14px 14px",
        background: "var(--surface)",
        borderTop: "1px solid var(--border)"
      }
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 10
      }
    }, "Edit — ", e.name), React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 10
      }
    }, React.createElement("button", {
      className: "btn btn-sm",
      style: {
        width: 36,
        justifyContent: "center",
        fontSize: 16,
        background: "var(--card)",
        border: "1px solid var(--border)"
      },
      onClick: e2 => {
        e2.stopPropagation();
        setEditServing(s => String(Math.max(0.5, Math.round((parseFloat(s) - 0.5) * 10) / 10)));
      }
    }, "−"), React.createElement("div", {
      style: {
        flex: 1,
        textAlign: "center"
      }
    }, React.createElement("input", {
      type: "number",
      min: "0.5",
      max: "20",
      step: "0.5",
      value: editServing,
      onChange: ev => {
        ev.stopPropagation();
        setEditServing(ev.target.value);
      },
      onClick: ev => ev.stopPropagation(),
      style: {
        width: 64,
        textAlign: "center",
        fontFamily: "var(--font-head)",
        fontSize: 20,
        fontWeight: 900,
        color: "var(--teal)"
      }
    }), React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        color: "var(--muted)",
        marginTop: 2
      }
    }, "servings")), React.createElement("button", {
      className: "btn btn-sm",
      style: {
        width: 36,
        justifyContent: "center",
        fontSize: 16,
        background: "var(--card)",
        border: "1px solid var(--border)"
      },
      onClick: e2 => {
        e2.stopPropagation();
        setEditServing(s => String(Math.min(20, Math.round((parseFloat(s) + 0.5) * 10) / 10)));
      }
    }, "+")), React.createElement("div", {
      style: {
        marginBottom: 10
      }
    }, React.createElement("label", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        textTransform: "uppercase",
        letterSpacing: 1,
        color: "var(--muted)"
      }
    }, "Time"), React.createElement("input", {
      type: "time",
      value: e.time || currentTimeStr(),
      onClick: e2 => e2.stopPropagation(),
      onChange: e2 => {
        e2.stopPropagation();
        setFoodLog(p => p.map(entry => entry.id === e.id ? {
          ...entry,
          time: e2.target.value
        } : entry));
      },
      style: {
        marginTop: 4,
        width: "100%",
        colorScheme: "dark"
      }
    })), (() => {
      const s = parseFloat(editServing) || 1;
      const base = editBase || mfEntryPer(e, origServing);
      const r1 = x => Math.round(x * 10) / 10;
      const cur = {
        protein: r1(base.protein * s),
        fat: r1(base.fat * s),
        carbs: r1(base.carbs * s),
        fiber: r1(base.fiber * s),
        sugarAlc: r1(base.sugarAlc * s),
        cal: Math.round(base.cal * s)
      };
      const setField = (k, raw) => {
        const num = Math.max(0, parseFloat(raw) || 0);
        setEditBase(b => ({ ...(b || base), [k]: num / s }));
        setEditMac({ touched: true });
      };
      const fields = [["Calories", "cal", "var(--muted)", "food-edit-cal"], ["Protein (g)", "protein", "#ec4899", "food-edit-protein"], ["Fat (g)", "fat", "var(--yellow)", "food-edit-fat"], ["Total carbs (g)", "carbs", "var(--teal)", "food-edit-carbs"], ["Fiber (g)", "fiber", "var(--label)", "food-edit-fiber"], ["Sugar alcohols (g)", "sugarAlc", "var(--label)", "food-edit-sugar"]];
      return React.createElement(React.Fragment, null, React.createElement("div", {
        style: { marginBottom: 8 }
      }, React.createElement("label", { style: { fontFamily: "var(--font-mono)", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, color: "var(--muted)" } }, "Unit"), React.createElement("input", {
        "data-testid": "food-edit-unit",
        type: "text",
        value: editUnit,
        onClick: ev => ev.stopPropagation(),
        onChange: ev => setEditUnit(ev.target.value)
      })), React.createElement("div", {
        style: {
          display: "flex",
          gap: 8,
          marginBottom: 8,
          padding: "8px 10px",
          background: "var(--card)",
          borderRadius: 4,
          flexWrap: "wrap"
        }
      }, fields.map(([lbl, k, col, tid]) => React.createElement("div", {
        key: k,
        style: { textAlign: "center", flex: "1 1 30%", minWidth: 0 }
      }, React.createElement("div", {
        style: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginBottom: 4 }
      }, lbl), React.createElement("input", {
        type: "number",
        inputMode: "decimal",
        min: "0",
        step: "any",
        "data-testid": tid,
        value: cur[k],
        onClick: ev => ev.stopPropagation(),
        onChange: ev => {
          ev.stopPropagation();
          setField(k, ev.target.value);
        },
        style: {
          width: "100%",
          boxSizing: "border-box",
          textAlign: "center",
          fontFamily: "var(--font-head)",
          fontSize: 16,
          fontWeight: 900,
          color: col
        }
      })))), React.createElement("div", {
        "data-testid": "food-edit-net",
        style: { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--teal)", marginBottom: 8 }
      }, "Net carbs ", mfNetCarbs(cur.carbs, cur.fiber, cur.sugarAlc), " g"), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          marginBottom: editMac ? 6 : 12
        }
      }, "These totals follow the serving count. Change a number to match the label."), editMac && React.createElement("label", {
        onClick: ev => ev.stopPropagation(),
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 12,
          fontSize: 13,
          color: "var(--text)"
        }
      }, React.createElement("input", {
        type: "checkbox",
        checked: editRemember,
        onChange: ev => setEditRemember(ev.target.checked)
      }), "Also fix it in My Foods, so it's right next time"));
    })(), React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, React.createElement("button", {
      className: "btn btn-sm",
      style: {
        background: "var(--teal)",
        color: "#111318",
        flex: 1,
        justifyContent: "center"
      },
      onClick: e2 => {
        e2.stopPropagation();
        const s = Math.max(0.5, parseFloat(editServing) || 1);
        const base = editBase || mfEntryPer(e, origServing);
        const r1 = x => Math.round(x * 10) / 10;
        const vals = {
          protein: r1(base.protein * s),
          fat: r1(base.fat * s),
          carbs: r1(base.carbs * s),
          fiber: r1(base.fiber * s),
          sugarAlc: r1(base.sugarAlc * s),
          calories: Math.round(base.cal * s)
        };
        vals.netCarbs = mfNetCarbs(vals.carbs, vals.fiber, vals.sugarAlc);
        setFoodLog(p => p.map(entry => entry.id === e.id ? {
          ...entry,
          serving: s,
          unit: editUnit || entry.unit,
          ...vals
        } : entry));
        if (editMac) {
          const factor = Number(e.serving) || 1;
          mfSaveFoodLabel(profileId, {
            ...e,
            protein: vals.protein / factor,
            fat: vals.fat / factor,
            carbs: vals.carbs / factor,
            fiber: vals.fiber / factor,
            sugarAlc: vals.sugarAlc / factor,
            cal: vals.calories / factor,
            unit: editUnit || e.unit
          });
        }
        if (editRemember && editMac) {
          const key = String(e.name || "").toLowerCase().trim();
          const upd = { protein: r1(base.protein), fat: r1(base.fat), carbs: r1(base.carbs), fiber: r1(base.fiber), cal: Math.round(base.cal) };
          setCustomFoods(prev => prev.some(x => x.name.toLowerCase().trim() === key) ? prev.map(x => x.name.toLowerCase().trim() === key ? { ...x, ...upd } : x) : [...prev, { name: e.name, ...upd }]);
        }
        setEditMac(null);
        setEditFoodId(null);
      }
    }, React.createElement(IconCheck, null), " Save"), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        color: "var(--accent)",
        flex: 1,
        justifyContent: "center"
      },
      onClick: e2 => {
        e2.stopPropagation();
        setPendingFood(e);
        setEditFoodId(null);
      }
    }, React.createElement(IconTrash, null), " Delete"), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        color: "var(--muted)"
      },
      onClick: e2 => {
        e2.stopPropagation();
        setEditFoodId(null);
      }
    }, "Cancel"))));
  }), React.createElement("div", {
    className: "food-entry",
    style: {
      background: "var(--surface)",
      borderTop: "2px solid var(--border)"
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      fontFamily: "var(--font-head)",
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: "var(--label)"
    }
  }, "Daily Total"), React.createElement("div", {
    className: "food-macros"
  }, React.createElement("span", {
    className: "food-p"
  }, "P:", Math.round(totals.protein), "g"), React.createElement("span", {
    className: "food-f"
  }, "F:", Math.round(totals.fat), "g"), React.createElement("span", {
    className: "food-c"
  }, "NC:", Math.round(totals.netCarbs), "g"), React.createElement("span", {
    className: "food-cal"
  }, Math.round(totals.calories), "kcal")), React.createElement("div", {
    style: {
      width: 32
    }
  })))), (() => {
    const dayCount = showMoreDays ? 30 : 6;
    const recentDays = Array.from({
      length: dayCount
    }, (_, i) => {
      const d = new Date(today + "T12:00:00");
      d.setDate(d.getDate() - (i + 1));
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }).filter(ds => ds !== viewDate);
    const hasHistory = recentDays.some(ds => foodLog.some(e => e.date === ds));
    if (!hasHistory) return null;
    return React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, React.createElement("button", {
      onClick: () => setShowHistory(s => !s),
      style: {
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 12px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: showHistory ? "6px 6px 0 0" : "6px",
        cursor: "pointer",
        transition: "border-color .15s"
      },
      onMouseEnter: e => e.currentTarget.style.borderColor = "#ec4899",
      onMouseLeave: e => e.currentTarget.style.borderColor = "var(--border)"
    }, React.createElement("div", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        textTransform: "uppercase",
        letterSpacing: 1
      }
    }, "Recent Days — ", showHistory ? "tap to collapse" : "tap to view pattern"), React.createElement("span", {
      style: {
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--muted)"
      }
    }, showHistory ? "▲" : "▼")), showHistory && React.createElement(React.Fragment, null, React.createElement("div", {
      style: {
        border: "1px solid var(--border)",
        borderTop: "none",
        borderRadius: "0 0 6px 6px",
        overflow: "hidden"
      }
    }, recentDays.map((ds, i) => {
      const entries = foodLog.filter(e => e.date === ds);
      const dayTotals = entries.reduce((a, e) => ({
        protein: a.protein + (e.protein || 0),
        fat: a.fat + (e.fat || 0),
        netCarbs: a.netCarbs + (e.netCarbs || 0),
        calories: a.calories + (e.calories || 0)
      }), {
        protein: 0,
        fat: 0,
        netCarbs: 0,
        calories: 0
      });
      const pPct = t?.protein > 0 ? Math.min(1, dayTotals.protein / t.protein) : 0;
      const pHit = pPct >= 0.9;
      const pLow = pPct < 0.5;
      const isExpanded = expandedDay === ds;
      const isFastedDay = (() => {
        try {
          const raw = mfStore.getItem(FAST_LOG_KEY(profileId));
          if (!raw) return false;
          return JSON.parse(raw).some(f => f.date === ds);
        } catch {
          return false;
        }
      })();
      return React.createElement("div", {
        key: ds,
        style: {
          borderBottom: i < recentDays.length - 1 ? "1px solid var(--border)" : "none"
        }
      }, React.createElement("div", {
        onClick: () => {
          if (entries.length) setExpandedDay(isExpanded ? null : ds);else setViewDate(ds);
        },
        style: {
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "9px 14px",
          cursor: "pointer",
          background: isExpanded ? "var(--card)" : "transparent",
          transition: "background .1s"
        }
      }, React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)",
          width: 56,
          flexShrink: 0
        }
      }, new Date(ds + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric"
      })), isFastedDay ? React.createElement("div", {
        style: {
          flex: 1,
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--purple)"
        }
      }, "🌙 Fast day") : entries.length === 0 ? React.createElement("div", {
        style: {
          flex: 1,
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--border)"
        }
      }, "— not logged") : React.createElement(React.Fragment, null, React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, React.createElement("div", {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 6
        }
      }, React.createElement("div", {
        style: {
          flex: 1,
          height: 4,
          background: "var(--surface)",
          borderRadius: 2,
          overflow: "hidden"
        }
      }, React.createElement("div", {
        style: {
          height: "100%",
          width: `${Math.min(100, Math.round(pPct * 100))}%`,
          background: pHit ? "var(--green)" : pLow && glp1 ? "#f87171" : "var(--yellow)",
          borderRadius: 2,
          transition: "width .3s"
        }
      })), React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: pHit ? "var(--green)" : pLow && glp1 ? "#f87171" : "var(--muted)",
          flexShrink: 0,
          width: 32,
          textAlign: "right"
        }
      }, Math.round(dayTotals.protein), "g"))), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)",
          flexShrink: 0,
          textAlign: "right",
          lineHeight: 1.5
        }
      }, "F:", Math.round(dayTotals.fat), "g", React.createElement("br", null), Math.round(dayTotals.calories), "kcal"), React.createElement("div", {
        style: {
          width: 16,
          flexShrink: 0,
          textAlign: "center",
          fontSize: 12
        }
      }, pHit ? "✓" : pLow && glp1 ? "⚠" : ""))), isExpanded && entries.length > 0 && React.createElement("div", {
        style: {
          background: "var(--card)",
          borderTop: "1px solid var(--border)",
          padding: "0 0 8px"
        }
      }, React.createElement("div", {
        style: {
          padding: "8px 14px 6px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid var(--border)",
          marginBottom: 4
        }
      }, React.createElement("span", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)"
        }
      }, entries.length, " item", entries.length !== 1 ? "s" : ""), React.createElement("button", {
        className: "btn btn-sm",
        style: {
          background: "#ec4899",
          color: "#fff",
          fontSize: 10
        },
        onClick: () => {
          const now = new Date().toLocaleTimeString("en-US", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit"
          });
          setFoodLog(p => [...p, ...entries.map(e => ({
            ...e,
            id: Date.now() + Math.random(),
            date: viewDate,
            time: now
          }))]);
          setExpandedDay(null);
        }
      }, "+ Add All to Today")), entries.map(e => React.createElement("div", {
        key: e.id,
        style: {
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 14px",
          borderBottom: "1px solid var(--border)22"
        }
      }, React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 80
        }
      }, React.createElement("div", {
        className: "food-name",
        style: {
          fontSize: 12
        }
      }, e.name, e.serveMode === "grams" ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          fontSize: 10
        }
      }, " ", e.serveQty, " g") : e.serveMode === "serving" ? React.createElement("span", {
        style: {
          color: "var(--muted)",
          fontSize: 10
        }
      }, " ×", e.serveQty, e.unit ? " (" + e.unit + ")" : "") : e.serving && e.serving !== 1 && React.createElement("span", {
        style: {
          color: "var(--muted)",
          fontSize: 10
        }
      }, " ×", e.serving)), React.createElement("div", {
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          color: "var(--muted)"
        }
      }, "P:", e.protein, "g · F:", e.fat, "g · ", e.calories, "kcal")), React.createElement("button", {
        className: "btn btn-sm",
        style: {
          background: "var(--surface)",
          border: "1px solid #ec4899",
          color: "#ec4899",
          fontSize: 10,
          flexShrink: 0,
          padding: "4px 8px"
        },
        onClick: () => {
          const now = new Date().toLocaleTimeString("en-US", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit"
          });
          setFoodLog(p => [...p, {
            ...e,
            id: Date.now() + Math.random(),
            date: viewDate,
            time: now
          }]);
        }
      }, "+ Add"))), React.createElement("div", {
        style: {
          padding: "8px 14px 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          marginTop: 4
        }
      }, React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)"
        },
        onClick: () => setExpandedDay(null)
      }, "✕ Close"), React.createElement("button", {
        className: "btn btn-ghost btn-sm",
        style: {
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--muted)"
        },
        onClick: () => setViewDate(ds)
      }, "View & edit →"))));
    })), React.createElement("button", {
      className: "btn btn-ghost btn-sm",
      style: {
        width: "100%",
        justifyContent: "center",
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        color: "var(--muted)",
        marginTop: 6,
        border: "1px solid var(--border)",
        borderRadius: 4
      },
      onClick: () => setShowMoreDays(s => !s)
    }, showMoreDays ? "▲ Show less (6 days)" : "▼ Load more history (30 days)")));
  })()));
}
