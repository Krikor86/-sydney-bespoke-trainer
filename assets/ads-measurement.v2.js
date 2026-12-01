/* OpenAI ad measurement: consent first; never load the SDK on enquiry forms. */
(() => {
  'use strict';
  const choiceKey = 'sbt_ads_measurement_v1';
  const refKey = 'sbt_ads_click_v1';
  const pendingKey = 'sbt_ads_pending_lead_v1';
  const production = ['sydneybespoketrainer.com','www.sydneybespoketrainer.com'].includes(location.hostname);
  const isThankYou = /^\/thank-you\/?$/.test(location.pathname);
  const read = (key) => { try { return sessionStorage.getItem(key); } catch (_) { return null; } };
  const write = (key, value) => { try { sessionStorage.setItem(key, value); return true; } catch (_) { return false; } };
  const remove = (key) => { try { sessionStorage.removeItem(key); } catch (_) {} };
  const accepted = () => read(choiceKey) === 'yes';
  const clickRef = new URL(location.href).searchParams.get('oppref');
  const validRef = (value) => typeof value === 'string' && value.length > 0 && value.length <= 2048 && /^[A-Za-z0-9_-]+={0,2}$/.test(value);
  function captureClick() {
    if (accepted() && validRef(clickRef)) write(refKey, clickRef);
  }
  function recordLead() {
    if (!isThankYou || !accepted()) return;
    const raw = read(pendingKey);
    remove(pendingKey); // consume once, before sending; reloads cannot duplicate the event
    if (!raw) return;
    let pending;
    try { pending = JSON.parse(raw); } catch (_) { return; }
    if (!pending || !['consultation','contact','over-40-consultation'].includes(pending.form) ||
        typeof pending.at !== 'number' || Date.now() < pending.at || Date.now() - pending.at > 10 * 60 * 1000) return;
    if (!production) { console.info('Ads measurement preview: eligible lead; no event sent.'); return; }
    const ref = read(refKey);
    if (validRef(ref)) {
      // Restore the provider's original click reference on the success page for the SDK.
      try {
        const url = new URL(location.href);
        url.searchParams.set('oppref', ref);
        history.replaceState(history.state, '', url.href);
      } catch (_) {}
    }
    if (!window.oaiq) {
      const q = function () { q.q.push(arguments); };
      q.q = [];
      window.oaiq = q;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://bzrcdn.openai.com/sdk/oaiq.min.js';
      script.referrerPolicy = 'no-referrer';
      document.head.appendChild(script);
      window.oaiq('init', { pixelId: 'MaHJwoTnjLXdgFXtVGau6j', debug: false });
    }
    window.oaiq('measure', 'lead_created', { type: 'customer_action' });
  }
  // Observe the site's existing native POST flow without changing or blocking submissions.
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!accepted() || event.defaultPrevented || !(form instanceof HTMLFormElement)) return;
    const name = form.getAttribute('name') || form.querySelector('input[name="form-name"]')?.value;
    if (!['consultation','contact','over-40-consultation'].includes(name)) return;
    if (form.method.toLowerCase() !== 'post') return;
    const destination = new URL(form.action, location.href);
    if (destination.origin !== location.origin || !/^\/thank-you\/?$/.test(destination.pathname)) return;
    const trap = form.querySelector('[name="bot-field"],[name="company"]');
    if (trap && trap.value) return;
    write(pendingKey, JSON.stringify({ form: name, at: Date.now() }));
  });
  captureClick();
  recordLead();
  function mount() {
    const container = document.createElement('div');
    container.className = 'sbt-ads-preferences';
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.textContent = 'Advertising privacy settings';
    settings.className = 'sbt-ads-settings';
    settings.setAttribute('aria-expanded', 'false');
    settings.setAttribute('aria-controls', 'sbt-ads-preferences-panel');
    const panel = document.createElement('section');
    panel.id = 'sbt-ads-preferences-panel';
    panel.className = 'sbt-ads-consent';
    panel.setAttribute('aria-label', 'Optional advertising measurement');
    panel.innerHTML = '<strong>Optional advertising measurement</strong><p>With your permission, we use OpenAI advertising measurement to understand whether an ad led to an enquiry. This may involve an ad click identifier, browser information and a lead event. We do not include your enquiry answers or health information in the event. You can decline without affecting your enquiry and change your choice for this browsing session.</p><p><a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">OpenAI privacy policy</a></p><div class="sbt-ads-actions"><button type="button" data-choice="no">Decline</button><button type="button" data-choice="yes">Allow measurement</button></div>';
    // Never automatically display a banner, modal or other overlay.
    panel.hidden = true;
    function setOpen(open) {
      panel.hidden = !open;
      settings.setAttribute('aria-expanded', String(open));
    }
    settings.addEventListener('click', () => setOpen(panel.hidden));
    panel.addEventListener('click', (event) => {
      const choice = event.target.closest('button[data-choice]')?.dataset.choice;
      if (!choice) return;
      if (choice === 'yes') { write(choiceKey, 'yes'); captureClick(); }
      else { write(choiceKey, 'no'); remove(refKey); remove(pendingKey); }
      setOpen(false);
      settings.focus();
    });
    container.append(settings, panel);
    (document.querySelector('footer') || document.querySelector('main') || document.body).appendChild(container);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
