"use strict";

(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const FIXED_STEP = 1 / 60;
  const MAX_FRAME_TIME = 0.1;
  const PARTICLE_COUNT = 175;
  const RESISTANCE_MIN = 10;
  const RESISTANCE_MAX = 100;
  const CURRENT_MIN = 0;
  const CURRENT_MAX = 10;
  const CURRENT_STEP = 0.1;
  const MAX_BALLAST_SPEED = 900;
  const POD_CLASSES = {
    lightScout: {
      accelerationResponseTime: 0.22,
      brakingResponseTime: 0.3
    },
    heavyOre: {
      accelerationResponseTime: 1.1,
      brakingResponseTime: 1.8
    }
  };
  const POD_COLLISION_RADIUS = 24;
  const POD_YIELD_DISTANCE = 60;
  const POD_YIELD_TIME = 1;
  const INTERSECTION_FLASH_TIME = 0.7;
  const SWITCHYARD_CENTER_X = 640;
  const SWITCHYARD_CENTER_Y = 490;
  const JUNCTION_GATE_TOLERANCE = 18;
  const PASS_PAIR_WINDOW = 4.5;
  const STAGE_BALANCE_PROFILES = [
    {
      level: 1,
      title: "Pressure Primer",
      cleanPassQuota: 12,
      startingOxygen: 72,
      oxygenDecayRate: 0.9,
      comboGraceSeconds: 28,
      minimumPassBonus: 1.2,
      maximumPassBonus: 2.2
    },
    {
      level: 2,
      title: "Thermal Shelf",
      cleanPassQuota: 16,
      startingOxygen: 70,
      oxygenDecayRate: 0.93,
      comboGraceSeconds: 26,
      minimumPassBonus: 1.15,
      maximumPassBonus: 2.15
    },
    {
      level: 3,
      title: "Hadal Switchyard",
      cleanPassQuota: 20,
      startingOxygen: 68,
      oxygenDecayRate: 0.96,
      comboGraceSeconds: 24,
      minimumPassBonus: 1.1,
      maximumPassBonus: 2.1
    },
    {
      level: 4,
      title: "Pressure Rift",
      cleanPassQuota: 24,
      startingOxygen: 66,
      oxygenDecayRate: 1,
      comboGraceSeconds: 23,
      minimumPassBonus: 1.05,
      maximumPassBonus: 2.05
    },
    {
      level: 5,
      title: "Tectonic Fault Line",
      cleanPassQuota: 28,
      startingOxygen: 64,
      oxygenDecayRate: 1.03,
      comboGraceSeconds: 22,
      minimumPassBonus: 1,
      maximumPassBonus: 2
    },
    {
      level: 6,
      title: "Mariana Abyssal Gate",
      cleanPassQuota: 32,
      startingOxygen: 66,
      oxygenDecayRate: 1.06,
      comboGraceSeconds: 21,
      minimumPassBonus: 1,
      maximumPassBonus: 2.1
    },
    {
      level: 7,
      title: "Challenger Deep Core Finale",
      cleanPassQuota: 40,
      startingOxygen: 72,
      oxygenDecayRate: 1.1,
      comboGraceSeconds: 20,
      minimumPassBonus: 1,
      maximumPassBonus: 2.2
    }
  ];
  const NEAR_MISS_BONUS_MULTIPLIER = 0.5;
  const PODS_PER_CONVEYOR = 3;
  const DEPTH_GRADIENT_RADIUS_X = 178;
  const DEPTH_GRADIENT_RADIUS_Y = 132;
  const CAPACITOR_COMBO_THRESHOLD = 5;
  const CAPACITOR_FREEZE_DURATION = 3;
  const DEPTH_WAVES = [
    {
      axis: "horizontal",
      direction: 1,
      sector: "ABYSSAL WEST",
      startX: 0,
      endX: SWITCHYARD_CENTER_X,
      centerY: SWITCHYARD_CENTER_Y,
      radiusX: 175,
      radiusY: 95
    },
    {
      axis: "horizontal",
      direction: -1,
      sector: "ABYSSAL EAST",
      startX: LOGICAL_WIDTH,
      endX: SWITCHYARD_CENTER_X,
      centerY: SWITCHYARD_CENTER_Y,
      radiusX: 175,
      radiusY: 95
    },
    {
      axis: "vertical",
      direction: 1,
      sector: "ABYSSAL NORTH",
      centerX: SWITCHYARD_CENTER_X,
      startY: 0,
      endY: SWITCHYARD_CENTER_Y,
      radiusX: 135,
      radiusY: 120
    },
    {
      axis: "vertical",
      direction: -1,
      sector: "ABYSSAL SOUTH",
      centerX: SWITCHYARD_CENTER_X,
      startY: LOGICAL_HEIGHT,
      endY: SWITCHYARD_CENTER_Y,
      radiusX: 135,
      radiusY: 120
    }
  ];
  const PRESSURE_GAUGE_POSITIONS = [
    { x: 1040, y: 145 },
    { x: 1160, y: 440 },
    { x: 1040, y: 610 },
    { x: 1160, y: 250 }
  ];
  const JUNCTION_PROXIMITY_RADIUS = 220;
  const THERMAL_VENT_MAX_BOOST = 0.45;
  const THERMAL_VENT_BUOYANCY_OFFSET = 12;
  const THERMAL_VENT_SWITCH_DURATION = 3.2;
  const LOW_RESISTANCE_HEAT_THRESHOLD = 20;
  const THERMAL_LOCKOUT_SECONDS = 2;
  const THERMAL_LOCKOUT_COOL_RATE = 0.2;
  const POWER_BUS_SURGE_THRESHOLD = 20;
  const POWER_BUS_PENALTY_PER_EXTRA_SURGE = 0.08;
  const EDDY_RESISTANCE_THRESHOLD = 80;
  const EDDY_PULL_DURATION = 0.75;
  const EDDY_PULL_COOLDOWN = 1.25;
  const EDDY_REVERSE_SPEED_MULTIPLIER = 1.4;
  const RESISTANCE_PRESETS = [
    { key: "1", value: 10 },
    { key: "2", value: 55 },
    { key: "3", value: 100 }
  ];
  const DEPTH_HAZARD_DURATIONS = {
    telegraph: 3.2,
    crushing: 1.8,
    receding: 2.4
  };

  const canvas = document.getElementById("scene-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const resistanceControls = [
    document.getElementById("resistance-control-a"),
    document.getElementById("resistance-control-b"),
    document.getElementById("resistance-control-c"),
    document.getElementById("resistance-control-d")
  ];
  const currentControl = document.getElementById("current-control");
  const resistanceValues = [
    document.getElementById("resistance-value-a"),
    document.getElementById("resistance-value-b"),
    document.getElementById("resistance-value-c"),
    document.getElementById("resistance-value-d")
  ];
  const currentValue = document.getElementById("current-value");
  const heatValues = [
    document.getElementById("node-heat-value-a"),
    document.getElementById("node-heat-value-b"),
    document.getElementById("node-heat-value-c"),
    document.getElementById("node-heat-value-d")
  ];
  const lockoutValues = [
    document.getElementById("node-lockout-value-a"),
    document.getElementById("node-lockout-value-b"),
    document.getElementById("node-lockout-value-c"),
    document.getElementById("node-lockout-value-d")
  ];
  const heatMeters = [
    document.getElementById("node-heat-meter-a"),
    document.getElementById("node-heat-meter-b"),
    document.getElementById("node-heat-meter-c"),
    document.getElementById("node-heat-meter-d")
  ];
  const heatFills = [
    document.getElementById("node-heat-fill-a"),
    document.getElementById("node-heat-fill-b"),
    document.getElementById("node-heat-fill-c"),
    document.getElementById("node-heat-fill-d")
  ];
  const speedValues = [
    document.getElementById("node-speed-value-a"),
    document.getElementById("node-speed-value-b"),
    document.getElementById("node-speed-value-c"),
    document.getElementById("node-speed-value-d")
  ];
  const nodeCards = [
    document.getElementById("node-card-a"),
    document.getElementById("node-card-b"),
    document.getElementById("node-card-c"),
    document.getElementById("node-card-d")
  ];
  const hullPips = [
    document.getElementById("hull-pips-a"),
    document.getElementById("hull-pips-b"),
    document.getElementById("hull-pips-c"),
    document.getElementById("hull-pips-d")
  ];
  const intersectionValue = document.getElementById("intersection-value");
  const sceneElement = document.querySelector(".scene");
  const stageKicker = document.querySelector(".panel-kicker");
  const stageTitle = document.getElementById("rheostat-title");
  const stageBalanceValue = document.getElementById("stage-balance-readout");
  const nextStageButton = document.getElementById("next-stage-button");
  const oxygenValue = document.getElementById("oxygen-value");
  const comboValue = document.getElementById("combo-value");
  const comboGraceValue = document.getElementById("combo-grace-value");
  const oxygenBonusValue = document.getElementById("oxygen-bonus-value");
  const comboMessage = document.getElementById("combo-message");
  const cleanPassValue = document.getElementById("clean-pass-value");
  const cleanPassMeter = document.getElementById("clean-pass-meter");
  const cleanPassFill = document.getElementById("clean-pass-fill");
  const quotaReadout = document.querySelector(".quota-readout");
  const depthHazardPanel = document.getElementById("depth-hazard");
  const depthHazardStateValue = document.getElementById("depth-hazard-state");
  const pressureValue = document.getElementById("pressure-value");
  const pressureMeter = document.getElementById("pressure-meter");
  const pressureFill = document.getElementById("pressure-fill");
  const hazardWarningText = document.getElementById("hazard-warning-text");
  const capacitorReadout = document.getElementById("capacitor-value");
  const capacitorPanel = document.getElementById("capacitor-readout");
  const thermalVentValue = document.getElementById("thermal-vent-value");
  const powerBusPanel = document.getElementById("power-bus-readout");
  const powerBusValue = document.getElementById("power-bus-value");
  const eddyPanel = document.getElementById("eddy-readout");
  const eddyValue = document.getElementById("eddy-value");
  const resistancePresetButtons = Array.from(
    document.querySelectorAll("[data-resistance-preset]")
  );
  const presetNodeValue = document.getElementById("preset-node-value");
  const soundToggle = document.getElementById("sound-toggle");

  if (!context) {
    throw new Error("Unable to initialize the 2D canvas context.");
  }

  const rheostatNodes = [
    {
      label: "Alpha",
      conveyorLine: "Primary",
      resistanceOhms: 55,
      coilHeat: 0,
      thermalLockoutRemaining: 0,
      hullIntegrity: 3,
      damageFlashRemaining: 0,
      crushDamagedThisCycle: false,
      ballastSpeed: MAX_BALLAST_SPEED * RESISTANCE_MIN / 55
    },
    {
      label: "Beta",
      conveyorLine: "Secondary",
      resistanceOhms: 55,
      coilHeat: 0,
      thermalLockoutRemaining: 0,
      hullIntegrity: 3,
      damageFlashRemaining: 0,
      crushDamagedThisCycle: false,
      ballastSpeed: MAX_BALLAST_SPEED * RESISTANCE_MIN / 55
    },
    {
      label: "Gamma",
      conveyorLine: "Bypass",
      resistanceOhms: 55,
      coilHeat: 0,
      thermalLockoutRemaining: 0,
      hullIntegrity: 3,
      damageFlashRemaining: 0,
      crushDamagedThisCycle: false,
      ballastSpeed: MAX_BALLAST_SPEED * RESISTANCE_MIN / 55
    },
    {
      label: "Delta",
      conveyorLine: "Abyssal",
      resistanceOhms: 55,
      coilHeat: 0,
      thermalLockoutRemaining: 0,
      hullIntegrity: 3,
      damageFlashRemaining: 0,
      crushDamagedThisCycle: false,
      ballastSpeed: MAX_BALLAST_SPEED * RESISTANCE_MIN / 55
    }
  ];
  let targetCurrent = 2.5;
  const particles = [];
  const thermalVents = [
    { x: 560, y: 350, baseY: 450, radiusX: 90, radiusY: 118, phase: 0.4, active: true },
    { x: 720, y: 490, baseY: 590, radiusX: 88, radiusY: 112, phase: 1.3, active: false },
    { x: 800, y: 630, baseY: 714, radiusX: 88, radiusY: 112, phase: 2.2, active: false }
  ];
  const abyssalEddies = [
    { x: 760, y: 350, radiusX: 108, radiusY: 72, phase: 0.3 },
    { x: 620, y: 490, radiusX: 112, radiusY: 74, phase: 2.1 },
    { x: 760, y: 630, radiusX: 108, radiusY: 72, phase: 4.2 }
  ];
  const serpentineRoute = [
    { x: 480, y: 350 },
    { x: 900, y: 350 },
    { x: 900, y: 490 },
    { x: 480, y: 490 },
    { x: 480, y: 630 },
    { x: 900, y: 630 },
    { x: 900, y: 690 },
    { x: 440, y: 690 },
    { x: 440, y: 350 }
  ];
  const serpentinePassGates = [
    { id: "J1", x: 560, y: 350 },
    { id: "J2", x: 720, y: 490 }
  ];
  function createBallastPod(
    nodeIndex,
    podClass,
    x,
    y,
    waypointIndex,
    scale,
    phase
  ) {
    const waypoint = serpentineRoute[waypointIndex];
    return {
      nodeIndex,
      podClass,
      x,
      y,
      scale,
      phase,
      route: serpentineRoute,
      waypointIndex,
      angle: Math.atan2(waypoint.y - y, waypoint.x - x),
      waitTime: 0,
      depthGradientExposure: 0,
      thermalVentExposure: 0,
      buoyancyOffset: 0,
      inDepthGradient: false,
      eddyExposure: 0,
      eddyPullRemaining: 0,
      eddyCooldownRemaining: 0,
      nearMissPendingUntil: -1,
      routeMovementDirection: 1,
      previousX: x,
      previousY: y
    };
  }
  const ballastPods = [
    createBallastPod(0, "lightScout", 520, 350, 1, 0.94, 0),
    createBallastPod(0, "heavyOre", 760, 490, 3, 0.86, 1.4),
    createBallastPod(0, "heavyOre", 760, 630, 5, 0.78, 2.8),
    createBallastPod(1, "heavyOre", 900, 410, 2, 0.88, 0.7),
    createBallastPod(1, "lightScout", 550, 490, 3, 0.82, 2.1),
    createBallastPod(1, "heavyOre", 600, 630, 5, 0.76, 3.5),
    createBallastPod(2, "heavyOre", 680, 350, 1, 0.9, 1.1),
    createBallastPod(2, "heavyOre", 480, 560, 4, 0.82, 2.5),
    createBallastPod(2, "lightScout", 860, 630, 5, 0.74, 3.9),
    createBallastPod(3, "heavyOre", 850, 350, 1, 0.9, 0.5),
    createBallastPod(3, "heavyOre", 860, 490, 3, 0.82, 1.9),
    createBallastPod(3, "lightScout", 700, 630, 5, 0.74, 3.3)
  ];
  const intersectionImpact = {
    x: SWITCHYARD_CENTER_X,
    y: SWITCHYARD_CENTER_Y,
    life: 0,
    kind: "near"
  };
  const depthHazard = {
    state: "telegraph",
    elapsed: 0,
    duration: DEPTH_HAZARD_DURATIONS.telegraph,
    pressure: 0,
    waveIndex: 0
  };
  const crushSparks = [];
  const screenShake = { remaining: 0, duration: 0, intensity: 0 };
  const viewport = { width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let accumulator = 0;
  let previousTime = 0;
  let sceneTime = 0;
  const displayedHeat = [-1, -1];
  const displayedBallastSpeed = [-1, -1];
  let displayedOxygenTenths = -1;
  let activeStageIndex = 0;
  let activeStage = STAGE_BALANCE_PROFILES[activeStageIndex];
  let stageComplete = false;
  let oxygenSeconds = activeStage.startingOxygen;
  let comboStreak = 0;
  let cleanPassComboStreak = 0;
  let capacitorAwardedForStreak = false;
  let capacitorCharged = false;
  let capacitorFreezeRemaining = 0;
  let comboWindowRemaining = 0;
  let displayedComboGraceTenths = -1;
  let activeNodeIndex = 0;
  let cleanPassCount = 0;
  let activeThermalVentIndex = 0;
  let displayedHazardState = "";
  let displayedPressure = -1;
  let soundEnabled = true;
  let audioContext = null;
  let masterGain = null;
  let hydroHumOscillators = [];
  let hydroHumGains = [];
  let lastHydroHumUpdate = 0;
  let lastCoilClickTime = -Infinity;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function syncSoundToggle() {
    soundToggle.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  }

  function handleAudioFailure(error) {
    soundEnabled = false;
    soundToggle.disabled = true;
    soundToggle.textContent = "Audio unavailable";
    soundToggle.setAttribute("aria-pressed", "false");
    console.error("Unable to start procedural game audio.", error);
  }

  function activateAudio() {
    if (!soundEnabled) return;

    if (!audioContext) {
      const AudioContextConstructor =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        handleAudioFailure(new Error("Web Audio API is not supported."));
        return;
      }

      audioContext = new AudioContextConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(audioContext.destination);

      const humVoices = [
        { type: "sine", frequency: 42, gain: 0.14 },
        { type: "triangle", frequency: 63, gain: 0.045 }
      ];
      for (const voice of humVoices) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = voice.type;
        oscillator.frequency.value = voice.frequency;
        gain.gain.value = 0;
        oscillator.connect(gain);
        gain.connect(masterGain);
        oscillator.start();
        hydroHumOscillators.push(oscillator);
        hydroHumGains.push(gain);
      }
    }

    const now = audioContext.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(0.32, now, 0.04);
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(handleAudioFailure);
    }
  }

  function playTone(
    frequency,
    slideToFrequency,
    duration,
    volume,
    waveform,
    startDelay = 0
  ) {
    if (
      !soundEnabled ||
      !audioContext ||
      audioContext.state !== "running"
    ) {
      return;
    }

    const startTime = audioContext.currentTime + startDelay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      slideToFrequency,
      startTime + duration
    );
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + duration + 0.025
    );
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      gain.disconnect();
    }, { once: true });
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.03);
  }

  function playCoilClick() {
    if (!audioContext || audioContext.state !== "running") return;
    const now = audioContext.currentTime;
    if (now - lastCoilClickTime < 0.045) return;
    lastCoilClickTime = now;
    playTone(960, 560, 0.035, 0.12, "square");
    playTone(280, 190, 0.055, 0.11, "sine", 0.006);
  }

  function playComboChime(streak) {
    const note = 510 + streak * 38;
    playTone(note, note * 1.04, 0.19, 0.14, "sine");
    playTone(note * 1.5, note * 1.5, 0.26, 0.095, "triangle", 0.075);
  }

  function playPressureKlaxon() {
    playTone(190, 118, 0.32, 0.17, "sawtooth");
    playTone(158, 98, 0.34, 0.15, "sawtooth", 0.28);
  }

  function updateHydroHum() {
    if (
      !soundEnabled ||
      !audioContext ||
      audioContext.state !== "running"
    ) {
      return;
    }

    const now = audioContext.currentTime;
    if (now - lastHydroHumUpdate < 0.1) return;
    lastHydroHumUpdate = now;

    const averageSpeed =
      rheostatNodes.reduce((total, node) => total + node.ballastSpeed, 0) /
      rheostatNodes.length;
    const speedRatio = clamp(averageSpeed / MAX_BALLAST_SPEED, 0, 1);
    const baseFrequency = 38 + speedRatio * 74;
    const frequencies = [baseFrequency, baseFrequency * 1.5];
    const levels = [0.14, 0.045];

    for (let i = 0; i < hydroHumOscillators.length; i += 1) {
      const oscillator = hydroHumOscillators[i];
      const gain = hydroHumGains[i];
      oscillator.frequency.cancelScheduledValues(now);
      oscillator.frequency.setTargetAtTime(frequencies[i], now, 0.11);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(levels[i] * speedRatio, now, 0.13);
    }
  }

  function syncControls() {
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      resistanceControls[i].value = String(node.resistanceOhms);
      resistanceValues[i].value = `${node.resistanceOhms} Ω`;
    }
    currentControl.value = targetCurrent.toFixed(1);
    currentValue.value = `${targetCurrent.toFixed(1)} A`;
  }

  function syncHeat() {
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      const heatPercent = Math.round(node.coilHeat * 100);
      if (heatPercent === displayedHeat[i]) continue;

      displayedHeat[i] = heatPercent;
      heatValues[i].value = `${heatPercent}%`;
      heatMeters[i].setAttribute("aria-valuenow", String(heatPercent));
      heatFills[i].style.transform = `scaleX(${node.coilHeat})`;
    }
  }

  function syncThermalLockouts() {
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      const locked = node.thermalLockoutRemaining > 0;
      let status = "READY";
      if (locked) {
        status = `LOCKOUT ${Math.ceil(node.thermalLockoutRemaining)}s`;
      } else if (node.coilHeat > 0) {
        status =
          node.resistanceOhms <= LOW_RESISTANCE_HEAT_THRESHOLD
            ? "HEATING"
            : "COOLING";
      }

      if (lockoutValues[i].value !== status) {
        lockoutValues[i].value = status;
      }
      lockoutValues[i].classList.toggle("is-lockout", locked);
      nodeCards[i].classList.toggle("is-locked", locked);
    }
  }

  function updateCoilThermalState(dt) {
    for (const node of rheostatNodes) {
      if (node.thermalLockoutRemaining > 0) {
        node.thermalLockoutRemaining = Math.max(
          0,
          node.thermalLockoutRemaining - dt
        );
        node.coilHeat = Math.max(
          0,
          node.coilHeat - THERMAL_LOCKOUT_COOL_RATE * dt
        );
        continue;
      }

      if (node.resistanceOhms <= LOW_RESISTANCE_HEAT_THRESHOLD) {
        const resistanceDrive =
          0.5 +
          0.5 *
            (LOW_RESISTANCE_HEAT_THRESHOLD - node.resistanceOhms) /
            (LOW_RESISTANCE_HEAT_THRESHOLD - RESISTANCE_MIN);
        const currentDrive = 0.5 + 0.5 * targetCurrent / CURRENT_MAX;
        const heatGainRate = 0.55 * resistanceDrive * currentDrive;
        node.coilHeat = clamp(node.coilHeat + heatGainRate * dt, 0, 1);

        if (node.coilHeat >= 1) {
          node.coilHeat = 1;
          node.thermalLockoutRemaining = THERMAL_LOCKOUT_SECONDS;
        }
      } else {
        const coolingRate =
          0.08 +
          0.12 *
            clamp(
              (node.resistanceOhms - LOW_RESISTANCE_HEAT_THRESHOLD) /
                (RESISTANCE_MAX - LOW_RESISTANCE_HEAT_THRESHOLD),
              0,
              1
            );
        node.coilHeat = Math.max(0, node.coilHeat - coolingRate * dt);
      }
    }

    syncHeat();
    syncThermalLockouts();
  }

  function syncBallastSpeed() {
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const speedPercent = Math.round(
        rheostatNodes[i].ballastSpeed / MAX_BALLAST_SPEED * 100
      );
      if (speedPercent === displayedBallastSpeed[i]) continue;

      displayedBallastSpeed[i] = speedPercent;
      speedValues[i].value = `${speedPercent}%`;
    }
  }

  function syncPowerBus() {
    let surgingCoilCount = 0;
    for (const node of rheostatNodes) {
      if (
        node.resistanceOhms <= POWER_BUS_SURGE_THRESHOLD &&
        node.thermalLockoutRemaining === 0
      ) {
        surgingCoilCount += 1;
      }
    }

    const penalty =
      Math.max(0, surgingCoilCount - 1) *
      POWER_BUS_PENALTY_PER_EXTRA_SURGE;
    let status = "IDLE · 0 SURGES";
    if (surgingCoilCount === 1) {
      status = "BALANCED · 1 SURGE";
    } else if (surgingCoilCount > 1) {
      status = `COUPLED · PEAK SPEED -${Math.round(penalty * 100)}%`;
    }

    if (powerBusValue.value !== status) {
      powerBusValue.value = status;
    }
    powerBusPanel.classList.toggle("is-coupled", surgingCoilCount > 1);
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      nodeCards[i].classList.toggle(
        "is-bus-coupled",
        surgingCoilCount > 1 &&
          node.resistanceOhms <= POWER_BUS_SURGE_THRESHOLD &&
          node.thermalLockoutRemaining === 0
      );
    }
    return 1 - penalty;
  }

  function syncHullIntegrity(nodeIndex) {
    const node = rheostatNodes[nodeIndex];
    const pips = hullPips[nodeIndex].children;
    hullPips[nodeIndex].setAttribute(
      "aria-label",
      `Coil ${node.label} hull integrity: ${node.hullIntegrity} of 3`
    );
    for (let i = 0; i < pips.length; i += 1) {
      pips[i].classList.toggle("is-full", i < node.hullIntegrity);
    }
    nodeCards[nodeIndex].classList.toggle(
      "is-damaged",
      node.damageFlashRemaining > 0
    );
  }

  function syncCleanPassQuota() {
    cleanPassValue.value = `${cleanPassCount} / ${activeStage.cleanPassQuota}`;
    cleanPassMeter.setAttribute("aria-valuemax", String(activeStage.cleanPassQuota));
    cleanPassMeter.setAttribute("aria-valuenow", String(cleanPassCount));
    cleanPassMeter.setAttribute(
      "aria-label",
      `${activeStage.title} clean pass quota`
    );
    cleanPassFill.style.transform =
      `scaleX(${cleanPassCount / activeStage.cleanPassQuota})`;
    quotaReadout.classList.toggle(
      "is-complete",
      cleanPassCount === activeStage.cleanPassQuota
    );
  }

  function syncStageDisplay() {
    const level = String(activeStage.level).padStart(2, "0");
    stageKicker.textContent = `Level ${level} / ${activeStage.title}`;
    stageTitle.textContent = activeStage.title;
    sceneElement.setAttribute(
      "aria-label",
      `Level ${activeStage.level}: ${activeStage.title}`
    );
    document.title =
      `Abyssal Trench: Level ${activeStage.level} - ${activeStage.title}`;
    stageBalanceValue.textContent =
      `OXYGEN DRAIN ${activeStage.oxygenDecayRate.toFixed(2)}× · ` +
      `COMBO GRACE ${activeStage.comboGraceSeconds}s · ` +
      `CLEAN PASS BONUS +${activeStage.minimumPassBonus.toFixed(1)}–` +
      `${activeStage.maximumPassBonus.toFixed(1)}s`;

    nextStageButton.hidden = !stageComplete;
    const nextStage = STAGE_BALANCE_PROFILES[activeStageIndex + 1];
    nextStageButton.disabled = stageComplete && !nextStage;
    nextStageButton.textContent = nextStage
      ? `Continue to Level ${nextStage.level}`
      : "Campaign Complete";
  }

  function startNextStage() {
    const nextStage = STAGE_BALANCE_PROFILES[activeStageIndex + 1];
    if (!stageComplete || !nextStage) return;

    activeStageIndex += 1;
    activeStage = nextStage;
    stageComplete = false;
    cleanPassCount = 0;
    oxygenSeconds = activeStage.startingOxygen;
    comboStreak = 0;
    cleanPassComboStreak = 0;
    capacitorAwardedForStreak = false;
    capacitorCharged = false;
    capacitorFreezeRemaining = 0;
    comboWindowRemaining = 0;
    displayedComboGraceTenths = -1;
    comboValue.value = "x1";
    oxygenBonusValue.value = "--";

    depthHazard.state = "telegraph";
    depthHazard.elapsed = 0;
    depthHazard.duration = DEPTH_HAZARD_DURATIONS.telegraph;
    depthHazard.pressure = 0;
    depthHazard.waveIndex = 0;
    intersectionImpact.life = 0;
    screenShake.remaining = 0;
    screenShake.intensity = 0;
    crushSparks.length = 0;
    setJunctionState("CORE GATES CLEAR", "");

    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      node.coilHeat = 0;
      node.thermalLockoutRemaining = 0;
      node.hullIntegrity = 3;
      node.damageFlashRemaining = 0;
      node.crushDamagedThisCycle = false;
      node.ballastSpeed = MAX_BALLAST_SPEED * RESISTANCE_MIN / node.resistanceOhms;
      syncHullIntegrity(i);
    }
    for (const pod of ballastPods) {
      pod.depthGradientExposure = 0;
      pod.inDepthGradient = false;
      pod.eddyExposure = 0;
      pod.eddyPullRemaining = 0;
      pod.eddyCooldownRemaining = 0;
      pod.nearMissPendingUntil = -1;
    }
    activeThermalVentIndex = 0;
    thermalVentValue.value = "CORE VENT 1 · UPDRAFT";

    syncStageDisplay();
    syncCleanPassQuota();
    syncOxygen();
    syncComboGrace();
    syncControls();
    syncHeat();
    syncThermalLockouts();
    syncBallastSpeed();
    syncDepthHazard();
    syncCapacitor();
    syncPowerBus();
    syncEddyReadout();
    comboMessage.textContent =
      `Level ${activeStage.level}: reach ${activeStage.cleanPassQuota} clean passes`;
  }

  function completeCurrentStage() {
    stageComplete = true;
    syncStageDisplay();
    comboMessage.textContent = activeStageIndex === STAGE_BALANCE_PROFILES.length - 1
      ? "CHALLENGER DEEP CORE FINALE COMPLETE · CAMPAIGN COMPLETE"
      : `LEVEL ${activeStage.level} COMPLETE · CONTINUE TO LEVEL ${activeStage.level + 1}`;
  }

  function syncDepthHazard() {
    if (depthHazard.state !== displayedHazardState) {
      displayedHazardState = depthHazard.state;
      depthHazardStateValue.value = depthHazard.state.toUpperCase();
      depthHazardPanel.classList.toggle("is-telegraph", depthHazard.state === "telegraph");
      depthHazardPanel.classList.toggle("is-crushing", depthHazard.state === "crushing");
      depthHazardPanel.classList.toggle("is-receding", depthHazard.state === "receding");

      const wave = DEPTH_WAVES[depthHazard.waveIndex];
      const axis = wave.axis.toUpperCase();
      const warning = {
        telegraph: `${axis} WAVE INCOMING · ${wave.sector}`,
        crushing: `${axis} WAVE ACTIVE · ${wave.sector}`,
        receding: `${axis} WAVE RECEDING · ${wave.sector}`
      };
      hazardWarningText.textContent = warning[depthHazard.state];
    }

    const pressurePercent = Math.round(depthHazard.pressure * 100);
    if (pressurePercent !== displayedPressure) {
      displayedPressure = pressurePercent;
      pressureValue.value = `${String(pressurePercent).padStart(2, "0")}%`;
      pressureMeter.setAttribute("aria-valuenow", String(pressurePercent));
      pressureFill.style.transform = `scaleX(${depthHazard.pressure})`;
    }
  }

  function syncCapacitor() {
    const isActive = capacitorFreezeRemaining > 0;
    capacitorPanel.classList.toggle("is-charged", capacitorCharged);
    capacitorPanel.classList.toggle("is-active", isActive);
    capacitorReadout.value = isActive
      ? `PULSE ACTIVE · ${capacitorFreezeRemaining.toFixed(1)}s`
      : capacitorCharged
        ? depthHazard.state === "crushing"
          ? "CHARGED · SPACE"
          : "CHARGED · WAIT"
        : capacitorAwardedForStreak
          ? "PULSE SPENT"
          : `CLEAN PASSES ${cleanPassComboStreak}/${CAPACITOR_COMBO_THRESHOLD}`;
  }

  function activateCapacitorPulse() {
    if (!capacitorCharged || capacitorFreezeRemaining > 0) return;
    if (depthHazard.state !== "crushing") {
      syncCapacitor();
      return;
    }

    capacitorCharged = false;
    capacitorFreezeRemaining = CAPACITOR_FREEZE_DURATION;
    syncCapacitor();
  }

  function setDepthHazardState(state) {
    depthHazard.state = state;
    depthHazard.elapsed = 0;
    depthHazard.duration = DEPTH_HAZARD_DURATIONS[state];
    if (state === "telegraph") {
      playPressureKlaxon();
    }
    if (state === "crushing") {
      for (const node of rheostatNodes) {
        node.crushDamagedThisCycle = false;
      }
      for (const pod of ballastPods) {
        pod.inDepthGradient = false;
      }
    }
    syncDepthHazard();
    syncCapacitor();
  }

  function getDepthGradientCenter() {
    const wave = DEPTH_WAVES[depthHazard.waveIndex];
    const progress =
      depthHazard.state === "crushing"
        ? clamp(depthHazard.elapsed / depthHazard.duration, 0, 1)
        : depthHazard.state === "receding"
          ? 1
          : 0;
    if (wave.axis === "horizontal") {
      return {
        x: wave.startX + (wave.endX - wave.startX) * progress,
        y: wave.centerY
      };
    }
    return {
      x: wave.centerX,
      y: wave.startY + (wave.endY - wave.startY) * progress
    };
  }

  function getDepthGradientExposure(x, y) {
    const wave = DEPTH_WAVES[depthHazard.waveIndex];
    const center = getDepthGradientCenter();
    const offsetX = (x - center.x) / wave.radiusX;
    const offsetY = (y - center.y) / wave.radiusY;
    const distance = Math.hypot(offsetX, offsetY);
    if (distance >= 1) return 0;
    return clamp((1 - distance) / 0.32, 0, 1) * depthHazard.pressure;
  }

  function getThermalVentExposure(x, y) {
    let exposure = 0;
    for (const vent of thermalVents) {
      if (!vent.active) continue;
      const offsetX = (x - vent.x) / vent.radiusX;
      const offsetY = (y - vent.y) / vent.radiusY;
      const distance = Math.hypot(offsetX, offsetY);
      if (distance < 1) {
        exposure = Math.max(exposure, clamp((1 - distance) / 0.38, 0, 1));
      }
    }
    return exposure;
  }

  function getAbyssalEddyExposure(x, y) {
    let exposure = 0;
    for (const eddy of abyssalEddies) {
      const offsetX = (x - eddy.x) / eddy.radiusX;
      const offsetY = (y - eddy.y) / eddy.radiusY;
      const distance = Math.hypot(offsetX, offsetY);
      if (distance < 1) {
        exposure = Math.max(exposure, clamp((1 - distance) / 0.4, 0, 1));
      }
    }
    return exposure;
  }

  function updateAbyssalEddies(dt) {
    for (const pod of ballastPods) {
      const node = rheostatNodes[pod.nodeIndex];
      pod.eddyExposure = getAbyssalEddyExposure(pod.x, pod.y);
      if (node.resistanceOhms <= EDDY_RESISTANCE_THRESHOLD) {
        pod.eddyPullRemaining = 0;
        pod.eddyCooldownRemaining = 0;
        continue;
      }

      if (pod.eddyPullRemaining > 0) {
        pod.eddyPullRemaining = Math.max(0, pod.eddyPullRemaining - dt);
        if (pod.eddyPullRemaining === 0) {
          pod.eddyCooldownRemaining = EDDY_PULL_COOLDOWN;
        }
      } else if (pod.eddyCooldownRemaining > 0) {
        pod.eddyCooldownRemaining = Math.max(0, pod.eddyCooldownRemaining - dt);
      } else if (pod.eddyExposure > 0) {
        pod.eddyPullRemaining = EDDY_PULL_DURATION;
      }
    }
  }

  function syncEddyReadout() {
    let highResistanceNodeCount = 0;
    let pulledPodCount = 0;
    for (const node of rheostatNodes) {
      if (node.resistanceOhms > EDDY_RESISTANCE_THRESHOLD) {
        highResistanceNodeCount += 1;
      }
    }
    for (const pod of ballastPods) {
      if (pod.eddyPullRemaining > 0) pulledPodCount += 1;
    }

    const status = pulledPodCount > 0
      ? `REVERSE CURRENT · ${pulledPodCount} POD${pulledPodCount === 1 ? "" : "S"}`
      : highResistanceNodeCount > 0
        ? "EDDY RISK · THROTTLE ≤80 Ω"
        : "CLEAR · THROTTLE ≤80 Ω";
    if (eddyValue.value !== status) {
      eddyValue.value = status;
    }
    eddyPanel.classList.toggle("is-eddy-risk", highResistanceNodeCount > 0);
    eddyPanel.classList.toggle("is-eddy-active", pulledPodCount > 0);

    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const hasHighResistance = rheostatNodes[i].resistanceOhms > EDDY_RESISTANCE_THRESHOLD;
      const hasPodInReverse = ballastPods.some(
        (pod) => pod.nodeIndex === i && pod.eddyPullRemaining > 0
      );
      nodeCards[i].classList.toggle("is-eddy-risk", hasHighResistance);
      nodeCards[i].classList.toggle("is-eddy-active", hasPodInReverse);
    }
  }

  function updateThermalVents(dt) {
    const nextActiveVentIndex =
      Math.floor(sceneTime / THERMAL_VENT_SWITCH_DURATION) % thermalVents.length;
    if (nextActiveVentIndex !== activeThermalVentIndex) {
      activeThermalVentIndex = nextActiveVentIndex;
      thermalVentValue.value = `CORE VENT ${activeThermalVentIndex + 1} · UPDRAFT`;
    }

    for (let i = 0; i < thermalVents.length; i += 1) {
      const vent = thermalVents[i];
      vent.active = i === activeThermalVentIndex;
      vent.phase += dt * 1.7;
    }
    for (const pod of ballastPods) {
      pod.thermalVentExposure = getThermalVentExposure(pod.x, pod.y);
      const targetOffset = -THERMAL_VENT_BUOYANCY_OFFSET * pod.thermalVentExposure;
      const response = 1 - Math.exp(-dt / 0.2);
      pod.buoyancyOffset += (targetOffset - pod.buoyancyOffset) * response;
    }
  }

  function emitCrushSparks(x, y) {
    for (let i = 0; i < 16; i += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(45, 190);
      const lifetime = randomBetween(0.24, 0.58);
      crushSparks.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        radius: randomBetween(1.2, 3),
        lifetime,
        maxLifetime: lifetime,
        hue: randomBetween(24, 48)
      });
    }
  }

  function triggerScreenShake() {
    screenShake.duration = 0.42;
    screenShake.remaining = Math.max(screenShake.remaining, screenShake.duration);
    screenShake.intensity = Math.max(screenShake.intensity, 8);
  }

  function updateDepthGradientEffects() {
    for (const pod of ballastPods) {
      if (
        depthHazard.state !== "crushing" ||
        capacitorFreezeRemaining > 0
      ) {
        pod.depthGradientExposure = 0;
        pod.inDepthGradient = false;
        continue;
      }

      const exposure = getDepthGradientExposure(pod.x, pod.y);
      const caught = exposure >= 0.12;
      pod.depthGradientExposure = exposure;

      if (caught && !pod.inDepthGradient) {
        const node = rheostatNodes[pod.nodeIndex];
        emitCrushSparks(pod.x, pod.y);
        triggerScreenShake();
        if (!node.crushDamagedThisCycle) {
          node.hullIntegrity = Math.max(0, node.hullIntegrity - 1);
          node.damageFlashRemaining = 0.42;
          node.crushDamagedThisCycle = true;
          syncHullIntegrity(pod.nodeIndex);
        }
      }
      pod.inDepthGradient = caught;
    }
  }

  function updateDamageFeedback(dt) {
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      if (node.damageFlashRemaining <= 0) continue;

      node.damageFlashRemaining = Math.max(0, node.damageFlashRemaining - dt);
      if (node.damageFlashRemaining === 0) syncHullIntegrity(i);
    }
  }

  function updateCrushSparks(dt) {
    for (let i = crushSparks.length - 1; i >= 0; i -= 1) {
      const spark = crushSparks[i];
      spark.lifetime -= dt;
      if (spark.lifetime <= 0) {
        crushSparks.splice(i, 1);
        continue;
      }

      spark.x += spark.velocityX * dt;
      spark.y += spark.velocityY * dt;
      const drag = Math.exp(-2.2 * dt);
      spark.velocityX *= drag;
      spark.velocityY = spark.velocityY * drag + 28 * dt;
    }
  }

  function updateDepthHazard(dt) {
    if (capacitorFreezeRemaining > 0) {
      capacitorFreezeRemaining = Math.max(0, capacitorFreezeRemaining - dt);
      syncCapacitor();
      if (capacitorFreezeRemaining > 0) return;
    }

    depthHazard.elapsed += dt;
    if (depthHazard.elapsed >= depthHazard.duration) {
      const nextState = {
        telegraph: "crushing",
        crushing: "receding",
        receding: "telegraph"
      }[depthHazard.state];
      if (depthHazard.state === "receding") {
        depthHazard.waveIndex =
          (depthHazard.waveIndex + 1) % DEPTH_WAVES.length;
      }
      setDepthHazardState(nextState);
    }

    const progress = depthHazard.elapsed / depthHazard.duration;
    if (depthHazard.state === "telegraph") {
      depthHazard.pressure = 0.72 * progress;
    } else if (depthHazard.state === "crushing") {
      depthHazard.pressure = 0.72 + 0.28 * progress;
    } else {
      depthHazard.pressure = 1 - progress;
    }
    syncDepthHazard();
  }

  function syncOxygen() {
    const tenths = Math.ceil(oxygenSeconds * 10);
    if (tenths === displayedOxygenTenths) return;

    displayedOxygenTenths = tenths;
    const totalSeconds = tenths / 10;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = (totalSeconds % 60).toFixed(1).padStart(4, "0");
    oxygenValue.value = `${String(minutes).padStart(2, "0")}:${seconds}`;
    oxygenValue.classList.toggle("is-critical", oxygenSeconds <= 10);
  }

  function syncComboGrace() {
    const remainingTenths = Math.ceil(comboWindowRemaining * 10);
    if (remainingTenths === displayedComboGraceTenths) return;

    displayedComboGraceTenths = remainingTenths;
    comboGraceValue.value = remainingTenths > 0
      ? `${(remainingTenths / 10).toFixed(1)}s`
      : "READY";
  }

  function setJunctionState(label, kind) {
    intersectionValue.value = label;
    intersectionValue.classList.toggle("is-contact", kind === "near");
    intersectionValue.classList.toggle("is-clean", kind === "clean");
  }

  function awardJunctionPass(kind, gate) {
    if (stageComplete) return;

    let capacitorChargedNow = false;
    comboStreak = Math.min(comboStreak + 1, 8);
    comboWindowRemaining = activeStage.comboGraceSeconds;
    syncComboGrace();
    playComboChime(comboStreak);

    if (kind === "CLEAN PASS") {
      cleanPassComboStreak = Math.min(cleanPassComboStreak + 1, 8);
      if (
        cleanPassComboStreak >= CAPACITOR_COMBO_THRESHOLD &&
        !capacitorAwardedForStreak
      ) {
        capacitorAwardedForStreak = true;
        if (!capacitorCharged && capacitorFreezeRemaining === 0) {
          capacitorCharged = true;
          capacitorChargedNow = true;
          syncCapacitor();
        }
      }
    } else {
      cleanPassComboStreak = 0;
      capacitorAwardedForStreak = false;
      syncCapacitor();
    }

    const comboBonus =
      activeStage.minimumPassBonus +
      ((comboStreak - 1) / 7) *
        (activeStage.maximumPassBonus - activeStage.minimumPassBonus);
    const extension = kind === "CLEAN PASS"
      ? comboBonus
      : comboBonus * NEAR_MISS_BONUS_MULTIPLIER;
    oxygenSeconds += extension;
    if (
      kind === "CLEAN PASS" &&
      cleanPassCount < activeStage.cleanPassQuota
    ) {
      cleanPassCount += 1;
      syncCleanPassQuota();
    }
    comboValue.value = `x${comboStreak}`;
    oxygenBonusValue.value = `+${extension.toFixed(1)}s`;
    const junctionMessage = `${gate.id} · ${kind}`;
    const capacitorMessage = capacitorChargedNow
      ? " · BALLAST PULSE CHARGED"
      : "";
    comboMessage.textContent =
      `${junctionMessage} · x${comboStreak} · +${extension.toFixed(1)}s oxygen${capacitorMessage}`;
    intersectionImpact.x = gate.x;
    intersectionImpact.y = gate.y;
    intersectionImpact.life = INTERSECTION_FLASH_TIME;
    intersectionImpact.kind = kind === "NEAR MISS" ? "near" : "clean";
    setJunctionState(junctionMessage, intersectionImpact.kind);
    syncOxygen();
    if (cleanPassCount === activeStage.cleanPassQuota) {
      completeCurrentStage();
    }
  }

  function setResistance(nodeIndex, value) {
    const node = rheostatNodes[nodeIndex];
    const resistanceOhms = clamp(
      Math.round(value),
      RESISTANCE_MIN,
      RESISTANCE_MAX
    );
    if (node.resistanceOhms === resistanceOhms) return;

    node.resistanceOhms = resistanceOhms;
    syncControls();
    syncResistancePresetControls();
    playCoilClick();
  }

  function setTargetCurrent(value) {
    targetCurrent = clamp(
      Math.round(value / CURRENT_STEP) * CURRENT_STEP,
      CURRENT_MIN,
      CURRENT_MAX
    );
    syncControls();
  }

  function setActiveNode(nodeIndex) {
    activeNodeIndex = nodeIndex;
    for (let i = 0; i < nodeCards.length; i += 1) {
      nodeCards[i].classList.toggle("is-active", i === activeNodeIndex);
    }
    syncResistancePresetControls();
  }

  function syncResistancePresetControls() {
    const resistanceOhms = rheostatNodes[activeNodeIndex].resistanceOhms;
    const activeNode = rheostatNodes[activeNodeIndex];
    presetNodeValue.value = `Coil ${activeNode.label} · ${activeNode.conveyorLine}`;
    for (const button of resistancePresetButtons) {
      button.setAttribute(
        "aria-pressed",
        String(Number(button.dataset.resistancePreset) === resistanceOhms)
      );
    }
  }

  document.addEventListener("pointerdown", activateAudio, { passive: true });
  window.addEventListener("keydown", activateAudio);

  for (let i = 0; i < resistanceControls.length; i += 1) {
    resistanceControls[i].addEventListener("focus", () => setActiveNode(i));
    resistanceControls[i].addEventListener("pointerdown", () => setActiveNode(i));
    resistanceControls[i].addEventListener("input", () => {
      setActiveNode(i);
      setResistance(i, Number(resistanceControls[i].value));
    });
  }
  currentControl.addEventListener("input", () => {
    setTargetCurrent(Number(currentControl.value));
  });

  for (const button of resistancePresetButtons) {
    button.addEventListener("click", () => {
      setResistance(
        activeNodeIndex,
        Number(button.dataset.resistancePreset)
      );
    });
  }

  nextStageButton.addEventListener("click", startNextStage);

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    syncSoundToggle();
    if (soundEnabled) {
      activateAudio();
    } else if (audioContext && masterGain) {
      masterGain.gain.cancelScheduledValues(audioContext.currentTime);
      masterGain.gain.setTargetAtTime(
        0,
        audioContext.currentTime,
        0.035
      );
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLInputElement && target.type !== "range"))
    ) {
      return;
    }

    if (
      event.code === "Space" &&
      !(target instanceof HTMLButtonElement)
    ) {
      activateCapacitorPulse();
      event.preventDefault();
      return;
    }

    switch (event.key.toLowerCase()) {
      case "q":
        setResistance(
          activeNodeIndex,
          rheostatNodes[activeNodeIndex].resistanceOhms + 1
        );
        break;
      case "a":
        setResistance(
          activeNodeIndex,
          rheostatNodes[activeNodeIndex].resistanceOhms - 1
        );
        break;
      case "e":
        setTargetCurrent(targetCurrent + CURRENT_STEP);
        break;
      case "d":
        setTargetCurrent(targetCurrent - CURRENT_STEP);
        break;
      case "1":
      case "2":
      case "3":
        setResistance(
          activeNodeIndex,
          RESISTANCE_PRESETS[Number(event.key) - 1].value
        );
        break;
      case "4":
        setActiveNode(3);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  syncControls();
  syncResistancePresetControls();
  syncSoundToggle();
  syncHeat();
  syncThermalLockouts();
  syncBallastSpeed();
  syncStageDisplay();
  syncOxygen();
  syncComboGrace();
  syncCleanPassQuota();
  for (let i = 0; i < rheostatNodes.length; i += 1) {
    syncHullIntegrity(i);
  }
  syncDepthHazard();
  syncCapacitor();
  syncPowerBus();
  syncEddyReadout();

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createParticle(randomY) {
    return {
      x: randomBetween(0, LOGICAL_WIDTH),
      y: randomY ? randomBetween(0, LOGICAL_HEIGHT) : LOGICAL_HEIGHT + 8,
      radius: randomBetween(0.7, 2.8),
      speed: randomBetween(5, 23),
      drift: randomBetween(-5, 5),
      phase: randomBetween(0, Math.PI * 2),
      pulseSpeed: randomBetween(0.7, 1.8),
      hue: randomBetween(165, 202),
      opacity: randomBetween(0.28, 0.78)
    };
  }

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    particles.push(createParticle(true));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewport.width = window.innerWidth;
    viewport.height = window.innerHeight;
    viewport.dpr = dpr;
    viewport.scale = Math.min(
      viewport.width / LOGICAL_WIDTH,
      viewport.height / LOGICAL_HEIGHT
    );
    viewport.offsetX = (viewport.width - LOGICAL_WIDTH * viewport.scale) / 2;
    viewport.offsetY = (viewport.height - LOGICAL_HEIGHT * viewport.scale) / 2;

    canvas.width = Math.round(viewport.width * dpr);
    canvas.height = Math.round(viewport.height * dpr);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;
  }

  function advancePod(pod, dt) {
    pod.previousX = pod.x;
    pod.previousY = pod.y;
    pod.routeMovementDirection = pod.eddyPullRemaining > 0 ? -1 : 1;

    if (pod.waitTime > 0) {
      pod.waitTime = Math.max(0, pod.waitTime - dt);
      return;
    }

    const routeDirection = pod.routeMovementDirection;
    const routeLength = pod.route.length;
    let remaining =
      rheostatNodes[pod.nodeIndex].ballastSpeed *
      dt *
      (routeDirection < 0 ? EDDY_REVERSE_SPEED_MULTIPLIER : 1);
    let transitions = 0;
    while (remaining > 0.0001 && transitions < routeLength + 1) {
      const targetWaypointIndex =
        (pod.waypointIndex + (routeDirection < 0 ? -1 : 0) + routeLength) %
        routeLength;
      const waypoint = pod.route[targetWaypointIndex];
      const dx = waypoint.x - pod.x;
      const dy = waypoint.y - pod.y;
      const distance = Math.hypot(dx, dy);

      if (distance <= remaining) {
        pod.x = waypoint.x;
        pod.y = waypoint.y;
        remaining -= distance;
        pod.waypointIndex =
          (pod.waypointIndex + routeDirection + routeLength) % routeLength;
        transitions += 1;
        continue;
      }

      const directionX = dx / distance;
      const directionY = dy / distance;
      pod.x += directionX * remaining;
      pod.y += directionY * remaining;
      pod.angle = Math.atan2(directionY, directionX);
      remaining = 0;
    }

    const nextWaypointIndex =
      (pod.waypointIndex +
        (routeDirection < 0 ? -1 : 0) +
        routeLength) %
      routeLength;
    const nextWaypoint = pod.route[nextWaypointIndex];
    pod.angle = Math.atan2(nextWaypoint.y - pod.y, nextWaypoint.x - pod.x);
    pod.phase += dt * 1.4;
  }

  function sweptCollisionTime(first, second, combinedRadius) {
    const startX = second.previousX - first.previousX;
    const startY = second.previousY - first.previousY;
    const velocityX =
      (second.x - second.previousX) - (first.x - first.previousX);
    const velocityY =
      (second.y - second.previousY) - (first.y - first.previousY);
    const radiusSquared = combinedRadius * combinedRadius;
    const c = startX * startX + startY * startY - radiusSquared;

    if (c <= 0) return 0;

    const a = velocityX * velocityX + velocityY * velocityY;
    if (a === 0) return null;

    const b = 2 * (startX * velocityX + startY * velocityY);
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return null;

    const time = (-b - Math.sqrt(discriminant)) / (2 * a);
    return time >= 0 && time <= 1 ? time : null;
  }

  function junctionCrossingFraction(pod) {
    if (pod.routeMovementDirection < 0) return null;
    const movementX = pod.x - pod.previousX;
    if (movementX === 0) return null;

    for (const gate of serpentinePassGates) {
      const crossedGate =
        movementX > 0
          ? pod.previousX < gate.x && pod.x >= gate.x
          : pod.previousX > gate.x && pod.x <= gate.x;
      if (!crossedGate) continue;

      const fraction = (gate.x - pod.previousX) / movementX;
      const crossingY = pod.previousY + (pod.y - pod.previousY) * fraction;
      if (Math.abs(crossingY - gate.y) <= JUNCTION_GATE_TOLERANCE) {
        return { fraction, gate };
      }
    }
    return null;
  }

  function registerJunctionPass(time, gate, pod) {
    const isNearMiss = time <= pod.nearMissPendingUntil;
    awardJunctionPass(isNearMiss ? "NEAR MISS" : "CLEAN PASS", gate);
    if (isNearMiss) pod.nearMissPendingUntil = -1;
  }

  function update(dt) {
    if (stageComplete) return;

    sceneTime += dt;
    updateDepthHazard(dt);
    updateDamageFeedback(dt);
    updateCrushSparks(dt);
    screenShake.remaining = Math.max(0, screenShake.remaining - dt);
    if (screenShake.remaining === 0) screenShake.intensity = 0;
    updateDepthGradientEffects();
    updateThermalVents(dt);
    updateCoilThermalState(dt);
    updateAbyssalEddies(dt);
    syncEddyReadout();
    oxygenSeconds = Math.max(
      0,
      oxygenSeconds - dt * activeStage.oxygenDecayRate
    );
    syncOxygen();
    if (comboWindowRemaining > 0) {
      comboWindowRemaining = Math.max(0, comboWindowRemaining - dt);
      if (comboWindowRemaining === 0) {
        comboStreak = 0;
        cleanPassComboStreak = 0;
        capacitorAwardedForStreak = false;
        syncCapacitor();
        comboValue.value = "x1";
      }
      syncComboGrace();
    }

    const powerBusSpeedMultiplier = syncPowerBus();
    for (let i = 0; i < rheostatNodes.length; i += 1) {
      const node = rheostatNodes[i];
      const firstPodIndex = i * PODS_PER_CONVEYOR;
      let accelerationResponseTime = 0;
      let brakingResponseTime = 0;
      let depthGradientExposure = 0;
      let thermalVentExposure = 0;
      for (let podIndex = firstPodIndex; podIndex < firstPodIndex + PODS_PER_CONVEYOR; podIndex += 1) {
        const pod = ballastPods[podIndex];
        const podClass = POD_CLASSES[pod.podClass];
        accelerationResponseTime +=
          podClass.accelerationResponseTime / PODS_PER_CONVEYOR;
        brakingResponseTime += podClass.brakingResponseTime / PODS_PER_CONVEYOR;
        depthGradientExposure = Math.max(
          depthGradientExposure,
          pod.depthGradientExposure
        );
        thermalVentExposure = Math.max(
          thermalVentExposure,
          pod.thermalVentExposure
        );
      }
      const distortionPulse = 0.5 + 0.5 * Math.sin(sceneTime * 17 + i * 1.7);
      const speedModifier =
        1 - depthGradientExposure * (0.25 + distortionPulse * 0.16);
      const resistanceBrake =
        (node.resistanceOhms - RESISTANCE_MIN) /
        (RESISTANCE_MAX - RESISTANCE_MIN);
      const ventBoost =
        1 +
        thermalVentExposure *
          THERMAL_VENT_MAX_BOOST *
          (1 - resistanceBrake);
      const targetSpeed = node.thermalLockoutRemaining > 0
        ? 0
        : MAX_BALLAST_SPEED *
          RESISTANCE_MIN /
          node.resistanceOhms *
          speedModifier *
          ventBoost *
          powerBusSpeedMultiplier;
      const responseTime = targetSpeed > node.ballastSpeed
        ? accelerationResponseTime
        : brakingResponseTime;
      const speedResponse = 1 - Math.exp(-dt / responseTime);
      node.ballastSpeed += (targetSpeed - node.ballastSpeed) * speedResponse;
    }
    syncBallastSpeed();
    updateHydroHum();

    for (const particle of particles) {
      particle.phase += particle.pulseSpeed * dt;
      particle.x += (particle.drift + Math.sin(particle.phase) * 3) * dt;
      particle.y -= particle.speed * dt;

      if (particle.y < -10) {
        Object.assign(particle, createParticle(false));
      }
      if (particle.x < -10) particle.x = LOGICAL_WIDTH + 10;
      if (particle.x > LOGICAL_WIDTH + 10) particle.x = -10;
    }

    if (intersectionImpact.life > 0) {
      intersectionImpact.life = Math.max(0, intersectionImpact.life - dt);
      if (intersectionImpact.life === 0) setJunctionState("CORE GATES CLEAR", "");
    }

    for (const pod of ballastPods) {
      advancePod(pod, dt);
    }

    for (let firstIndex = 0; firstIndex < ballastPods.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < ballastPods.length; secondIndex += 1) {
        const firstPod = ballastPods[firstIndex];
        const secondPod = ballastPods[secondIndex];
        const hitTime = sweptCollisionTime(
          firstPod,
          secondPod,
          POD_COLLISION_RADIUS * 2
        );
        if (hitTime === null) continue;

        const firstMoveX = firstPod.x - firstPod.previousX;
        const firstMoveY = firstPod.y - firstPod.previousY;
        const secondMoveX = secondPod.x - secondPod.previousX;
        const secondMoveY = secondPod.y - secondPod.previousY;
        const firstMoveLength = Math.hypot(firstMoveX, firstMoveY);
        const secondMoveLength = Math.hypot(secondMoveX, secondMoveY);
        let yieldingPod =
          firstMoveLength > secondMoveLength ? firstPod : secondPod;
        if (yieldingPod.waitTime > 0) {
          yieldingPod = yieldingPod === firstPod ? secondPod : firstPod;
        }
        if (yieldingPod.waitTime > 0) continue;

        const startX = secondPod.previousX - firstPod.previousX;
        const startY = secondPod.previousY - firstPod.previousY;
        if (startX * startX + startY * startY < (POD_COLLISION_RADIUS * 2) ** 2) {
          const node = rheostatNodes[yieldingPod.nodeIndex];
          node.hullIntegrity = Math.max(0, node.hullIntegrity - 1);
          syncHullIntegrity(yieldingPod.nodeIndex);
        }

        const yieldingMoveX = yieldingPod.x - yieldingPod.previousX;
        const yieldingMoveY = yieldingPod.y - yieldingPod.previousY;
        const yieldingMoveLength = Math.hypot(yieldingMoveX, yieldingMoveY);
        const yieldingHitX =
          yieldingPod.previousX + yieldingMoveX * hitTime;
        const yieldingHitY =
          yieldingPod.previousY + yieldingMoveY * hitTime;
        const firstHitX =
          firstPod.previousX + firstMoveX * hitTime;
        const firstHitY =
          firstPod.previousY + firstMoveY * hitTime;
        const secondHitX =
          secondPod.previousX + secondMoveX * hitTime;
        const secondHitY =
          secondPod.previousY + secondMoveY * hitTime;

        if (yieldingMoveLength > 0) {
          yieldingPod.x =
            yieldingHitX -
            (yieldingMoveX / yieldingMoveLength) * POD_YIELD_DISTANCE;
          yieldingPod.y =
            yieldingHitY -
            (yieldingMoveY / yieldingMoveLength) * POD_YIELD_DISTANCE;
          yieldingPod.waitTime = POD_YIELD_TIME;
        }

        intersectionImpact.x = (firstHitX + secondHitX) / 2;
        intersectionImpact.y = (firstHitY + secondHitY) / 2;
        intersectionImpact.life = INTERSECTION_FLASH_TIME;
        intersectionImpact.kind = "near";
        firstPod.nearMissPendingUntil = sceneTime + PASS_PAIR_WINDOW;
        secondPod.nearMissPendingUntil = sceneTime + PASS_PAIR_WINDOW;
        setJunctionState("NEAR MISS", "near");
      }
    }

    for (const pod of ballastPods) {
      const crossing = junctionCrossingFraction(pod);
      if (crossing !== null) {
        registerJunctionPass(
          sceneTime - dt + crossing.fraction * dt,
          crossing.gate,
          pod
        );
      }
    }
  }

  function drawSonarWarning() {
    const wave = DEPTH_WAVES[depthHazard.waveIndex];
    const center = getDepthGradientCenter();
    const cycle = depthHazard.elapsed / 1.45;

    context.save();
    context.globalCompositeOperation = "lighter";
    context.translate(center.x, center.y);
    context.scale(
      wave.radiusX / DEPTH_GRADIENT_RADIUS_X,
      wave.radiusY / DEPTH_GRADIENT_RADIUS_Y
    );
    for (let ring = 0; ring < 3; ring += 1) {
      const phase = (cycle + ring / 3) % 1;
      const radius = 16 + phase * 188;
      context.strokeStyle = `rgba(87, 226, 225, ${(1 - phase) * 0.34})`;
      context.lineWidth = 1.4;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
    }

    const sweepAngle = (depthHazard.elapsed * 2.8) % (Math.PI * 2);
    const sweep = context.createLinearGradient(
      0,
      0,
      Math.cos(sweepAngle) * 168,
      Math.sin(sweepAngle) * 168
    );
    sweep.addColorStop(0, "rgba(102, 241, 227, 0.36)");
    sweep.addColorStop(1, "rgba(102, 241, 227, 0)");
    context.strokeStyle = sweep;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(
      Math.cos(sweepAngle) * 168,
      Math.sin(sweepAngle) * 168
    );
    context.stroke();

    context.fillStyle = "rgba(127, 247, 234, 0.82)";
    context.beginPath();
    context.arc(0, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawClampWalls() {
    const pressure = clamp(depthHazard.pressure, 0, 1);
    const wallWidth = 310 * pressure;
    if (wallWidth < 1) return;

    const isCrushing = depthHazard.state === "crushing";
    const edgeColor = isCrushing
      ? `rgba(255, 142, 106, ${0.42 + pressure * 0.38})`
      : `rgba(102, 219, 205, ${0.2 + pressure * 0.38})`;
    const leftGradient = context.createLinearGradient(0, 0, wallWidth, 0);
    leftGradient.addColorStop(0, `rgba(2, 8, 17, ${0.94 * pressure})`);
    leftGradient.addColorStop(0.7, `rgba(9, 25, 37, ${0.88 * pressure})`);
    leftGradient.addColorStop(1, `rgba(61, 93, 91, ${0.66 * pressure})`);
    const rightGradient = context.createLinearGradient(
      LOGICAL_WIDTH - wallWidth,
      0,
      LOGICAL_WIDTH,
      0
    );
    rightGradient.addColorStop(0, `rgba(61, 93, 91, ${0.66 * pressure})`);
    rightGradient.addColorStop(0.3, `rgba(9, 25, 37, ${0.88 * pressure})`);
    rightGradient.addColorStop(1, `rgba(2, 8, 17, ${0.94 * pressure})`);

    context.save();
    context.fillStyle = leftGradient;
    context.fillRect(0, 0, wallWidth, LOGICAL_HEIGHT);
    context.fillStyle = rightGradient;
    context.fillRect(LOGICAL_WIDTH - wallWidth, 0, wallWidth, LOGICAL_HEIGHT);

    context.lineWidth = 3;
    context.strokeStyle = edgeColor;
    context.beginPath();
    context.moveTo(wallWidth, 0);
    context.lineTo(wallWidth, LOGICAL_HEIGHT);
    context.moveTo(LOGICAL_WIDTH - wallWidth, 0);
    context.lineTo(LOGICAL_WIDTH - wallWidth, LOGICAL_HEIGHT);
    context.stroke();

    context.lineWidth = 1;
    context.strokeStyle = `rgba(217, 180, 118, ${0.12 + pressure * 0.2})`;
    for (let y = 44; y < LOGICAL_HEIGHT; y += 72) {
      context.beginPath();
      context.moveTo(14, y);
      context.lineTo(Math.max(14, wallWidth - 18), y);
      context.moveTo(
        Math.min(LOGICAL_WIDTH - 14, LOGICAL_WIDTH - wallWidth + 18),
        y
      );
      context.lineTo(LOGICAL_WIDTH - 14, y);
      context.stroke();

      context.fillStyle = `rgba(219, 184, 126, ${0.13 + pressure * 0.2})`;
      context.beginPath();
      context.arc(Math.max(12, wallWidth - 10), y + 9, 2.2, 0, Math.PI * 2);
      context.arc(Math.min(LOGICAL_WIDTH - 12, LOGICAL_WIDTH - wallWidth + 10), y + 9, 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawDepthGradientField() {
    if (depthHazard.state !== "crushing") return;

    const wave = DEPTH_WAVES[depthHazard.waveIndex];
    const center = getDepthGradientCenter();
    const pulse = 0.5 + 0.5 * Math.sin(sceneTime * 9);
    const isFrozen = capacitorFreezeRemaining > 0;
    context.save();
    context.translate(center.x, center.y);
    context.scale(
      wave.radiusX / DEPTH_GRADIENT_RADIUS_X,
      wave.radiusY / DEPTH_GRADIENT_RADIUS_Y
    );
    const field = context.createRadialGradient(0, 0, 18, 0, 0, DEPTH_GRADIENT_RADIUS_X);
    field.addColorStop(
      0,
      isFrozen
        ? `rgba(98, 231, 220, ${0.2 + pulse * 0.06})`
        : `rgba(255, 91, 67, ${0.13 + pulse * 0.06})`
    );
    field.addColorStop(
      0.62,
      isFrozen
        ? `rgba(75, 190, 199, ${0.12 + pulse * 0.04})`
        : `rgba(247, 126, 74, ${0.09 + pulse * 0.04})`
    );
    field.addColorStop(1, isFrozen ? "rgba(75, 190, 199, 0)" : "rgba(247, 126, 74, 0)");
    context.fillStyle = field;
    context.beginPath();
    context.arc(0, 0, DEPTH_GRADIENT_RADIUS_X, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = isFrozen
      ? `rgba(150, 255, 242, ${0.78 + pulse * 0.2})`
      : `rgba(255, 195, 126, ${0.62 + pulse * 0.22})`;
    context.lineWidth = 2.5;
    context.beginPath();
    if (wave.axis === "horizontal") {
      const leadingEdgeX =
        DEPTH_GRADIENT_RADIUS_X * 0.68 * wave.direction;
      context.moveTo(leadingEdgeX, -DEPTH_GRADIENT_RADIUS_Y * 0.7);
      context.lineTo(leadingEdgeX, DEPTH_GRADIENT_RADIUS_Y * 0.7);
      context.moveTo(leadingEdgeX - 9 * wave.direction, -11);
      context.lineTo(leadingEdgeX + 22 * wave.direction, 0);
      context.lineTo(leadingEdgeX - 9 * wave.direction, 11);
    } else {
      const leadingEdgeY =
        DEPTH_GRADIENT_RADIUS_Y * 0.68 * wave.direction;
      context.moveTo(-DEPTH_GRADIENT_RADIUS_X * 0.7, leadingEdgeY);
      context.lineTo(DEPTH_GRADIENT_RADIUS_X * 0.7, leadingEdgeY);
      context.moveTo(-11, leadingEdgeY - 9 * wave.direction);
      context.lineTo(0, leadingEdgeY + 22 * wave.direction);
      context.lineTo(11, leadingEdgeY - 9 * wave.direction);
    }
    context.stroke();
    context.restore();
  }

  function drawDepthHazard() {
    if (depthHazard.state === "telegraph") {
      drawSonarWarning();
    } else {
      drawClampWalls();
      drawDepthGradientField();
    }
    drawIrisShutters();
  }

  function drawIrisShutters() {
    const pressure = clamp(depthHazard.pressure, 0, 1);
    if (pressure < 0.02) return;

    const apertureRadius = 820 - pressure * 690;
    const rotation = sceneTime * 0.12 + depthHazard.waveIndex * 0.16;
    const irisColor = depthHazard.state === "crushing"
      ? "255, 158, 119"
      : "116, 229, 222";

    context.save();
    context.fillStyle = `rgba(2, 8, 17, ${pressure * 0.38})`;
    context.beginPath();
    context.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    context.arc(
      SWITCHYARD_CENTER_X,
      SWITCHYARD_CENTER_Y,
      apertureRadius,
      0,
      Math.PI * 2
    );
    context.fill("evenodd");

    context.globalCompositeOperation = "screen";
    context.strokeStyle = `rgba(${irisColor}, ${0.12 + pressure * 0.4})`;
    context.lineWidth = 2 + pressure * 2;
    for (let blade = 0; blade < 8; blade += 1) {
      const startAngle = rotation + blade * Math.PI / 4;
      context.beginPath();
      context.arc(
        SWITCHYARD_CENTER_X,
        SWITCHYARD_CENTER_Y,
        apertureRadius,
        startAngle,
        startAngle + Math.PI / 8
      );
      context.stroke();

      const innerRadius = Math.max(0, apertureRadius - 22);
      const outerRadius = apertureRadius + 14;
      context.beginPath();
      context.moveTo(
        SWITCHYARD_CENTER_X + Math.cos(startAngle) * innerRadius,
        SWITCHYARD_CENTER_Y + Math.sin(startAngle) * innerRadius
      );
      context.lineTo(
        SWITCHYARD_CENTER_X + Math.cos(startAngle) * outerRadius,
        SWITCHYARD_CENTER_Y + Math.sin(startAngle) * outerRadius
      );
      context.stroke();
    }
    context.restore();
  }

  function drawWaterDistortionOverlay() {
    const pressure = clamp(depthHazard.pressure, 0, 1);
    if (pressure < 0.02) return;

    const wave = DEPTH_WAVES[depthHazard.waveIndex];
    const center = getDepthGradientCenter();
    const alpha = 0.018 + pressure * 0.065;
    context.save();
    context.translate(center.x, center.y);
    context.beginPath();
    context.ellipse(
      0,
      0,
      wave.radiusX * 1.35,
      wave.radiusY * 1.35,
      0,
      0,
      Math.PI * 2
    );
    context.clip();
    context.globalCompositeOperation = "screen";
    context.lineWidth = 1;
    context.strokeStyle = `rgba(122, 224, 237, ${alpha})`;

    for (let band = -4; band <= 4; band += 1) {
      const offset = band * 28;
      const ripple = Math.sin(sceneTime * 2.2 + band * 0.8) * (4 + pressure * 8);
      context.beginPath();
      if (wave.axis === "horizontal") {
        context.moveTo(-wave.radiusX * 1.4, offset);
        context.bezierCurveTo(
          -wave.radiusX * 0.55,
          offset + ripple,
          wave.radiusX * 0.45,
          offset - ripple,
          wave.radiusX * 1.4,
          offset
        );
      } else {
        context.moveTo(offset, -wave.radiusY * 1.4);
        context.bezierCurveTo(
          offset + ripple,
          -wave.radiusY * 0.45,
          offset - ripple,
          wave.radiusY * 0.55,
          offset,
          wave.radiusY * 1.4
        );
      }
      context.stroke();
    }

    for (let ring = 0; ring < 3; ring += 1) {
      const phase = (sceneTime * 0.42 + ring / 3) % 1;
      context.strokeStyle = `rgba(158, 238, 241, ${(1 - phase) * alpha * 1.5})`;
      context.beginPath();
      context.ellipse(
        0,
        0,
        wave.radiusX * (0.55 + phase * 0.8),
        wave.radiusY * (0.55 + phase * 0.8),
        0,
        0,
        Math.PI * 2
      );
      context.stroke();
    }
    context.restore();
  }

  function drawJunctionProximityRings() {
    for (const gate of serpentinePassGates) {
      let nearestDistance = Infinity;
      for (const pod of ballastPods) {
        nearestDistance = Math.min(
          nearestDistance,
          Math.hypot(pod.x - gate.x, pod.y - gate.y)
        );
      }
      const proximity = clamp(
        1 - nearestDistance / JUNCTION_PROXIMITY_RADIUS,
        0,
        1
      );
      if (proximity === 0) continue;

      const color = proximity > 0.72 ? "255, 205, 126" : "105, 235, 220";
      context.save();
      context.globalCompositeOperation = "lighter";
      for (let ring = 0; ring < 3; ring += 1) {
        const phase = (sceneTime * 0.9 + ring / 3) % 1;
        const radius = 18 + phase * (18 + proximity * 30);
        const opacity = (1 - phase) * (0.08 + proximity * 0.34);
        context.strokeStyle = `rgba(${color}, ${opacity})`;
        context.lineWidth = 1 + proximity * 1.2;
        context.beginPath();
        context.arc(gate.x, gate.y, radius, 0, Math.PI * 2);
        context.stroke();
      }
      context.restore();
    }
  }

  function drawPressureNeedleGauges() {
    for (let i = 0; i < DEPTH_WAVES.length; i += 1) {
      const wave = DEPTH_WAVES[i];
      const { x, y } = PRESSURE_GAUGE_POSITIONS[i];
      const isActive = i === depthHazard.waveIndex;
      const pressure = isActive ? depthHazard.pressure : 0;
      const gaugeColor = isActive
        ? depthHazard.state === "crushing"
          ? "#ff9a79"
          : depthHazard.state === "receding"
            ? "#8cebc3"
            : "#8cebe6"
        : "#527481";
      const startAngle = Math.PI * 0.75;
      const endAngle = Math.PI * 2.25;
      const needleAngle = startAngle + (endAngle - startAngle) * pressure;
      const radius = 39;

      context.save();
      context.fillStyle = "rgba(3, 17, 29, 0.82)";
      context.strokeStyle = isActive
        ? `rgba(139, 221, 222, ${0.38 + pressure * 0.34})`
        : "rgba(92, 130, 143, 0.24)";
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(x, y, radius + 5, 0, Math.PI * 2);
      context.fill();
      context.stroke();

      context.strokeStyle = gaugeColor;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, radius - 5, startAngle, endAngle);
      context.stroke();

      for (let tick = 0; tick <= 6; tick += 1) {
        const angle = startAngle + ((endAngle - startAngle) * tick) / 6;
        const innerRadius = radius - (tick % 3 === 0 ? 11 : 8);
        context.lineWidth = tick % 3 === 0 ? 1.5 : 1;
        context.beginPath();
        context.moveTo(
          x + Math.cos(angle) * innerRadius,
          y + Math.sin(angle) * innerRadius
        );
        context.lineTo(
          x + Math.cos(angle) * (radius - 3),
          y + Math.sin(angle) * (radius - 3)
        );
        context.stroke();
      }

      context.strokeStyle = gaugeColor;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(
        x + Math.cos(needleAngle) * (radius - 16),
        y + Math.sin(needleAngle) * (radius - 16)
      );
      context.stroke();
      context.fillStyle = "#d8f6f1";
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = isActive ? "#d7f0f3" : "#7897a2";
      context.font = "700 9px Segoe UI, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(wave.sector, x, y - radius - 11);
      context.fillStyle = gaugeColor;
      context.font = "700 10px Segoe UI, sans-serif";
      context.fillText(`${Math.round(pressure * 100)}%`, x, y + radius + 10);
      context.restore();
    }
  }

  function drawAbyssalEddies() {
    for (let i = 0; i < abyssalEddies.length; i += 1) {
      const eddy = abyssalEddies[i];
      let isAtRisk = false;
      let isPulling = false;
      for (const pod of ballastPods) {
        const offsetX = (pod.x - eddy.x) / eddy.radiusX;
        const offsetY = (pod.y - eddy.y) / eddy.radiusY;
        if (Math.hypot(offsetX, offsetY) >= 1.2) continue;
        if (
          rheostatNodes[pod.nodeIndex].resistanceOhms >
          EDDY_RESISTANCE_THRESHOLD
        ) {
          isAtRisk = true;
          isPulling = isPulling || pod.eddyPullRemaining > 0;
        }
      }

      const color = isPulling
        ? "255, 166, 112"
        : isAtRisk
          ? "225, 190, 132"
          : "106, 208, 225";
      const pulse = 0.5 + 0.5 * Math.sin(sceneTime * 2 + eddy.phase);
      context.save();
      context.globalCompositeOperation = "screen";
      context.fillStyle = `rgba(29, 100, 125, ${0.025 + pulse * 0.025})`;
      context.beginPath();
      context.ellipse(
        eddy.x,
        eddy.y,
        eddy.radiusX,
        eddy.radiusY,
        0,
        0,
        Math.PI * 2
      );
      context.fill();

      for (let ring = 0; ring < 3; ring += 1) {
        const rotation = sceneTime * (isPulling ? -1.6 : 0.32) + eddy.phase + ring * 2;
        context.strokeStyle = `rgba(${color}, ${(isAtRisk ? 0.12 : 0.07) + pulse * 0.06})`;
        context.lineWidth = isPulling ? 1.8 : 1;
        context.beginPath();
        context.ellipse(
          eddy.x,
          eddy.y,
          eddy.radiusX * (0.36 + ring * 0.27),
          eddy.radiusY * (0.36 + ring * 0.27),
          0,
          rotation,
          rotation + Math.PI * 1.45
        );
        context.stroke();
      }

      context.fillStyle = `rgba(${color}, ${isAtRisk ? 0.72 : 0.42})`;
      context.font = "700 8px Segoe UI, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(`EDDY ${i + 1}`, eddy.x, eddy.y + eddy.radiusY + 10);
      context.restore();
    }
  }

  function drawThermalVents() {
    for (const vent of thermalVents) {
      const pulse = vent.active
        ? 0.5 + 0.5 * Math.sin(sceneTime * 2.4 + vent.phase)
        : 0.12;
      const plumeHeight = vent.active ? 154 + pulse * 26 : 78;
      const plumeTop = vent.baseY - plumeHeight;
      const plume = context.createLinearGradient(0, vent.baseY, 0, plumeTop);
      plume.addColorStop(
        0,
        `rgba(67, 223, 190, ${vent.active ? 0.19 + pulse * 0.08 : 0.035})`
      );
      plume.addColorStop(
        0.58,
        `rgba(54, 194, 180, ${vent.active ? 0.07 + pulse * 0.04 : 0.012})`
      );
      plume.addColorStop(1, "rgba(54, 194, 180, 0)");

      context.save();
      context.fillStyle = plume;
      context.beginPath();
      context.moveTo(vent.x - 25, vent.baseY);
      context.bezierCurveTo(
        vent.x - 8,
        vent.baseY - plumeHeight * 0.32,
        vent.x - 36 + pulse * 12,
        plumeTop + plumeHeight * 0.25,
        vent.x - 12 + pulse * 10,
        plumeTop
      );
      context.lineTo(vent.x + 14 + pulse * 8, plumeTop);
      context.bezierCurveTo(
        vent.x + 34 - pulse * 10,
        plumeTop + plumeHeight * 0.3,
        vent.x + 8,
        vent.baseY - plumeHeight * 0.3,
        vent.x + 25,
        vent.baseY
      );
      context.closePath();
      context.fill();

      context.globalCompositeOperation = "lighter";
      if (vent.active) {
        for (let mote = 0; mote < 5; mote += 1) {
          const progress = (sceneTime * 0.38 + mote / 5 + vent.phase) % 1;
          const drift = Math.sin(sceneTime * 3 + mote * 1.8 + vent.phase) * 13;
          const x = vent.x + drift;
          const y = vent.baseY - progress * plumeHeight;
          const alpha = (1 - progress) * (0.32 + pulse * 0.28);
          context.fillStyle = `rgba(159, 255, 221, ${alpha})`;
          context.beginPath();
          context.arc(x, y, 1.5 + (1 - progress) * 1.7, 0, Math.PI * 2);
          context.fill();
        }
      }

      context.globalCompositeOperation = "source-over";
      context.fillStyle = "rgba(12, 45, 50, 0.92)";
      context.strokeStyle = vent.active
        ? `rgba(111, 220, 184, ${0.48 + pulse * 0.3})`
        : "rgba(111, 150, 155, 0.22)";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(vent.x, vent.baseY, 24, 8, 0, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.restore();
    }
  }

  function drawConveyors() {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.setLineDash([]);

    context.beginPath();
    context.moveTo(serpentineRoute[0].x, serpentineRoute[0].y);
    for (let i = 1; i < serpentineRoute.length; i += 1) {
      context.lineTo(serpentineRoute[i].x, serpentineRoute[i].y);
    }
    context.closePath();
    context.strokeStyle = "rgba(2, 10, 18, 0.8)";
    context.lineWidth = 24;
    context.stroke();
    context.strokeStyle = "rgba(133, 103, 58, 0.43)";
    context.lineWidth = 11;
    context.stroke();
    context.setLineDash([3, 17]);
    context.strokeStyle = "rgba(220, 178, 103, 0.52)";
    context.lineWidth = 1.5;
    context.stroke();
    context.setLineDash([]);

    for (const gate of serpentinePassGates) {
      context.fillStyle = "rgba(5, 20, 29, 0.84)";
      context.strokeStyle =
        gate.id === "J2"
          ? "rgba(197, 151, 77, 0.8)"
          : "rgba(104, 221, 216, 0.46)";
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(gate.x - 42, gate.y - 22, 84, 44, 8);
      context.fill();
      context.stroke();
      context.strokeStyle = "rgba(104, 221, 216, 0.48)";
      context.lineWidth = 1;
      context.beginPath();
      context.arc(gate.x, gate.y, 13, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "rgba(213, 240, 235, 0.92)";
      context.font = "700 8px Segoe UI, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(gate.id, gate.x, gate.y);
    }
    context.restore();
  }

  function drawBackground() {
    const gradient = context.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    gradient.addColorStop(0, "#102b46");
    gradient.addColorStop(0.28, "#092039");
    gradient.addColorStop(0.68, "#041326");
    gradient.addColorStop(1, "#010610");
    context.fillStyle = gradient;
    context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const ambient = context.createRadialGradient(640, 65, 15, 640, 160, 680);
    ambient.addColorStop(0, "rgba(46, 151, 190, 0.2)");
    ambient.addColorStop(0.42, "rgba(14, 86, 128, 0.1)");
    ambient.addColorStop(1, "rgba(2, 10, 23, 0)");
    context.fillStyle = ambient;
    context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const floorGlow = context.createRadialGradient(640, 690, 20, 640, 690, 500);
    floorGlow.addColorStop(0, "rgba(13, 69, 92, 0.18)");
    floorGlow.addColorStop(1, "rgba(2, 10, 23, 0)");
    context.fillStyle = floorGlow;
    context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    context.save();
    context.globalAlpha = 0.07;
    for (let i = 0; i < 5; i += 1) {
      const x = 170 + i * 240;
      const sway = Math.sin(sceneTime * 0.12 + i) * 22;
      const ray = context.createLinearGradient(x + sway, 0, x + sway + 100, 610);
      ray.addColorStop(0, "rgba(128, 222, 235, 0.5)");
      ray.addColorStop(1, "rgba(75, 186, 212, 0)");
      context.fillStyle = ray;
      context.beginPath();
      context.moveTo(x - 10 + sway, 0);
      context.lineTo(x + 24 + sway, 0);
      context.lineTo(x + 190 + sway, 610);
      context.lineTo(x - 70 + sway, 610);
      context.closePath();
      context.fill();
    }
    context.restore();
  }

  function drawParticles() {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const particle of particles) {
      const pulse = 0.68 + Math.sin(particle.phase) * 0.32;
      const alpha = particle.opacity * pulse;
      const glowRadius = particle.radius * 5;

      context.fillStyle = `hsla(${particle.hue}, 95%, 66%, ${alpha * 0.18})`;
      context.beginPath();
      context.arc(particle.x, particle.y, glowRadius, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = `hsla(${particle.hue}, 100%, 83%, ${alpha})`;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius * pulse, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawBallastPods() {
    context.save();
    for (const pod of ballastPods) {
      const isHeavyOre = pod.podClass === "heavyOre";
      const isReversing = pod.eddyPullRemaining > 0;
      const speedRatio =
        rheostatNodes[pod.nodeIndex].ballastSpeed / MAX_BALLAST_SPEED;
      const bob = Math.sin(pod.phase) * 2;
      context.save();
      context.translate(pod.x, pod.y + bob + pod.buoyancyOffset);
      context.scale(pod.scale, pod.scale);
      context.rotate(pod.angle);

      context.globalCompositeOperation = "lighter";
      const wake = context.createLinearGradient(-125, 0, -28, 0);
      wake.addColorStop(0, "rgba(233, 190, 103, 0)");
      wake.addColorStop(
        1,
        isReversing
          ? `rgba(255, 149, 105, ${0.2 + speedRatio * 0.24})`
          : `rgba(233, 190, 103, ${0.08 + speedRatio * 0.22})`
      );
      context.fillStyle = wake;
      context.fillRect(-125, -3, 98, 6);

      const halo = context.createRadialGradient(0, 0, 5, 0, 0, 62);
      halo.addColorStop(0, `rgba(202, 151, 72, ${0.07 + speedRatio * 0.11})`);
      halo.addColorStop(1, "rgba(31, 119, 153, 0)");
      context.fillStyle = halo;
      context.beginPath();
      context.ellipse(0, 0, 62, 34, 0, 0, Math.PI * 2);
      context.fill();

      if (pod.thermalVentExposure > 0) {
        const ventGlow = context.createRadialGradient(0, 0, 3, 0, 0, 52);
        ventGlow.addColorStop(
          0,
          `rgba(72, 219, 183, ${pod.thermalVentExposure * 0.28})`
        );
        ventGlow.addColorStop(1, "rgba(72, 219, 183, 0)");
        context.fillStyle = ventGlow;
        context.beginPath();
        context.ellipse(0, 0, 52, 30, 0, 0, Math.PI * 2);
        context.fill();
      }

      context.globalCompositeOperation = "source-over";
      context.lineWidth = 1;
      context.fillStyle = "#071925";
      context.strokeStyle = isReversing
        ? "#ffad78"
        : isHeavyOre
          ? "#d3a75d"
          : "#82e6df";
      context.beginPath();
      context.moveTo(-43, -9);
      context.lineTo(-33, -17);
      context.lineTo(21, -17);
      context.quadraticCurveTo(44, -15, 49, 0);
      context.quadraticCurveTo(44, 15, 21, 17);
      context.lineTo(-33, 17);
      context.lineTo(-43, 9);
      context.closePath();
      const hull = context.createLinearGradient(0, -17, 0, 17);
      if (isHeavyOre) {
        hull.addColorStop(0, "#f1d28d");
        hull.addColorStop(0.24, "#a87535");
        hull.addColorStop(0.58, "#69441f");
        hull.addColorStop(1, "#30271e");
      } else {
        hull.addColorStop(0, "#b4f4e9");
        hull.addColorStop(0.24, "#5ca79b");
        hull.addColorStop(0.58, "#35675f");
        hull.addColorStop(1, "#1c3938");
      }
      context.fillStyle = hull;
      context.fill();
      context.stroke();

      if (isHeavyOre) {
        context.fillStyle = "#654522";
        context.strokeStyle = "#d3a75d";
        context.beginPath();
        context.arc(-24, -14, 5, 0, Math.PI * 2);
        context.arc(-12, -14, 4, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      }

      context.fillStyle = "rgba(31, 92, 111, 0.82)";
      context.strokeStyle = "#f3d48f";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(12, -3, 11, 9, -0.2, 0, Math.PI * 2);
      context.fill();
      context.stroke();

      const glass = context.createRadialGradient(8, -7, 1, 12, -3, 13);
      glass.addColorStop(0, "rgba(192, 250, 245, 0.92)");
      glass.addColorStop(0.3, "rgba(68, 173, 186, 0.82)");
      glass.addColorStop(1, "rgba(15, 47, 64, 0.92)");
      context.fillStyle = glass;
      context.beginPath();
      context.ellipse(12, -3, 8, 6, -0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(224, 255, 246, 0.88)";
      context.beginPath();
      context.ellipse(9, -6, 2.5, 1.4, -0.35, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = "rgba(255, 224, 159, 0.86)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(-14, -16);
      context.lineTo(-14, -25);
      context.lineTo(-7, -25);
      context.stroke();
      context.beginPath();
      context.arc(-6, -25, 2.5, 0, Math.PI * 2);
      context.fillStyle = "#b77e38";
      context.fill();
      context.stroke();

      context.fillStyle = "#89e7dc";
      context.beginPath();
      context.arc(40, 0, 2.6, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = "rgba(255, 221, 156, 0.84)";
      context.lineWidth = 1;
      for (const x of [-32, -20, 28]) {
        for (const y of [-11, 11]) {
          context.fillStyle = "#f4d18c";
          context.beginPath();
          context.arc(x, y, 1.6, 0, Math.PI * 2);
          context.fill();
          context.stroke();
        }
      }

      context.fillStyle = "#49321e";
      context.beginPath();
      context.moveTo(-33, -13);
      context.lineTo(-48, -22);
      context.lineTo(-42, -7);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(-33, 13);
      context.lineTo(-48, 22);
      context.lineTo(-42, 7);
      context.closePath();
      context.fill();

      context.strokeStyle = "#e2bd77";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(-25, 0, 6, 0, Math.PI * 2);
      context.stroke();
      for (let tooth = 0; tooth < 8; tooth += 1) {
        const angle = (tooth / 8) * Math.PI * 2 + pod.phase;
        context.beginPath();
        context.moveTo(-25 + Math.cos(angle) * 6, Math.sin(angle) * 6);
        context.lineTo(-25 + Math.cos(angle) * 9, Math.sin(angle) * 9);
        context.stroke();
      }
      context.fillStyle = "#e6c27a";
      context.beginPath();
      context.arc(-25, 0, 1.7, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.restore();
  }

  function drawIntersectionImpact() {
    if (intersectionImpact.life <= 0) return;

    const strength = intersectionImpact.life / INTERSECTION_FLASH_TIME;
    const radius = 8 + (1 - strength) * 30;
    context.save();
    context.globalAlpha = strength;
    context.strokeStyle = "#ffd98e";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(intersectionImpact.x, intersectionImpact.y, radius, 0, Math.PI * 2);
    context.stroke();

    for (let spark = 0; spark < 10; spark += 1) {
      const angle = (spark / 10) * Math.PI * 2 + sceneTime * 2;
      const innerRadius = radius * 0.45;
      const outerRadius = radius + 8 + (spark % 3) * 3;
      context.beginPath();
      context.moveTo(
        intersectionImpact.x + Math.cos(angle) * innerRadius,
        intersectionImpact.y + Math.sin(angle) * innerRadius
      );
      context.lineTo(
        intersectionImpact.x + Math.cos(angle) * outerRadius,
        intersectionImpact.y + Math.sin(angle) * outerRadius
      );
      context.stroke();
    }
    context.restore();
  }

  function drawCrushSparks() {
    if (crushSparks.length === 0) return;

    context.save();
    context.globalCompositeOperation = "lighter";
    for (const spark of crushSparks) {
      const opacity = spark.lifetime / spark.maxLifetime;
      context.strokeStyle = `hsla(${spark.hue}, 100%, 69%, ${opacity})`;
      context.lineWidth = Math.max(0.7, spark.radius * opacity);
      context.beginPath();
      context.moveTo(spark.x, spark.y);
      context.lineTo(
        spark.x - spark.velocityX * 0.035,
        spark.y - spark.velocityY * 0.035
      );
      context.stroke();
    }
    context.restore();
  }

  function render() {
    context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    context.clearRect(0, 0, viewport.width, viewport.height);
    context.fillStyle = "#020a17";
    context.fillRect(0, 0, viewport.width, viewport.height);

    context.translate(viewport.offsetX, viewport.offsetY);
    context.scale(viewport.scale, viewport.scale);
    if (screenShake.remaining > 0) {
      const shake = screenShake.intensity * screenShake.remaining / screenShake.duration;
      context.translate(
        Math.sin(sceneTime * 72) * shake,
        Math.cos(sceneTime * 61) * shake * 0.72
      );
    }
    drawBackground();
    drawAbyssalEddies();
    drawThermalVents();
    drawConveyors();
    drawJunctionProximityRings();
    drawDepthHazard();
    drawWaterDistortionOverlay();
    drawParticles();
    drawBallastPods();
    drawCrushSparks();
    drawIntersectionImpact();
    drawPressureNeedleGauges();
  }

  function frame(timestamp) {
    if (previousTime === 0) previousTime = timestamp;

    const elapsed = Math.min((timestamp - previousTime) / 1000, MAX_FRAME_TIME);
    previousTime = timestamp;
    accumulator += elapsed;

    while (accumulator >= FIXED_STEP) {
      update(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }

    render();
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      previousTime = 0;
      accumulator = 0;
    }
  });

  resize();
  window.requestAnimationFrame(frame);
})();