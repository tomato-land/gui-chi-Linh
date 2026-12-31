// ========================================
// ELEMENTS
// ========================================

const get = (id) => document.getElementById(id);

const scenes = document.querySelectorAll(".scene");

const fireworksCanvas = get("fireworks");
const ctx = fireworksCanvas.getContext("2d");

const confettiCanvas = get("confetti");
const confettiCtx = confettiCanvas.getContext("2d");

const overlay = get("overlay");
const flash = get("flash");

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

let width;
let height;

let currentScene = "intro";
let counting = false;
let autoFireworks = false;
let soundEnabled = true;

let particles = [];
let rockets = [];
let confettiPieces = [];

let lastFirework = 0;
let lastFrame = 0;

const random = (min, max) =>
  Math.random() * (max - min) + min;

const pick = (array) =>
  array[Math.floor(Math.random() * array.length)];

const colours = [
  "#FF537A",
  "#FF85A2",
  "#FF9B42",
  "#FFB000",
  "#F47938",
  "#FFCF4A",
  "#FFFFFF"
];

// ========================================
// CANVAS SETTINGS
// ========================================

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;

  const ratio = Math.min(
    window.devicePixelRatio || 1,
    2
  );

  [fireworksCanvas, confettiCanvas].forEach(
    (canvas) => {
      canvas.width = width * ratio;
      canvas.height = height * ratio;

      canvas.style.width = width + "px";
      canvas.style.height = height + "px";

      canvas.getContext("2d").setTransform(
        ratio, 0, 0, ratio, 0, 0
      );
    }
  );
}

resizeCanvas();

window.addEventListener("resize", resizeCanvas);

// ========================================
// SOUND EFFECTS
// ========================================

let audioContext;

const unaSound = new Audio("audio/una.mp3");

unaSound.preload = "auto";
unaSound.volume = 0.8;

function playUna() {
  if (!soundEnabled) return;

  unaSound.currentTime = 0;

  unaSound.play().catch((error) => {
    console.log("Cannot play UNA:", error);
  });
}

function initialiseAudio() {
  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext ||
        window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  } catch (error) {
    console.log("Audio is unavailable.");
  }
}

function playTone(
  frequency,
  duration = 0.25,
  volume = 0.1
) {
  if (!soundEnabled || !audioContext) return;

  const oscillator =
    audioContext.createOscillator();

  const gain =
    audioContext.createGain();

  const now = audioContext.currentTime;

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(volume, now);

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + duration
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + duration);
}

function playFireworkSound() {
  if (!soundEnabled || !audioContext) return;

  const duration = 0.6;
  const sampleRate = audioContext.sampleRate;

  const buffer = audioContext.createBuffer(
    1,
    sampleRate * duration,
    sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();

  source.buffer = buffer;

  filter.type = "lowpass";
  filter.frequency.value = 850;

  const now = audioContext.currentTime;

  gain.gain.setValueAtTime(0.22, now);

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + duration
  );

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);

  source.start();
}

get("sound-btn").addEventListener("click", () => {
  initialiseAudio();

  soundEnabled = !soundEnabled;

  if (!soundEnabled) {
  unaSound.pause();
  unaSound.currentTime = 0;
}

  get("sound-btn").setAttribute(
    "aria-pressed",
    soundEnabled
  );

  get("sound-icon").setAttribute(
    "d",
    soundEnabled
      ? "M15 8Q19 12 15 16M18 5Q25 12 18 19"
      : "M16 9L22 15M22 9L16 15"
  );

  if (soundEnabled) {
    playTone(800);
  }
});

// ========================================
// BACKGROUND SPARKLES
// ========================================

function createSparkles() {
  const container = get("sparkles");

  const symbols = ["✦", "✧", "⋆", "✦"];

  const amount = width < 600 ? 35 : 65;

  for (let i = 0; i < amount; i++) {
    const star = document.createElement("span");

    star.className = "sparkle";
    star.textContent = pick(symbols);

    star.style.left = random(2, 97) + "%";
    star.style.top = random(2, 98) + "%";

    star.style.fontSize = random(8, 23) + "px";

    star.style.animationDuration =
      random(2, 5) + "s";

    star.style.animationDelay =
      random(-5, 0) + "s";

    star.style.color = pick([
      "#FFFFFF",
      "#FFFFFF",
      "#FFB445",
      "#FFE691",
      "#FFA6B6"
    ]);

    container.appendChild(star);
  }
}

createSparkles();

// ========================================
// SCENE TRANSITIONS
// ========================================

function showScene(id) {
  scenes.forEach((scene) => {
    scene.classList.remove("active");
  });

  get(id).classList.add("active");

  currentScene = id;

  if (id === "letter") {
    document.querySelector(".paper").scrollTop = 0;
  }
}

function wait(ms) {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}

function flashScreen() {
  if (reducedMotion) return;

  flash.animate(
    [
      { opacity: 0 },
      { opacity: 0.72, offset: 0.25 },
      { opacity: 0 }
    ],
    {
      duration: 750,
      easing: "ease-out"
    }
  );
}

// ========================================
// COUNTDOWN
// ========================================

async function startCountdown() {
  if (counting) return;

  counting = true;

  initialiseAudio();

  showScene("countdown");
  overlay.classList.add("dark");

  const number = get("count-number");

  for (let i = 3; i >= 1; i--) {
    number.textContent = i;

    playTone(880 - i * 110, 0.4, 0.15);

    if (!reducedMotion) {
      number.animate(
        [
          {
            transform: "scale(0.3)",
            opacity: 0
          },
          {
            transform: "scale(1.2)",
            opacity: 1,
            offset: 0.35
          },
          {
            transform: "scale(1)",
            opacity: 1,
            offset: 0.7
          },
          {
            transform: "scale(0.85)",
            opacity: 0
          }
        ],
        {
          duration: 1000,
          easing: "ease-out"
        }
      );
    }

    await wait(1000);
  }

  overlay.classList.remove("dark");

  flashScreen();

  showScene("new-year");

  autoFireworks = true;

  grandFinale();

  counting = false;
}

get("start-btn").addEventListener(
  "click",
  startCountdown
);

get("start-image").addEventListener(
  "click",
  startCountdown
);

// ========================================
// FIREWORK PARTICLES
// ========================================

class Particle {
  constructor(x, y, vx, vy, colour) {
    this.x = x;
    this.y = y;

    this.vx = vx;
    this.vy = vy;

    this.colour = colour;

    this.life = 1;
    this.decay = random(0.009, 0.017);

    this.size = random(1.2, 2.8);

    this.trail = [];
  }

  update(dt) {
    this.trail.push({
      x: this.x,
      y: this.y
    });

    if (this.trail.length > 6) {
      this.trail.shift();
    }

    this.vx *= Math.pow(0.975, dt);
    this.vy *= Math.pow(0.975, dt);

    this.vy += 0.055 * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.life -= this.decay * dt;
  }

  draw() {
    if (this.life <= 0) return;

    ctx.save();

    ctx.globalAlpha = this.life;

    ctx.strokeStyle = this.colour;
    ctx.lineWidth = this.size;
    ctx.lineCap = "round";

    if (this.trail.length > 1) {
      ctx.beginPath();

      ctx.moveTo(
        this.trail[0].x,
        this.trail[0].y
      );

      for (const point of this.trail) {
        ctx.lineTo(point.x, point.y);
      }

      ctx.lineTo(this.x, this.y);
      ctx.stroke();
    }

    ctx.fillStyle = this.colour;

    ctx.beginPath();

    ctx.arc(
      this.x,
      this.y,
      this.size,
      0,
      Math.PI * 2
    );

    ctx.fill();

    if (Math.random() > 0.72) {
      ctx.fillStyle = "#FFFFFF";

      ctx.beginPath();

      ctx.arc(
        this.x,
        this.y,
        this.size * 0.65,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.restore();
  }
}

// ========================================
// FIREWORK SHAPES
// ========================================

function explode(x, y, shape = "circle") {
  const colour = pick(colours.slice(0, 6));

  const secondary = pick([
    "#FFFFFF",
    "#FFD35B",
    "#FF839D"
  ]);

  const count = reducedMotion
    ? 18
    : width < 600 ? 110 : 160;

  const scale = Math.min(width / 390, 1.4);

  for (let i = 0; i < count; i++) {
    const angle =
      (Math.PI * 2 * i) / count;

    let vx;
    let vy;

    if (shape === "heart") {
      const speed = 0.34 * scale;

      vx =
        16 * Math.pow(Math.sin(angle), 3)
        * speed;

      vy = -(
        13 * Math.cos(angle)
        - 5 * Math.cos(2 * angle)
        - 2 * Math.cos(3 * angle)
        - Math.cos(4 * angle)
      ) * speed;

    } else if (shape === "star") {
      const speed =
        (3.9 + 1.8 * Math.cos(5 * angle))
        * scale;

      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;

    } else {
      const speed =
        random(1.5, 5.8) * scale;

      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    }

    particles.push(
      new Particle(
        x,
        y,
        vx,
        vy,
        i % 4 === 0 ? secondary : colour
      )
    );
  }

  if (particles.length > 850) {
    particles.splice(
      0,
      particles.length - 850
    );
  }

  playFireworkSound();
}

// ========================================
// LAUNCHING FIREWORKS
// ========================================

class Rocket {
  constructor() {
    this.x = Math.random() < 0.5
      ? random(width * 0.07, width * 0.3)
      : random(width * 0.7, width * 0.93);

    this.y = height + 10;

    this.targetY = random(
      height * 0.1,
      height * 0.5
    );

    this.speed = random(9, 15);

    this.trail = [];
  }

  update(dt) {
    this.trail.push({
      x: this.x,
      y: this.y
    });

    if (this.trail.length > 14) {
      this.trail.shift();
    }

    this.y -= this.speed * dt;

    if (this.y <= this.targetY) {
      explode(
        this.x,
        this.y,
        pick([
          "circle",
          "circle",
          "heart",
          "star"
        ])
      );

      return false;
    }

    return true;
  }

  draw() {
    ctx.save();

    this.trail.forEach((point, index) => {
      ctx.globalAlpha =
        index / this.trail.length;

      ctx.fillStyle = "#FFB029";

      ctx.beginPath();

      ctx.arc(
        point.x,
        point.y,
        2,
        0,
        Math.PI * 2
      );

      ctx.fill();
    });

    ctx.globalAlpha = 1;
    ctx.fillStyle = "#FFFFFF";

    ctx.beginPath();

    ctx.arc(
      this.x,
      this.y,
      3,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
  }
}

function launchRocket() {
  if (!reducedMotion) {
    rockets.push(new Rocket());
  }
}

// ========================================
// CONFETTI
// ========================================

function createConfetti() {
  if (reducedMotion) return;

  const confettiColours = [
    "#FF86A2",
    "#FFB2C2",
    "#FFD24D",
    "#FFAA50",
    "#FFFFFF",
    "#FF8D6A"
  ];

  const amount = width < 600 ? 130 : 220;

  for (let i = 0; i < amount; i++) {
    confettiPieces.push({
      x: random(0, width),
      y: random(-height, -10),

      width: random(5, 10),
      height: random(8, 17),

      speed: random(2, 5),
      drift: random(-1, 1),

      rotation: random(0, Math.PI * 2),
      spin: random(-0.14, 0.14),

      colour: pick(confettiColours)
    });
  }
}

function drawConfetti(dt) {
  confettiCtx.clearRect(0, 0, width, height);

  confettiPieces = confettiPieces.filter(
    (piece) => {
      piece.y += piece.speed * dt;

      piece.x += (
        piece.drift +
        Math.sin(piece.rotation) * 0.65
      ) * dt;

      piece.rotation += piece.spin * dt;

      confettiCtx.save();

      confettiCtx.translate(piece.x, piece.y);
      confettiCtx.rotate(piece.rotation);

      confettiCtx.fillStyle = piece.colour;

      confettiCtx.fillRect(
        -piece.width / 2,
        -piece.height / 2,
        piece.width * Math.cos(piece.rotation),
        piece.height
      );

      confettiCtx.restore();

      return piece.y < height + 30;
    }
  );
}

// ========================================
// GRAND FINALE
// ========================================

let launchTimers = [];

function grandFinale() {
  createConfetti();

  explode(
    width * 0.2,
    height * 0.24,
    "heart"
  );

  explode(
    width * 0.8,
    height * 0.28,
    "circle"
  );

  if (reducedMotion) return;

  for (let i = 0; i < 9; i++) {
    const timer = setTimeout(() => {
      if (autoFireworks) {
        launchRocket();
      }
    }, i * 230);

    launchTimers.push(timer);
  }
}

// ========================================
// ANIMATION LOOP
// ========================================

function animate(timestamp) {
  const dt = lastFrame
    ? Math.min((timestamp - lastFrame) / 16.67, 2)
    : 1;

  lastFrame = timestamp;

  ctx.clearRect(0, 0, width, height);

  if (
    autoFireworks &&
    timestamp - lastFirework > 1300
  ) {
    launchRocket();
    lastFirework = timestamp;
  }

  rockets = rockets.filter((rocket) => {
    const alive = rocket.update(dt);

    if (alive) {
      rocket.draw();
    }

    return alive;
  });

  particles = particles.filter((particle) => {
    particle.update(dt);
    particle.draw();

    return particle.life > 0;
  });

  drawConfetti(dt);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// ========================================
// TAP ANYWHERE FOR FIREWORKS
// ========================================

document.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;

  if (
    currentScene === "letter" ||
    currentScene === "countdown" ||
    currentScene === "wishing"
  ) {
    return;
  }
  initialiseAudio();

  explode(
    event.clientX,
    event.clientY,
    pick(["circle", "heart", "star"])
  );
});

// ========================================
// NAVIGATION
// ========================================

get("continue-btn").addEventListener("click", () => {

  showScene("celebration");

  createConfetti();
});

get("surprise-btn").addEventListener("click", () => {

  autoFireworks = false;

  showScene("envelope");
});

function openLetter() {

  autoFireworks = false;

  particles = [];
  rockets = [];
  confettiPieces = [];

  showScene("letter");
}

get("open-btn").addEventListener(
  "click",
  openLetter
);

get("letter-image").addEventListener(
  "click",
  openLetter
);

// ========================================
// MAKE A WISH
// ========================================

let wishing = false;
let magicTimer;
let heartTimer;

get("wish-btn").addEventListener(
  "click",
  async () => {

    if (wishing) return;

    wishing = true;

    autoFireworks = false;

    particles = [];
    rockets = [];
    confettiPieces = [];

    showScene("wishing");

    overlay.classList.add("dark");

    // Floating golden sparkles

    magicTimer = setInterval(() => {

      if (currentScene !== "wishing") return;

      createMagicDust(
        random(0, width),
        random(height * 0.25, height),
        2
      );

    }, 130);

    // Wait for the wish

    await wait(3200);

    clearInterval(magicTimer);

    overlay.classList.remove("dark");

    flashScreen();

    showScene("ending");

    // Princess Usagi appears

    if (typeof playUna === "function") {
      playUna();
    }

    autoFireworks = true;

    grandFinale();

    await wait(650);

    if (currentScene === "ending") {

      wandMagic();

      heartTimer = setInterval(() => {

        if (currentScene !== "ending") {
          clearInterval(heartTimer);
          return;
        }

        explode(
          random(width * 0.15, width * 0.85),
          random(height * 0.12, height * 0.45),
          "heart"
        );

      }, 2500);
    }

    wishing = false;
  }
);

get("reread-btn").addEventListener(
  "click",
  openLetter
);

get("replay-btn").addEventListener("click", () => {
  launchTimers.forEach(clearTimeout);

  launchTimers = [];

  autoFireworks = false;
  counting = false;

  particles = [];
  rockets = [];
  confettiPieces = [];

  overlay.classList.remove("dark");

  showScene("intro");

});

// USAGI UNA SOUND

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");

  if (
    button &&
    button.id !== "sound-btn" &&
    button.id !== "wish-btn"
  ) {
    playUna();
  }
}, true);

// ========================================
// MAGICAL GOLDEN STARDUST
// ========================================

function createMagicDust(x, y, amount = 35) {

  if (reducedMotion) return;

  const symbols = [
    "✦",
    "✧",
    "⋆",
    "♡",
    "✦",
    "✦"
  ];

  const magicColours = [
    "#FFD354",
    "#FFB12D",
    "#FFFFFF",
    "#FF91AC",
    "#FFE98B",
    "#FFB8C8"
  ];

  for (let i = 0; i < amount; i++) {

    const dust = document.createElement("span");

    dust.className = "magic-particle";

    dust.textContent = pick(symbols);

    dust.style.left = x + "px";
    dust.style.top = y + "px";

    dust.style.color = pick(magicColours);

    dust.style.fontSize =
      random(10, 27) + "px";

    document.body.appendChild(dust);

    const angle = random(0, Math.PI * 2);

    const distance = random(40, 160);

    const moveX =
      Math.cos(angle) * distance;

    const moveY =
      Math.sin(angle) * distance - 65;

    const animation = dust.animate(
      [
        {
          transform:
            "translate(-50%, -50%) scale(0)",
          opacity: 0
        },

        {
          transform:
            `translate(
              ${moveX * 0.4}px,
              ${moveY * 0.4}px
            ) scale(1.3) rotate(80deg)`,

          opacity: 1,
          offset: 0.35
        },

        {
          transform:
            `translate(
              ${moveX}px,
              ${moveY}px
            ) scale(0) rotate(220deg)`,

          opacity: 0
        }
      ],

      {
        duration: random(900, 1900),
        easing: "ease-out"
      }
    );

    animation.onfinish = () => {
      dust.remove();
    };
  }
}

// ========================================
// PRINCESS WAND MAGIC
// ========================================

function wandMagic() {

  const wand =
    document.querySelector(".wand-glow");

  const rect = wand.getBoundingClientRect();

  const x = rect.left + rect.width / 2;

  const y = rect.top + rect.height / 2;

  // Stardust from the star

  createMagicDust(x, y, 45);

  // Heart fireworks

  explode(
    width * 0.18,
    height * 0.28,
    "heart"
  );

  explode(
    width * 0.82,
    height * 0.22,
    "heart"
  );

  // Wand sparkle

  if (!reducedMotion) {

    wand.animate(
      [
        {
          opacity: 0.6,
          filter: "brightness(1)"
        },
        {
          opacity: 1,
          filter: "brightness(2.5)"
        },
        {
          opacity: 0.6,
          filter: "brightness(1)"
        }
      ],

      {
        duration: 650,
        easing: "ease-out"
      }
    );
  }
}

// ========================================
// TAP PRINCESS USAGI
// ========================================

get("princess-btn").addEventListener(
  "click",
  () => {

    const princess =
      document.querySelector(".princess-image");

    if (!reducedMotion) {

      princess.animate(
        [
          {
            transform: "scale(1) rotate(0)"
          },
          {
            transform: "scale(0.92) rotate(-5deg)"
          },
          {
            transform: "scale(1.12) rotate(5deg)"
          },
          {
            transform: "scale(1) rotate(0)"
          }
        ],

        {
          duration: 550,
          easing: "ease-out"
        }
      );
    }

    wandMagic();
  }
);

// ========================================
// CONTINUOUS WAND SPARKLES
// ========================================

setInterval(() => {

  if (currentScene !== "ending") return;

  if (reducedMotion) return;

  const wand =
    document.querySelector(".wand-glow");

  const rect = wand.getBoundingClientRect();

  createMagicDust(
    rect.left + rect.width / 2,
    rect.top + rect.height / 2,
    3
  );

}, 450);