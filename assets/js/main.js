/* Himalayan Trails Co. — concept site by Ember Codes */
(function () {
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.documentElement.classList.remove('no-js');

  // Menu
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  if (btn) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
  });

  // Reveal, route drawing, counters
  var count = function (el) {
    var end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = null;
    if (reduce) { el.textContent = end.toLocaleString('en-IN') + suf; return; }
    var step = function (t) {
      if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e).toLocaleString('en-IN') + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var targets = d.querySelectorAll('.rv, .route, [data-count]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.dataset.count) count(e.target); else e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: .18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else targets.forEach(function (t) { t.classList.add('in'); });

  // Trip finder (home + treks page)
  var finder = d.querySelector('.finder');
  if (finder) {
    var cards = [].slice.call(d.querySelectorAll('.trek')), grid = d.querySelector('.treks');
    var state = { level: 'all', month: '', days: '', sort: '' };
    var out = finder.querySelector('.count'), empty = d.querySelector('.empty');
    var apply = function () {
      var n = 0;
      cards.forEach(function (c) {
        var ok = (state.level === 'all' || c.dataset.level === state.level) &&
          (!state.month || c.dataset.months.split(',').indexOf(state.month) > -1) &&
          (!state.days || (state.days === 'short' ? +c.dataset.days <= 4 : +c.dataset.days > 4));
        c.hidden = !ok; if (ok) n++;
      });
      if (state.sort) {
        cards.slice().sort(function (a, b) { return state.sort === 'price' ? a.dataset.price - b.dataset.price : b.dataset.alt - a.dataset.alt; })
          .forEach(function (c) { grid.appendChild(c); });
      }
      out.textContent = n + (n === 1 ? ' trek matches' : ' treks match');
      if (empty) empty.hidden = n > 0;
    };
    finder.querySelectorAll('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        finder.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
        state.level = c.dataset.level; apply();
      });
    });
    finder.querySelectorAll('select').forEach(function (s) {
      s.addEventListener('change', function () { state[s.name] = s.value; apply(); });
    });
    apply();
  }

  // Gear checklist, saved in this browser
  var gear = d.querySelector('.gear');
  if (gear) {
    var KEY = 'ht-gear-v1', boxes = [].slice.call(gear.querySelectorAll('input[type=checkbox]'));
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    var meter = d.querySelector('.meter i'), o = d.getElementById('packed');
    var upd = function () {
      var done = boxes.filter(function (b) { return b.checked; }).length;
      meter.style.width = (done / boxes.length * 100) + '%';
      o.textContent = done + ' / ' + boxes.length + ' packed';
      gear.querySelectorAll('fieldset').forEach(function (f) {
        var bs = f.querySelectorAll('input'), c = f.querySelectorAll('input:checked').length;
        f.querySelector('legend small').textContent = c + '/' + bs.length;
      });
      var s = {}; boxes.forEach(function (b) { if (b.checked) s[b.id] = 1; });
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    };
    boxes.forEach(function (b) { b.checked = !!saved[b.id]; b.addEventListener('change', upd); });
    d.getElementById('gear-reset').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); upd(); });
    d.getElementById('gear-print').addEventListener('click', function () { window.print(); });
    upd();
  }

  // Enquiry: batches per trek, live estimate, prefill from links
  var f = d.getElementById('enquiry');
  if (f) {
    var data = JSON.parse(d.getElementById('trek-data').textContent);
    var q = new URLSearchParams(location.search);
    var fmt = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
    var fillBatches = function (keep) {
      var t = data[f.elements.trek.value], sel = f.elements.batch;
      sel.innerHTML = t.batches.map(function (b) { return '<option value="' + b[0] + '">' + b[1] + ' · ' + b[2] + ' seats left</option>'; }).join('');
      if (keep) sel.value = keep;
    };
    var calc = function () {
      var t = data[f.elements.trek.value], n = Math.max(1, Math.min(12, +f.elements.people.value || 1));
      var base = t.price * n, off = n >= 6 ? base * 0.08 : 0, single = f.elements.single.checked ? 3500 : 0;
      var sub = base - off + single, gst = sub * 0.05;
      d.getElementById('q-trek').textContent = t.name + ' · ' + t.days + ' days';
      d.getElementById('q-base').textContent = fmt(t.price) + ' × ' + n;
      d.getElementById('q-off').textContent = off ? '− ' + fmt(off) : 'from 6 people';
      d.getElementById('q-single').textContent = single ? fmt(single) : '—';
      d.getElementById('q-gst').textContent = fmt(gst);
      d.getElementById('q-total').textContent = fmt(sub + gst);
    };
    if (q.get('trek') && data[q.get('trek')]) f.elements.trek.value = q.get('trek');
    fillBatches(q.get('batch'));
    f.elements.trek.addEventListener('change', function () { fillBatches(); calc(); });
    f.addEventListener('input', calc); calc();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var th = d.getElementById('thanks'); th.hidden = false;
      th.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  }

  var y = d.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
