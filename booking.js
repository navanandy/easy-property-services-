/* Small-jobs booking form. Change BOOKING_FORM_URL to move submissions. */
var BOOKING_FORM_URL = 'https://formspree.io/f/mojbnqrw';
var MAX_PHOTOS = 5;
var MAX_PHOTO_BYTES = 5 * 1024 * 1024;
var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
var currentStep = 1;

/* Prices copied from getDefaultRates() in https://navanandy.github.io/property-pricing-/ (index.html). */
var JOB_GUIDES = {
  'gutters-clean': { label: 'Gutters — clean and minor repair', from: 160, small: 160, medium: 240, large: 380, unit: '' },
  'gutters-replace': { label: 'Gutters — full replacement', from: 900, small: 900, medium: 1500, large: 2600, unit: '' },
  'fascia-soffit': { label: 'Fascia and soffit replacement', from: 1400, small: 1400, medium: 2400, large: 3800, unit: '' },
  'gutters-fascia': { label: 'Gutters, fascia and soffit (full set)', from: 2200, small: 2200, medium: 3500, large: 5500, unit: '' },
  'roof-repair': { label: 'Small roof repair / patch', from: 450, small: 450, medium: 900, large: 1600, unit: '' },
  'leadwork': { label: 'Lead flashing / valley lead', from: 350, small: 350, medium: 650, large: 1200, unit: '' },
  'ridging': { label: 'Ridge tiles / capping', from: 600, small: 600, medium: 1100, large: 1900, unit: '' },
  'chimney-repair': { label: 'Chimney repointing / flashing', from: 350, small: 350, medium: 650, large: 1000, unit: '' },
  'painting-room': { label: 'Interior painting — per room', from: 380, small: 380, medium: 480, large: 650, unit: '' },
  'painting-interior': { label: 'Interior painting — full house', from: 3200, small: 3200, medium: 5500, large: 9000, unit: '' },
  'painting-exterior': { label: 'Exterior painting', from: 3500, small: 3500, medium: 6000, large: 10000, unit: '' },
  'fencing-timber': { label: 'Fencing — timber panel', from: 900, small: 900, medium: 1800, large: 3500, unit: '' },
  'fencing-block': { label: 'Fencing — block or brick pillars', from: 2200, small: 2200, medium: 4500, large: 8000, unit: '' },
  'door-internal': { label: 'Internal door (supply and fit)', from: 350, small: 350, medium: 350, large: 350, unit: '' },
  'door-external': { label: 'External door (supply and fit)', from: 1200, small: 1200, medium: 1600, large: 2500, unit: '' },
  'windows-replace': { label: 'Window replacement (per window)', from: 650, small: 650, medium: 700, large: 900, unit: '' },
  'power-wash': { label: 'Power washing', from: 180, small: 180, medium: 300, large: 480, unit: '' },
  'plastering-room': { label: 'Plastering — per room', from: 450, small: 450, medium: 600, large: 900, unit: '' },
  'handyman': { label: 'General repairs and odd jobs', from: 400, small: 400, medium: 400, large: 400, unit: ' per day' },
  'other-small': { label: 'Other small repair', from: null }
};

function euro(n) {
  return 'EUR ' + Number(n).toLocaleString('en-IE');
}

function guideWording(job) {
  if (!job || job.from == null) {
    return {
      headline: 'Price after viewing',
      detail: 'Rough guide, final price after viewing. This is a guide, not a fixed quote.'
    };
  }
  var bands = job.small === job.large
    ? 'Rough guide, final price after viewing.'
    : 'Rough guide: small ' + euro(job.small) + ', medium ' + euro(job.medium) + ', large ' + euro(job.large) + '. Final price after viewing.';
  return {
    headline: 'from ' + euro(job.from) + job.unit,
    detail: bands + ' This is a guide, not a fixed quote.'
  };
}

function selectedJobInput() {
  return document.querySelector('input[name="job_type"]:checked');
}

function selectedJobKey() {
  var input = selectedJobInput();
  return input ? input.getAttribute('data-key') : '';
}

function todayISO() {
  var d = new Date();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

function parseISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  var parts = value.split('-');
  var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (d.getFullYear() !== Number(parts[0]) || d.getMonth() !== Number(parts[1]) - 1 || d.getDate() !== Number(parts[2])) return null;
  return d;
}

function setFieldError(id, message) {
  var input = document.getElementById(id);
  var err = document.getElementById(id + '-error');
  if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (id === 'job-type') {
    document.querySelectorAll('.job-tile').forEach(function (tile) {
      tile.classList.toggle('is-invalid', !!message);
    });
  }
  if (err) {
    err.textContent = message || '';
    err.hidden = !message;
  }
}

function showSummary(message) {
  var summary = document.getElementById('form-error');
  if (!summary) return;
  summary.hidden = !message;
  summary.textContent = message || '';
}

function clearErrors() {
  ['job-type', 'job-details', 'photos', 'preferred-day', 'book-name', 'book-email', 'book-area'].forEach(function (id) {
    setFieldError(id, '');
  });
  showSummary('');
}

function guideMarkup(job) {
  var wording = guideWording(job);
  return '<p class="guide-kicker">Rough price guide</p><p class="guide-price">' + wording.headline + '</p><p class="guide-detail">' + wording.detail + '</p>';
}

function updatePriceGuide() {
  var key = selectedJobKey();
  var job = JOB_GUIDES[key];
  var box = document.getElementById('price-guide');
  var box2 = document.getElementById('price-guide-step2');
  var hidden = document.getElementById('price-guide-field');
  var keyField = document.getElementById('job-type-key');
  var step2Job = document.getElementById('step-2-job');
  if (keyField) keyField.value = key;
  if (!job) {
    if (box) box.innerHTML = '<p class="guide-wait">Choose a job to see a rough price guide.</p>';
    if (box2) box2.innerHTML = '';
    if (hidden) hidden.value = '';
    return;
  }
  var html = guideMarkup(job);
  if (box) box.innerHTML = html;
  if (box2) box2.innerHTML = html;
  if (hidden) hidden.value = guideWording(job).headline + '. ' + guideWording(job).detail;
  if (step2Job) step2Job.textContent = job.label + '. Add a short description, photos if you have them, and a day that suits you.';
}

function updateSaturdayHint() {
  var day = document.getElementById('preferred-day');
  var afternoon = document.getElementById('pref-afternoon');
  var hint = document.getElementById('saturday-hint');
  if (!day || !afternoon) return;
  var parsed = parseISODate(day.value);
  var saturday = parsed && parsed.getDay() === 6;
  afternoon.disabled = !!saturday;
  if (saturday && afternoon.checked) {
    document.getElementById('pref-morning').checked = true;
  }
  if (hint) hint.hidden = !saturday;
}

function captureBookingCampaign() {
  var params = new URLSearchParams(window.location.search);
  UTM_KEYS.forEach(function (key) {
    var el = document.getElementById(key);
    if (!el) return;
    var value = params.get(key);
    if (value) el.value = value;
  });
}

var selectedPhotos = [];

function renderThumbs() {
  var list = document.getElementById('photo-thumbs');
  if (!list) return;
  list.innerHTML = '';
  selectedPhotos.forEach(function (item, index) {
    var li = document.createElement('li');
    var img = document.createElement('img');
    img.src = item.url;
    img.alt = 'Selected photo ' + (index + 1) + ': ' + item.file.name;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'thumb-remove';
    btn.setAttribute('aria-label', 'Remove photo ' + (index + 1));
    btn.textContent = 'Remove';
    btn.addEventListener('click', function () {
      URL.revokeObjectURL(item.url);
      selectedPhotos.splice(index, 1);
      renderThumbs();
    });
    li.appendChild(img);
    li.appendChild(btn);
    list.appendChild(li);
  });
}

function addPhotos(fileList) {
  var errors = [];
  Array.prototype.forEach.call(fileList || [], function (file) {
    if (selectedPhotos.length >= MAX_PHOTOS) {
      errors.push('You can add up to ' + MAX_PHOTOS + ' photos.');
      return;
    }
    if (!file.type || file.type.indexOf('image/') !== 0) {
      errors.push(file.name + ' is not an image.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      errors.push(file.name + ' is larger than 5 MB.');
      return;
    }
    selectedPhotos.push({ file: file, url: URL.createObjectURL(file) });
  });
  renderThumbs();
  setFieldError('photos', errors[0] || '');
}

function validateStep(step) {
  clearErrors();
  var firstInvalid = null;
  function fail(id, message) {
    setFieldError(id, message);
    if (!firstInvalid) firstInvalid = id === 'job-type' ? document.querySelector('input[name="job_type"]') : document.getElementById(id);
  }
  if (step === 1) {
    if (!selectedJobKey()) fail('job-type', 'Please tap the job you need.');
  }
  if (step === 2) {
    var details = document.getElementById('job-details').value.trim();
    var dayVal = document.getElementById('preferred-day').value;
    if (!details) fail('job-details', 'Please describe the job.');
    var parsed = parseISODate(dayVal);
    if (!dayVal || !parsed) fail('preferred-day', 'Please pick a preferred day.');
    else if (dayVal < todayISO()) fail('preferred-day', 'Please pick today or a later day.');
    else if (parsed.getDay() === 0) fail('preferred-day', 'Please pick a Monday to Saturday. We are closed on Sunday.');
  }
  if (step === 3) {
    var name = document.getElementById('book-name').value.trim();
    var email = document.getElementById('book-email').value.trim();
    var area = document.getElementById('book-area').value.trim();
    if (!name) fail('book-name', 'Please add your name.');
    if (!email) fail('book-email', 'Please add your email address.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('book-email', 'Please add a valid email address.');
    if (!area) fail('book-area', 'Please add your town or area.');
  }
  if (firstInvalid) {
    showSummary('Please check this step and try again.');
    firstInvalid.focus();
    return false;
  }
  return true;
}

function validateBooking() {
  if (!validateStep(1)) {
    showStep(1);
    return false;
  }
  if (!validateStep(2)) {
    showStep(2);
    return false;
  }
  if (!validateStep(3)) {
    showStep(3);
    return false;
  }
  return true;
}

function showStep(step) {
  currentStep = step;
  document.querySelectorAll('.booking-form .step').forEach(function (section) {
    var active = Number(section.getAttribute('data-step')) === step;
    section.classList.toggle('is-active', active);
    section.hidden = document.documentElement.classList.contains('js') ? !active : false;
  });
  var progress = document.getElementById('step-progress');
  if (progress) progress.textContent = 'Step ' + step + ' of 3';
  var back = document.getElementById('step-back');
  var next = document.getElementById('step-next');
  var submit = document.getElementById('booking-submit');
  if (back) back.hidden = step === 1;
  if (next) next.hidden = step === 3;
  if (submit) submit.hidden = step !== 3;
  var heading = document.querySelector('#step-' + step + ' h2');
  if (heading) heading.focus();
}

function buildPayload(includePhotos) {
  var form = document.getElementById('booking-form');
  var payload = new FormData();
  var job = selectedJobInput();
  payload.set('enquiry_type', 'Small jobs booking');
  payload.set('_subject', 'Small jobs booking from easyproperty.ie');
  payload.set('_gotcha', document.getElementById('gotcha').value);
  payload.set('job_type', job ? job.value : '');
  payload.set('job_type_key', selectedJobKey());
  payload.set('message', document.getElementById('job-details').value.trim());
  payload.set('preferred_day', document.getElementById('preferred-day').value);
  var time = form.querySelector('input[name="time_pref"]:checked');
  payload.set('time_pref', time ? time.value : 'No preference');
  payload.set('name', document.getElementById('book-name').value.trim());
  payload.set('email', document.getElementById('book-email').value.trim());
  payload.set('area', document.getElementById('book-area').value.trim());
  payload.set('price_guide', document.getElementById('price-guide-field').value);
  payload.set('page', '/small-jobs.html');
  UTM_KEYS.forEach(function (key) {
    var el = document.getElementById(key);
    payload.set(key, el ? el.value : '');
  });
  payload.set('photo_count', String(selectedPhotos.length));
  payload.set('photo_names', selectedPhotos.map(function (item) { return item.file.name; }).join(', '));
  if (includePhotos) {
    selectedPhotos.forEach(function (item) {
      payload.append('photos', item.file, item.file.name);
    });
  } else if (selectedPhotos.length) {
    payload.set('photos_note', 'Photos were chosen on the form but could not be uploaded. Ask the customer to email them.');
  }
  return payload;
}

function postBooking(includePhotos) {
  return fetch(BOOKING_FORM_URL, {
    method: 'POST',
    body: buildPayload(includePhotos),
    headers: { 'Accept': 'application/json' }
  }).then(function (response) {
    return response.json().then(function (data) {
      return { ok: response.ok && data && (data.ok === true || data.success === true), data: data, status: response.status };
    }).catch(function () {
      return { ok: false, data: null, status: response.status };
    });
  });
}

function showThanks(photoWarning) {
  document.getElementById('booking-form').hidden = true;
  var thanks = document.getElementById('booking-thanks');
  thanks.hidden = false;
  var extra = document.getElementById('thanks-photos');
  if (photoWarning) {
    extra.hidden = false;
    extra.textContent = 'Your request was sent, but the photos could not be attached. Please email the photos to info@easyproperty.ie and include your name.';
  } else {
    extra.hidden = true;
    extra.textContent = '';
  }
  thanks.focus();
}

function sendBooking() {
  var btn = document.getElementById('booking-submit');
  btn.disabled = true;
  btn.textContent = 'Sending...';
  showSummary('');
  var hadPhotos = selectedPhotos.length > 0;
  postBooking(hadPhotos)
    .then(function (result) {
      if (result.ok) {
        showThanks(false);
        return null;
      }
      if (!hadPhotos) {
        throw new Error((result.data && (result.data.error || (result.data.errors && result.data.errors[0] && result.data.errors[0].message))) || 'Something went wrong. Please try again.');
      }
      return postBooking(false).then(function (retry) {
        if (retry.ok) {
          showThanks(true);
          return;
        }
        throw new Error((retry.data && retry.data.error) || 'Something went wrong. Please try again.');
      });
    })
    .catch(function (ex) {
      showSummary(ex && ex.message ? ex.message : 'Network error. Please check your connection and try again.');
    })
    .then(function () {
      btn.disabled = false;
      btn.textContent = 'Send request';
    });
}

function initBooking() {
  var form = document.getElementById('booking-form');
  if (!form) return;
  form.action = BOOKING_FORM_URL;
  var day = document.getElementById('preferred-day');
  day.min = todayISO();
  document.querySelectorAll('input[name="job_type"]').forEach(function (input) {
    input.addEventListener('change', updatePriceGuide);
  });
  day.addEventListener('change', function () {
    updateSaturdayHint();
    var parsed = parseISODate(day.value);
    if (parsed && parsed.getDay() === 0) {
      setFieldError('preferred-day', 'Please pick a Monday to Saturday. We are closed on Sunday.');
    } else if (day.value && day.value < todayISO()) {
      setFieldError('preferred-day', 'Please pick today or a later day.');
    } else {
      setFieldError('preferred-day', '');
    }
  });
  document.getElementById('photos').addEventListener('change', function (e) {
    addPhotos(e.target.files);
    e.target.value = '';
  });
  document.querySelectorAll('.booking-form h2').forEach(function (heading) {
    heading.setAttribute('tabindex', '-1');
  });
  document.getElementById('step-next').addEventListener('click', function () {
    if (!validateStep(currentStep)) return;
    showStep(currentStep + 1);
  });
  document.getElementById('step-back').addEventListener('click', function () {
    showStep(Math.max(1, currentStep - 1));
  });
  captureBookingCampaign();
  updatePriceGuide();
  if (document.documentElement.classList.contains('js')) showStep(1);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.documentElement.classList.contains('js') && currentStep !== 3) {
      if (validateStep(currentStep)) showStep(currentStep + 1);
      return;
    }
    if (!validateBooking()) return;
    sendBooking();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBooking);
} else {
  initBooking();
}
