(() => {
  const { levels, chapters, palettes, regions, Sound, Platform, render, rhythmCue, timingWindow, perfectWindow } = window.Echoes;
  const el = id => document.getElementById(id);
  const stage = el("stage");
  const ctx = el("world").getContext("2d");
  const sound = new Sound();
  const dots = [...document.querySelectorAll(".beat-rail i")];
  const stops = [...document.querySelectorAll("#journey li")];
  const chaseDisabledButtons = [...document.querySelectorAll("#touch [data-action=dash], #touch [data-action=chord]")];
  const bindingButtons = [...document.querySelectorAll("[data-binding]")];
  const keyLabels = [...document.querySelectorAll("[data-key-label]")];
  const menuItems = [...document.querySelectorAll(".menu-actions button")];
  const keys = new Set();
  const pointers = new Map();
  const touchDevice = matchMedia("(pointer: coarse)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const portraitSlots = new Map(["回音", "残响", "暗声", "絮语", "泊", "铃", "铄", "柯", "长老"].map((name, index) => [name, index]));
  const defaultBindings = {
    left: "KeyA", right: "KeyD", jump: "Space", dash: "ShiftLeft", interact: "KeyJ", pause: "Escape", fullscreen: "KeyG",
  };
  const bindings = { ...defaultBindings };
  const bindingNames = { left: "左移", right: "右移", jump: "跳跃", dash: "冲刺", interact: "交互", pause: "暂停", fullscreen: "全屏" };
  const alternateKeys = { ArrowLeft: "left", ArrowRight: "right", Enter: "interact" };
  const keyNames = { Space: "空格", ShiftLeft: "Shift", ControlLeft: "Ctrl", Escape: "Esc", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" };
  const colors = { good: "#b3fbd7", perfect: "#fff0ad", miss: "#ffb7c4" };
  const windTravelLabels = { well: "落井", spring: "踩弹簧", ferry: "摆渡" };
  const runningActions = { tide: "开潮闸", magnet: "吸附沙晶", vent: "冷却喷口", climb: "跃上炉壁" };
  const state = {
    mode: "menu", panel: null, chapter: null, index: -1, line: 0, visualTime: 0,
    player: {}, room: null, events: [], devices: [], crumbles: [], wind: null, pendulum: null, pursuit: null,
    movers: [], rider: null, used: new Set(), savedUses: [], swingStarted: null, springAt: -Infinity,
    support: null, windInput: null, interactUntil: 0, retryHint: "", retryUntil: 0,
    windLifted: false, windDashed: false,
    encounter: null, respawn: null, chartTime: 0, ghosts: [], checkpoint: 0,
    forest: null, bloom: null,
    failure: null, feedback: null, assist: false, resonance: 3, practice: false,
    transition: null, dialogueFade: null, cameraX: 0, cameraY: 0, levelStart: null, result: null, records: levels.map(() => null),
    stats: { hits: 0, perfects: 0, judged: 0, retries: 0, time: 0 },
  };
  let audioAnchor = null;
  // Only the current journey owns a replay. Do not write samples into saves.
  const bridgeTrace = [];
  let scheduledTick = 0;
  let lastFrame = null;
  let manual = false;
  let previousFocus = null;
  let pausedSettings = false;
  let bindingTarget = null;
  let calibrationOffset = 0;
  let calibration = null;
  const noteRooms = chapters.filter(c => c.level === 0 && c.type === "walk" && Platform.roomFor(c).note);
  const collected = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem("shuangsheng.plainNotes") ?? "[]");
    if (Array.isArray(saved)) for (const room of noteRooms) if (saved.includes(room.id)) collected.add(room.id);
  } catch { /* Session-only collection is still available. */ }
  const noteCount = () => "风中音符 " + collected.size + "/" + noteRooms.length;

  function readableTime(value) {
    const time = Math.floor(value);
    return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`;
  }

  function medal(stats) {
    const ratio = stats.perfects / stats.judged || 0;
    return ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
  }

  function loadRecords() {
    try {
      const records = JSON.parse(localStorage.getItem("shuangsheng.chapters") ?? "[]");
      if (!Array.isArray(records)) return;
      state.records = state.records.map((_, index) => {
        const value = records[index];
        return value && Number.isFinite(value.time) && value.time >= 0
          && [1, 2, 3].includes(value.stars) ? value : null;
      });
    } catch {
      // The chapter selector can start without stored progress.
    }
  }

  function levelUnlocked(index) {
    return index >= 0 && index < levels.length && state.records.slice(0, index).every(Boolean);
  }

  function updateLevelDetail() {
    const index = Number(el("level-select").value);
    const level = levels[index];
    const best = state.records[index];
    el("level-detail").textContent = level.title + " · " + level.rooms + " 段"
      + (best ? " · 最佳 " + "★".repeat(best.stars) + " " + readableTime(best.time) : "")
      + (index === 0 ? " · " + noteCount() : "");
  }

  function updatePracticeDetail() {
    const room = chapters[Number(el("practice-room").value)];
    if (room.type === "walk") {
      el("practice-detail").textContent = showKeyHints(room.hint);
      return;
    }
    const notes = room.entries.filter(([, action]) => action !== "travel").length;
    el("practice-detail").textContent = room.bpm + " BPM  ·  " + notes + " 个拍点  ·  " +
      (room.mirror ? "向左起跑" : "向右起跑");
  }

  function fillLevelSelector() {
    const select = el("level-select");
    let latest = 0;
    select.replaceChildren(...levels.map((level, index) => {
      const unlocked = levelUnlocked(index);
      if (unlocked) latest = index;
      const option = new Option((index + 1) + " · " + level.name + (unlocked ? "" : "（未解锁）"), index);
      option.disabled = !unlocked;
      return option;
    }));
    select.value = String(latest);
    updateLevelDetail();
  }

  function persist() {
    try {
      localStorage.setItem("shuangsheng.preferences", JSON.stringify({
        assist: state.assist, muted: sound.muted, volume: sound.volume, bindings, calibrationOffset,
      }));
    } catch {
      // The game can also run where storage is disabled.
    }
  }

  function loadPreferences() {
    try {
      const stored = JSON.parse(localStorage.getItem("shuangsheng.preferences") ?? "{}");
      state.assist = stored.assist === true;
      sound.muted = stored.muted === true;
      if (Number.isFinite(stored.volume)) sound.volume = Math.min(1, Math.max(0, stored.volume));
      const saved = Object.keys(defaultBindings).map(action => [action, stored.bindings?.[action]]);
      if (saved.every(([action, code]) => bindableKey(action, code)) && new Set(saved.map(([, code]) => code)).size === saved.length) {
        Object.assign(bindings, Object.fromEntries(saved));
      } else if (stored.dashKey === "ControlLeft") bindings.dash = stored.dashKey;
      if (Number.isFinite(stored.calibrationOffset)) calibrationOffset = Math.max(-0.25, Math.min(0.25, stored.calibrationOffset));
    } catch {
      // Keep the defaults for unavailable or malformed storage.
    }
    el("assist").checked = state.assist;
    el("volume").value = Math.round(sound.volume * 100);
    updateBindingLabels();
    updateSettingLabels();
    updateMuteButton();
  }

  function updateMuteButton() {
    el("mute-btn").setAttribute("aria-pressed", String(sound.muted));
    el("mute-btn").setAttribute("aria-label", sound.muted ? "恢复声音" : "静音");
  }

  function updateSettingLabels() {
    const ms = Math.round(calibrationOffset * 1000);
    el("calibration-label").textContent = "校准 " + (ms > 0 ? "+" : "") + ms + " ms";
    el("reset-calibration").hidden = ms === 0;
  }

  function normalizedKey(code) {
    if (code === "ShiftRight") return "ShiftLeft";
    if (code === "ControlRight") return "ControlLeft";
    return code;
  }

  function bindableKey(action, code) {
    if (typeof code !== "string") return false;
    if (code === "Escape") return action === "pause";
    if (alternateKeys[code]) return code !== "Enter" && alternateKeys[code] === action;
    return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Space|ShiftLeft|ControlLeft|ArrowUp|ArrowDown)$/.test(code);
  }

  function keyLabel(action) {
    const code = bindings[action];
    return keyNames[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "小键盘 ");
  }

  function showKeyHints(text) {
    const touchLabels = { jump: "跳跃键", dash: "冲刺键", interact: "交互键" };
    const chord = touchDevice.matches ? "点「合奏」" : "同时按下 {jump} 和 {interact}";
    return text.replace("{chord}", chord).replace(/\{(jump|dash|interact)\}/g, (_, action) => touchDevice.matches ? touchLabels[action] : keyLabel(action));
  }

  function updateBindingLabels() {
    for (const item of keyLabels) item.textContent = keyLabel(item.dataset.keyLabel);
    for (const button of bindingButtons) {
      const action = button.dataset.binding;
      const label = keyLabel(action);
      button.querySelector("kbd").textContent = label;
      button.setAttribute("aria-pressed", String(bindingTarget === action));
      button.setAttribute("aria-label", bindingNames[action] + " " + label);
    }
    if (state.mode === "story" || state.encounter) {
      const lines = state.encounter?.lines ?? state.chapter.lines;
      el("story-text").textContent = showKeyHints(lines[state.line][1]);
    }
  }

  function showBindingStatus(message, target = null) {
    bindingTarget = target;
    el("binding-status").textContent = message;
    updateBindingLabels();
  }

  function captureBinding(code) {
    const action = bindingTarget;
    if (code === "Escape" && action !== "pause") {
      showBindingStatus("已取消改键。");
      return;
    }
    const existing = keyAction(code);
    if (existing && existing !== action) {
      showBindingStatus(bindingNames[existing] + "已使用这个键，请换一个。", action);
      return;
    }
    if (!bindableKey(action, code)) {
      showBindingStatus("请选择字母、数字、方向键、空格、Shift 或 Ctrl。", action);
      return;
    }
    bindings[action] = code;
    persist();
    showBindingStatus(bindingNames[action] + "已改为 " + keyLabel(action) + "。");
  }

  async function startCalibration() {
    if (sound.muted || sound.volume === 0) {
      el("calibration-status").hidden = false;
      el("calibration-status").textContent = "打开游戏声音后再校准。";
      return;
    }
    sound.unlock();
    if (!sound.context) return;
    try {
      await sound.context.resume();
    } catch {
      return;
    }
    if (state.panel !== "settings" || calibration) return;
    const start = sound.now() + 0.76;
    const beats = Array.from({ length: 8 }, (_, index) => start + index * 0.62);
    calibration = { beats, taps: new Map(), until: beats.at(-1) + 0.36 };
    el("calibrate-btn").disabled = true;
    el("calibration-status").hidden = false;
    el("calibration-status").textContent = "听到提示音就按 " + keyLabel("jump") + " · 0 / 8";
    for (const beat of beats) sound.note(86, beat, 0.11, 0.23, "triangle", true);
  }

  function tapCalibration() {
    const now = sound.now();
    if (now === null) return;
    const index = Math.round((now - calibration.beats[0]) / 0.62);
    const time = calibration.beats[index];
    if (time === undefined || Math.abs(now - time) > 0.27 || calibration.taps.has(index)) return;
    calibration.taps.set(index, now - time);
    el("calibration-status").textContent = "听到提示音就按 " + keyLabel("jump") + " · " + calibration.taps.size + " / 8";
    if (calibration.taps.size === 8) finishCalibration(true);
  }

  function finishCalibration(save) {
    if (save) {
      const taps = [...calibration.taps.values()].sort((a, b) => a - b);
      calibrationOffset = Math.max(-0.25, Math.min(0.25, (taps[3] + taps[4]) / 2));
      persist();
      updateSettingLabels();
    }
    sound.stopTransport();
    calibration = null;
    el("calibrate-btn").disabled = false;
    el("calibration-status").textContent = save ? "已保存八拍误差的中位数" : "请跟随八次提示音，再试一次。";
  }

  function setMode(mode) {
    state.mode = mode;
    stage.dataset.mode = mode;
    el("menu").hidden = mode !== "menu";
    el("story").hidden = mode !== "story";
    el("hud").hidden = !["walk", "rhythm"].includes(mode);
    el("beat-hud").hidden = mode !== "rhythm";
    el("pause-btn").hidden = !["walk", "rhythm", "story"].includes(mode);
    const returning = ["epilogue", "home"].includes(state.chapter?.id);
    const current = state.chapter?.level ?? -1;
    stops.forEach((item, index) => {
      item.classList.toggle("current", current === index);
      item.classList.toggle("past", current > index);
      if (current === index) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    if (state.chapter && ["walk", "rhythm"].includes(mode)) {
      el("area-number").textContent = returning ? "尾声" : `${String(current + 1).padStart(2, "0")} / 05`;
      el("area-label").textContent = regions[state.chapter.region];
      el("room-label").textContent = state.practice ? "练习 · " + state.chapter.title
        : state.chapter.title + " · " + state.chapter.roomNumber + "/" + levels[current].rooms;
    }
    el("hint").textContent = "";
  }

  function enterMenu() {
    if (state.transition) return;
    sound.stopMusic();
    fadeScene(() => {
      closePanel(false, false);
      sound.stopTransport();
      state.index = -1;
      state.chapter = null;
      state.grove = null;
      state.forest = null;
      state.bloom = null;
      state.encounter = null;
      state.dialogueFade = null;
      setMode("menu");
      el("start-btn").focus({ preventScroll: true });
    });
  }

  function fadeScene(midpoint, levelIndex = null) {
    if (state.transition) return;
    const curtain = el("chapter-curtain");
    const timed = !reducedMotion.matches;
    const out = timed ? 0.19 : 0.04;
    state.transition = { phase: "out", elapsed: 0, out, reveal: timed ? 0.26 : 0.07, levelIndex, midpoint };
    curtain.style.opacity = "0";
    curtain.hidden = false;
    el("chapter-card").hidden = true;
    el("stage").setAttribute("aria-busy", "true");
    keys.clear();
    pointers.clear();
    sound.fadeScene(0, out);
  }

  function updateTransition(dt) {
    const transition = state.transition;
    const curtain = el("chapter-curtain");
    transition.elapsed += dt;
    if (transition.phase === "out") {
      curtain.style.opacity = Math.min(1, transition.elapsed / transition.out);
      if (transition.elapsed < transition.out) return;
      transition.midpoint();
      transition.elapsed = 0;
      if (transition.levelIndex !== null) {
        const index = transition.levelIndex;
        const level = levels[index];
        curtain.style.setProperty("--chapter-hue", palettes[level.theme].near);
        el("chapter-kicker").textContent = "第 " + (index + 1) + " 关 · " + level.name;
        el("chapter-title").textContent = level.title;
        el("chapter-intro").textContent = level.intro;
        const card = el("chapter-card");
        card.style.opacity = "0";
        card.hidden = false;
        transition.phase = "title";
        return;
      }
      revealScene(transition);
      return;
    }
    if (transition.phase === "title") {
      el("chapter-card").style.opacity = String(Math.min(1, transition.elapsed / transition.reveal));
      if (transition.elapsed >= 1.65) revealScene(transition);
      return;
    }
    curtain.style.opacity = Math.max(0, 1 - transition.elapsed / transition.reveal);
    if (transition.elapsed < transition.reveal) return;
    curtain.hidden = true;
    el("chapter-card").hidden = true;
    stage.removeAttribute("aria-busy");
    state.transition = null;
    if (rhythmRunning() && !state.panel) transportAt(0);
    if (state.mode === "story") {
      if (state.chapter.image === "rabbit") sound.rabbit();
      if (state.chapter.image === "seed") sound.harmony(true);
    }
  }

  function revealScene(transition) {
    transition.elapsed = 0;
    transition.phase = "in";
    sound.fadeScene(1, transition.reveal);
    if (state.mode === "walk" || state.mode === "story") {
      sound.startMusic(state.chapter);
    }
  }

  function goTo(index, chapterCard = false) {
    if (state.transition) return;
    const chapter = chapters[index];
    if (chapter.type === "rhythm" || chapter.level !== state.chapter?.level) sound.stopMusic();
    fadeScene(() => enterChapter(index), chapterCard ? chapter.level : null);
  }

  function begin(index = 0, practice = false) {
    if (state.transition) return;
    bridgeTrace.length = 0;
    sound.unlock();
    state.stats = { hits: 0, perfects: 0, judged: 0, retries: 0, time: 0 };
    state.levelStart = { ...state.stats };
    state.practice = practice;
    goTo(index, !practice);
  }

  function finishLevel() {
    const level = state.chapter.level;
    const stats = Object.fromEntries(Object.keys(state.stats).map(key => [key, state.stats[key] - state.levelStart[key]]));
    const time = stats.time;
    const stars = medal(stats);
    const old = state.records[level];
    if (!old || stars > old.stars || (stars === old.stars && time < old.time)) {
      state.records[level] = { time, stars };
      try {
        localStorage.setItem("shuangsheng.chapters", JSON.stringify(state.records));
      } catch {
        // The next chapter can still unlock for this session.
      }
    }
    state.result = stats;
    sound.stopMusic();
    fadeScene(() => {
      sound.stopTransport();
      state.feedback = null;
      setMode(level === levels.length - 1 ? "end" : "chapter-clear");
      openPanel("chapter-clear");
    });
  }

  function nextLevel(replay = false) {
    if (state.transition) return;
    const index = state.chapter.level + (replay ? 0 : 1);
    if (index === levels.length) {
      enterMenu();
      return;
    }
    if (replay) state.stats = { ...state.levelStart };
    state.levelStart = { ...state.stats };
    goTo(levels[index].start, true);
  }

  function enterChapter(index) {
    closePanel(false, false);
    sound.stopTransport();
    state.index = index;
    const chapter = chapters[index];
    state.chapter = chapter;
    state.grove = null;
    state.line = 0;
    state.failure = null;
    state.feedback = null;
    state.chartTime = 0;
    state.checkpoint = 0;
    state.resonance = 3;
    state.ghosts = [];
    state.forest = null;
    state.bloom = null;
    state.encounter = null;
    state.dialogueFade = null;
    state.respawn = null;
    state.retryUntil = 0;
    state.pursuit = null;
    state.cameraX = 0;
    state.cameraY = 0;
    state.savedUses = [];
    state.restIndex = -1;
    state.echoAt = null;
    state.noteTaken = collected.has(chapter.id);
    state.streak = 0;
    setMode(chapter.type);
    if (chapter.type === "story") {
      showLine(true);
      fadeDialogue("in");
      el("next-btn").focus({ preventScroll: true });
    } else {
      state.room = Platform.roomFor(chapter);
      state.abilities = Platform.abilitiesFor(chapter);
      state.events = state.room.gates ?? [];
      state.devices = (state.room.devices ?? []).map(device => ({ ...device, done: false, until: 0 }));
      state.player = Platform.createPlayer(state.room.spawn);
      resetObstacles();
      followCamera();
      focusStage();
    }
  }

  function focusStage() {
    stage.tabIndex = -1;
    stage.focus({ preventScroll: true });
  }

  function setVoice(side, name, pose, speaking) {
    const node = el("voice-" + side);
    const slot = portraitSlots.get(name);
    const lead = slot < 3;
    const row = lead ? ({ listen: 0, reach: 1, seed: 2 })[pose ?? "listen"] : Math.floor(slot / 3);
    node.classList.toggle("lead", lead);
    node.classList.toggle("speaking", speaking);
    node.style.setProperty("--pose", (slot % 3) * 50 + "% " + row * 50 + "%");
    node.setAttribute("aria-label", name + (speaking ? "正在说话" : "正在听"));
  }

  function showLine(first = false) {
    const lines = state.encounter?.lines ?? state.chapter.lines;
    const [speaker, text, direction] = lines[state.line];
    const pair = direction?.partner;
    const story = el("story");
    story.dataset.scene = state.chapter.id;
    story.dataset.speaker = speaker;
    el("cast").hidden = !pair;
    if (pair) {
      setVoice("left", "回音", direction.left, speaker === "回音");
      setVoice("right", pair, direction.right, speaker === pair);
    }
    el("speaker").textContent = speaker;
    const fullSong = state.chapter.id === "plain-bank" && state.line === 1 && collected.size === noteRooms.length;
    if (fullSong) sound.plainMelody();
    else if (direction?.cue) sound.riverPhrase(direction.cue);
    el("story-text").textContent = fullSong ? "七个音，一个也没丢。你小时候睡不着，总要我从头再唱一遍。" : showKeyHints(text);
    el("story-page").textContent = (state.line + 1) + "/" + lines.length;
    const comic = el("comic");
    const previous = el("comic-previous");
    const frame = Number.isInteger(direction) ? String(direction) : "";
    const oldFrame = first || comic.hidden ? "" : comic.dataset.frame;
    const frameChanged = frame !== oldFrame;
    comic.hidden = !frame;
    comic.dataset.frame = frame;
    comic.style.opacity = frameChanged && frame ? "0" : "1";
    previous.hidden = !oldFrame || !frameChanged;
    previous.dataset.frame = oldFrame;
    previous.style.opacity = "1";
    el("story").hidden = false;
    el("skip-comic").hidden = state.chapter.id !== "prologue";
    el("story").classList.toggle("shows-comic", Boolean(frame));
    const portrait = el("speaker-portrait");
    const slot = portraitSlots.get(speaker);
    portrait.hidden = Boolean(pair) || slot === undefined;
    if (!portrait.hidden) {
      portrait.style.backgroundPosition = (slot % 3) * 50 + "% " + Math.floor(slot / 3) * 50 + "%";
      portrait.dataset.side = speaker === "回音" ? "left" : "right";
      portrait.setAttribute("aria-label", speaker + "的立绘");
    }
  }

  function fadeDialogue(direction, done) {
    const layer = el("dialogue");
    const from = direction === "in" ? 0 : Number(layer.style.opacity || 1);
    const duration = reducedMotion.matches ? 0.025 : direction === "in" ? 0.21 : 0.17;
    const to = direction === "in" ? 1 : 0;
    state.dialogueFade = { from, to, time: 0, duration, done };
    layer.style.opacity = String(from);
  }

  function updateDialogueFade(dt) {
    const fade = state.dialogueFade;
    fade.time += dt;
    const progress = Math.min(1, fade.time / fade.duration);
    el("dialogue").style.opacity = String(fade.from + (fade.to - fade.from) * progress);
    const comic = el("comic");
    const previous = el("comic-previous");
    if (fade.to === 1) {
      if (!comic.hidden && comic.style.opacity !== "1") comic.style.opacity = String(progress);
      if (comic.hidden && !previous.hidden) previous.style.opacity = String(1 - progress);
    }
    if (progress < 1) return;
    if (fade.to === 1) previous.hidden = true;
    state.dialogueFade = null;
    if (fade.done) fade.done();
  }

  function advanceStory() {
    if ((state.mode !== "story" && !state.encounter) || state.panel || state.transition || state.dialogueFade) return;
    const lines = state.encounter?.lines ?? state.chapter.lines;
    if (state.line + 1 < lines.length) {
      fadeDialogue("out", () => {
        state.line += 1;
        showLine();
        fadeDialogue("in");
      });
      return;
    }
    fadeDialogue("out", () => {
      const planted = state.encounter?.kind === "seed";
      const encounter = Boolean(state.encounter);
      state.encounter = null;
      if (planted) {
        el("story").hidden = true;
        state.player = Platform.createPlayer([517, 268, 1]);
        state.bloom = 0;
        focusStage();
        sound.riverPhrase("together");
      } else if (encounter) {
        state.line = 0;
        el("story").hidden = true;
        focusStage();
      } else moveAhead();
    });
  }

  function openPanel(name) {
    if (name !== "end" && !state.panel && !pausedSettings) previousFocus = document.activeElement;
    if (name === "pause" && rhythmRunning()) {
      if (!state.failure) state.chartTime = currentChartTime();
      sound.stopTransport();
      audioAnchor = null;
    }
    state.panel = name;
    el("panel").hidden = false;
    el("panel-settings").hidden = name !== "settings";
    el("panel-bindings").hidden = name !== "bindings";
    if (name === "bindings") showBindingStatus("选择一个动作，再按下新按键。");
    const results = name === "chapter-clear" || name === "practice-end";
    el("panel-stats").hidden = !results;
    el("panel-notes").hidden = name !== "chapter-clear" || state.chapter?.level !== 0;
    el("panel-notes").textContent = noteCount();
    el("panel-practice").hidden = name !== "practice";
    el("panel-levels").hidden = name !== "levels";
    if (name === "levels") fillLevelSelector();
    if (name === "practice") updatePracticeDetail();
    const last = state.chapter?.level === levels.length - 1;
    el("panel-exit").hidden = name !== "pause" && (name !== "chapter-clear" || last);
    el("panel-preferences").hidden = name !== "pause";
    const options = {
      pause: ["旅程暂停", "继续旅程", "重新开始本段"],
      settings: ["游戏设置", pausedSettings ? "返回暂停" : "完成", ""],
      bindings: ["游戏快捷键", "返回设置", "恢复默认"],
      "chapter-clear": [
        last ? "两个声音，同一阵风" : levels[state.chapter?.level]?.name + " · 通关",
        last ? "返回标题" : "下一关 · " + levels[(state.chapter?.level ?? 0) + 1]?.name,
        "重玩本关",
      ],
      levels: ["选择关卡", "进入本关", "返回标题"],
      practice: ["选段练习", "开始练习", "返回标题"],
      "practice-end": ["练习完成", "再练一次", "返回标题"],
    };
    let [title, primary, secondary] = options[name];
    if (name === "pause" && state.mode === "story") secondary = "";
    el("panel-title").textContent = title;
    el("panel-primary").textContent = primary;
    el("panel-secondary").textContent = secondary;
    el("panel-secondary").hidden = !secondary;
    if (results) {
      const stats = name === "chapter-clear" ? state.result : state.stats;
      const summary = name === "chapter-clear" ? ["节拍评级", "★".repeat(medal(stats))]
        : state.grove ? ["机关练习", "完成"] : ["精准命中", stats.perfects];
      el("panel-stats").replaceChildren(...[["本关用时", readableTime(stats.time)], summary, ["重试", stats.retries]].map(([label, value]) => {
        const group = document.createElement("div");
        const metric = document.createElement("strong");
        metric.textContent = value;
        group.append(metric, label);
        return group;
      }));
    }
    keys.clear();
    pointers.clear();
    el("panel-primary").focus({ preventScroll: true });
  }

  function closePanel(restoreFocus = false, resume = true) {
    if (calibration) finishCalibration(false);
    if (state.panel === "bindings") {
      bindingTarget = null;
      openPanel("settings");
      el("key-settings-btn").focus({ preventScroll: true });
      return;
    }
    if (state.panel === "settings" && pausedSettings) {
      pausedSettings = false;
      openPanel("pause");
      return;
    }
    const wasPaused = state.panel === "pause";
    state.panel = null;
    el("panel").hidden = true;
    if (resume && wasPaused && rhythmRunning() && !state.failure) transportAt(state.chartTime);
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }

  function togglePause() {
    if (state.transition) return;
    if (["pause", "settings", "bindings", "practice", "levels"].includes(state.panel)) {
      closePanel(true);
      return;
    }
    if (["rhythm", "walk", "story"].includes(state.mode)) openPanel("pause");
  }

  function held(action) {
    for (const code of keys) if (keyAction(code) === action) return true;
    for (const pointer of pointers.values()) if (pointer === action) return true;
    return false;
  }

  function keyAction(code) {
    const normalized = normalizedKey(code);
    for (const action in bindings) if (bindings[action] === normalized) return action;
    return alternateKeys[code];
  }

  function release(action) {
    if (action === "jump" && !held("jump") && !state.transition && !state.panel && !state.encounter
      && ["walk", "rhythm"].includes(state.mode) && (!state.pursuit || state.pursuit.phase === "safe")) {
      Platform.releaseJump(state.player);
    }
  }

  function followCamera(dt) {
    const { player, room } = state;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const ease = (from, to, rate) => dt === undefined || Math.abs(to - from) < 0.2
      ? to : from + (to - from) * (1 - Math.exp(-dt * rate));
    if (dt === undefined) state.view = { lead: 0, floor: player.y, drop: 0, drift: 0 };
    const view = state.view;
    const calm = reducedMotion.matches;
    const falling = player.vy > 270 && player.y > view.floor + 15;
    // Stay on the takeoff level through short hops. Follow real ascents and look into long drops.
    if (player.grounded) view.floor = player.y;
    else view.floor = clamp(view.floor, player.y - 24, player.y + 48);
    view.lead = ease(view.lead, calm ? 0 : clamp(player.vx * 0.39, -82, 82), 6);
    view.drop = ease(view.drop, !calm && falling ? clamp(player.vy * 0.12, 0, 62) : 0, 9);
    view.drift = ease(view.drift, calm || room.width ? 0 : (player.x - 320) * 0.11, 4);
    const x = player.x - 320 + view.lead;
    const y = view.floor - (room.width ? 190 : 215) + view.drop;
    const riverView = state.chapter.duet ? 148 : 0;
    state.cameraX = clamp(ease(state.cameraX, x, 9), 0, (room.width ?? 640) - 640 + riverView);
    state.cameraY = clamp(ease(state.cameraY, y, falling ? 14 : 9), 0, (room.height ?? 360) - 360);
  }

  function readWind() {
    const wind = state.room.wind;
    if (!wind) return null;
    const changed = wind.turn !== undefined ? state.pursuit.wind : state.devices[wind.device].done;
    return { area: wind.area, force: changed ? wind.after : wind.before, changed, crest: wind.crest,
      dashY: wind.dashY, takeoff: wind.takeoff, shear: changed ? wind.shear : undefined };
  }

  function resetObstacles() {
    if (state.chapter.id === "forest-b") bridgeTrace.length = 0;
    if (state.chapter.run === "forest") {
      state.forest = {
        replay: Boolean(state.chapter.mirror && bridgeTrace.length > 1),
        guide: null, trail: [], finaleAt: null,
      };
    }
    state.noteCarried = false;
    state.buds = (state.room.buds ?? []).map(([x, y]) => ({ x, y, ready: true }));
    state.reply = null;
    state.echoAt = null;
    const checkpoint = state.checkpoint > 0 && state.room.checkpoint;
    state.pursuit = state.room.stops ? { phase: "ready", swept: checkpoint ? checkpoint.block - 1 : -1, front: null, wind: Boolean(checkpoint) } : null;
    state.crumbles = (state.room.crumbles ?? []).map(platform => ({ ...platform, phase: "solid", until: 0 }));
    state.used = new Set(state.savedUses);
    state.grove = state.room.grove ? new window.Echoes.Grove(state, sound) : null;
    state.support = null;
    state.windInput = null;
    state.interactUntil = 0;
    state.windLifted = false;
    state.windDashed = false;
    state.springAt = -Infinity;
    state.swingStarted = null;
    state.rider = null;
    state.movers = (state.room.movers ?? []).map(mover => {
      const open = mover.kind === "wall" && checkpoint && (state.used.has("switch")
        || (mover.coreBeat !== undefined && state.events[state.checkpoint]?.beat > mover.coreBeat));
      const moving = mover.kind === "wall" && state.devices.some(device => device.kind === "lever" && device.done);
      return { ...mover, rect: [...(open ? mover.to : mover.from), ...mover.size],
        duration: mover.beats ? mover.beats * beatLength() : mover.duration,
        started: moving ? state.visualTime : null, fraction: open ? 1 : 0, carried: 0 };
    });
    state.wind = readWind();
    state.pendulum = state.room.pendulum ? Platform.pendulumAt(state.room.pendulum, 0) : null;
  }

  function updateObstacles(dt) {
    const time = state.visualTime;
    state.wind = readWind();
    for (const platform of state.crumbles) {
      if (platform.phase === "solid" || time < platform.until) continue;
      if (platform.phase === "cracking") {
        platform.phase = "fallen";
        platform.fellAt = time;
        platform.until = time + 1.7;
        sound.crumble(true);
      } else {
        const [x, y, width, height] = state.room.blocks[platform.index];
        const player = state.player;
        if (player.x + 5.5 > x && player.x - 5.5 < x + width && player.y > y && player.y - 20 < y + height) continue;
        platform.phase = "solid";
      }
    }
    if (!state.room.pendulum || state.swingStarted === null) return;
    const age = Math.max(0, time - state.swingStarted);
    state.pendulum = Platform.pendulumAt(state.room.pendulum, age);
    const half = state.pendulum.period / 2;
    if (Math.floor(age / half) > Math.floor(Math.max(0, age - dt) / half)
      && Math.hypot(state.player.x - state.pendulum.x, state.player.y - state.pendulum.y) < 190) {
      sound.pendulum(Math.floor(age / half) % 2 === 0);
    }
  }

  function touchCrumble(support) {
    if (!support) return;
    const platform = state.crumbles.find(item => item.phase === "solid" && state.room.blocks[item.index] === support);
    if (!platform) return;
    platform.phase = "cracking";
    platform.touchedAt = state.visualTime;
    platform.until = platform.fallBeat === undefined ? state.visualTime + platform.delay : visualTimeAtBeat(platform.fallBeat);
    if (platform.mark) state.used.add(platform.mark);
    sound.crumble(false);
  }

  // The first chapter uses a free-running call and response before the chase.
  // Its pulse follows game time so pausing never eats an answer.
  function answerBell() {
    if (!state.reply) {
      state.reply = { next: state.visualTime + 0.86, last: -Infinity, hint: "", until: 0, tolerance: state.assist ? 0.24 : 0.16 };
      sound.note(79, sound.now(), 0.5, 0.17, "bells");
      return false;
    }
    const pulse = state.reply;
    const delta = Math.abs(pulse.next - state.visualTime) < Math.abs(state.visualTime - pulse.last)
      ? state.visualTime - pulse.next : state.visualTime - pulse.last;
    if (Math.abs(delta) <= pulse.tolerance) {
      state.reply = null;
      sound.harmony(false);
      return true;
    }
    pulse.hint = delta < 0 ? "早了一点，等双环重合" : "晚了一点，下一声再试";
    pulse.until = Math.min(state.visualTime + 0.6, pulse.next - 0.1);
    return false;
  }

  function updatePlain(support) {
    const { player, room, chapter, visualTime, reply } = state;
    if (reply) reply.tolerance = state.assist ? 0.24 : 0.16;
    if (reply && visualTime >= reply.next) {
      reply.last = reply.next;
      reply.next += 0.86;
      sound.note(60, sound.now(), 0.38, 0.17, "bells");
    }
    for (const bud of state.buds) {
      if (support) bud.ready = true;
      if (!bud.ready || Math.hypot(player.x - bud.x, player.y - 12 - bud.y) > 26) continue;
      bud.ready = false;
      player.dash = player.dashBuffer = 0;
      player.dashes = 1;
      player.airUsed = false;
      player.vx = Math.sign(player.vx || player.facing) * 182;
      Platform.bounce(player, 265);
      Platform.burst(player, "activate", bud.x, bud.y);
      sound.spring();
    }
    if (room.note && !state.noteTaken) {
      const [x, y] = room.note;
      if (!state.noteCarried && Math.hypot(player.x - x, player.y - 12 - y) < 19) {
        state.noteCarried = true;
        Platform.burst(player, "activate", x, y);
        sound.note(81, sound.now(), 0.24, 0.13, "bells");
      }
      if (state.noteCarried && support && player.grounded && !state.crumbles.some(b => room.blocks[b.index] === support)) {
        state.noteCarried = false;
        state.noteTaken = true;
        collected.add(chapter.id);
        try { localStorage.setItem("shuangsheng.plainNotes", JSON.stringify([...collected])); } catch { /* session only */ }
        sound.plainMelody(noteRooms.indexOf(chapter));
        Platform.burst(player, "activate", player.x, player.y - 16);
      }
    }
    if (!support || !player.grounded || !room.rest) return;
    const rest = room.rest.findIndex(([block]) => room.blocks[block] === support);
    if (rest <= state.restIndex) return;
    const [, x, facing, requiredDevices = 0] = room.rest[rest];
    if (state.devices.slice(0, requiredDevices).some(d => !d.done)) return;
    state.restIndex = rest;
    state.respawn = [x, support[1], facing];
    state.savedUses = [...state.used];
    Platform.burst(player, "activate", x, support[1] - 13);
    sound.note(72, sound.now(), 0.21, 0.082, "bells");
  }

  function requirement() {
    return state.room.required?.find(([key]) => !state.used.has(key))?.[1] ?? "";
  }

  function moveMachinery() {
    for (const mover of state.movers) {
      if (mover.started === null) continue;
      const endPause = mover.rest ?? (mover.kind === "wall" ? 0.85 : 0.57);
      const period = 2 * mover.duration + 2 * endPause;
      const elapsed = Math.max(0, state.visualTime - mover.started);
      const phase = elapsed % period;
      const travel = mover.once ? Math.min(1, elapsed / mover.duration)
        : Math.max(0, Math.min(1, Math.min(phase, period - phase - endPause) / mover.duration));
      const fraction = travel * travel * (3 - 2 * travel);
      const x = mover.from[0] + (mover.to[0] - mover.from[0]) * fraction;
      const y = mover.from[1] + (mover.to[1] - mover.from[1]) * fraction;
      if (mover === state.rider && state.player.grounded) {
        const offset = x - mover.rect[0];
        state.player.x += offset;
        state.player.y += y - mover.rect[1];
        mover.carried += Math.abs(offset);
        if (mover.carried >= Math.abs(mover.to[0] - mover.from[0]) * 0.72) state.used.add("ferry");
      }
      mover.rect[0] = x;
      mover.rect[1] = y;
      mover.fraction = fraction;
    }
  }

  function touchMachinery(support, previousX, previousY) {
    const { player, room, wind } = state;
    if (wind?.changed && !player.grounded && player.vy < 0 && previousY > wind.crest && player.y <= wind.crest
      && Platform.inAirArea(player, wind.area)) {
      if (room.wind.landing === undefined) state.used.add("wind");
      else if (player.airUsed) state.windLifted = true;
    }
    if (room.wind?.landing !== undefined) {
      if (state.windLifted && player.airUsed && player.dash && player.vx < 0 && Platform.inAirArea(player, wind?.shear?.area)) {
        state.windDashed = true;
      }
      if (support) {
        if (state.windDashed && support === room.blocks[room.wind.landing]) state.used.add("wind");
        state.windLifted = false;
        state.windDashed = false;
      }
    }
    state.rider = state.movers.find(mover => mover.kind === "ferry" && mover.rect === support) ?? null;
    if (state.rider?.started === null && !state.rider.beats) {
      state.rider.started = state.visualTime;
      sound.pendulum(true);
    }
    for (const mover of state.movers) {
      if (mover.kind !== "wall" || mover.started === null || mover.coreBeat !== undefined) continue;
      const [x, y, width, height] = mover.rect;
      const passed = mover.pass === -1 ? previousX >= x - 4 && player.x < x - 4
        && player.y >= mover.passBand[0] && player.y <= mover.passBand[1]
        : previousX <= x + width + 4 && player.x > x + width + 4;
      if (passed && player.y - 20 >= y + height - 0.1) {
        state.used.add("wall");
      }
    }
    if (!support) return;
    const relay = state.devices.find(device => device.mark && device.bridge === support && device.until > state.visualTime);
    if (relay) state.used.add(relay.mark);
    if (state.swingStarted === null && room.pendulum && support === room.blocks[room.pendulum.trigger]) {
      state.swingStarted = room.pendulum.triggerBeat === undefined ? state.visualTime : visualTimeAtBeat(room.pendulum.triggerBeat);
      state.used.add("pendulum");
      sound.pendulum(false);
    }
    const spring = room.springs?.find(item => player.y === item.y && Math.abs(player.x - item.x) < item.radius + 4);
    if (spring) {
      if (state.pursuit && !reachWindTravel("spring")) return;
      Platform.bounce(player, spring.speed);
      state.used.add("spring");
      state.springAt = state.visualTime;
      sound.spring();
    }
  }

  function rhythmRunning() {
    return state.mode === "rhythm" && (!state.pursuit || state.pursuit.phase === "running");
  }

  function visualTimeAtBeat(beat) {
    return state.visualTime + beat * beatLength() - state.chartTime;
  }

  function windTravel(target) {
    return state.events.find(event => event.target === target);
  }

  function loseWindMark(event) {
    if (event.type !== "travel") {
      const reason = event.miss || "漏拍";
      lose("第 " + event.beat + " 拍 · " + reason, state.checkpoint, true);
      if (!event.miss) state.failure.lateEvent = event;
      state.feedback.label = reason;
      return;
    }
    const action = windTravelLabels[event.target];
    lose("第 " + event.beat + " 拍" + action + "失误 · 回到检查点", state.checkpoint, event.type !== "travel");
  }

  function reachWindTravel(target) {
    const event = windTravel(target);
    if (event?.status !== "route") return true;
    if (Math.abs(state.chartTime - event.time) > 0.28 * beatLength()) {
      loseWindMark(event);
      return false;
    }
    event.status = "passed";
    return true;
  }

  function startPursuit(beat = 0) {
    state.pursuit.phase = "running";
    transportAt(beat * beatLength());
    queueBeats();
    updatePursuit();
  }

  function mirrorPoint(time) {
    if (!state.forest.replay) return Platform.forestPoint(state.room, time);
    // Samples are sorted by the chart clock, not render frames.
    let lo = 0, hi = bridgeTrace.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (bridgeTrace[mid].time > time) hi = mid;
      else lo = mid;
    }
    const a = bridgeTrace[lo], b = bridgeTrace[hi];
    const t = Math.max(0, Math.min(1, (time - a.time) / (b.time - a.time)));
    return { x: state.room.width - (a.x + (b.x - a.x) * t), y: a.y + (b.y - a.y) * t,
      grounded: t < 0.5 ? a.grounded : b.grounded };
  }

  function updateForest(beat) {
    const { chapter, room, forest, pursuit, chartTime } = state;
    const pulse = beatLength();
    // Separate the dangerous edge of the storm from the friendly figure.
    const lag = 1.65 - Math.min(1, beat / 18) * 0.65;
    const push = state.feedback?.action === "chord" ? Math.max(0, 1 - (state.visualTime - state.feedback.since)) : 0;
    const edge = Platform.forestPoint(room, chartTime - (lag + push * 1.4) * pulse);
    pursuit.front = { x: edge.x, y: edge.y - 11, vx: room.direction, vy: 0, radius: 23 };
    if (chapter.mirror) {
      forest.trail = Array.from({ length: 17 }, (_, i) =>
        mirrorPoint(Math.min(chapter.length, beat + i * 0.115) * pulse));
      forest.guide = forest.trail[8];
    } else {
      const behind = chapter.duet ? 0.48 : lag - 0.46;
      forest.guide = Platform.forestPoint(room, chartTime - behind * pulse);
    }
  }

  function updatePursuit() {
    const pursuit = state.pursuit;
    if (pursuit?.phase !== "running") return;
    const beat = state.chartTime / beatLength();
    const stops = state.room.stops;
    const before = pursuit.swept;
    while (pursuit.swept + 2 < stops.length && beat >= stops[pursuit.swept + 2].beat) pursuit.swept += 1;
    if (pursuit.swept !== before) sound.crumble(true);
    if (state.forest) {
      updateForest(beat);
      return;
    }
    const from = stops[pursuit.swept + 1];
    const to = stops[pursuit.swept + 2] ?? from;
    const t = from === to ? 0 : (beat - from.beat) / (to.beat - from.beat);
    pursuit.front = {
      radius: 23,
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      vx: to.x - from.x, vy: to.y - from.y,
    };
  }

  function landInPursuit(support) {
    const pursuit = state.pursuit;
    if (!pursuit || pursuit.phase === "safe" || !support) return;
    const index = state.room.blocks.indexOf(support);
    if (index < 1) return;
    const checkpoint = state.room.checkpoint;
    if (pursuit.phase === "ready") {
      if (state.checkpoint && checkpoint?.resumeBeat !== undefined) {
        if (index !== checkpoint.block || state.player.x < checkpoint.startX) return;
        startPursuit(checkpoint.resumeBeat);
      } else {
        if (state.checkpoint || index !== 1) {
          if (!state.checkpoint) lose("先踏上起拍台");
          return;
        }
        const direction = state.room.direction ?? 1;
        if ((state.player.x - state.room.startX) * direction < 0) return;
        startPursuit();
      }
    }
    if (index === state.room.wind?.turn) pursuit.wind = true;
    const next = nextEvent();
    if (next && index > next.block) {
      lose("跳过了拍点 · 回到检查点");
      return;
    }
    if (index === checkpoint?.block && !state.checkpoint) {
      const missing = state.room.required?.find(([key]) => checkpoint.needs?.includes(key) && !state.used.has(key));
      if (missing) {
        lose(missing[1] + " · 回到起跑处");
        return;
      }
      state.checkpoint = state.events.findIndex(event => event.block === index);
      state.savedUses = [...state.used];
      sound.pendulum(true);
    }
    if (index === state.room.blocks.length - 1 && state.chartTime + 1e-7 >= state.chapter.length * beatLength()) {
      if (requirement()) {
        lose(requirement() + " · 回到检查点");
        return;
      }
      pursuit.phase = "safe";
      pursuit.front = null;
      if (state.forest) {
        state.forest.guide = null;
        state.forest.trail = [];
        if (state.chapter.duet) state.forest.finaleAt = state.visualTime;
      }
      sound.stopTransport();
      audioAnchor = null;
      if (state.chapter.duet) sound.plainMelody();
      else sound.windClear();
    }
  }

  function updateStage(dt) {
    if (state.failure) {
      if (state.visualTime >= state.failure.until) restartRoom();
      else if (state.visualTime < state.failure.scatterAt && (state.failure.collapse || state.failure.impact)) {
        const player = state.player;
        player.vy = Math.min(665, player.vy + dt * 1080);
        player.x = Math.max(9, Math.min((state.room.width ?? 640) - 9, player.x + player.vx * dt));
        player.vx *= 1 - Math.min(1, dt * 9);
        player.y = Math.min((state.room.height ?? 360) + 29, player.y + player.vy * dt);
        state.failure.x = player.x;
        state.failure.y = Math.min(player.y - 12, state.cameraY + 334);
        Platform.animate(player, dt);
      }
      return;
    }
    if (rhythmRunning()) updateRhythm(dt);
    if (state.failure) return;
    if (state.grove?.animate(state,dt,movementDirection(),reducedMotion.matches)) {
      followCamera(dt);
      return;
    }

    updateObstacles(dt);
    updatePursuit();
    moveMachinery();
    const blocks = state.room.blocks.filter((_, index) =>
      index > (state.pursuit?.swept ?? -1)
      && !state.crumbles.some(platform => platform.index === index && platform.phase === "fallen"));
    state.grove?.solids(state, blocks);
    for (const event of state.events) if (event.plate && event.status !== "pending") blocks.push(event.plate);
    for (const event of state.events) {
      if (!event.crossing || event.block <= state.pursuit.swept) continue;
      blocks.push(event.crossing.bank);
      if (event.status !== "pending") blocks.push(event.crossing.deck);
    }
    for (const mover of state.movers) blocks.push(mover.rect);
    for (const device of state.devices) {
      if (device.kind !== "relay") continue;
      if (device.until > state.visualTime) blocks.push(device.bridge);
      else {
        blocks.push(device.door);
        if (device.until > 0) {
          device.until = 0;
          if (Platform.harmed(state.player, [device.door], state.room.height)) {
            const label = device.mark?.startsWith("tide-") ? "潮闸闭合 · 回到检查点"
              : device.beatLocked ? "闸门闭合 · 回到风井入口" : "闸门闭合 · 回到操作台";
            lose(label);
            return;
          }
        }
      }
    }
    const { x: previousX, y: previousY } = state.player;
    const previousSupport = state.support;
    const riding = state.rider?.beats && state.rider.fraction < 1;
    // Keep the rider on the descending deck as it pulls away from the overlapping pier.
    const support = Platform.move(state.player, dt, {
      direction: riding ? 0 : movementDirection(),
      jumpHeld: state.pursuit?.phase !== "running" && held("jump"),
      wind: state.wind, width: state.room.width, free: state.mode === "walk", hazards: state.room.hazards,
    }, state.abilities, riding ? [state.rider.rect] : blocks);
    state.support = support;
    const well = state.room.checkpoint;
    if (well && well.resumeBeat === undefined && previousSupport === state.room.blocks[well.block] && !support) {
      const mark = windTravel("well");
      if (state.player.x >= previousSupport[0]) {
        loseWindMark(mark);
        return;
      }
      if (state.pursuit.phase === "ready" && state.checkpoint) startPursuit(mark.beat);
      if (!reachWindTravel("well")) return;
    }
    touchCrumble(support);
    touchMachinery(support, previousX, previousY);
    if (state.failure) return;
    landInPursuit(support);
    if (state.chapter.id === "forest-b" && state.pursuit.phase === "running"
      && (!bridgeTrace.length || state.chartTime - bridgeTrace.at(-1).time >= 1 / 60)) {
      const { x, y, grounded } = state.player;
      bridgeTrace.push({ time: state.chartTime, x, y, grounded });
    }
    followCamera(dt);
    if (state.failure) return;
    const front = state.pursuit?.front;
    if (state.forest && state.events.some(e => e.thorns && e.status === "pending" &&
      Platform.harmed(state.player, [e.thorns], state.room.height))) {
      lose("荆棘未破 · 双色环合拢时合奏", state.checkpoint, false, -1);
    } else if (front && Math.hypot(state.player.x - front.x, state.player.y - 10 - front.y) < front.radius) {
      const danger = state.forest ? "被风暴追上了" : state.room.waveChase ? "被魔法波追上了" : "追风赶上了";
      lose(danger + (state.room.checkpoint && state.checkpoint ? " · 回到检查点" : " · 回到起跑处"),
        state.checkpoint, false, Math.sign(front.vx) || 1);
    } else if (state.swingStarted !== null && state.visualTime >= state.swingStarted && Platform.hitsPendulum(state.player, state.pendulum)) {
      const direction = Math.sign(state.player.x - state.pendulum.x) || -state.player.facing;
      lose(state.room.checkpoint && state.checkpoint ? "被摆铃撞落 · 回到风井入口" : "被摆铃撞落 · 回到检查点", state.checkpoint, false, direction);
    } else if (state.player.y > (state.room.height ?? 360) + 40) {
      lose("跌落 · 回到检查点");
    } else if (state.devices.some(device => device.kind === "vent" && device.until <= state.visualTime
      && Platform.harmed(state.player, [device.hazard], state.room.height))) {
      lose("碰到喷口蒸汽 · 回到检查点", state.checkpoint, false, -1);
    } else if (Platform.harmed(state.player, Platform.activeHazards(state.room, state.pursuit?.swept), state.room.height)) {
      lose("撞上尖刺 · 回到检查点");
    } else if (state.movers.some(mover => mover.kind === "wall" && Platform.harmed(state.player, [mover.rect], state.room.height))) {
      lose("滑墙合拢 · 回到拉杆处");
    }
    if (state.mode === "walk" && !state.failure) {
      state.grove?.afterMove(state, support);
      if (state.chapter.level === 0) updatePlain(support);
      if (state.visualTime < state.interactUntil) interact();
      for (const spark of state.player.sparks) {
        if (!spark.played) {
          sound.motion(spark.kind);
          spark.played = true;
        }
      }
    }
  }

  function nextDevice() {
    return state.devices.find(device => !device.done);
  }

  function nearbyDevice() {
    const next = nextDevice();
    return state.devices.find(device =>
      !device.beatLocked && (device === next || (device.done && device.kind === "relay")) && near(device, 29, 26));
  }

  function interactionTarget() {
    const swap = state.grove?.target(state);
    if (swap) return swap;
    const device = nearbyDevice();
    if (device) return device;
    if (atExit()) return { kind: "exit", x: state.room.exit[0], y: state.room.exit[1] };
    const anchor = state.room.magnet;
    if (state.abilities.magnet && Platform.canMagnet(state.player, anchor)) {
      return { kind: "magnet", x: anchor[0], y: anchor[1] };
    }
  }

  function interact() {
    const target = interactionTarget();
    if (!target) return;
    state.interactUntil = 0;
    if (target.kind === "exit") completeRoom();
    else if (target.kind === "swap") state.grove.startSwap(state,target);
    else if (target.kind === "magnet") {
      Platform.magnet(state.player, state.room.magnet);
      sound.action("interact", state.index % 4);
    } else activateDevice(target);
  }

  function activateDevice(device) {
    if (device.needs?.some(key => !state.used.has(key))) return;
    state.player.pose.reach = 0.21;
    if (device.kind === "echo" && !answerBell()) return;
    Platform.burst(state.player, "activate", device.x, device.y - 16);
    device.done = true;
    state.respawn = [device.x, device.y, device.facing ?? 1];
    state.echoSource = device;
    state.savedUses = [...state.used];
    if (device.kind === "echo") {
      state.echoAt = state.visualTime;
      return;
    }
    if (device.kind === "bell") {
      if (state.chapter.level === 0) state.echoAt = state.visualTime;
      state.wind = readWind();
      sound.memory(device.tone);
      return;
    }
    if (device.kind === "relay") {
      device.until = state.visualTime + device.seconds;
      sound.action("interact", state.devices.indexOf(device));
      return;
    }
    if (device.kind === "lever") {
      state.movers.find(mover => mover.kind === "wall").started = state.visualTime;
      sound.pendulum(true);
      return;
    }
    state.encounter = device;
    state.line = 0;
    keys.clear();
    pointers.clear();
    showLine(true);
    fadeDialogue("in");
    el("next-btn").focus({ preventScroll: true });
    if (device.kind === "seed") sound.harmony(true);
    else sound.memory(device.tone);
  }

  function nextEvent() {
    return state.events.find(event => event.status === "pending");
  }

  function near(event, xRange, yRange) {
    const player = state.player;
    return Math.abs(event.x - player.x) <= xRange && Math.abs(event.y - player.y) <= yRange;
  }

  function atExit() {
    const [x, y] = state.room.exit;
    return near({ x, y }, 26, 22) && (state.pursuit ? state.pursuit.phase === "safe" : !nextEvent()) && !nextDevice() && !requirement();
  }

  function completeRoom() {
    state.stats.hits += state.events.filter(event => ["good", "perfect"].includes(event.status)).length;
    state.stats.perfects += state.events.filter(event => event.status === "perfect").length;
    state.stats.judged += state.events.filter(event => event.type !== "travel").length;
    if (state.practice) {
      sound.stopMusic();
      fadeScene(() => {
        sound.stopTransport();
        setMode("end");
        openPanel("practice-end");
      });
    } else {
      moveAhead();
    }
  }

  function moveAhead() {
    const next = chapters[state.index + 1];
    if (!next || next.level !== state.chapter.level) finishLevel();
    else goTo(state.index + 1);
  }

  function beatLength() {
    return 60 / state.chapter.bpm;
  }

  function currentChartTime() {
    const now = manual ? null : sound.now();
    return now === null || audioAnchor === null ? state.chartTime : now - audioAnchor;
  }

  function transportAt(time) {
    sound.stopTransport();
    state.chartTime = time;
    const now = manual ? null : sound.now();
    audioAnchor = now === null ? null : now - time;
    scheduledTick = Math.ceil(time / beatLength() * 2 - 0.000001);
  }

  function queueBeats() {
    const now = sound.now();
    if (now === null) return;
    const subdivision = beatLength() / 2;
    const lastTick = state.chapter.length * 2;
    while (scheduledTick <= lastTick && scheduledTick * subdivision <= state.chartTime + 0.085) {
      const when = scheduledTick * subdivision;
      if (when >= state.chartTime - 0.12) {
        sound.beat(scheduledTick / 2, now + Math.max(0, when - state.chartTime), state.chapter, state.streak);
      }
      scheduledTick += 1;
    }
  }

  function accept(event, result) {
    event.status = result;
    state.streak = result === "perfect" ? state.streak + 1 : 0;
    if (event.type === "interact" || event.type === "chord") state.player.pose.reach = 0.21;
    const index = state.events.indexOf(event);
    const final = event.role === "final";
    state.feedback = {
      type: final ? "harmony" : result,
      judgment: result, action: event.type,
      label: result === "perfect" ? "PERFECT" : result === "good" ? "good" : "共鸣补位",
      color: colors[result] ?? colors.good,
      since: state.visualTime, x: event.x, y: event.y - 56, surfaceY: event.y, seed: state.index * 100 + index,
    };
    if (event.target === "bridge") {
      const relay = state.devices.find(device => device.beatLocked);
      relay.done = true;
      relay.until = visualTimeAtBeat(event.beat + relay.openBeats);
    } else if (state.room.gateSwitch && event.type === "interact") {
      state.used.add("switch");
      state.movers.find(mover => mover.kind === "wall").started = visualTimeAtBeat(event.beat);
    } else if (event.role === "tide" || event.role === "vent") {
      const device = state.devices.find(item => item.beat === event.beat);
      device.done = true;
      device.until = visualTimeAtBeat(event.beat + device.openBeats);
    } else if (event.crossing) {
      event.litAt = state.visualTime;
    } else if (state.chapter.run && event.type === "interact" && event.role !== "magnet") {
      state.movers.find(mover => mover.coreBeat === event.beat).started = visualTimeAtBeat(event.beat);
    }
    if (event.type === "chord") {
      event.brokenAt = state.visualTime;
      sound.harmony(final);
    }
  }

  function movementDirection() {
    return Number(held("right")) - Number(held("left"));
  }

  function atWindMark(event) {
    return state.player.grounded && state.support === event.support && near(event, 22, 1)
      && (event.type === "interact" || movementDirection() === event.direction);
  }

  function hitWindMark(event, error) {
    if (!atWindMark(event)) {
      event.miss = "保持方向到拍点";
      return;
    }
    if (event.anchor && !Platform.magnet(state.player, event.anchor, true)) return;
    if (event.type !== "interact") {
      Platform.leap(state.player, event.speed);
      const wind = state.room.wind;
      if (event.block === wind?.turn) state.player.vx = wind.turnPush;
    }
    const result = error <= perfectWindow(event.type, true) ? "perfect" : "good";
    if (state.chapter.run === "forest") sound.forestHit(state.chapter, state.events.indexOf(event));
    else if (state.chapter.run) sound.action(event.type, state.events.indexOf(event), false, state.chapter.mirror);
    else sound.windHit(event.block - 1, result === "perfect", event.type === "interact");
    accept(event, result);
    if (event.type === "interact" && !event.anchor) Platform.burst(state.player, "activate", event.x, event.y - 16);
    if (result === "good" && event.type !== "chord") state.feedback.label = "GOOD · " + timingText(event.offset);
  }

  function timingText(offset) {
    const ms = state.practice ? " " + Math.round(Math.abs(offset) * 1000) + " ms" : "";
    return (offset < 0 ? "偏早" : "偏晚") + ms;
  }

  function pressWindMark(action, allowChord) {
    const event = nextEvent();
    if (!event || state.windInput) return;
    if (!["jump", "interact", "chord"].includes(action)) return;
    const now = currentChartTime();
    const delta = now - event.time;
    let error = Math.abs(delta - calibrationOffset);
    const window = timingWindow(event.type, state.assist, true);
    if (error > 0.25) return;
    if (event.type !== action && !(event.type === "chord" && allowChord)) {
      event.miss = event.type === "jump" ? "需要跳跃" : event.type === "chord" ? "需要合奏" : "需要交互";
      return;
    }
    if (error > window + 1e-7) {
      event.miss = timingText(delta - calibrationOffset);
      return;
    }
    if (!atWindMark(event)) {
      event.miss = !state.player.grounded ? "尚未落地" : state.support !== event.support || !near(event, 22, 1)
        ? "未踩中亮标" : event.direction < 0 ? "按住向左" : "按住向右";
      return;
    }
    event.offset = delta - calibrationOffset;
    event.miss = "";
    if (event.type === "chord") {
      for (const voice of action === "chord" ? ["jump", "interact"] : [action]) {
        if (!event.pressed[voice]) sound.action(voice, 0, true);
        event.pressed[voice] = { at: now, error };
      }
      const { jump, interact } = event.pressed;
      if (!jump || !interact) return;
      const gap = Math.abs(jump.at - interact.at);
      if (gap > window + 1e-7) return;
      error = Math.max(jump.error, interact.error, gap);
    }
    if (delta < 0) state.windInput = { event, error };
    else {
      state.windInput = null;
      hitWindMark(event, error);
    }
  }

  function inputBeat(action, allowChord = true) {
    const event = nextEvent();
    if (!event || !near(event, 34, 47)) return;
    if (event.type !== action && (event.type !== "chord" || !allowChord)) return;

    const now = currentChartTime() - calibrationOffset;
    const window = timingWindow(event.type, state.assist);
    const error = Math.abs(now - event.time);
    if (error > window + 1e-7) return;
    const index = state.events.indexOf(event);

    if (event.type !== "chord") {
      const result = error <= perfectWindow(event.type) ? "perfect" : "good";
      sound.action(action, index, false, state.chapter.mirror);
      accept(event, result);
      return;
    }

    const other = action === "jump" ? "interact" : "jump";
    if (event.pressed[action]) return;
    event.pressed[action] = { at: now, error };
    sound.action(action, index, true);
    const opposite = event.pressed[other];
    if (!opposite) return;
    const gap = Math.abs(now - opposite.at);
    if (gap > window + 1e-7) {
      delete event.pressed[other];
      return;
    }
    const exact = Math.max(gap, error, opposite.error) <= perfectWindow(event.type);
    accept(event, exact ? "perfect" : "good");
  }

  function lose(label, checkpoint = state.checkpoint, collapse = false, impact = 0) {
    const player = state.player;
    state.ghosts.push({ x: player.x, y: Math.min(player.y, (state.room.height ?? 360) - 38), facing: player.facing });
    if (state.ghosts.length > 5) state.ghosts.shift();
    state.stats.retries += 1;
    state.streak = 0;
    const underfoot = ([x, y, w]) => player.x >= x - 5 && player.x <= x + w + 5 && Math.abs(player.y - y) < 35;
    const block = collapse ? state.room.blocks.findIndex(underfoot) : -1;
    const plate = collapse && block === -1
      ? state.events.findIndex(event => event.plate && event.status !== "pending" && underfoot(event.plate)) : -1;
    const fallTime = 0.53 + Math.max(0, 165 - player.y) / 665;
    state.failure = {
      label, checkpoint, collapse, impact, block, plate, since: state.visualTime,
      scatterAt: state.visualTime + (collapse ? 0.13 : impact ? 0.085 : 0.033),
      x: player.x, y: Math.min(player.y - 12, state.cameraY + 334),
      until: state.visualTime + (collapse ? fallTime : impact ? 0.46 : 0.26),
    };
    if (collapse) {
      player.grounded = false;
      player.vy = Math.max(65, player.vy);
    }
    if (impact) {
      player.grounded = false;
      player.vx = impact * 175;
      player.vy = -108;
    }
    state.feedback = { type: "miss", label: "失误", color: colors.miss, since: state.visualTime, x: player.x };
    sound.stopTransport();
    sound.miss(!collapse);
    audioAnchor = null;
  }

  function failEvent(event) {
    if (state.assist && event.type !== "chord") {
      state.resonance -= 1;
      if (state.resonance > 0) {
        sound.miss(true);
        accept(event, "assisted");
        return;
      }
    }
    if (event.type !== "chord") {
      lose("漏拍 · 平台塌落", state.checkpoint, true);
      return;
    }
    const index = state.events.indexOf(event);
    const practice = event.role === "practice";
    const { jump, interact } = event.pressed;
    if (jump && interact) {
      const ms = Math.round(Math.abs(jump.at - interact.at) * 1000);
      const hint = state.practice ? "两键间隔过长 · " + ms + " ms" : "两键间隔过长 · 一起按下";
      lose(hint, practice ? index : state.checkpoint, true);
      return;
    }
    const missing = jump ? "interact" : interact ? "jump" : null;
    lose(missing ? showKeyHints("还差 {" + missing + "} · 两键要落在同一拍") : "两键要落在同一拍",
      practice ? index : state.checkpoint, true);
    if (missing) sound.action(missing, index, true);
  }

  function restartRoom() {
    const checkpoint = state.failure.checkpoint;
    state.retryHint = state.failure.label.split(" · 回到")[0];
    state.retryUntil = state.visualTime + 1.35;
    // A held key from the failed run must not carry the new player into spikes.
    keys.clear();
    pointers.clear();
    state.failure = null;
    state.feedback = null;
    state.resonance = 3;
    const event = state.events[checkpoint];
    for (const pending of state.events.slice(checkpoint)) {
      pending.status = pending.type === "travel" ? "route" : "pending";
      pending.pressed = {};
      pending.miss = "";
    }
    const catchup = state.chapter.id === "plain-beats" && !state.practice ? [145, 391] : null;
    state.player = Platform.createPlayer(checkpoint > 0 && state.room.checkpoint ? state.room.checkpoint.spawn : checkpoint > 0 && event
      ? [event.x, event.y, state.chapter.mirror ? -1 : 1]
      : catchup ?? state.respawn ?? state.room.spawn);
    state.player.reformedAt = state.visualTime;
    for (const device of state.devices) {
      device.until = 0;
      if (device.beatLocked) device.done = checkpoint > 0 && device.beat < event.beat;
    }
    resetObstacles();
    followCamera();
    if (rhythmRunning()) {
      transportAt(checkpoint > 0 ? Math.max(0, event.beat - 2) * beatLength() : 0);
    } else if (state.pursuit) {
      state.chartTime = 0;
      audioAnchor = null;
    }
  }

  function updateRhythm(dt) {
    const now = manual ? null : sound.now();
    if (now !== null && audioAnchor === null) audioAnchor = now - state.chartTime;
    state.chartTime = now === null ? state.chartTime + dt : now - audioAnchor;
    queueBeats();

    if (state.pursuit) {
      for (const travel of state.events) {
        if (travel.status !== "route") continue;
        if (travel.target === "ferry" && state.chartTime + 1e-7 >= travel.time) {
          if (!state.rider) {
            loseWindMark(travel);
            return;
          }
          travel.status = "passed";
          state.rider.started = visualTimeAtBeat(travel.beat);
          sound.pendulum(true);
        } else if (state.chartTime > travel.time + 0.28 * beatLength()) {
          loseWindMark(travel);
          return;
        }
      }
      const event = nextEvent();
      if (!event) {
        const onLastPlatform = state.support === state.room.blocks.at(-1);
        if (state.chartTime > (state.chapter.length + 0.25) * beatLength() && !onLastPlatform) {
          lose("尾拍未落在共鸣门前 · 回到检查点");
        }
        return;
      }
      if (state.windInput?.event === event && state.chartTime + 1e-7 >= event.time) {
        hitWindMark(event, state.windInput.error);
        state.windInput = null;
      }
      if (event.status === "pending" && !state.windInput
        && state.chartTime - calibrationOffset > event.time + timingWindow(event.type, state.assist, true)) {
        if (event.type === "chord") failEvent(event);
        else loseWindMark(event);
      }
      return;
    }
    const event = nextEvent();
    if (!event) return;
    if (event.role === "checkpoint" && state.player.grounded && near(event, 23, 17)) {
      state.checkpoint = state.events.indexOf(event);
    }
    if (state.chartTime - calibrationOffset > event.time + timingWindow(event.type, state.assist)) failEvent(event);
  }

  function waveHint(guide) {
    if (!guide) return "";
    const { room, player, rider } = state;
    if (guide.target === "well") return "向左走出井口，落下就按住向右";
    if (guide.target === "spring") return "按住向右，弹簧会自动弹起";
    if (guide.target === "ferry") return "按住向右，跑上金色摆渡台";
    if (guide.target === "bridge-deck") return "直跑上桥，到桥尾再踩拍跳";
    if (rider?.beats && rider.fraction < 1) return "保持向右，靠岸后继续跑";
    if (guide.block === room.checkpoint.block + 1) {
      return player.y < guide.y - 56 ? "按住向右，落到井底绿台" : "绿环重合时跳上弹簧";
    }
    if (guide.block === room.gateSwitch[2] + 1 && player.y < guide.y - 65) return "按住向左，落到下层绿台";
    if (guide.block === room.pendulum.trigger) return "踩拍跳过摆铃，保持向右";
    if (room.crumbles.some(platform => platform.index === guide.block)) return "白边平台会碎，踩拍跳向开关";
    return "";
  }

  function updateHud() {
    if (state.mode !== "walk" && state.mode !== "rhythm") return;
    const rhythm = state.mode === "rhythm";
    const next = nextEvent();
    const chase = Boolean(state.pursuit && state.pursuit.phase !== "safe");
    const guide = chase && state.events.find(e => e.status === "pending" || e.status === "route");
    for (const button of chaseDisabledButtons) {
      const disabled = chase && (button.dataset.action === "dash" || next?.type !== "chord");
      if (button.disabled !== disabled) button.disabled = disabled;
    }
    const device = nearbyDevice();
    state.target = state.failure || state.encounter || state.bloom !== null || rhythmRunning() ? null : interactionTarget();
    el("hud").hidden = state.bloom !== null;
    const badge = el("notes");
    badge.hidden = !state.room.note || rhythm;
    if (!badge.hidden) {
      const label = state.noteCarried ? "落到稳台收好音符" : noteCount() + (state.noteTaken ? "  ✓" : "");
      if (badge.textContent !== label) badge.textContent = label;
    }
    el("retry").hidden = state.visualTime >= state.retryUntil || !!state.failure || rhythmRunning() || !!state.encounter;
    if (!el("retry").hidden && el("retry").textContent !== state.retryHint) el("retry").textContent = state.retryHint;
    el("hint").classList.toggle("danger", !!state.failure);
    stage.classList.toggle("can-interact", !!state.target && !state.target.needs?.some(key => !state.used.has(key)));
    stage.classList.toggle("duet", !!state.chapter.duet || state.chapter.id === "forest-rehearsal");
    stage.classList.toggle("chasing", !!chase);
    stage.classList.toggle("spent", !state.player.dashes);
    stage.classList.toggle("double-used", state.player.airUsed);
    for (const key of keyLabels) key.classList.toggle("pressed", held(key.dataset.keyLabel));
    if (rhythm) {
      el("beat-hud").hidden = !rhythmRunning();
      const beat = state.chartTime / beatLength();
      dots.forEach((dot, index) => dot.classList.toggle("active", index === Math.floor(beat + 0.000001) % dots.length));
      const completed = next ? state.events.indexOf(next) : state.events.length;
      el("beat-status").textContent = state.pursuit ? (guide ? "第 " + guide.beat + " 拍 · " + (guide.type === "travel"
        ? windTravelLabels[guide.target] : runningActions[guide.role] ?? (guide.type === "interact" ? "交互" : guide.type === "chord" ? "合奏" : "跳跃"))
        : "尾拍 · " + state.chapter.length)
        : state.chapter.title + " · " + completed + "/" + state.events.length + (state.assist ? " · 共鸣 " + state.resonance : "");
    }
    if (state.encounter || state.bloom !== null) el("hint").textContent = "";
    else if (state.failure) el("hint").textContent = state.failure.label;
    else if (!rhythm && state.player.tether && state.chapter.region === 2) {
      const ready = state.player.tether.age >= Platform.TETHER_READY;
      el("hint").textContent = ready ? showKeyHints("光环耗尽前，按 {jump} 跳向对岸") : "沙晶正在拉住你";
    } else if (!rhythm && state.player.tether) el("hint").textContent = touchDevice.matches ? "已吸附 · 跳向对岸" : showKeyHints("已吸附 · 按 {jump} 跳向对岸");
    else if (atExit()) el("hint").textContent = touchDevice.matches ? "点击交互穿过共鸣门" : keyLabel("interact") + " · 穿过共鸣门";
    else if (requirement() && near({ x: state.room.exit[0], y: state.room.exit[1] }, 35, 29)) {
      el("hint").textContent = requirement();
    }
    else if (device && device.until <= state.visualTime) {
      el("hint").textContent = state.reply ? (state.visualTime < state.reply.until ? state.reply.hint
        : showKeyHints("听低音，双环重合时再按 {interact}")) : device.needs?.some(key => !state.used.has(key)) ? requirement()
        : (touchDevice.matches ? "交互" : keyLabel("interact")) + " · " + device.label;
    } else if (state.target?.kind === "magnet") {
      const behind = state.chapter.region === 2 && state.player.x > state.target.x + 16;
      el("hint").textContent = behind ? "继续向右，按 " + (touchDevice.matches ? "交互" : keyLabel("interact")) + " 可返回沙晶"
        : (touchDevice.matches ? "交互" : keyLabel("interact")) + " · 吸附沙晶";
    } else if (nextDevice() && near({ x: state.room.exit[0], y: state.room.exit[1] }, 29, 26)) {
      el("hint").textContent = "先去找：" + nextDevice().label;
    } else if (!state.pursuit && state.devices.some(device => device.until > state.visualTime)) {
      const remaining = Math.max(...state.devices.map(d => d.until - state.visualTime));
      const label = state.chapter.region === 1 ? "潮桥收起倒计时" : state.chapter.region === 3 ? "炉火复燃倒计时" : "闸门开启";
      el("hint").textContent = label + " · " + (Math.ceil(remaining * 10) / 10).toFixed(1) + " 秒";
    } else if (state.chapter.id === "plain-windworks" && nextDevice() && state.player.x > 490) {
      el("hint").textContent = "靠近拉杆，抬起挡路的滑墙。";
    } else if (state.chapter.id === "plain-crosswind" && nextDevice()?.kind === "relay" && state.player.y < 380) {
      el("hint").textContent = "向左找紫色开关，放下临时桥。";
    } else if (state.chapter.id === "plain-echo" && nextDevice() && state.player.x > 325) {
      el("hint").textContent = "靠近风铃，敲一下听听回声。";
    } else if (state.chapter.id === "plain-meadow" && nextDevice() && state.player.x > 126) {
      el("hint").textContent = state.player.y <= 175 ? "走近小铃，听听它的声音。" : showKeyHints("长按 {jump} 跳起，接近最高处时松开再按一次。");
    } else if (state.chapter.id === "plain-ravine" && nextDevice() && state.player.x > 486) {
      el("hint").textContent = "到右上方的风铃旁，敲响它。";
    } else if (state.chapter.id === "plain-ravine" && state.buds.some(b => !b.ready)) {
      el("hint").textContent = "风芽补满了力量，向右再冲一次！";
    } else if (state.room.returnHint && !nextDevice()) {
      let hint = state.room.returnHint;
      if (state.room.wind?.landing !== undefined) {
        if (state.player.y <= 183 && state.player.x < 489) hint = "沿高台向左折返，踩白边碎台后马上再跳";
        else if (state.windDashed || state.windLifted && state.player.y <= state.wind.dashY + 2) {
          hint = touchDevice.matches ? "按住向左，再点冲刺"
            : "按住向左，再按 " + keyLabel("dash") + " 冲刺";
        }
      }
      el("hint").textContent = showKeyHints(hint);
    } else if (state.grove) {
      el("hint").textContent = showKeyHints(state.grove.hint(state));
    } else if (!rhythm) {
      const hint = state.devices.findLast(item => item.done)?.hint ?? state.chapter.hint;
      el("hint").textContent = showKeyHints(hint);
    } else if (state.pursuit) {
      const phase = state.pursuit.phase;
      const run = state.chapter.run;
      const routeHint = state.room.waveChase && waveHint(guide);
      const forward = state.room.direction === -1 ? "左" : "右";
      const onMark = next && atWindMark(next);
      let hint = "";
      if (phase === "ready") {
        if (state.checkpoint) hint = run ? "按住向右跑过灯标，接回下一段" : "向左走出井口，落下就按住向右";
        else if (state.room.waveChase && state.support === state.room.blocks[1]) hint = "向右跑 · 绿环重合时跳，紫环重合时交互";
        else if (state.support === state.room.blocks[1]) hint = state.chapter.id === "plain-beats"
          ? "按住向右，双环重合时跳跃" : "按住向" + forward + "跑过起拍标，乐曲开始";
        else if (state.chapter.mirror) hint = "按住向左跳过尖刺，跟上金色的脚步";
        else if (state.chapter.id === "forest-b") hint = "按住向右跳过尖刺，别让红色风暴追上你";
        else hint = "按住向" + forward + "，跳过入口尖刺";
      }
      else if (phase === "safe") hint = run ? "继续前进，穿过共鸣门" : "风停了，去往共鸣门";
      else if (routeHint) hint = routeHint;
      else if (next?.type === "chord") hint = "双声合奏 · " + (touchDevice.matches ? "点击合奏" : keyLabel("jump") + " + " + keyLabel("interact"));
      else if (next?.type === "interact" && (state.room.waveChase || near(next, 78, 65))) {
        const control = touchDevice.matches ? "踩拍点「交互」" : "踩拍按 " + keyLabel("interact");
        const effect = { tide: "放下潮桥", magnet: "吸附沙晶", vent: "冷却喷口" }[next.role];
        hint = control + "，" + (effect ?? (next.target === "bridge" ? "放下桥面" : run === "forest" ? "点灯接桥" : "打开挡墙"));
      } else if (next?.role === "climb") {
        hint = "踩拍跳向炉壁，保持向右攀上去";
      } else if (next && next.block === state.room.wind?.turn) {
        hint = "落到风旗就换向左，踩拍起跳";
      } else if (next?.type === "jump") {
        const side = next.direction < 0 ? "左" : "右";
        hint = onMark ? "按住向" + side + "，双环重合时跳" : "到亮标处，踩拍向" + side + "跳";
      } else if (!next) {
        hint = "落到共鸣门前，等最后一拍";
      }
      el("hint").textContent = hint;
    } else if (next === state.events[0] && state.chartTime < beatLength()) {
      el("hint").textContent = "听两拍起奏 · 外环与小圆重合时跳";
    } else if (next?.type === "chord") {
      const phase = next.role === "practice" ? "和弦练习" : "最后一拍";
      el("hint").textContent = phase + (touchDevice.matches ? " · 点击合奏" : " · " + keyLabel("jump") + " + " + keyLabel("interact"));
    } else if (next) {
      el("hint").textContent = next.type === "jump" ? "踩拍朝前跳，落地接下一拍"
        : (touchDevice.matches ? "踩拍交互" : "踩拍按 " + keyLabel("interact")) + "，可同时向前跳";
    } else el("hint").textContent = "前往共鸣门";
  }

  function press(action, allowChord = true) {
    if (state.panel || state.transition || state.dialogueFade) return;
    if (state.bloom !== null) {
      if (action === "interact" || action === "jump") state.bloom = 3;
      return;
    }
    if (state.mode === "story" || state.encounter) {
      if (["jump", "interact"].includes(action)) advanceStory();
      return;
    }
    if (state.failure) {
      // The chart freezes at failure. Still diagnose the first tap just after the window.
      const late = state.failure.lateEvent;
      if (late && action === late.type) {
        const offset = state.chartTime - calibrationOffset - late.time + state.visualTime - state.failure.since;
        if (offset < 0.25) {
          state.feedback.label = timingText(offset);
          state.failure.label = "第 " + late.beat + " 拍 · " + state.feedback.label;
          state.failure.lateEvent = null;
        }
      }
      return;
    }
    if (!["walk", "rhythm"].includes(state.mode)) return;
    const player = state.player;
    if (state.grove?.input(state,action,movementDirection())) return;
    if (action === "interact" && state.mode === "walk") {
      state.interactUntil = state.visualTime + 0.10;
      interact();
      return;
    }
    const rhythmic = rhythmRunning();

    if (rhythmic && state.pursuit) {
      pressWindMark(action, allowChord);
      return;
    }
    if (state.pursuit?.phase === "ready") {
      if (!state.checkpoint && action === "jump" && player.grounded) Platform.jump(player, state.abilities);
      return;
    }

    if (action === "jump") {
      const length = rhythmic ? beatLength() : 0;
      const time = rhythmic ? currentChartTime() - calibrationOffset : 0;
      const nearBeat = rhythmic && Math.abs(time - Math.round(time / length) * length) <= 0.09;
      if (Platform.jump(player, state.abilities, nearBeat ? length : 0) && rhythmic) inputBeat("jump");
    } else if (action === "dash") {
      const length = rhythmic ? beatLength() : 0;
      const time = rhythmic ? currentChartTime() : 0;
      if (Platform.dash(player, movementDirection(), rhythmic && Math.abs(time - Math.round(time / length) * length) <= 0.065)
          && state.mode === "walk") {
        state.grove?.switchPhase(state);
        sound.motion("dash");
        player.sparks.at(-1).played = true;
      }
    } else if (action === "interact") {
      const device = nearbyDevice();
      if (device) activateDevice(device);
      else if (atExit()) completeRoom();
      else if (rhythmic) inputBeat("interact", allowChord);
      else if (state.abilities.magnet && Platform.magnet(player, state.room.magnet)) sound.action("interact", state.index % 4);
    } else if (action === "chord" && nextEvent()?.type === "chord") {
      if (Platform.jump(player, state.abilities)) inputBeat("jump");
      inputBeat("interact");
    }
  }


  function step(dt) {
    if (state.transition) {
      updateTransition(dt);
      return;
    }
    if (state.panel) return;
    if (state.dialogueFade) updateDialogueFade(dt);
    if (state.transition || state.encounter) return;
    if (state.bloom !== null) {
      state.visualTime += dt;
      state.bloom = Math.min(3, state.bloom + dt);
      const pan = reducedMotion.matches ? 1 : Math.min(1, state.bloom / 1.6);
      state.cameraX = 169 * pan * pan * (3 - 2 * pan);
      if (state.bloom >= 3) {
        completeRoom();
      }
      return;
    }
    if (["walk", "rhythm", "story"].includes(state.mode) && state.pursuit?.phase !== "ready") state.stats.time += dt;
    // Freeze the whole exploration simulation, including lifts and expiring bridges.
    // Never pause a chart driven by the audio clock.
    if (state.player.dashStop > 0) {
      if (state.mode === "walk" && !state.failure && !reducedMotion.matches) {
        const held = Math.min(dt, state.player.dashStop);
        state.player.dashStop -= held;
        dt -= held;
        if (dt < 1e-8) return;
      } else state.player.dashStop = 0;
    }
    state.visualTime += dt;
    if (state.mode === "walk" || state.mode === "rhythm") updateStage(dt);
  }

  function draw() {
    updateHud();
    render(ctx, state, state.chartTime - calibrationOffset, touchDevice.matches ? "交互" : keyLabel("interact"));
  }

  function frame(timestamp) {
    if (calibration && sound.now() > calibration.until) finishCalibration(false);
    if (!sound.music && !state.transition && ["walk", "story"].includes(state.mode)) sound.startMusic(state.chapter);
    if (sound.music) {
      const walk = state.mode === "walk";
      sound.mixMusic(walk && Math.abs(state.player.vx) > 50,
        walk && (state.noteTaken || state.devices.some(d => d.done) || state.used.size > 0),
        !walk || state.panel || state.encounter || state.failure || state.reply);
      sound.queueMusic();
    }
    if (!manual) {
      const dt = lastFrame === null ? 0 : Math.min(0.08, (timestamp - lastFrame) / 1000);
      for (let remaining = dt; remaining > 0.00001; remaining -= 1 / 120) step(Math.min(remaining, 1 / 120));
      draw();
    }
    lastFrame = timestamp;
    requestAnimationFrame(frame);
  }

  function fullscreen() {
    const target = touchDevice.matches ? document.documentElement : stage;
    const change = document.fullscreenElement ? document.exitFullscreen() : target.requestFullscreen?.();
    change?.catch(() => {});
  }

  document.addEventListener("keydown", event => {
    const code = normalizedKey(event.code);
    if (state.mode === "menu" && !state.panel && !state.transition && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const index = menuItems.indexOf(document.activeElement);
      if (code === "ArrowDown" || code === "ArrowUp") {
        event.preventDefault();
        const next = Math.max(index, 0) + (code === "ArrowDown" ? 1 : -1);
        menuItems[(next + menuItems.length) % menuItems.length].focus({ preventScroll: true });
        return;
      }
      if (code === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (!event.repeat) menuItems[0].click();
        return;
      }
    }
    if (state.panel === "bindings" && bindingTarget) {
      if (code === "Tab") showBindingStatus("已取消改键。");
      else {
        if (event.isComposing || event.metaKey || event.altKey || (event.ctrlKey && code !== "ControlLeft")) return;
        event.preventDefault();
        if (!event.repeat) captureBinding(code);
        return;
      }
    }
    const action = keyAction(code);
    if (state.transition) {
      if (action || code === "Escape") event.preventDefault();
      return;
    }
    if (calibration && code === bindings.jump) {
      event.preventDefault();
      if (!event.repeat) tapCalibration();
      return;
    }
    if (code === "Escape" || (action === "pause" && (!state.panel || state.panel === "pause"))) {
      if (code === "Escape" && document.fullscreenElement && !state.panel) return;
      event.preventDefault();
      if (event.repeat) return;
      if (code === "Escape" && (state.mode === "story" || state.encounter) && !state.panel) advanceStory();
      else if (state.panel || action === "pause") togglePause();
      return;
    }
    if (action === "fullscreen" && !state.panel) {
      event.preventDefault();
      if (!event.repeat) fullscreen();
      return;
    }
    if (state.panel && code === "Tab") {
      const focusable = [...el("panel").querySelectorAll("button, input, select")].filter(item => !item.disabled && item.getClientRects().length);
      const edge = event.shiftKey ? focusable[0] : focusable.at(-1);
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? focusable.at(-1) : focusable[0]).focus();
      }
    }
    if (!action || state.panel || state.mode === "menu" || state.mode === "end") return;
    if (code === "Enter" && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    if (event.repeat || keys.has(event.code)) return;
    keys.add(event.code);
    press(action, action !== "interact" || code === bindings.interact);
  });
  document.addEventListener("keyup", event => {
    if (keys.delete(event.code)) release(keyAction(event.code));
  });
  window.addEventListener("blur", () => {
    keys.clear();
    pointers.clear();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && ["walk", "rhythm"].includes(state.mode) && !state.panel && !state.transition) openPanel("pause");
  });

  el("start-btn").addEventListener("click", () => begin());
  el("levels-btn").addEventListener("click", () => openPanel("levels"));
  el("level-select").addEventListener("change", updateLevelDetail);
  el("practice-btn").addEventListener("click", () => openPanel("practice"));
  el("practice-room").addEventListener("change", updatePracticeDetail);
  el("settings-btn").addEventListener("click", () => openPanel("settings"));
  el("key-settings-btn").addEventListener("click", () => {
    if (calibration) finishCalibration(false);
    openPanel("bindings");
  });
  for (const button of bindingButtons) {
    button.addEventListener("click", () => {
      const action = button.dataset.binding;
      if (bindingTarget === action) {
        showBindingStatus("已取消改键。");
        return;
      }
      const cancel = action === "pause" ? "" : "，Esc 取消";
      showBindingStatus("按下新的" + bindingNames[action] + "键" + cancel + "。", action);
    });
  }
  el("next-btn").addEventListener("click", advanceStory);
  el("skip-comic").addEventListener("click", () => {
    if (state.chapter?.id === "prologue" && !state.panel && !state.transition && !state.dialogueFade) fadeDialogue("out", moveAhead);
  });
  el("pause-btn").addEventListener("click", togglePause);
  el("full-btn").addEventListener("click", fullscreen);
  el("mute-btn").addEventListener("click", () => {
    sound.unlock();
    sound.muted = !sound.muted;
    sound.level();
    updateMuteButton();
    persist();
  });
  el("volume").addEventListener("input", event => {
    sound.volume = Number(event.target.value) / 100;
    sound.level();
    persist();
  });
  el("assist").addEventListener("change", event => {
    state.assist = event.target.checked;
    persist();
  });
  el("calibrate-btn").addEventListener("click", startCalibration);
  el("reset-calibration").addEventListener("click", () => {
    calibrationOffset = 0;
    updateSettingLabels();
    persist();
  });
  el("panel-primary").addEventListener("click", () => {
    if (state.panel === "chapter-clear") nextLevel();
    else if (state.panel === "levels") {
      const index = Number(el("level-select").value);
      if (levelUnlocked(index)) begin(levels[index].start);
    }
    else if (state.panel === "practice") begin(Number(el("practice-room").value), true);
    else if (state.panel === "practice-end") begin(state.index, true);
    else closePanel(true);
  });
  el("panel-secondary").addEventListener("click", () => {
    if (state.panel === "chapter-clear") nextLevel(true);
    else if (state.panel === "bindings") {
      Object.assign(bindings, defaultBindings);
      persist();
      showBindingStatus("已恢复默认快捷键。");
    }
    else if (["levels", "practice", "practice-end"].includes(state.panel)) enterMenu();
    else {
      state.stats.retries += 1;
      goTo(state.index);
    }
  });
  el("panel-exit").addEventListener("click", enterMenu);
  el("panel-preferences").addEventListener("click", () => {
    pausedSettings = true;
    openPanel("settings");
  });
  stage.addEventListener("contextmenu", event => event.preventDefault());
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 2 || state.panel) return;
    if (["walk", "rhythm", "story"].includes(state.mode)) {
      event.preventDefault();
      press("interact", false);
    }
  });
  for (const button of document.querySelectorAll("[data-action]")) {
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, button.dataset.action);
      press(button.dataset.action);
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(event, pointer => {
        const action = pointers.get(pointer.pointerId);
        pointers.delete(pointer.pointerId);
        release(action);
      });
    }
  }

  window.render_game_to_text = () => {
    const p = state.player;
    const playing = state.mode === "walk" || state.mode === "rhythm";
    const index = state.mode === "rhythm" ? state.events.findIndex(event => event.status === "pending") : -1;
    const next = state.events[index];
    return JSON.stringify({
      mode: state.mode, panel: state.panel, chapter: state.chapter?.id ?? null,
      level: state.chapter?.level ?? null, levelResult: state.panel === "chapter-clear" ? state.result : null,
      transition: state.transition?.phase ?? null, dialogueFade: state.dialogueFade !== null,
      region: state.chapter?.region ?? null, line: state.mode === "story" || state.encounter ? state.line : null,
      encounter: state.encounter?.label ?? null,
      bloom: state.bloom,
      grove: state.grove?.snapshot(state),
      forest: state.forest && {
        replay: state.forest.replay, samples: bridgeTrace.length, guide: state.forest.guide,
        thorns: state.events.filter(e => e.thorns).map(e => ({beat:e.beat, block:e.thorns, broken:e.status!=="pending"})),
        bridges: state.events.filter(e => e.crossing).map(e => ({
          deck: e.crossing.deck, bank: e.crossing.bank, lit: e.status !== "pending", swept: e.block <= state.pursuit.swept,
        })),
        lamps: state.forest.finaleAt === null ? 0 : Math.min(7, 1 + Math.floor((state.visualTime - state.forest.finaleAt) / 0.21)),
        finaleAt: state.forest.finaleAt,
      },
      coordinates: "room pixels; origin upper-left, +x right, +y down",
      player: playing ? {
        x: p.x, y: p.y, vx: p.vx, vy: p.vy, grounded: p.grounded, facing: p.facing,
        dash: p.dash, dashes: p.dashes, tether: Boolean(p.tether), float: p.floating, wall: p.wall, airUsed: p.airUsed,
        pose: p.pose.state, stride: p.pose.stride, reaching: p.pose.reach > 0,
        dashStop: p.dashStop, echoes: p.echoes.length,
        effect: state.failure ? (state.visualTime < state.failure.scatterAt ? "recoil" : "scatter")
          : state.visualTime - p.reformedAt < 0.24 ? "reform" : null,
      } : null,
      platforms: ["walk", "rhythm"].includes(state.mode) ? state.room.blocks : undefined,
      camera: playing && (state.room.width || state.room.height || state.bloom !== null) ? {
        x: state.cameraX, y: state.cameraY, width: state.room.width ?? 640, height: state.room.height ?? 360,
        lead: state.view.lead, drop: state.view.drop,
      } : undefined,
      hazards: playing ? Platform.activeHazards(state.room, state.pursuit?.swept) : undefined,
      exit: ["walk", "rhythm"].includes(state.mode) ? state.room.exit : undefined,
      magnet: state.mode === "walk" ? state.room.magnet : undefined,
      wind: playing && state.wind ? state.wind : undefined,
      windCombo: playing && state.room.wind?.landing !== undefined ? { lifted: state.windLifted, dashed: state.windDashed } : undefined,
      pursuit: playing && state.pursuit ? state.pursuit : undefined,
      checkpoint: playing && state.room.checkpoint ? Boolean(state.checkpoint) : undefined,
      crumbles: playing && state.crumbles.length ? state.crumbles.map(({ index, phase, until }) => ({
        index, phase, remaining: phase === "solid" ? 0 : Math.max(0, until - state.visualTime),
      })) : undefined,
      pendulum: playing && state.pendulum ? { ...state.pendulum, active: state.swingStarted !== null, time: state.visualTime - (state.swingStarted ?? state.visualTime) } : undefined,
      movers: playing && state.movers.length ? state.movers.map(({ rect, kind, fraction, started }) => ({ rect, kind, fraction, active: started !== null })) : undefined,
      mechanisms: playing && state.room.required ? state.room.required.map(([id, label]) => ({ id, label, used: state.used.has(id) })) : undefined,
      devices: playing ? state.devices.map(({ x, y, label, kind, done, until, bridge, door, hazard }) => ({
        x, y, label, kind, done, remaining: Math.max(0, until - state.visualTime), bridge, door, hazard,
      })) : undefined,
      time: state.mode === "rhythm" && state.pursuit?.phase !== "ready" ? state.chartTime : null,
      beat: state.mode === "rhythm" && state.pursuit?.phase !== "ready" ? state.chartTime / beatLength() : null,
      next: next ? {
        beat: next.beat, time: next.time, action: next.type, role: next.role, target: next.target, direction: next.direction, pressed: Object.keys(next.pressed),
        x: next.x, y: next.y, goalX: next.goalX, goalY: next.goalY,
        cue: rhythmCue(next, state.chartTime - calibrationOffset, state.chapter),
      } : null,
      failure: state.failure?.label ?? null, feedback: state.feedback?.label ?? null,
      target: playing ? state.target?.kind ?? null : null,
      plain: playing && state.chapter.level === 0 && state.mode === "walk" ? {
        rest: state.restIndex, respawn: state.respawn, buds: state.buds,
        note: state.room.note, carried: state.noteCarried, taken: state.noteTaken, total: collected.size,
        answerIn: state.reply ? state.reply.next - state.visualTime : null,
      } : undefined,
      effects: playing ? p.sparks.map(s => s.kind) : [],
      judgment: state.feedback?.judgment ?? null, stats: state.stats, assist: state.assist, resonance: state.resonance,
      streak: state.streak, music: sound.music ? { region: sound.music.region, bar: sound.music.bar,
        moving: sound.music.motion.target, reply: sound.music.reply.target } : null,
      ghostCount: state.ghosts.length, collapsing: Boolean(state.failure?.collapse),
      calibrationTaps: calibration?.taps.size, calibrationOffset,
    });
  };
  window.advanceTime = milliseconds => {
    manual = true;
    audioAnchor = null;
    for (let remaining = milliseconds / 1000; remaining > 0.000001; remaining -= 1 / 120) step(Math.min(remaining, 1 / 120));
    draw();
  };

  chapters.forEach((chapter, index) => {
    const trial = chapter.type === "walk" && (Platform.roomFor(chapter).grove ||
      ["lake-lock", "sand-needle", "fire-kiln"].includes(chapter.id));
    if (chapter.type !== "rhythm" && !trial) return;
    const option = new Option(regions[chapter.region] + " · " + chapter.title, index);
    option.dataset.type = chapter.type;
    el("practice-room").add(option);
  });
  loadPreferences();
  loadRecords();
  setMode("menu");
  draw();
  requestAnimationFrame(frame);
})();
