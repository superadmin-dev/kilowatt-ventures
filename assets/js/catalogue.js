/* ==========================================================================
   KILOWATT VENTURES — catalogue rendering + filtering
   Reads window.KW_PRODUCTS (data/products.js — a script, not fetch(), so the
   site also works when opened straight off the filesystem).
   ========================================================================== */

(function () {
  var products = window.KW_PRODUCTS || [];
  var grid = document.getElementById('catGrid');
  if (!grid) return;

  var state = { cat: 'All', eco: false, q: '' };
  var PAGE = 24;
  var shown = PAGE;

  var params = new URLSearchParams(window.location.search);
  if (params.get('cat')) state.cat = params.get('cat');
  if (params.get('eco') === '1') state.eco = true;

  /* ---- filter pills ---- */
  var counts = {};
  products.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
  var cats = Object.keys(counts).sort();

  var pillRow = document.getElementById('catPills');
  var pills = [{ k: 'All', n: products.length }].concat(
    cats.map(function (c) { return { k: c, n: counts[c] }; })
  );

  pillRow.innerHTML = pills.map(function (p) {
    return '<button class="pill" role="button" aria-pressed="' + (state.cat === p.k) + '" data-cat="' + KW.esc(p.k) + '">' +
      KW.esc(p.k) + ' <span class="pill__n">' + p.n + '</span></button>';
  }).join('');

  pillRow.querySelectorAll('[data-cat]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.cat = b.getAttribute('data-cat');
      shown = PAGE;
      syncPills();
      render();
    });
  });

  var ecoPill = document.getElementById('ecoPill');
  ecoPill.addEventListener('click', function () {
    state.eco = !state.eco;
    shown = PAGE;
    syncPills();
    render();
  });

  var searchInput = document.getElementById('catSearch');
  var debounce;
  searchInput.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
      state.q = searchInput.value.trim().toLowerCase();
      shown = PAGE;
      render();
    }, 180);
  });

  function syncPills() {
    pillRow.querySelectorAll('[data-cat]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cat') === state.cat ? 'true' : 'false');
    });
    ecoPill.setAttribute('aria-pressed', state.eco ? 'true' : 'false');
  }

  function matches(p) {
    if (state.cat !== 'All' && p.category !== state.cat) return false;
    if (state.eco && !p.eco) return false;
    if (state.q) {
      var hay = (p.title + ' ' + p.category + ' ' + p.blurb + ' ' + (p.specs || []).join(' ')).toLowerCase();
      if (hay.indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function card(p) {
    return '<article class="card">' +
      '<button class="card__media" data-view="' + KW.esc(p.id) + '" aria-label="View ' + KW.esc(p.title) + '">' +
        '<img src="' + p.img + '" alt="' + KW.esc(p.title) + '" loading="lazy" width="600" height="600" data-fit="' + (p.fit || 'cover') + '">' +
        (p.eco ? '<span class="chip chip--eco">Eco</span>' : '') +
      '</button>' +
      '<div class="card__body">' +
        '<span class="card__cat">' + KW.esc(p.category) + '</span>' +
        '<h3 class="card__title">' +
          '<button class="card__link" data-view="' + KW.esc(p.id) + '">' + KW.esc(p.title) + '</button>' +
        '</h3>' +
        '<p class="card__blurb">' + KW.esc(p.blurb) + '</p>' +
        '<div class="card__foot">' +
          '<button class="add-btn" data-id="' + KW.esc(p.id) + '" data-in="false">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' +
            '<span data-add-label>Add to enquiry</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ---- product detail modal ---- */
  var modal = document.getElementById('productModal');
  var modalScrim = document.getElementById('modalScrim');
  var lastFocus = null;

  function openProduct(id) {
    var p = products.find(function (x) { return x.id === id; });
    if (!p) return;
    lastFocus = document.activeElement;

    document.getElementById('pmImg').src = p.img;
    document.getElementById('pmImg').alt = p.title;
    document.getElementById('pmImg').setAttribute('data-fit', p.fit || 'cover');
    document.getElementById('pmCat').textContent = p.category;
    document.getElementById('pmTitle').textContent = p.title;
    document.getElementById('pmBlurb').textContent = p.blurb;
    document.getElementById('pmEco').style.display = p.eco ? 'inline-flex' : 'none';

    var specs = document.getElementById('pmSpecs');
    specs.innerHTML = (p.specs && p.specs.length)
      ? p.specs.map(function (s) { return '<li>' + KW.esc(s) + '</li>'; }).join('')
      : '<li class="muted">Full specification on request.</li>';

    var add = document.getElementById('pmAdd');
    add.setAttribute('data-id', p.id);
    var inList = KW.cart.has(p.id);
    add.setAttribute('data-in', inList ? 'true' : 'false');
    add.querySelector('[data-add-label]').textContent = inList ? 'Added' : 'Add to enquiry';

    modal.setAttribute('data-open', 'true');
    modalScrim.setAttribute('data-open', 'true');
    document.body.style.overflow = 'hidden';
    document.getElementById('pmClose').focus();
  }

  function closeProduct() {
    modal.setAttribute('data-open', 'false');
    modalScrim.setAttribute('data-open', 'false');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  document.getElementById('pmClose').addEventListener('click', closeProduct);
  modalScrim.addEventListener('click', closeProduct);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.getAttribute('data-open') === 'true') closeProduct();
  });

  document.getElementById('pmAdd').addEventListener('click', function () {
    var id = this.getAttribute('data-id');
    var p = products.find(function (x) { return x.id === id; });
    if (KW.cart.has(id)) {
      KW.cart.remove(id);
      KW.toast('Removed from enquiry');
    } else {
      KW.cart.add({ id: p.id, title: p.title, category: p.category, img: p.img });
      KW.toast('Added — ' + KW.cart.read().length + ' in your enquiry');
    }
    var inList = KW.cart.has(id);
    this.setAttribute('data-in', inList ? 'true' : 'false');
    this.querySelector('[data-add-label]').textContent = inList ? 'Added' : 'Add to enquiry';
  });

  function render() {
    var list = products.filter(matches);
    var slice = list.slice(0, shown);

    document.getElementById('resultCount').textContent =
      list.length + (list.length === 1 ? ' product' : ' products');

    if (!list.length) {
      grid.innerHTML = '';
      grid.className = '';
      grid.innerHTML =
        '<div class="empty">' +
          '<p style="font-weight:600;margin-bottom:6px;">Nothing matches that</p>' +
          '<p style="margin:0 0 16px;font-size:.9rem;">Try a different category, or clear the filters.</p>' +
          '<button class="btn btn--ghost btn--sm" id="clearFilters">Clear filters</button>' +
        '</div>';
      document.getElementById('clearFilters').addEventListener('click', function () {
        state = { cat: 'All', eco: false, q: '' };
        searchInput.value = '';
        shown = PAGE;
        syncPills();
        render();
      });
      moreBtn.style.display = 'none';
      return;
    }

    grid.className = 'grid grid--4';
    grid.innerHTML = slice.map(card).join('');

    grid.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () { openProduct(b.getAttribute('data-view')); });
    });

    grid.querySelectorAll('.add-btn[data-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        var p = products.find(function (x) { return x.id === id; });
        if (KW.cart.has(id)) {
          KW.cart.remove(id);
          KW.toast('Removed from enquiry');
        } else {
          KW.cart.add({ id: p.id, title: p.title, category: p.category, img: p.img });
          KW.toast('Added — ' + KW.cart.read().length + ' in your enquiry');
        }
      });
    });

    moreBtn.style.display = list.length > shown ? 'inline-flex' : 'none';
    moreBtn.textContent = 'Show more (' + (list.length - shown) + ' left)';

    KW.cart.paint();
  }

  var moreBtn = document.getElementById('showMore');
  moreBtn.addEventListener('click', function () {
    shown += PAGE;
    render();
  });

  syncPills();
  render();
})();
