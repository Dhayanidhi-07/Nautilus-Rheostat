"use strict";

(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const FIXED_STEP = 1 / 60;
  const MAX_FRAME_TIME = 0.1;
  const PARTICLE_COUNT = 175;

  const canvas = document.getElementById("scene-canvas");
  const context = canvas.getContext("2d", { alpha: false });

  if (!context) {
    throw new Error("Unable to initialize the 2D canvas context.");
  }

  const particles = [];
  const viewport = { width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let accumulator = 0;
  let previousTime = 0;
  let sceneTime = 0;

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

  function render() {
    context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    context.clearRect(0, 0, viewport.width, viewport.height);
    context.fillStyle = "#020a17";
    context.fillRect(0, 0, viewport.width, viewport.height);

    context.translate(viewport.offsetX, viewport.offsetY);
    context.scale(viewport.scale, viewport.scale);
    drawBackground();
    drawParticles();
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