(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.documentElement.classList.add("js");

  var nav = document.getElementById("nav");
  function onScroll() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY >= 24);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var canvas = document.getElementById("dots");
  var ctx = canvas && canvas.getContext("2d");
  var dotsOn = false, raf = 0, t0 = performance.now();
  var spots = [];
  function sizeDots() {
    if (!canvas || !ctx) return;
    var W = document.documentElement.clientWidth, H = 1500;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var mobile = W < 1024, step = mobile ? 16 : 20;
    spots = mobile
      ? [[W * .62, 640, 260, [251, 191, 36]], [W * .15, 760, 200, [52, 211, 153]], [W * .9, 520, 160, [251, 146, 60]]]
      : [[W * .76, 400, 420, [251, 191, 36]], [W * .60, 560, 260, [52, 211, 153]], [W * .93, 300, 240, [251, 146, 60]], [W * .70, 520, 200, [125, 233, 255]]];
    canvas._W = W; canvas._H = H; canvas._step = step; canvas._mobile = mobile;
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function drawDots(now) {
    if (!ctx) return;
    var W = canvas._W, H = canvas._H, step = canvas._step, mobile = canvas._mobile;
    ctx.clearRect(0, 0, W, H);
    var t = (now - t0) / 1000;
    var breath = reduce ? 1 : 1 + 0.12 * Math.sin((t / 6) * Math.PI * 2);
    var drift = reduce ? 0 : 0.5 + 0.5 * Math.sin((t / 12) * Math.PI * 2);
    for (var y = step / 2; y < H; y += step) {
      for (var x = step / 2; x < W; x += step) {
        var col = [125, 233, 255], w = 0;
        for (var s = 0; s < spots.length; s++) {
          var dx = x - spots[s][0], dy = y - spots[s][1];
          var d = Math.sqrt(dx * dx + dy * dy), r = spots[s][2];
          var k = Math.max(0, 1 - d / r); k = k * k * (3 - 2 * k);
          if (k > w) w = k;
          if (k > 0) {
            var sc = spots[s][3];
            var hue = [
              mix(sc[0], mix(sc[0], 125, drift * .35), .5),
              mix(sc[1], mix(sc[1], 233, drift * .35), .5),
              mix(sc[2], mix(sc[2], 255, drift * .35), .5)
            ];
            col = [mix(col[0], hue[0], k), mix(col[1], hue[1], k), mix(col[2], hue[2], k)];
          }
        }
        var fx = mobile ? 1 : Math.min(1, Math.max(0.18, (x / W - 0.30) / 0.30));
        var fy = Math.min(1, y / 160) * Math.max(0, 1 - Math.max(0, y - 900) / 520);
        var a = (0.10 + 0.42 * w * breath) * fx * fy;
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + Math.round(col[0]) + "," + Math.round(col[1]) + "," + Math.round(col[2]) + "," + a.toFixed(3) + ")";
        ctx.arc(x, y, 1.1 + 0.9 * w, 0, 6.2832);
        ctx.fill();
      }
    }
  }
  function loop(now) {
    if (!dotsOn) return;
    drawDots(now);
    if (!reduce) raf = requestAnimationFrame(loop);
  }
  function startDots() {
    if (!canvas) return;
    sizeDots();
    dotsOn = true;
    if (reduce) drawDots(performance.now());
    else { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  }
  function stopDots() { dotsOn = false; cancelAnimationFrame(raf); }
  if (canvas) {
    startDots();
    window.addEventListener("resize", function () { sizeDots(); if (dotsOn) drawDots(performance.now()); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopDots(); else startDots();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (ents) {
        ents.forEach(function (e) { if (e.isIntersecting) startDots(); else stopDots(); });
      }, { threshold: 0 }).observe(canvas);
    }
  }

  var stage = document.querySelector(".stage");
  var phone = document.querySelector(".hero .phone");
  var chips = document.querySelectorAll(".chip");
  if (stage && phone && fine && !reduce) {
    var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2;
      ty = ((e.clientY - r.top) / r.height - .5) * 2;
      if (!running) { running = true; requestAnimationFrame(tick); }
    });
    stage.addEventListener("pointerleave", function () { tx = 0; ty = 0; });
    function tick() {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      var mobile = window.innerWidth < 1024;
      var base = mobile ? "translateX(-50%) " : "";
      phone.style.transform = base + "rotateX(" + (-cy * 2) + "deg) rotateY(" + (cx * 2) + "deg)";
      chips.forEach(function (c) {
        c.style.transform = "translate(" + (-cx * 6) + "px," + (-cy * 6) + "px)";
      });
      if (Math.abs(tx - cx) > .001 || Math.abs(ty - cy) > .001) requestAnimationFrame(tick);
      else running = false;
    }
  }

  var modes = {
    relaxed: { cut: 70, name: "Relaxed", score: 38, band: "Medium", color: "#FBBF24" },
    balanced: { cut: 60, name: "Balanced", score: 38, band: "Medium", color: "#FBBF24" },
    cautious: { cut: 50, name: "Cautious", score: 64, band: "High", color: "#FB923C" }
  };
  var order = ["relaxed", "balanced", "cautious"];
  var current = "relaxed", shown = 38, auto = !reduce, cycleTimer = 0, countRaf = 0;
  var tabs = document.querySelectorAll("[data-mode]");
  var ring = document.getElementById("ring");
  var scoreEl = document.getElementById("score-n");
  var bandEl = document.getElementById("score-b");
  var spotEl = document.getElementById("spot-s");
  var cutEl = document.getElementById("cut-s");
  var senEl = document.getElementById("sen-s");
  var senRow = document.getElementById("sen-row");
  var senIcon = document.getElementById("sen-ic");
  var mk = document.getElementById("mk");
  var cutTick = document.getElementById("cut");
  var C = 2 * Math.PI * 96;

  function setRing(score, color) {
    if (!ring) return;
    ring.style.stroke = color;
    ring.style.strokeDasharray = (C * score / 100) + " " + C;
    ring.style.filter = "drop-shadow(0 0 10px " + color + "88)";
  }
  function paint(score, m, instant) {
    var on = score >= m.cut;
    if (scoreEl) { scoreEl.textContent = String(Math.round(score)); scoreEl.style.color = m.color; }
    if (bandEl) { bandEl.textContent = m.band; bandEl.style.color = m.color; }
    if (spotEl) { spotEl.textContent = Math.round(score) + " · " + m.band; spotEl.style.color = m.color; }
    if (cutEl) cutEl.textContent = m.cut + " · " + m.name;
    if (senEl) { senEl.textContent = on ? "On" : "Off"; senEl.style.color = on ? "#7DE9FF" : "#8FA0AA"; }
    if (senRow) senRow.classList.toggle("on", on);
    if (senIcon) senIcon.innerHTML = on
      ? '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'
      : '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m14.5 9.5-5 5"/><path d="m9.5 9.5 5 5"/>';
    if (mk) { mk.style.left = score + "%"; mk.style.color = m.color; mk.firstChild && (mk.childNodes[0].textContent = String(Math.round(score))); var bar = mk.querySelector("i"); if (bar) bar.style.background = m.color; }
    if (cutTick) cutTick.style.left = m.cut + "%";
    setRing(score, m.color);
    if (on && senRow && !instant && !reduce) {
      senRow.classList.remove("pulse");
      void senRow.offsetWidth;
      senRow.classList.add("pulse");
    }
  }
  function animateTo(key, instant) {
    var m = modes[key];
    current = key;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-mode") === key;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    cancelAnimationFrame(countRaf);
    if (instant || reduce) { shown = m.score; paint(shown, m, true); return; }
    var from = shown, to = m.score, start = performance.now();
    function step(now) {
      var p = Math.min(1, (now - start) / 600);
      var e = 1 - Math.pow(1 - p, 3);
      shown = from + (to - from) * e;
      paint(shown, m, false);
      if (p < 1) countRaf = requestAnimationFrame(step);
    }
    countRaf = requestAnimationFrame(step);
  }
  function stopAuto() { auto = false; clearTimeout(cycleTimer); }
  function schedule() {
    if (!auto) return;
    cycleTimer = setTimeout(function () {
      var i = (order.indexOf(current) + 1) % order.length;
      animateTo(order[i], false);
      schedule();
    }, 4500);
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { stopAuto(); animateTo(t.getAttribute("data-mode"), false); });
    t.addEventListener("keydown", function (e) {
      var i = order.indexOf(t.getAttribute("data-mode"));
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        stopAuto();
        var n = order[(i + (e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
        animateTo(n, false);
        var next = document.querySelector('[data-mode="' + n + '"]');
        if (next) next.focus();
      }
    });
  });
  paint(38, modes.relaxed, true);
  schedule();

  if ("IntersectionObserver" in window) {
    var groups = document.querySelectorAll("[data-reveal]");
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (!e.isIntersecting) return;
        var kids = e.target.querySelectorAll(".reveal");
        kids.forEach(function (el, i) {
          el.style.transitionDelay = reduce ? "0ms" : (60 + (i % 3) * 15) + "ms";
          el.classList.add("in");
        });
        if (e.target.classList.contains("rings") || e.target.querySelector(".rings")) {
          var rings = e.target.classList.contains("rings") ? e.target : e.target.querySelector(".rings");
          if (rings) rings.classList.add("in");
        }
        io.unobserve(e.target);
      });
    }, { threshold: .2 });
    groups.forEach(function (g) { io.observe(g); });
    var rings = document.querySelector(".rings");
    if (rings) io.observe(rings);
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  if (fine && !reduce) {
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }
})();
