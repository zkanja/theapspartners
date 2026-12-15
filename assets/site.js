/* The APS Partners — site behaviour */
(function () {
  'use strict';

  var MAILTO = 'contact@theapspartners.com';
  /* Public proof links — filled in once the profile URLs are provided; the
     anchors stay hidden while empty so no dead link ever ships. */
  var CREDLY_URL = '';
  var LINKEDIN_URL = '';

  [['proof-credly', CREDLY_URL], ['proof-linkedin', LINKEDIN_URL]].forEach(function (p) {
    var el = document.getElementById(p[0]);
    if (el && p[1]) { el.href = p[1]; el.hidden = false; }
  });

  /* ── Scroll reveal ─────────────────────────────────── */
  var revealed = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    revealed.forEach(function (el) { io.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── Nav scrollspy ─────────────────────────────────── */
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var spyTargets = spyLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window && spyTargets.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        spyLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-30% 0px -55% 0px' });
    spyTargets.forEach(function (t) { spy.observe(t); });
  }

  /* ── Evidence count-up (respects reduced motion) ───── */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var nums = document.querySelectorAll('.ev-item .bignum, .hero-side .fact .n');
    var cu = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cu.unobserve(e.target);
        var node = e.target.firstChild;
        if (!node || node.nodeType !== 3) return;
        var target = parseInt(node.textContent, 10);
        if (isNaN(target) || target < 2) return;
        var t0 = null;
        function tick(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / 900, 1);
          node.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    nums.forEach(function (el) { cu.observe(el); });
  }

  /* ── Slide lightbox ────────────────────────────────── */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lb-img');
    var lbCount = document.getElementById('lb-count');
    var slides = Array.prototype.slice.call(document.querySelectorAll('.carousel-strip img'));
    var cur = 0;

    function showSlide(i) {
      cur = (i + slides.length) % slides.length;
      lbImg.src = slides[cur].src;
      lbImg.alt = slides[cur].alt;
      lbCount.textContent = (cur + 1) + ' / ' + slides.length;
    }
    function openLb(i) { showSlide(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
    function closeLb() { lb.classList.remove('open'); document.body.style.overflow = ''; }

    slides.forEach(function (img, i) {
      img.addEventListener('click', function () { openLb(i); });
    });
    document.getElementById('lb-prev').addEventListener('click', function () { showSlide(cur - 1); });
    document.getElementById('lb-next').addEventListener('click', function () { showSlide(cur + 1); });
    document.getElementById('lb-close').addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showSlide(cur - 1);
      if (e.key === 'ArrowRight') showSlide(cur + 1);
    });
  }

  /* ── Lead form with intent selector ────────────────── */
  var form = document.getElementById('lead-form');
  var status = document.getElementById('form-status');
  var submitBtn = document.getElementById('f-submit');
  var intent = 'case';

  function setStatus(el, msg, cls) {
    el.textContent = msg;
    el.className = el.id === 'b-status' ? 'form-status b-status' + (cls ? ' ' + cls : '')
                                        : 'form-status' + (cls ? ' ' + cls : '');
  }

  var intentRow = document.getElementById('intent-row');
  if (intentRow) {
    intentRow.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.intent');
      if (!btn) return;
      intentRow.querySelectorAll('.intent').forEach(function (b) { b.classList.remove('on'); });
      btn.classList.add('on');
      intent = btn.dataset.intent;
      document.getElementById('f-message-label').textContent = btn.dataset.label;
      document.getElementById('f-message').placeholder = btn.dataset.ph;
      submitBtn.textContent = intent === 'question' ? 'Send the question'
                            : intent === 'rdv' ? 'Request the call'
                            : 'Send the file';
    });
  }

  function intentSubject(data) {
    var tag = intent === 'question' ? '[Question]' : intent === 'rdv' ? '[Call request]' : '[Problem report]';
    return tag + ' ' + (data.company || data.name);
  }

  function mailtoFallback(data) {
    var body = 'Name: ' + data.name + '\nEmail: ' + data.email +
      '\nCompany: ' + (data.company || '-') + '\nIntent: ' + intent +
      '\n\nMessage:\n' + data.message;
    window.location.href = 'mailto:' + MAILTO +
      '?subject=' + encodeURIComponent(intentSubject(data)) +
      '&body=' + encodeURIComponent(body);
    setStatus(status, 'Direct intake unavailable here — your email client has been opened instead.', 'ok');
  }

  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        company: form.company.value.trim(),
        message: form.message.value.trim(),
        intent: intent,
        website: form.website.value.trim() /* honeypot */
      };
      if (!data.name || !data.email || !data.message) {
        setStatus(status, 'Name, email and the message are required.', 'err');
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) {
        setStatus(status, 'That email address does not parse.', 'err');
        return;
      }
      submitBtn.disabled = true;
      setStatus(status, 'Filing…');
      fetch('api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function () {
        form.reset();
        setStatus(status, 'Filed. You will hear back within one business day.', 'ok');
      }).catch(function () {
        mailtoFallback(data);
      }).finally(function () {
        submitBtn.disabled = false;
      });
    });
  }

  /* ── Booking — 30-min slot, Europe/Paris ───────────── */
  var bDate = document.getElementById('b-date');
  var bTime = document.getElementById('b-time');
  var bStatus = document.getElementById('b-status');
  if (!bDate) return;

  /* default: next business day, min today, max +45 days */
  var now = new Date();
  function fmtDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  var next = new Date(now.getTime() + 864e5);
  while (next.getDay() === 0 || next.getDay() === 6) next = new Date(next.getTime() + 864e5);
  bDate.min = fmtDate(now);
  bDate.max = fmtDate(new Date(now.getTime() + 45 * 864e5));
  bDate.value = fmtDate(next);

  /* Paris wall-clock → UTC Date (handles CET/CEST via Intl) */
  function parisToUTC(dateStr, timeStr) {
    var parts = dateStr.split('-').map(Number);
    var hm = timeStr.split(':').map(Number);
    var guess = Date.UTC(parts[0], parts[1] - 1, parts[2], hm[0], hm[1]);
    for (var i = 0; i < 3; i++) {
      var seen = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date(guess)).reduce(function (o, p) { o[p.type] = p.value; return o; }, {});
      var seenUTC = Date.UTC(+seen.year, +seen.month - 1, +seen.day, +(seen.hour === '24' ? 0 : seen.hour), +seen.minute);
      var want = Date.UTC(parts[0], parts[1] - 1, parts[2], hm[0], hm[1]);
      var diff = want - seenUTC;
      if (!diff) break;
      guess += diff;
    }
    return new Date(guess);
  }

  function stampUTC(d) {
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function slot() {
    if (!bDate.value) { setStatus(bStatus, 'Pick a date first.', 'err'); return null; }
    var day = new Date(bDate.value + 'T12:00:00').getDay();
    if (day === 0 || day === 6) { setStatus(bStatus, 'Please pick a business day — weekends are off the calendar.', 'err'); return null; }
    var start = parisToUTC(bDate.value, bTime.value);
    if (start.getTime() < Date.now()) { setStatus(bStatus, 'That slot is already in the past.', 'err'); return null; }
    return { start: start, end: new Date(start.getTime() + 30 * 60000) };
  }

  var TITLE = 'The APS Partners · Intro call';
  var DETAILS = '30-minute intro call with Zakariae Kanja (The APS Partners).\n' +
    'Bring the symptom — the workbook, the date that moved, the number nobody trusts.\n' +
    'Site: https://zkanja.github.io/theapspartners/';

  document.getElementById('b-google').addEventListener('click', function () {
    var s = slot(); if (!s) return;
    var url = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(TITLE) +
      '&dates=' + stampUTC(s.start) + '/' + stampUTC(s.end) +
      '&details=' + encodeURIComponent(DETAILS) +
      '&add=' + encodeURIComponent(MAILTO) +
      '&ctz=Europe/Paris';
    window.open(url, '_blank', 'noopener');
    setStatus(bStatus, 'Calendar opened — hit Save there and the invite lands in the founder\'s calendar.', 'ok');
  });

  document.getElementById('b-ics').addEventListener('click', function () {
    var s = slot(); if (!s) return;
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The APS Partners//Booking//EN',
      'BEGIN:VEVENT',
      'UID:' + stampUTC(s.start) + '@theapspartners',
      'DTSTAMP:' + stampUTC(new Date()),
      'DTSTART:' + stampUTC(s.start),
      'DTEND:' + stampUTC(s.end),
      'SUMMARY:' + TITLE,
      'DESCRIPTION:' + DETAILS.replace(/\n/g, '\\n'),
      'ATTENDEE;CN=The APS Partners:mailto:' + MAILTO,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'aps-partners-call.ics';
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus(bStatus, 'Invite downloaded — open it in Outlook/Calendar and send; the founder is invited automatically.', 'ok');
  });

  document.getElementById('b-mail').addEventListener('click', function () {
    var s = slot(); if (!s) return;
    var pretty = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long',
      year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(s.start);
    window.location.href = 'mailto:' + MAILTO +
      '?subject=' + encodeURIComponent('[Call] ' + pretty + ' (Paris time)') +
      '&body=' + encodeURIComponent('Hello,\n\nI would like to book the 30-minute intro call on ' + pretty +
        ' (Europe/Paris).\n\nContext:\n\n— sent from theapspartners');
    setStatus(bStatus, 'Email drafted with the slot pre-filled.', 'ok');
  });

  /* ── Cost calculator (§ Arithmetic) ────────────────── */
  var cPlanners = document.getElementById('c-planners');
  if (cPlanners) {
    var cHours = document.getElementById('c-hours');
    var cRate = document.getElementById('c-rate');
    var WEEKS = 46, DAY_HOURS = 8, WORK_DAYS = 220, REVIEW = 11000;
    var eur = function (n) { return '\u20ac' + Math.round(n).toLocaleString('en-GB'); };
    var calcSummary = '';
    var calc = function () {
      var p = +cPlanners.value, h = +cHours.value, r = +cRate.value;
      var days = p * h * WEEKS / DAY_HOURS;
      var total = days * r;
      var share = REVIEW / total * 100;
      document.getElementById('c-planners-o').textContent = p;
      document.getElementById('c-hours-o').textContent = h + ' h';
      document.getElementById('c-rate-o').textContent = eur(r);
      document.getElementById('c-total').textContent = eur(total);
      document.getElementById('c-days').textContent = Math.round(days).toLocaleString('en-GB') + ' planner-days a year';
      document.getElementById('c-fte').textContent = (days / WORK_DAYS).toFixed(1) + ' full-time planner' +
        (days / WORK_DAYS >= 1.95 ? 's' : '') + ' who never plan' + (days / WORK_DAYS >= 1.95 ? '' : 's');
      document.getElementById('c-even').textContent = share >= 100
        ? 'At this scale a Standard Design Review (' + eur(REVIEW) + ') costs more than the planner time at stake \u2014 the case has to rest on stock, service or escalations instead.'
        : 'A Standard Design Review (' + eur(REVIEW) + ') pays for itself if it gives back ' +
          (share < 1 ? 'under 1' : Math.ceil(share)) + '% of that time.';
      calcSummary = '[Our arithmetic] ' + p + (p === 1 ? ' planner ' : ' planners ') + '\u00d7 ' + h + ' h/week doubting the numbers, at ' +
        eur(r) + ' per planner-day \u2248 ' + eur(total) + ' a year.';
    };
    [cPlanners, cHours, cRate].forEach(function (el) { el.addEventListener('input', calc); });
    calc();

    document.getElementById('c-send').addEventListener('click', function () {
      var msg = document.getElementById('f-message');
      var body = msg.value.replace(/\n*\[Our arithmetic\][^\n]*$/, '');
      msg.value = (body ? body + '\n\n' : '') + calcSummary;
      document.getElementById('contact').scrollIntoView();
      msg.focus({ preventScroll: true });
      msg.setSelectionRange(0, 0);
    });
  }
})();
