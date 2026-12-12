const systemReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const storedMotion = window.localStorage.getItem("portfolio-motion");
let motionEnabled = storedMotion === "on" || (storedMotion !== "off" && !systemReducedMotion);

document.getElementById("year").textContent = String(new Date().getFullYear());

const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");
const motionToggle = document.querySelector(".motion-toggle");
const motionLabel = document.querySelector(".motion-label");

document.documentElement.classList.toggle("motion-on", motionEnabled);
motionToggle.setAttribute("aria-pressed", String(motionEnabled));
motionLabel.textContent = motionEnabled ? "Animatsiyalar yoqilgan" : "Animatsiyani yoqish";

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  navLinks.classList.toggle("open", !isOpen);
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton.setAttribute("aria-expanded", "false");
    navLinks.classList.remove("open");
  });
});

const reveals = document.querySelectorAll(".reveal");
const revealStyles = ["up", "left", "right", "zoom", "flip-left", "soft", "flip-right"];
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

reveals.forEach((element, index) => {
  element.dataset.reveal = revealStyles[index % revealStyles.length];
  element.style.transitionDelay = `${Math.min(index % 4, 3) * 65}ms`;
  revealObserver.observe(element);
});

const progressBar = document.querySelector(".scroll-progress span");
const driftElements = document.querySelectorAll(".hero-stars, .hero-sculpture, .contact-orb, .project-media");
driftElements.forEach((element) => element.classList.add("scroll-drift"));

let scrollFrame = 0;
const updateScrollEffects = () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.transform = `scaleX(${scrollable > 0 ? window.scrollY / scrollable : 0})`;

  if (motionEnabled) {
    const shifts = Array.from(driftElements, (element) => {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > window.innerHeight) return null;
      const offset = (bounds.top + bounds.height / 2 - window.innerHeight / 2) * -0.025;
      return Math.max(-18, Math.min(18, offset));
    });
    shifts.forEach((shift, index) => {
      if (shift !== null) driftElements[index].style.setProperty("--scroll-shift", `${shift}px`);
    });
  }
  scrollFrame = 0;
};

window.addEventListener("scroll", () => {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollEffects);
}, { passive: true });
window.addEventListener("resize", updateScrollEffects, { passive: true });
updateScrollEffects();

const globe = document.getElementById("hero-globe");
const globeContext = globe.getContext("2d");
const sculpture = document.querySelector(".hero-sculpture");
const palette = ["#f7f1ff", "#e4d7ff", "#bd91ff", "#9364f0", "#e0b657", "#72d3bd"];
const globePoints = [];
const globePointCount = 1500;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

for (let index = 0; index < globePointCount; index++) {
  const y = 1 - (index / (globePointCount - 1)) * 2;
  const ringRadius = Math.sqrt(1 - y * y);
  const angle = goldenAngle * index;
  globePoints.push({
    x: Math.cos(angle) * ringRadius,
    y,
    z: Math.sin(angle) * ringRadius,
    color: palette[(index * 17 + Math.floor(index / 19)) % palette.length],
    size: 1.3 + (index % 5) * 0.38
  });
}

let globeWidth = 0;
let globeHeight = 0;
let rotation = 0;
let targetRotationX = -0.1;
let targetRotationY = 0.15;
let pointerX = 0;
let pointerY = 0;

const resizeGlobe = () => {
  const bounds = globe.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  globeWidth = bounds.width;
  globeHeight = bounds.height;
  globe.width = Math.round(globeWidth * ratio);
  globe.height = Math.round(globeHeight * ratio);
  globeContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawGlobe();
};

const drawGlobe = () => {
  if (!globeWidth || !globeHeight) return;
  globeContext.clearRect(0, 0, globeWidth, globeHeight);
  const centerX = globeWidth * 0.5;
  const centerY = globeHeight * 0.5;
  const radius = Math.min(globeWidth, globeHeight) * 0.43;
  const cosY = Math.cos(rotation);
  const sinY = Math.sin(rotation);
  const cosX = Math.cos(targetRotationX);
  const sinX = Math.sin(targetRotationX);
  const projected = [];

  globePoints.forEach((point) => {
    const rotatedX = point.x * cosY - point.z * sinY;
    const rotatedZ = point.x * sinY + point.z * cosY;
    const rotatedY = point.y * cosX - rotatedZ * sinX;
    const depth = point.y * sinX + rotatedZ * cosX;
    const perspective = 3.2 / (3.2 - depth * 0.55);
    projected.push({
      x: centerX + rotatedX * radius * perspective,
      y: centerY + rotatedY * radius * perspective,
      depth,
      scale: perspective,
      color: point.color,
      size: point.size
    });
  });

  projected.sort((a, b) => a.depth - b.depth);
  projected.forEach((point) => {
    const visibility = Math.max(0.28, (point.depth + 1.15) / 2.15);
    const size = point.size * point.scale;
    const half = size * 0.7;
    globeContext.globalAlpha = visibility * 0.88;
    globeContext.strokeStyle = point.color;
    globeContext.lineWidth = Math.max(0.72, size * 0.32);
    globeContext.beginPath();
    globeContext.moveTo(point.x, point.y - size);
    globeContext.lineTo(point.x + half, point.y + half);
    globeContext.lineTo(point.x - half, point.y + half);
    globeContext.closePath();
    globeContext.stroke();
  });
  globeContext.globalAlpha = 1;
};

let globeFrame = 0;
const animateGlobe = () => {
  rotation += 0.0028 + targetRotationY * 0.02;
  targetRotationX += (pointerY * 0.3 - targetRotationX) * 0.025;
  drawGlobe();
  globeFrame = window.requestAnimationFrame(animateGlobe);
};

const pointerMedia = window.matchMedia("(pointer: fine)");
const cursor = document.querySelector(".cursor");
const cursorDot = document.querySelector(".cursor-dot");
let cursorX = 0;
let cursorY = 0;
let cursorFrame = 0;

const followCursor = () => {
  if (!motionEnabled) {
    cursorFrame = 0;
    return;
  }
  cursor.style.transform = `translate(${cursorX}px,${cursorY}px) translate(-50%,-50%)`;
  cursorFrame = window.requestAnimationFrame(followCursor);
};

const startCursor = () => {
  if (pointerMedia.matches && !cursorFrame) {
    cursorFrame = window.requestAnimationFrame(followCursor);
  }
};

if (pointerMedia.matches) {
  window.addEventListener("mousemove", (event) => {
    pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
    cursorX = event.clientX;
    cursorY = event.clientY;
    if (!motionEnabled) return;
    targetRotationY = pointerX * 0.18;
    sculpture.style.transform = `rotateY(${pointerX * 5}deg) rotateX(${-pointerY * 4}deg)`;
    cursorDot.style.transform = `translate(${cursorX}px,${cursorY}px) translate(-50%,-50%)`;
  });
  window.addEventListener("mouseleave", () => {
    pointerX = 0;
    pointerY = 0;
    targetRotationY = 0;
    sculpture.style.transform = "";
  });

  document.querySelectorAll("a, button").forEach((element) => {
    element.addEventListener("mouseenter", () => cursor.classList.add("is-hovering"));
    element.addEventListener("mouseleave", () => cursor.classList.remove("is-hovering"));
  });
}

document.querySelectorAll(".project-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    if (!motionEnabled || event.pointerType !== "mouse") return;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    card.style.transform = `perspective(1100px) rotateY(${x * 4}deg) rotateX(${y * -4}deg)`;
  });
  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });
});

window.addEventListener("resize", resizeGlobe, { passive: true });
resizeGlobe();

const setMotionEnabled = (enabled, persist = true) => {
  motionEnabled = enabled;
  document.documentElement.classList.toggle("motion-on", enabled);
  document.documentElement.classList.toggle("motion-off", !enabled);
  motionToggle.setAttribute("aria-pressed", String(enabled));
  motionLabel.textContent = enabled ? "Animatsiyalar yoqilgan" : "Animatsiyani yoqish";

  if (persist) {
    window.localStorage.setItem("portfolio-motion", enabled ? "on" : "off");
  }

  if (enabled) {
    if (!globeFrame) animateGlobe();
    startCursor();
  } else {
    window.cancelAnimationFrame(globeFrame);
    window.cancelAnimationFrame(cursorFrame);
    globeFrame = 0;
    cursorFrame = 0;
    targetRotationX = -0.1;
    targetRotationY = 0;
    sculpture.style.transform = "";
    cursor.classList.remove("is-hovering");
    drawGlobe();
  }
  updateScrollEffects();
};

document.documentElement.classList.toggle("motion-off", !motionEnabled);
motionToggle.addEventListener("click", () => {
  setMotionEnabled(!motionEnabled);
});
if (motionEnabled) {
  animateGlobe();
  startCursor();
} else {
  drawGlobe();
}
