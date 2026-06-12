/* ═══════════════════════════════════════════════════════════════════
   MUHAMED ZIYAN — 3D CANVAS · SCROLL ENGINE · INTERACTIONS
   Three.js icosahedron · Scroll-driven animations · 3D tilt cards
   ═══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── SCROLL PROGRESS ──────────────────────────────────────────
  let scrollProgress = 0;

  function updateScrollProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
    
    // Update progress bar
    const progressBar = document.getElementById('scroll-progress-bar');
    if (progressBar) {
      progressBar.style.width = `${scrollProgress * 100}%`;
    }
  }

  // ─── NAVBAR SCROLL BEHAVIOR ───────────────────────────────────
  const navbar = document.getElementById('navbar');

  function updateNavbar() {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  // ─── REVEAL OBSERVER ─────────────────────────────────────────
  function initRevealObserver() {
    const groups = document.querySelectorAll('.reveal-group');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    groups.forEach((g) => observer.observe(g));
  }

  // ─── 3D TILT CARDS ───────────────────────────────────────────
  function initTiltCards() {
    const cards = document.querySelectorAll('.tilt-card');

    cards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -4;
        const rotateY = ((x - centerX) / centerX) * 4;

        card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateY(0)';
        card.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
        setTimeout(() => { card.style.transition = ''; }, 600);
      });

      card.addEventListener('mouseenter', () => {
        card.style.transition = 'none';
      });
    });
  }

  // ─── THREE.JS SCENE ──────────────────────────────────────────
  const canvas = document.getElementById('three-canvas');
  let renderer, scene, camera;
  let fragmentGroup, fragments = [];
  let bgWire, particles, particleMat;
  let rimLight1, rimLight2;
  let clock;

  function initThreeJS() {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x050505, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.012);

    camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    camera.position.set(0, 0, 12);
    camera.lookAt(0, 0, 0);

    // ── Lights ──
    rimLight1 = new THREE.DirectionalLight(0xffffff, 1.4);
    rimLight1.position.set(5, 6, -3);
    scene.add(rimLight1);

    rimLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
    rimLight2.position.set(-4, -3, 2);
    scene.add(rimLight2);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.25);
    backLight.position.set(0, 0, -8);
    scene.add(backLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.06);
    scene.add(ambientLight);

    // ── Icosahedron fragments ──
    createFragments();

    // ── Background wireframe ──
    const bgSphereGeo = new THREE.IcosahedronGeometry(9, 2);
    const bgWireGeo = new THREE.EdgesGeometry(bgSphereGeo);
    const bgWireMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.015,
    });
    bgWire = new THREE.LineSegments(bgWireGeo, bgWireMat);
    scene.add(bgWire);

    // ── Floating particles ──
    const particleCount = 250;
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3]     = (Math.random() - 0.5) * 35;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 35;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 35;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    particleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.018,
      transparent: true,
      opacity: 0.2,
      sizeAttenuation: true,
    });

    particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    clock = new THREE.Clock();
  }

  function createFragments() {
    const icoGeometry = new THREE.IcosahedronGeometry(3, 1);
    const posAttr = icoGeometry.getAttribute('position');
    const normalAttr = icoGeometry.getAttribute('normal');
    const faceCount = posAttr.count / 3;

    fragmentGroup = new THREE.Group();
    scene.add(fragmentGroup);

    const wireMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.92,
      roughness: 0.18,
      transparent: true,
      opacity: 0.22,
      wireframe: false,
      side: THREE.DoubleSide,
      envMapIntensity: 0.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.10,
    });

    for (let i = 0; i < faceCount; i++) {
      const triGeo = new THREE.BufferGeometry();
      const verts = new Float32Array(9);
      const norms = new Float32Array(9);

      let cx = 0, cy = 0, cz = 0;
      for (let v = 0; v < 3; v++) {
        const idx = i * 3 + v;
        verts[v * 3]     = posAttr.getX(idx);
        verts[v * 3 + 1] = posAttr.getY(idx);
        verts[v * 3 + 2] = posAttr.getZ(idx);
        norms[v * 3]     = normalAttr.getX(idx);
        norms[v * 3 + 1] = normalAttr.getY(idx);
        norms[v * 3 + 2] = normalAttr.getZ(idx);
        cx += verts[v * 3];
        cy += verts[v * 3 + 1];
        cz += verts[v * 3 + 2];
      }

      cx /= 3; cy /= 3; cz /= 3;

      for (let v = 0; v < 3; v++) {
        verts[v * 3]     -= cx;
        verts[v * 3 + 1] -= cy;
        verts[v * 3 + 2] -= cz;
      }

      triGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      triGeo.setAttribute('normal', new THREE.BufferAttribute(norms, 3));

      const mesh = new THREE.Mesh(triGeo, wireMaterial.clone());
      mesh.position.set(cx, cy, cz);

      const edgeGeo = new THREE.EdgesGeometry(triGeo);
      const edges = new THREE.LineSegments(edgeGeo, edgeMaterial.clone());
      mesh.add(edges);

      fragmentGroup.add(mesh);

      const dir = new THREE.Vector3(cx, cy, cz).normalize();
      const explosionDist = 2.5 + Math.random() * 4;
      const rotSpeed = (Math.random() - 0.5) * 2;
      const rotAxis = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
      ).normalize();
      const phaseOffset = Math.random() * Math.PI * 2;

      fragments.push({
        mesh,
        originPos: new THREE.Vector3(cx, cy, cz),
        direction: dir,
        explosionDist,
        rotSpeed,
        rotAxis,
        phaseOffset,
      });
    }
  }

  // ─── EASING ───────────────────────────────────────────────────
  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
    return t * t * (3 - 2 * t);
  }

  // ─── ANIMATION LOOP ──────────────────────────────────────────
  function animate() {
    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();
    const sp = scrollProgress;

    // ── Explosion factor mapped to scroll ──
    // Gradual disassembly as user scrolls through the page
    let explosionFactor = 0;

    if (sp < 0.08) {
      // Hero: assembled
      explosionFactor = 0;
    } else if (sp < 0.30) {
      // About/Skills: fragmenting
      explosionFactor = easeOutExpo(smoothstep(0.08, 0.28, sp));
    } else if (sp < 0.55) {
      // Projects: fully exploded
      explosionFactor = 1;
    } else if (sp < 0.75) {
      // Education: beginning to settle
      explosionFactor = 1 - smoothstep(0.55, 0.75, sp) * 0.2;
    } else {
      // Contact: reassembling
      explosionFactor = 0.8 * (1 - easeInOutCubic(smoothstep(0.75, 0.96, sp)));
    }

    // ── Update fragments ──
    fragments.forEach((frag) => {
      const { mesh, originPos, direction, explosionDist, rotSpeed, rotAxis, phaseOffset } = frag;

      const targetPos = originPos.clone().add(
        direction.clone().multiplyScalar(explosionDist * explosionFactor)
      );

      // Floating oscillation
      const floatAmp = explosionFactor * 0.2;
      targetPos.x += Math.sin(elapsed * 0.7 + phaseOffset) * floatAmp;
      targetPos.y += Math.cos(elapsed * 0.5 + phaseOffset * 1.3) * floatAmp;
      targetPos.z += Math.sin(elapsed * 0.4 + phaseOffset * 0.7) * floatAmp;

      mesh.position.lerp(targetPos, 0.06);

      if (explosionFactor > 0.01) {
        mesh.rotateOnAxis(rotAxis, rotSpeed * 0.002 * explosionFactor);
      }

      // Opacity
      const mat = mesh.material;
      const targetOpacity = 0.12 + explosionFactor * 0.18;
      mat.opacity += (targetOpacity - mat.opacity) * 0.04;

      if (mesh.children[0]) {
        const edgeMat = mesh.children[0].material;
        const edgeOpacity = 0.06 + explosionFactor * 0.16;
        edgeMat.opacity += (edgeOpacity - edgeMat.opacity) * 0.04;
      }
    });

    // ── Group rotation ──
    fragmentGroup.rotation.y += 0.0008;
    fragmentGroup.rotation.x = Math.sin(elapsed * 0.12) * 0.08;

    // ── Camera drift ──
    const camTargetX = Math.sin(sp * Math.PI * 1.5) * 0.6;
    const camTargetY = -sp * 1.5;
    camera.position.x += (camTargetX - camera.position.x) * 0.015;
    camera.position.y += (camTargetY * 0.25 - camera.position.y) * 0.015;
    camera.lookAt(0, 0, 0);

    // ── Background ──
    bgWire.rotation.y = elapsed * 0.015;
    bgWire.rotation.x = elapsed * 0.012;

    particles.rotation.y = elapsed * 0.008;
    particles.rotation.x = elapsed * 0.006;
    particleMat.opacity = 0.12 + explosionFactor * 0.12;

    // ── Lights ──
    rimLight1.intensity = 1.2 + explosionFactor * 0.6;
    rimLight2.intensity = 0.4 + explosionFactor * 0.3;

    renderer.render(scene, camera);
  }

  // ─── RESIZE ───────────────────────────────────────────────────
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  // ─── SMOOTH SCROLL LINKS ─────────────────────────────────────
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (href === '#') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          const offsetTop = target.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: offsetTop, behavior: 'smooth' });
        }
      });
    });
  }

  // ─── SCROLL HINT FADE ────────────────────────────────────────
  function updateScrollHint() {
    const hint = document.getElementById('scroll-hint');
    if (hint) {
      hint.style.opacity = scrollProgress > 0.04 ? '0' : '';
      hint.style.transition = 'opacity 0.6s ease';
    }
  }

  // ─── TIMELINE ANIMATION ──────────────────────────────────────
  function initTimelineObserver() {
    const timelineItems = document.querySelectorAll('.timeline-item');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -30px 0px' }
    );
    timelineItems.forEach((item) => observer.observe(item));
  }

  // ─── PARALLAX FOR ABOUT SECTION ──────────────────────────────
  let ticking = false;

  function updateParallax() {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      const aboutSection = document.getElementById('about');
      if (aboutSection) {
        const rect = aboutSection.getBoundingClientRect();
        const viewH = window.innerHeight;

        if (rect.top < viewH && rect.bottom > 0) {
          const progress = 1 - (rect.top / viewH);
          const leftEl = aboutSection.querySelector('.about-left');
          const rightEl = aboutSection.querySelector('.about-right');

          if (leftEl) {
            leftEl.style.transform = `translateY(${progress * -15}px)`;
          }
          if (rightEl) {
            rightEl.style.transform = `translateY(${progress * 10}px)`;
          }
        }
      }
      ticking = false;
    });
  }

  // ─── ACTIVE NAV LINK ─────────────────────────────────────────
  function initActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.style.color = '';
              if (link.getAttribute('href') === `#${id}`) {
                link.style.color = 'rgba(255,255,255,0.92)';
              }
            });
          }
        });
      },
      { threshold: 0.3, rootMargin: '-80px 0px -50% 0px' }
    );

    sections.forEach((s) => observer.observe(s));
  }

  // ─── INIT ─────────────────────────────────────────────────────
  function init() {
    initThreeJS();
    initRevealObserver();
    initTiltCards();
    initSmoothScroll();
    initTimelineObserver();
    initActiveNavLink();

    window.addEventListener(
      'scroll',
      () => {
        updateScrollProgress();
        updateNavbar();
        updateScrollHint();
        updateParallax();
      },
      { passive: true }
    );

    window.addEventListener('resize', onResize, { passive: true });

    updateScrollProgress();
    updateNavbar();
    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
