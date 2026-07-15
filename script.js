// =========================================================
// LOADER
// =========================================================
window.addEventListener('load', () => {
  const loader = document.getElementById('loader');
  setTimeout(() => {
    loader.classList.add('hidden');
  }, 1200);
});

// =========================================================
// CURSOR GLOW EFFECT
// =========================================================
const cursorGlow = document.getElementById('cursorGlow');
document.addEventListener('mousemove', (e) => {
  cursorGlow.style.left = `${e.clientX}px`;
  cursorGlow.style.top = `${e.clientY}px`;
});

// =========================================================
// RESUME BUTTON AVAILABILITY CHECK
// If resume.pdf isn't present, hide the button instead of
// leaving a broken download link.
// =========================================================
const resumeBtn = document.getElementById('resumeBtn');
if (resumeBtn) {
  fetch(resumeBtn.getAttribute('href'), { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) {
        resumeBtn.classList.add('btn-hidden');
      }
    })
    .catch(() => {
      resumeBtn.classList.add('btn-hidden');
    });
}

// =========================================================
// SCROLL PROGRESS BAR
// =========================================================
const scrollProgress = document.getElementById('scrollProgress');
function updateScrollProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgress.style.width = `${progress}%`;
}

// =========================================================
// NAVBAR SCROLL STATE + ACTIVE SECTION HIGHLIGHT
// =========================================================
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section[id]');
const backToTop = document.getElementById('backToTop');

function updateNavOnScroll() {
  if (window.scrollY > 60) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }

  // Back to top button visibility
  if (window.scrollY > 500) {
    backToTop.classList.add('show');
  } else {
    backToTop.classList.remove('show');
  }

  // Active section highlighting
  let current = '';
  sections.forEach((section) => {
    const sectionTop = section.offsetTop - 120;
    const sectionHeight = section.offsetHeight;
    if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach((link) => {
    link.classList.remove('active');
    if (link.dataset.section === current) {
      link.classList.add('active');
    }
  });
}

window.addEventListener('scroll', () => {
  updateScrollProgress();
  updateNavOnScroll();
});

// =========================================================
// MOBILE HAMBURGER MENU
// =========================================================
const hamburger = document.getElementById('hamburger');
const navLinksContainer = document.getElementById('navLinks');

hamburger.addEventListener('click', () => {
  const isOpen = hamburger.classList.toggle('active');
  navLinksContainer.classList.toggle('active');
  hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
});

hamburger.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    hamburger.click();
  }
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('active');
    navLinksContainer.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
  });
});

// =========================================================
// TYPING ANIMATION (HERO ROLE)
// =========================================================
const roles = [
  'Computer Science Engineering Student',
  'Aspiring Frontend Developer'
];
const typedTextEl = document.getElementById('typedText');
let roleIndex = 0;
let charIndex = 0;
let isDeleting = false;

function typeLoop() {
  const currentRole = roles[roleIndex];

  if (isDeleting) {
    charIndex--;
  } else {
    charIndex++;
  }

  typedTextEl.textContent = currentRole.substring(0, charIndex);

  let typeSpeed = isDeleting ? 40 : 80;

  if (!isDeleting && charIndex === currentRole.length) {
    typeSpeed = 1800;
    isDeleting = true;
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    roleIndex = (roleIndex + 1) % roles.length;
    typeSpeed = 400;
  }

  setTimeout(typeLoop, typeSpeed);
}

typeLoop();

// =========================================================
// FADE-IN ON SCROLL (Intersection Observer)
// =========================================================
const fadeEls = document.querySelectorAll('.fade-in');

const fadeObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        fadeObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

fadeEls.forEach((el) => fadeObserver.observe(el));

// =========================================================
// ANIMATED SKILL BARS (trigger when in view)
// =========================================================
const skillBars = document.querySelectorAll('.skill-bar-fill');

const skillObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const bar = entry.target;
        const width = bar.dataset.width;
        bar.style.width = `${width}%`;
        skillObserver.unobserve(bar);
      }
    });
  },
  { threshold: 0.4 }
);

skillBars.forEach((bar) => skillObserver.observe(bar));

// =========================================================
// ANIMATED COUNTERS (STATISTICS)
// =========================================================
const counters = document.querySelectorAll('.counter');

const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target, 10);
        let count = 0;
        const duration = 1500;
        const stepTime = Math.max(Math.floor(duration / target), 30);

        const timer = setInterval(() => {
          count++;
          el.textContent = count;
          if (count >= target) {
            clearInterval(timer);
            el.textContent = target;
          }
        }, stepTime);

        counterObserver.unobserve(el);
      }
    });
  },
  { threshold: 0.5 }
);

counters.forEach((counter) => counterObserver.observe(counter));

// =========================================================
// BACK TO TOP BUTTON
// =========================================================
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// =========================================================
// CONTACT FORM (frontend only)
// =========================================================
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  formStatus.textContent = "Thank you! This portfolio is currently a demo website. Feel free to contact me through Email or LinkedIn.";
  formStatus.classList.add('show');
  contactForm.reset();

  setTimeout(() => {
    formStatus.classList.remove('show');
    formStatus.textContent = '';
  }, 6000);
});

// =========================================================
// FLOATING BACKGROUND PARTICLES (canvas)
// =========================================================
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function createParticles() {
  const count = window.innerWidth < 768 ? 35 : 70;
  particles = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 1.8 + 0.5,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.5 + 0.2
    });
  }
}

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach((p) => {
    p.x += p.speedX;
    p.y += p.speedY;

    if (p.x < 0) p.x = canvas.width;
    if (p.x > canvas.width) p.x = 0;
    if (p.y < 0) p.y = canvas.height;
    if (p.y > canvas.height) p.y = 0;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(96, 165, 250, ${p.opacity})`;
    ctx.fill();
  });

  requestAnimationFrame(drawParticles);
}

resizeCanvas();
createParticles();
drawParticles();

window.addEventListener('resize', () => {
  resizeCanvas();
  createParticles();
});

// Initialize scroll-dependent UI on first load
updateScrollProgress();
updateNavOnScroll();
