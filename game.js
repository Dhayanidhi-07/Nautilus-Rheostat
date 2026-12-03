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
  const SPEED_RESPONSE_TIME = 0.75;

  const canvas = document.getElementById("scene-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const resistanceControl = document.getElementById("resistance-control");
  const currentControl = document.getElementById("current-control");
  const resistanceValue = document.getElementById("resistance-value");
  const currentValue = document.getElementById("current-value");
  const heatValue = document.getElementById("heat-value");
  const heatMeter = document.getElementById("heat-meter");
  const heatFill = document.getElementById("heat-fill");
  const ballastSpeedValue = document.getElementById("ballast-speed-value");

  if (!context) {
    throw new Error("Unable to initialize the 2D canvas context.");
  }

  const rheostatNode = {
    resistanceOhms: 55,
    coilHeat: 0,
    targetCurrent: 2.5,
    ballastSpeed: MAX_BALLAST_SPEED * RESISTANCE_MIN / 55
  };
  const particles = [];
  const ballastPods = [
    { x: 210, y: 500, scale: 1, phase: 0 },
    { x: 690, y: 575, scale: 0.78, phase: 2.1 }
  ];
  const viewport = { width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let accumulator = 0;
  let previousTime = 0;
  let sceneTime = 0;
  let displayedHeat = -1;
  let displayedBallastSpeed = -1;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function syncControls() {
    resistanceControl.value = String(rheostatNode.resistanceOhms);
    currentControl.value = rheostatNode.targetCurrent.toFixed(1);
    resistanceValue.value = `${rheostatNode.resistanceOhms} Ω`;
    currentValue.value = `${rheostatNode.targetCurrent.toFixed(1)} A`;
  }

  function syncHeat() {
    const heatPercent = Math.round(rheostatNode.coilHeat * 100);
    if (heatPercent === displayedHeat) return;

    displayedHeat = heatPercent;
    heatValue.value = `${heatPercent}%`;
    heatMeter.setAttribute("aria-valuenow", String(heatPercent));
    heatFill.style.transform = `scaleX(${rheostatNode.coilHeat})`;
  }

  function syncBallastSpeed() {
    const speedPercent = Math.round(rheostatNode.ballastSpeed / MAX_BALLAST_SPEED * 100);
    if (speedPercent === displayedBallastSpeed) return;

    displayedBallastSpeed = speedPercent;
    ballastSpeedValue.value = `${speedPercent}%`;
  }

  function setResistance(value) {
    rheostatNode.resistanceOhms = clamp(Math.round(value), RESISTANCE_MIN, RESISTANCE_MAX);
    syncControls();
  }

  function setTargetCurrent(value) {
    rheostatNode.targetCurrent = clamp(
      Math.round(value / CURRENT_STEP) * CURRENT_STEP,
      CURRENT_MIN,
      CURRENT_MAX
    );
    syncControls();
  }

  resistanceControl.addEventListener("input", () => {
    setResistance(Number(resistanceControl.value));
  });
  currentControl.addEventListener("input", () => {
    setTargetCurrent(Number(currentControl.value));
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

    switch (event.key.toLowerCase()) {
      case "q":
        setResistance(rheostatNode.resistanceOhms + 1);
        break;
      case "a":
        setResistance(rheostatNode.resistanceOhms - 1);
        break;
      case "e":
        setTargetCurrent(rheostatNode.targetCurrent + CURRENT_STEP);
        break;
      case "d":
        setTargetCurrent(rheostatNode.targetCurrent - CURRENT_STEP);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  syncControls();
  syncHeat();
  syncBallastSpeed();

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

  function update(dt) {
    sceneTime += dt;
    const targetSpeed =
      MAX_BALLAST_SPEED * RESISTANCE_MIN / rheostatNode.resistanceOhms;
    const speedResponse = 1 - Math.exp(-dt / SPEED_RESPONSE_TIME);
    rheostatNode.ballastSpeed +=
      (targetSpeed - rheostatNode.ballastSpeed) * speedResponse;
    syncBallastSpeed();

    const thermalLoad = clamp(
      (rheostatNode.targetCurrent ** 2 * rheostatNode.resistanceOhms) / 1800,
      0,
      1
    );
    rheostatNode.coilHeat += (thermalLoad - rheostatNode.coilHeat) * Math.min(dt * 0.45, 1);
    syncHeat();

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

    for (const pod of ballastPods) {
      pod.x += rheostatNode.ballastSpeed * dt;
      pod.phase += dt * 1.4;
      if (pod.x > LOGICAL_WIDTH + 70) pod.x = -90;
    }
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
    context.lineWidth = 1;
    context.setLineDash([3, 18]);
    context.strokeStyle = "rgba(77, 183, 197, 0.12)";
    for (const pod of ballastPods) {
      context.beginPath();
      context.moveTo(0, pod.y + 20 * pod.scale);
      context.lineTo(LOGICAL_WIDTH, pod.y + 20 * pod.scale);
      context.stroke();
    }
    context.setLineDash([]);

    for (const pod of ballastPods) {
      const speedRatio = rheostatNode.ballastSpeed / MAX_BALLAST_SPEED;
      const bob = Math.sin(pod.phase) * 2;
      context.save();
      context.translate(pod.x, pod.y + bob);
      context.scale(pod.scale, pod.scale);

      const wake = context.createLinearGradient(-125, 0, -28, 0);
      wake.addColorStop(0, "rgba(71, 223, 218, 0)");
      wake.addColorStop(1, `rgba(71, 223, 218, ${0.08 + speedRatio * 0.22})`);
      context.fillStyle = wake;
      context.fillRect(-125, -2, 98, 4);

      const halo = context.createRadialGradient(0, 0, 5, 0, 0, 62);
      halo.addColorStop(0, `rgba(59, 191, 203, ${0.08 + speedRatio * 0.12})`);
      halo.addColorStop(1, "rgba(31, 119, 153, 0)");
      context.fillStyle = halo;
      context.beginPath();
      context.ellipse(0, 0, 62, 34, 0, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "#071925";
      context.strokeStyle = "rgba(120, 213, 218, 0.75)";
      context.beginPath();
      context.moveTo(-39, -7);
      context.lineTo(-29, -15);
      context.lineTo(17, -15);
      context.quadraticCurveTo(37, -14, 43, 0);
      context.quadraticCurveTo(37, 14, 17, 15);
      context.lineTo(-29, 15);
      context.lineTo(-39, 7);
      context.closePath();
      const hull = context.createLinearGradient(0, -15, 0, 15);
      hull.addColorStop(0, "#244653");
      hull.addColorStop(0.48, "#102e3d");
      hull.addColorStop(1, "#071722");
      context.fillStyle = hull;
      context.fill();
      context.stroke();

      context.fillStyle = "rgba(78, 195, 205, 0.25)";
      context.beginPath();
      context.ellipse(8, -2, 10, 7, -0.15, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(135, 238, 232, 0.8)";
      context.stroke();

      context.fillStyle = "rgba(114, 223, 224, 0.8)";
      context.beginPath();
      context.arc(34, 0, 2.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#102f3c";
      context.beginPath();
      context.moveTo(-29, -13);
      context.lineTo(-42, -20);
      context.lineTo(-36, -7);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(-29, 13);
      context.lineTo(-42, 20);
      context.lineTo(-36, 7);
      context.closePath();
      context.fill();
      context.restore();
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
    drawBackground();
    drawParticles();
    drawBallastPods();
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