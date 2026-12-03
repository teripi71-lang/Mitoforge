const COACH_MEMORY_KEY = id => `mf_coach_memory_${id}`;
const MAX_MEMORY_ENTRIES = 5;
function loadCoachMemory(profileId) {
  if (!profileId) return [];
  try {
    return JSON.parse(mfStore.getItem(COACH_MEMORY_KEY(profileId)) || "[]");
  } catch {
    return [];
  }
}
function saveCoachMemory(profileId, entries) {
  if (!profileId) return;
  try {
    mfStore.setItem(COACH_MEMORY_KEY(profileId), JSON.stringify(entries.slice(-MAX_MEMORY_ENTRIES)));
  } catch {}
}
function buildMemoryContext(profileId) {
  const entries = loadCoachMemory(profileId);
  if (!entries.length) return "";
  return `PRIOR COACHING CONTEXT (last ${entries.length} sessions — reference these explicitly when relevant):
${entries.map((e, i) => `[${i + 1}] ${e.date} — Observation: ${e.observation} | Recommendation: ${e.recommendation} | User commitment: ${e.commitment}`).join("\n")}
When relevant, acknowledge what was discussed previously. If the user made a commitment, check in on it. If you flagged a concern, note whether it has improved.`;
}
async function generateMemorySummary(messages, profile) {
  if (!messages.length) return null;
  const transcript = messages.map(m => `${m.role === "user" ? "User" : "Coach"}: ${m.content}`).join("\n");
  try {
    const res = await mfAI({
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 300,
        system: `You extract exactly three things from a coaching conversation. Respond ONLY with valid JSON, no other text:
{"observation":"The key observation the coach made (1 sentence)","recommendation":"The specific recommendation given (1 sentence)","commitment":"Any commitment or intention the user expressed, or 'none stated' if not applicable (1 sentence)"}`,
        messages: [{
          role: "user",
          content: `Extract the three key elements from this coaching conversation:\n\n${transcript}`
        }]
      })
    });
    const data = await res.json();
    const raw = data.content?.map(c => c.text || "").join("") || "";
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return {
      ...parsed,
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      }),
      profile: profile?.name || "User"
    };
  } catch {
    return null;
  }
}
const ONBOARDING_KEY = "mf_onboarding_complete";
function OnboardingFlow({
  onComplete
}) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({
    name: "",
    age: "",
    currentWeight: "",
    goalWeight: "",
    glp1: "no",
    goal: "recomp"
  });
  const [firstWeek, setFirstWeek] = useState(null);
  const [openingMsg, setOpeningMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const glp1 = profile.glp1 === "yes" || profile.glp1 === "maintaining";
  const step1Valid = profile.name.trim() && profile.age && Number(profile.age) >= 8 && profile.currentWeight && profile.goalWeight;
  const generateFirstWeek = async () => {
    if (!step1Valid) {
      setError("Please fill in all fields.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await mfAI({
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 600,
          system: `You are MitoForge Coach creating a personalized first-week focus for a new user. Be warm, specific, and plain-spoken. No jargon. Respond ONLY with valid JSON:
{"trainingFocus":"First-week training focus, concrete and actionable (2 sentences)","nutritionFocus":"First-week nutrition focus, concrete and actionable (2 sentences)","openingMessage":"Personal opening message by name. Acknowledge GLP-1 if applicable. First action to take. Warm, direct. 3 sentences."}`,
          messages: [{
            role: "user",
            content: `New MitoForge user:
Name: ${profile.name}, Age: ${profile.age}
Current weight: ${profile.currentWeight} lbs, Goal weight: ${profile.goalWeight} lbs
GLP-1 status: ${profile.glp1 === "yes" ? "Active GLP-1 user" : profile.glp1 === "maintaining" ? "Was on GLP-1 — now maintaining" : "Not using GLP-1"}
Primary goal: ${profile.goal}
Generate their personalized first week focus.`
          }]
        })
      });
      if (!res.ok) throw new Error("no-ai");
      const data = await res.json();
      const raw = data.content?.map(c => c.text || "").join("") || "{}";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      if (!parsed || !parsed.trainingFocus) throw new Error("bad-ai");
      setFirstWeek(parsed);
      setOpeningMsg(parsed.openingMessage || "");
      setStep(1);
    } catch {
      // No AI (plain file, no key) or AI failed: continue with a built-in first week.
      const fb = {
        trainingFocus: "Start the Nov 8 plan in ramp mode: 2–3 sets per lift, stopping about 3 reps short of failure. Lift first, then easy Zone 2 on the bike.",
        nutritionFocus: "Hit your protein target every day before anything else, keep net carbs low, and eat fat to fullness with your protein.",
        openingMessage: `${(profile.name || "").trim() || "Welcome"}, your week is loaded: 4 lifts, 1 rowing HIIT and 210 minutes of Zone 2, Monday to Sunday. First action: log today's session, even a short one. ${window.mfAIState && window.mfAIState() === "off" ? "The AI coach is off; add your own API key from the profile menu (🤖 AI Coach) whenever you like." : ""}`
      };
      setFirstWeek(fb);
      setOpeningMsg(fb.openingMessage);
      setStep(1);
    }
    setLoading(false);
  };
  const complete = () => {
    mfStore.setItem(ONBOARDING_KEY, "complete");
    onComplete({
      id: Date.now().toString(),
      name: profile.name.trim(),
      age: Number(profile.age),
      currentWeight: profile.currentWeight,
      goalWeight: profile.goalWeight,
      glp1: profile.glp1,
      glp1Med: profile.glp1Med || "",
      glp1Dose: profile.glp1Dose || "",
      glp1DoseCustom: profile.glp1DoseCustom || "",
      glp1Start: profile.glp1Start || "",
      glp1Day: profile.glp1Day || "",
      goal: profile.goal,
      avoid: DEFAULT_AVOID,
      gender: ""
    });
  };
  const Progress = () => React.createElement("div", {
    className: "onboard-progress"
  }, [0, 1, 2].map(i => React.createElement("div", {
    key: i,
    className: `onboard-pip${step >= i ? " active" : ""}`
  })));
  if (step === 0) return React.createElement("div", {
    className: "onboard-wrap"
  }, React.createElement("div", {
    className: "onboard-step"
  }, React.createElement(Progress, null), React.createElement("div", {
    className: "onboard-title"
  }, "Welcome to", React.createElement("br", null), "Mito", React.createElement("span", {
    style: {
      color: "var(--accent)"
    }
  }, "Forge")), React.createElement("div", {
    "data-testid": "restore-first",
    style: { margin: "12px 0 16px", padding: "14px 16px", background: "#2a140c", border: "2px solid var(--accent)", borderRadius: 8, fontFamily: "var(--font-body)", fontSize: 16, fontWeight: 700, color: "var(--text)", lineHeight: 1.4 }
  }, "If you used MitoForge before, restore your backup or set up Drive Sync first."), React.createElement("div", {
    className: "onboard-sub"
  }, "You're here because you want more control over your health. Let's build something that actually works — for your body, your life, your goals."), React.createElement("div", {
    style: {
      marginBottom: 20,
      background: "#0f1d12",
      border: "1px solid var(--green)",
      borderRadius: 8,
      padding: "16px 18px"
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
  }, "💊 Are you on a GLP-1 medication?"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 12,
      color: "var(--muted)",
      lineHeight: 1.6,
      marginBottom: 12
    }
  }, "Ozempic, Wegovy, Mounjaro, Zepbound, or similar. MitoForge calibrates your plan based on where you are in your journey."), React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, [["yes", "💊 Yes — I currently use GLP-1 medication", "var(--green)", "#0f1d12"], ["maintaining", "🎯 I was on GLP-1 — now maintaining without it", "var(--teal)", "#0f1d1d"], ["considering", "🤔 I'm considering GLP-1 but not yet started", "var(--yellow)", "#1a1a0d"], ["no", "No — I don't use GLP-1 medication", "var(--muted)", "var(--surface)"]].map(([val, label, borderCol, bgCol]) => React.createElement("button", {
    key: val,
    onClick: () => setProfile(p => ({
      ...p,
      glp1: val
    })),
    style: {
      padding: "11px 14px",
      border: `1px solid ${profile.glp1 === val ? borderCol : "var(--border)"}`,
      borderRadius: 4,
      background: profile.glp1 === val ? bgCol : "var(--surface)",
      color: profile.glp1 === val ? borderCol : "var(--muted)",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      cursor: "pointer",
      textAlign: "left",
      transition: "all .15s",
      fontWeight: profile.glp1 === val ? 700 : 400
    }
  }, label))), profile.glp1 === "yes" && React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--green)",
      lineHeight: 1.6,
      padding: "6px 10px",
      background: "#0c170c",
      borderRadius: 4,
      marginBottom: 12
    }
  }, "✓ Your nutrition targets, coaching priorities, and muscle preservation alerts will all be calibrated for active GLP-1 use."), React.createElement("div", {
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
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
  }, "💊 Your GLP-1 Details — helps your coach be specific"), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("label", null, "Medication"), React.createElement("select", {
    value: profile.glp1Med || "",
    onChange: e => setProfile(p => ({
      ...p,
      glp1Med: e.target.value
    }))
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
    value: profile.glp1Dose || "",
    onChange: e => setProfile(p => ({
      ...p,
      glp1Dose: e.target.value,
      glp1DoseCustom: e.target.value === "other_dose" ? profile.glp1DoseCustom || "" : ""
    }))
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
  }, "Other — custom dose")), profile.glp1Dose === "other_dose" && React.createElement("input", {
    type: "text",
    placeholder: "Enter your dose (e.g. 0.4 mg)",
    value: profile.glp1DoseCustom || "",
    onChange: e => setProfile(p => ({
      ...p,
      glp1DoseCustom: e.target.value
    })),
    style: {
      marginTop: 6
    }
  }))), React.createElement("div", {
    className: "form-row form-row-2",
    style: {
      marginBottom: 6
    }
  }, React.createElement("div", null, React.createElement("label", null, "When did you start?"), React.createElement("input", {
    type: "date",
    value: profile.glp1Start || "",
    onChange: e => setProfile(p => ({
      ...p,
      glp1Start: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Injection day (weekly)"), React.createElement("select", {
    value: profile.glp1Day || "",
    onChange: e => setProfile(p => ({
      ...p,
      glp1Day: e.target.value
    }))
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
      lineHeight: 1.6,
      marginTop: 6
    }
  }, "All fields optional — fill in what you know. Your coach uses this to give dose-aware guidance."))), profile.glp1 === "maintaining" && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--teal)",
      marginTop: 10,
      lineHeight: 1.6,
      padding: "6px 10px",
      background: "#0a1414",
      borderRadius: 4
    }
  }, "✓ Your coach will focus on habit-led discipline, appetite management, and protecting the progress you built on GLP-1. Protein targets remain elevated."), profile.glp1 === "considering" && React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--yellow)",
      marginTop: 10,
      lineHeight: 1.6,
      padding: "6px 10px",
      background: "#14140a",
      borderRadius: 4
    }
  }, "✓ Your plan will include education on what to expect, how to prepare, and how to maximize results if you start GLP-1.")), React.createElement("div", {
    style: {
      marginBottom: 16
    }
  }, React.createElement("label", null, "Your first name"), React.createElement("input", {
    type: "text",
    placeholder: "First name",
    value: profile.name,
    onChange: e => setProfile(p => ({
      ...p,
      name: e.target.value
    }))
  })), React.createElement("div", {
    className: "form-row form-row-3",
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", null, React.createElement("label", null, "Age"), React.createElement("input", {
    type: "number",
    min: "8",
    max: "120",
    placeholder: "Age",
    value: profile.age,
    onChange: e => setProfile(p => ({
      ...p,
      age: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Current weight (lbs)"), React.createElement("input", {
    type: "number",
    min: "50",
    placeholder: "Current",
    value: profile.currentWeight,
    onChange: e => setProfile(p => ({
      ...p,
      currentWeight: e.target.value
    }))
  })), React.createElement("div", null, React.createElement("label", null, "Goal weight (lbs)"), React.createElement("input", {
    type: "number",
    min: "50",
    placeholder: "Goal",
    value: profile.goalWeight,
    onChange: e => setProfile(p => ({
      ...p,
      goalWeight: e.target.value
    }))
  }))), React.createElement("div", {
    style: {
      marginBottom: 24
    }
  }, React.createElement("label", {
    style: {
      marginBottom: 8
    }
  }, "Primary goal"), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8
    }
  }, MF_GOALS.map(([val, label]) => React.createElement("button", {
    key: val,
    onClick: () => setProfile(p => ({
      ...p,
      goal: val
    })),
    style: {
      padding: "12px 10px",
      border: `1px solid ${profile.goal === val ? "var(--accent)" : "var(--border)"}`,
      borderRadius: 4,
      background: profile.goal === val ? "#1a0d0a" : "var(--surface)",
      color: profile.goal === val ? "var(--accent)" : "var(--muted)",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      cursor: "pointer",
      textAlign: "center",
      transition: "all .15s"
    }
  }, label)))), error && React.createElement("div", {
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
    onClick: generateFirstWeek,
    disabled: loading
  }, loading ? "Building your plan..." : "Continue →")));
  if (step === 1) return React.createElement("div", {
    className: "onboard-wrap"
  }, React.createElement("div", {
    className: "onboard-step"
  }, React.createElement(Progress, null), React.createElement("div", {
    className: "onboard-title"
  }, "Your First Week,", React.createElement("br", null), profile.name), React.createElement("div", {
    className: "onboard-sub"
  }, "One focus for training. One focus for nutrition. That's it. Everything else comes later."), firstWeek && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 8,
      padding: "18px 20px",
      marginBottom: 14
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--green)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 10
    }
  }, "💪 Training Focus"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, firstWeek.trainingFocus)), React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 8,
      padding: "18px 20px",
      marginBottom: 24
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "#ec4899",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 10
    }
  }, "🥩 Nutrition Focus"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, firstWeek.nutritionFocus))), React.createElement("button", {
    className: "btn btn-teal",
    style: {
      width: "100%",
      justifyContent: "center"
    },
    onClick: () => setStep(2)
  }, "Meet Your Coach →")));
  return React.createElement("div", {
    className: "onboard-wrap"
  }, React.createElement("div", {
    className: "onboard-step"
  }, React.createElement(Progress, null), React.createElement("div", {
    style: {
      width: 56,
      height: 56,
      borderRadius: "50%",
      background: "linear-gradient(135deg,var(--accent),#7c3aed)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      margin: "0 auto 20px",
      fontSize: 24
    }
  }, "🤖"), React.createElement("div", {
    className: "onboard-title",
    style: {
      textAlign: "center"
    }
  }, "Your Coach"), React.createElement("div", {
    style: {
      background: "var(--card)",
      border: "1px solid #3a1a4a",
      borderRadius: 8,
      padding: "20px 22px",
      marginBottom: 24
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 15,
      color: "var(--label)",
      lineHeight: 1.9
    }
  }, openingMsg)), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 11,
      color: "var(--muted)",
      marginBottom: 20,
      textAlign: "center",
      lineHeight: 1.7
    }
  }, "MitoForge provides wellness coaching and educational guidance — not medical advice. Consult your healthcare provider for medical decisions."), React.createElement("button", {
    className: "btn btn-teal",
    style: {
      width: "100%",
      justifyContent: "center"
    },
    onClick: complete
  }, React.createElement(IconCheck, null), " Let's go, ", profile.name)));
}
function GLP1MilestoneScreen({
  profile,
  newTargets,
  onContinue
}) {
  return React.createElement("div", {
    className: "glp1-milestone"
  }, React.createElement("div", {
    className: "glp1-milestone-inner"
  }, React.createElement("div", {
    style: {
      fontSize: 48,
      marginBottom: 16
    }
  }, "🎯"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-head)",
      fontSize: 26,
      fontWeight: 900,
      letterSpacing: 2,
      textTransform: "uppercase",
      color: "#c084fc",
      marginBottom: 14
    }
  }, "A Major Milestone"), React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 15,
      color: "var(--label)",
      lineHeight: 1.9,
      marginBottom: 20,
      textAlign: "left"
    }
  }, "You used GLP-1 as a tool — and now you're ready to move forward without it. That takes real work and real commitment to the habits you've built."), React.createElement("div", {
    style: {
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: "14px 18px",
      marginBottom: 20,
      textAlign: "left"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 12
    }
  }, "How your targets change"), newTargets && [["Protein — stays the same", newTargets.protein + "g", "#ec4899", "Your muscle preservation floor doesn't change."], ["Fat — increases", newTargets.fat + "g", "var(--yellow)", "Hormones, satiety, and nutrient absorption need it."], ["Net carbs — adjusts up", newTargets.netCarbs + "g", "var(--teal)", "Your returning appetite needs a managed ceiling."]].map(([label, val, color, note]) => React.createElement("div", {
    key: label,
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      marginBottom: 2
    }
  }, React.createElement("span", {
    style: {
      color: "var(--label)"
    }
  }, label), React.createElement("span", {
    style: {
      color,
      fontWeight: 700
    }
  }, val)), React.createElement("div", {
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--muted)"
    }
  }, note)))), React.createElement("div", {
    style: {
      background: "#12101f",
      border: "1px solid #3a1a4a",
      borderRadius: 6,
      padding: "14px 18px",
      marginBottom: 24,
      textAlign: "left"
    }
  }, React.createElement("div", {
    style: {
      fontFamily: "var(--font-body)",
      fontSize: 14,
      color: "var(--label)",
      lineHeight: 1.8
    }
  }, React.createElement("strong", {
    style: {
      color: "var(--text)"
    }
  }, "Your coach:"), " Your hunger signals are returning. This is normal. Your job now is to let your trained habits lead, not your appetite. The structure you've built is what makes this transition permanent. Your targets have been updated to support this next phase.")), React.createElement("button", {
    className: "btn btn-teal",
    style: {
      width: "100%",
      justifyContent: "center",
      fontSize: 14
    },
    onClick: onContinue
  }, React.createElement(IconCheck, null), " I understand — moving forward")));
}
