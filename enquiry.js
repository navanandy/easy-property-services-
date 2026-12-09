var FORM_URL = 'https://formspree.io/f/mojbnqrw';
var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

function captureCampaignFields() {
  var params = new URLSearchParams(window.location.search);
  UTM_KEYS.forEach(function (key) {
    var el = document.getElementById(key);
    if (!el) return;
    var value = params.get(key);
    if (value) el.value = value;
  });
  var page = document.getElementById('lead-page');
  if (page) page.value = page.getAttribute('data-path') || window.location.pathname || '/';
}

function toggleMenu() {
  var menu = document.getElementById('mobile-menu');
  var btn = document.getElementById('hamburger');
  if (!menu || !btn) return;
  var open = menu.classList.toggle('open');
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
function closeMenu() {
  var menu = document.getElementById('mobile-menu');
  var btn = document.getElementById('hamburger');
  if (menu) menu.classList.remove('open');
  if (btn) {
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
  }
}
function quoteForService(jobType) {
  setEnquiry('quote');
  var sel = document.getElementById('job-type-select');
  if (sel) {
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === jobType || sel.options[i].text === jobType) {
        sel.selectedIndex = i;
        break;
      }
    }
  }
  var contact = document.getElementById('contact');
  if (contact) contact.scrollIntoView({ behavior: 'smooth' });
}
function setEnquiry(mode) {
  var callback = mode === 'callback';
  var subject = document.getElementById('form-subject');
  if (subject) {
    subject.value = callback ? 'Callback request from easyproperty.ie' : 'Quote request from easyproperty.ie';
  }
  var time = document.getElementById('preferred-time');
  if (callback && time) time.focus();
}

var observer = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
var hamburger = document.getElementById('hamburger');
if (hamburger) hamburger.addEventListener('click', toggleMenu);

var qForm = document.getElementById('quote-form');
var fsSuccess = document.getElementById('fs-success');
var fsError = document.getElementById('fs-error');
var fsBtn = document.getElementById('submit-btn');
var cbBtn = document.getElementById('callback-btn');
var pendingKind = 'Free quote';
if (fsBtn) fsBtn.addEventListener('click', function () { pendingKind = 'Free quote'; });
if (cbBtn) cbBtn.addEventListener('click', function () { pendingKind = 'Callback request'; });
captureCampaignFields();
if (qForm && qForm.action.indexOf(FORM_URL) === -1 && qForm.getAttribute('action') !== FORM_URL) {
  qForm.action = FORM_URL;
}
if (qForm) {
  qForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var kind = (e.submitter && e.submitter.value) || pendingKind;
    var callback = kind === 'Callback request';
    var name = qForm.querySelector('[name="name"]').value.trim();
    var phone = qForm.querySelector('[name="phone"]').value.trim();
    var area = qForm.querySelector('[name="area"]').value.trim();
    var job = qForm.querySelector('[name="job_type"]').value;
    var when = qForm.querySelector('[name="preferred_time"]').value;
    document.getElementById('form-subject').value = callback
      ? 'Callback request from easyproperty.ie'
      : 'Quote request from easyproperty.ie';
    if (!name || !phone || !area || !job || (callback && !when)) {
      fsError.style.display = 'block';
      fsError.textContent = callback
        ? 'Please add your name, phone, area, job and a preferred callback time.'
        : 'Please fill in all required fields (name, phone, area and job type).';
      return;
    }
    fsBtn.disabled = true;
    cbBtn.disabled = true;
    fsBtn.textContent = 'Sending...';
    fsError.style.display = 'none';
    fsSuccess.style.display = 'none';
    var payload = new FormData(qForm);
    payload.set('enquiry_type', kind);
    payload.set('_subject', document.getElementById('form-subject').value);
    fetch(qForm.action, {
      method: 'POST',
      body: payload,
      headers: { 'Accept': 'application/json' }
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.ok) {
        fsSuccess.style.display = 'block';
        fsSuccess.textContent = callback
          ? '✓ Callback requested. We will ring you at the time you asked for.'
          : '✓ Message sent! We will be in touch within 24 hours.';
        qForm.reset();
        document.getElementById('form-subject').value = 'Enquiry from easyproperty.ie';
        captureCampaignFields();
      } else {
        var msg = (data.errors && data.errors.map(function (err) { return err.message; }).join(', ')) || 'Something went wrong. Please try again.';
        fsError.style.display = 'block';
        fsError.textContent = msg;
      }
    })
    .catch(function () {
      fsError.style.display = 'block';
      fsError.textContent = 'Network error — please check your connection and try again.';
    })
    .then(function () {
      fsBtn.disabled = false;
      cbBtn.disabled = false;
      fsBtn.textContent = 'Send My Quote Request →';
    });
  });
}
