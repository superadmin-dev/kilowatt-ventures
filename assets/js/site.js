/* ==========================================================================
   KILOWATT VENTURES — shared site behaviour
   Nav, enquiry list (localStorage), drawer, WhatsApp + email submit, reveals.
   Change contact details in KW.config below — nothing else needs editing.
   ========================================================================== */

window.KW = window.KW || {};

KW.config = {
  waNumber: '919967586007',            // Shlok — WhatsApp enquiries (country code, no +)
  waNumberAlt: '918356956044',         // Kirit
  email: 'shloksahgal@gmail.com',
  emailAlt: 'sahgalkirit@gmail.com',
  moq: 50,
  leadTime: '7–10 working days',
  instagram: 'https://instagram.com/giftwithkilowatt',
  storeKey: 'kw_enquiry_v1'
};

/* ---------- enquiry list (localStorage) ---------- */
KW.cart = {
  read() {
    try { return JSON.parse(localStorage.getItem(KW.config.storeKey)) || []; }
    catch (e) { return []; }
  },
  write(items) {
    try { localStorage.setItem(KW.config.storeKey, JSON.stringify(items)); } catch (e) {}
    KW.cart.paint();
  },
  has(id) { return KW.cart.read().some(function (i) { return i.id === id; }); },
  add(item) {
    var items = KW.cart.read();
    if (items.some(function (i) { return i.id === item.id; })) return false;
    items.push(item);
    KW.cart.write(items);
    return true;
  },
  remove(id) {
    KW.cart.write(KW.cart.read().filter(function (i) { return i.id !== id; }));
  },
  clear() { KW.cart.write([]); },

  /* keep every count badge + drawer body in sync */
  paint() {
    var items = KW.cart.read();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = items.length;
      el.setAttribute('data-empty', items.length === 0 ? 'true' : 'false');
    });
    document.querySelectorAll('.add-btn[data-id]').forEach(function (btn) {
      var inList = items.some(function (i) { return i.id === btn.getAttribute('data-id'); });
      btn.setAttribute('data-in', inList ? 'true' : 'false');
      btn.querySelector('[data-add-label]').textContent = inList ? 'Added' : 'Add to enquiry';
    });
    KW.drawer.render();
  }
};

/* ---------- drawer ---------- */
KW.drawer = {
  el: null, scrim: null, lastFocus: null,

  init() {
    KW.drawer.el = document.getElementById('enquiryDrawer');
    KW.drawer.scrim = document.getElementById('scrim');
    if (!KW.drawer.el) return;

    document.querySelectorAll('[data-open-drawer]').forEach(function (b) {
      b.addEventListener('click', KW.drawer.open);
    });
    document.querySelectorAll('[data-close-drawer]').forEach(function (b) {
      b.addEventListener('click', KW.drawer.close);
    });
    if (KW.drawer.scrim) KW.drawer.scrim.addEventListener('click', KW.drawer.close);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && KW.drawer.el.getAttribute('data-open') === 'true') KW.drawer.close();
    });

    var form = document.getElementById('enquiryForm');
    if (form) form.addEventListener('submit', KW.drawer.submit);
  },

  open() {
    KW.drawer.lastFocus = document.activeElement;
    KW.drawer.el.setAttribute('data-open', 'true');
    KW.drawer.scrim.setAttribute('data-open', 'true');
    document.body.style.overflow = 'hidden';
    var first = KW.drawer.el.querySelector('button, input, select, textarea');
    if (first) first.focus();
  },

  close() {
    KW.drawer.el.setAttribute('data-open', 'false');
    KW.drawer.scrim.setAttribute('data-open', 'false');
    document.body.style.overflow = '';
    if (KW.drawer.lastFocus) KW.drawer.lastFocus.focus();
  },

  render() {
    var body = document.getElementById('drawerItems');
    if (!body) return;
    var items = KW.cart.read();
    var submit = document.getElementById('enquirySubmit');

    if (!items.length) {
      body.innerHTML =
        '<div class="empty">' +
          '<p style="margin:0 0 6px;font-weight:600;">Your enquiry list is empty</p>' +
          '<p style="margin:0;font-size:.88rem;">Browse the catalogue and add the items you want quoted. ' +
          'You can send them all to us in one go.</p>' +
        '</div>';
      if (submit) submit.disabled = true;
      return;
    }
    if (submit) submit.disabled = false;

    body.innerHTML = items.map(function (i) {
      return '<div class="line-item">' +
        (i.img ? '<img class="line-item__img" src="' + i.img + '" alt="" loading="lazy">' : '<div class="line-item__img"></div>') +
        '<div>' +
          '<div class="line-item__c">' + KW.esc(i.category || '') + '</div>' +
          '<div class="line-item__t">' + KW.esc(i.title) + '</div>' +
        '</div>' +
        '<button class="line-item__rm" data-rm="' + KW.esc(i.id) + '" aria-label="Remove ' + KW.esc(i.title) + ' from enquiry">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
      '</div>';
    }).join('');

    body.querySelectorAll('[data-rm]').forEach(function (b) {
      b.addEventListener('click', function () {
        KW.cart.remove(b.getAttribute('data-rm'));
        KW.toast('Removed from enquiry');
      });
    });
  },

  /* Build one message, send to WhatsApp, and open an email copy. */
  submit(e) {
    e.preventDefault();
    var form = e.currentTarget;
    var get = function (n) { var f = form.elements[n]; return f ? f.value.trim() : ''; };

    var required = ['name', 'company', 'phone', 'qty'];
    var ok = true;
    required.forEach(function (n) {
      var field = form.elements[n].closest('.field');
      var valid = !!form.elements[n].value.trim();
      field.setAttribute('data-invalid', valid ? 'false' : 'true');
      if (!valid && ok) { form.elements[n].focus(); ok = false; }
    });
    if (!ok) return;

    var items = KW.cart.read();
    var lines = [];
    lines.push('*New enquiry — kilowattventures.com*');
    lines.push('');
    lines.push('*Name:* ' + get('name'));
    lines.push('*Company:* ' + get('company'));
    lines.push('*Phone:* ' + get('phone'));
    if (get('email')) lines.push('*Email:* ' + get('email'));
    lines.push('*Quantity:* ' + get('qty'));
    if (get('budget')) lines.push('*Budget per piece:* ' + get('budget'));
    if (get('deadline')) lines.push('*Needed by:* ' + get('deadline'));
    if (get('branding')) lines.push('*Branding:* ' + get('branding'));
    if (get('city')) lines.push('*Deliver to:* ' + get('city'));
    lines.push('');

    if (items.length) {
      lines.push('*Items (' + items.length + '):*');
      items.forEach(function (i, n) { lines.push((n + 1) + '. ' + i.title + ' — ' + (i.category || '')); });
    } else {
      lines.push('*Items:* (none selected — general enquiry)');
    }
    if (get('notes')) { lines.push(''); lines.push('*Notes:* ' + get('notes')); }

    var msg = lines.join('\n');

    /* email copy — paper trail */
    var subject = 'Website enquiry — ' + get('company') + ' (' + items.length + ' items)';
    var mail = 'mailto:' + KW.config.email +
      '?cc=' + encodeURIComponent(KW.config.emailAlt) +
      '&subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(msg.replace(/\*/g, ''));

    /* WhatsApp — primary, opens in a new tab */
    var wa = 'https://wa.me/' + KW.config.waNumber + '?text=' + encodeURIComponent(msg);
    window.open(wa, '_blank', 'noopener');

    /* give the WhatsApp tab a beat, then trigger the email draft */
    setTimeout(function () { window.location.href = mail; }, 700);

    KW.toast('Enquiry sent — opening WhatsApp');
  }
};

/* ---------- helpers ---------- */
KW.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};

KW.toast = function (msg) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.setAttribute('data-show', 'true');
  clearTimeout(KW._toastT);
  KW._toastT = setTimeout(function () { t.setAttribute('data-show', 'false'); }, 2600);
};

/* ---------- nav ---------- */
KW.nav = function () {
  var burger = document.getElementById('burger');
  var links = document.getElementById('navLinks');
  if (!burger || !links) return;
  burger.addEventListener('click', function () {
    var open = links.getAttribute('data-open') === 'true';
    links.setAttribute('data-open', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'false' : 'true');
  });
};

/* ---------- scroll reveal ---------- */
KW.reveal = function () {
  var els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.setAttribute('data-in', 'true'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en, i) {
      if (en.isIntersecting) {
        setTimeout(function () { en.target.setAttribute('data-in', 'true'); }, i * 45);
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(function (el) { io.observe(el); });
};

document.addEventListener('DOMContentLoaded', function () {
  KW.nav();
  KW.drawer.init();
  KW.cart.paint();
  KW.reveal();
});
