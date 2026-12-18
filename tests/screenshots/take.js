#!/usr/bin/env node
// Retakes the page screenshots in this folder with headless Chrome over the DevTools protocol (Node built-ins only).
// Usage: node tests/screenshots/take.js   (builds first; writes PNGs next to this file, or into SHOTS_DIR when set)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { build } = require('../../build.js');

const OUT = process.env.SHOTS_DIR || __dirname;
const built = build();
// A GitHub Actions runner (CI set) or a root user cannot use Chrome's sandbox; locally the sandbox stays on.
const CHROME_CI_FLAGS = process.env.CI || (process.getuid && process.getuid() === 0) ? ['--no-sandbox'] : [];
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!CHROME) { console.log('no Chrome found'); process.exit(1); }

function cdp() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'taxcalc-shots-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...CHROME_CI_FLAGS, '--hide-scrollbars',
    '--remote-debugging-pipe', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const out = proc.stdio[3], inp = proc.stdio[4];
  let seq = 0, buf = '';
  const pending = new Map();
  inp.on('data', d => {
    buf += d.toString('utf8');
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
      if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result); }
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    out.write(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }) + '\0');
  });
  return { send, close: () => { try { proc.kill(); } catch (e) {} try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} } };
}

const HOUSEHOLD = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '185,000', 's1-salary': '96,000', 's0-k401': '23,500', 's1-health': '4,800',
  'dep-u6': '1', 'dep-6-12': '1', 'childcare': '12,000', 'dcfsa-amount': '5,000', 'property-tax': '14,000', 'mortgage': '16,000',
  'donations': '6,000', 'interest': '2,400', 'wh-fed': '38,000', 'wh-ny': '9,800', 'wh-nj': '2,100', 's0-hsa': '4,300', 's1-hsa': '4,250' };
// The plan for next year: a couple whose pay does not change, the same couple after a raise with their forms copied in
// ("Details" and "Your forms" open), and one person. Each at 1280 and 360 wide, light and dark.
const NX_COUPLE = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '24,000', 'wh-ny': '7,500', 'wh-nj': '2,500',
  's0-nx-paychecks': '26', 's1-nx-paychecks': '24' };
const NX_HOUSEHOLDS = [
  ['couple-simple', NX_COUPLE, null, []],
  ['couple-exact-raise', Object.assign({}, NX_COUPLE, { 's0-nx-pay': '160,000', 's0-nx-w4-status': 'joint', 's0-nx-it-status': 'married', 's0-nx-it-line1': '1',
    's0-nx-other': 'no', 's1-nx-w4-status': 'joint', 's1-nx-nj-box': '2', 's1-nx-w4-step4c': '50', 'nx-mode': 'current' }), null, ['nx-details', 'nx-more', 'nx-forms']],
  ['single', { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '78,000', 'wh-fed': '8,000', 'wh-nj': '1,900', 's0-nx-paychecks': '26' }, 'single', []]
];

(async () => {
  const s = cdp();
  const timer = setTimeout(() => { s.close(); process.exit(1); }, 120000);
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const js = async e => { const r = await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
    await call('Page.enable');
    const load = async () => {
      await call('Page.navigate', { url: 'file://' + built.out });
      for (let i = 0; i < 200 && (await js("document.readyState + !!document.getElementById('card-income')")) !== 'completetrue'; i++) await new Promise(r => setTimeout(r, 25));
    };
    const fill = f => js(`(() => { localStorage.clear(); const f = ${JSON.stringify(f)};
      document.querySelectorAll('.money-input').forEach(e => { e.value = ''; }); document.querySelectorAll('.count-input').forEach(e => { e.value = '0'; });
      document.querySelectorAll('.whole-input, [id$="-ps-freq"], #w4-share-mode, #w4-share-pct, #sec-w4 input, #sec-w4 select').forEach(e => { if (e.type !== 'range' && e.type !== 'hidden' && e.type !== 'radio' && e.type !== 'checkbox') e.value = ''; });
      for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
      document.getElementById('inputs').dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('donations').dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
    const shot = async (name, full = true) => {
      await new Promise(r => setTimeout(r, 120));
      const { data } = await call('Page.captureScreenshot', { captureBeyondViewport: full, format: 'png' });
      fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
      console.log('wrote', name);
    };
    // One household under each filing status other than joint: the About you tab (with the status choice), Income, Paid and the full breakdown.
    const STATUS_HOUSEHOLD = Object.assign({}, HOUSEHOLD, { 'share-invest': '40', 'share-property': '60', 'sp-wh-fed': '14,500', 'sp-wh-nj': '2,300',
      'wh-fed': '23,500', 'wh-nj': '400' });
    const statusShots = async W => {
      for (const st of ['separate', 'single', 'hoh']) {
        await fill(STATUS_HOUSEHOLD);
        await js(`(() => { const r = document.getElementById('fs-${st}'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
        for (let i = 0; i < 100 && (await js("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await new Promise(r => setTimeout(r, 50));
        await js(`document.getElementById('tab-about').click(), window.scrollTo(0, 0), 1`);
        await shot(`status-${st}-tab-1-about-${W}.png`);
        await js(`document.getElementById('tab-income').click(), window.scrollTo(0, 0), 1`);
        await shot(`status-${st}-tab-2-income-${W}.png`);
        await js(`document.getElementById('tab-paid').click(), window.scrollTo(0, 0), 1`);
        await shot(`status-${st}-tab-5-paid-${W}.png`);
        await js(`document.getElementById('tab-full').click(), document.getElementById('row-fed').open = true, window.scrollTo(0, 0), 1`);
        await shot(`status-${st}-tab-6-full-breakdown-${W}.png`);
      }
      await js(`(() => { const r = document.getElementById('fs-joint'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
    };
    const tabs = ['about', 'income', 'family', 'expenses', 'paid', 'full', 'next'];
    const names = { about: 'tab-1-about', income: 'tab-2-income', family: 'tab-3-family', expenses: 'tab-4-expenses', paid: 'tab-5-paid', full: 'tab-6-full-breakdown',
      next: 'tab-7-next-year' };
    const nextYearShots = async () => {
      const metrics = await js('JSON.stringify([innerWidth, innerHeight, devicePixelRatio])').then(JSON.parse);
      for (const [W, scale] of [[1280, 1], [360, 2]]) for (const scheme of ['light', 'dark']) {
        await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: scale, mobile: W < 600 });
        await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
        for (const [name, f, status, open] of NX_HOUSEHOLDS) {
          await fill(f);
          await js(`(() => { const r = document.getElementById('fs-${status || 'joint'}'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
            document.getElementById('tab-next').click(); document.querySelectorAll('#sec-w4 details').forEach(d => { d.open = ${JSON.stringify(open)}.includes(d.id); });
            window.scrollTo(0, 0); return 1; })()`);
          await new Promise(r => setTimeout(r, 150));
          const box = await js(`(() => { const r = document.getElementById('sec-w4').getBoundingClientRect(), t = document.getElementById('tabs').getBoundingClientRect();
            return { x: 0, y: t.top + window.scrollY - 8, width: document.documentElement.clientWidth, height: r.bottom - t.top + 16, scale: 1 }; })()`);
          const { data } = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: box });
          const file = `next-year-${name}-${W}-${scheme}.png`;
          fs.writeFileSync(path.join(OUT, file), Buffer.from(data, 'base64')); console.log('wrote ' + file);
          // The README's picture of the helper is the couple in the simple view.
          if (name === 'couple-simple' && W === 1280 && scheme === 'light') { fs.writeFileSync(path.join(OUT, 'w4-helper-1280.png'), Buffer.from(data, 'base64')); console.log('wrote w4-helper-1280.png'); }
        }
      }
      await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
      await call('Emulation.setDeviceMetricsOverride', { width: metrics[0], height: metrics[1], deviceScaleFactor: metrics[2], mobile: metrics[0] < 600 });
      await js(`(() => { const r = document.getElementById('fs-joint'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
    };
    for (const [W, H, mobile] of [[1280, 900, false], [390, 844, true]]) {
      await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile });
      await load(); await js('localStorage.clear(), 1'); await load();
      await statusShots(W);
      await fill(HOUSEHOLD);
      for (const t of tabs) {
        await js(`document.getElementById('tab-${t}').click(), window.scrollTo(0, 0), 1`);
        if (t === 'expenses') await js(`document.getElementById('sec-paycheck').open = true, 1`);
        if (t === 'family') await js(`document.getElementById('sec-childcare').open = true, 1`);
        if (t === 'full') await js(`document.getElementById('row-payroll').open = true, 1`);
        await shot(`${names[t]}-${W}.png`);
        if (W === 390 && (t === 'income' || t === 'full')) await shot(`phone-${t === 'income' ? 'income' : 'full-breakdown'}-390.png`);
      }
      // The plan for next year (docs/spec.md section 20): just that step, in light and dark, for three households.
      if (W === 1280) await nextYearShots();
      // Less common situations opened with extra Social Security for both people, down to the federal line with the credit.
      await fill({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '200,000', 'wh-fed': '60,000', 'wh-ny': '14,000', 'wh-nj': '9,000',
        's0-ssw': '13,640.55', 's1-ssw': '12,000' });
      await js(`document.getElementById('tab-paid').click(), document.getElementById('sec-ss').open = true, document.getElementById('sec-w4').open = false, 1`);
      await new Promise(r => setTimeout(r, 120));
      const ssBox = await js(`(() => { const a = document.getElementById('sec-ss').getBoundingClientRect(), b = document.getElementById('card-balance').getBoundingClientRect();
        return { x: 0, y: a.top + window.scrollY - 8, width: document.documentElement.clientWidth, height: b.bottom - a.top + 16, scale: 1 }; })()`);
      const { data: sspng } = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: ssBox });
      fs.writeFileSync(path.join(OUT, `social-security-${W}.png`), Buffer.from(sspng, 'base64')); console.log(`wrote social-security-${W}.png`);
      await fill(HOUSEHOLD);
      if (W === 1280) {
        await js(`document.getElementById('tab-income').click(), window.scrollTo(0, 0), 1`);
        await shot('band-1280-clean.png', false);
        await fill({ 's0-salary': '9,250,000', 's1-salary': '', 'interest': 'abc', 'childcare': '5,000', 'ord-div': '100', 'qual-div': '900', 'wh-fed': '41,000' });
        await js(`document.getElementById('check-pill').click(), 1`);
        await shot('band-1280-problems-open.png', false);
        await fill(HOUSEHOLD);
      }
      // A non-itemizing household on the Expenses tab, for the "saves nothing" wording.
      await fill({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '62,000', 's1-salary': '38,000', 'donations': '1,500' });
      await js(`document.getElementById('tab-expenses').click(), 1`);
      await shot(`tab-4-expenses-standard-${W}.png`);
      await fill(HOUSEHOLD);
      await js(`document.getElementById('tab-income').click(), window.scrollTo(0, 0), 1`);
      await js(`document.getElementById('more-btn').click(), 1`);
      await shot(`menu-open-${W}.png`, false);
      await js(`document.getElementById('menu-clear').click(), 1`);
      await shot(`dialog-open-${W}.png`, false);
      await js(`document.getElementById('clear-cancel').click(), 1`);
      // Export with two years entered, then an import whose 2026 differs from what is saved.
      await js(`(() => { const y = document.getElementById('year'); y.value = '2025'; y.dispatchEvent(new Event('change', { bubbles: true }));
        const s = document.getElementById('s0-salary'); s.value = '80,000'; s.dispatchEvent(new Event('input', { bubbles: true }));
        y.value = '2026'; y.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
      await js(`document.getElementById('more-btn').click(), document.getElementById('menu-export').click(), 1`);
      await shot(`export-dialog-${W}.png`, false);
      await js(`document.getElementById('export-cancel').click(), 1`);
      const file = { app: 'tax-calculator', format: 1, exported: '2026-12-10', years: { 2024: { you: { salary: 70000 } },
        2025: { you: { salary: 80000 } }, 2026: { you: { work: 'NY', salary: 190000, k401: 23500, hsa: 4300 }, spouse: { work: 'NJ', salary: 96000, healthPremiums: 4800 },
          dependents: { under6: 1, age6to12: 1 }, childcare: 12000, dcfsa: { amount: 5000 }, propertyTax: 14000, mortgageInterest: 16000, interest: 2400,
          withheld: { fed: 41000, ny: 9800, nj: 2100 }, pets: 2 } } };
      await js(`document.getElementById('more-btn').click(), document.getElementById('menu-import').click(), 1`);
      await shot(`import-pick-${W}.png`, false);
      await js(`TaxUI.showImportPlan(${JSON.stringify(JSON.stringify(file))}, 'tax-calculator-all-2026-12-10.json'), 1`);
      await shot(`import-review-${W}.png`, false);
      await js(`document.getElementById('import-cancel').click(), 1`);
      await js(`document.getElementById('tab-paid').click(), window.scrollTo(0, document.body.scrollHeight), 1`);
      await shot(`footer-${W}.png`, false);
      await js(`document.getElementById('tab-income').click(), window.scrollTo(0, 0), 1`);
      await js(`TaxUI.switchYear(2025), TaxUI.clearYear(), TaxUI.switchYear(2026), document.getElementById('import-done').hidden = true, 1`);
      // The year select opened: a native popup is not drawn in headless screenshots, so this shows it focused and closed.
      await js(`document.getElementById('year').focus(), 1`);
      await shot(`header-year-select-${W}.png`, false);
      // Switching to a year with no entries shows the copy offer.
      await js(`(() => { const y = document.getElementById('year'); y.value = '2025'; y.dispatchEvent(new Event('input', { bubbles: true })); y.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
      await js('window.scrollTo(0, 0), 1');
      await shot(`year-2025-copy-offer-${W}.png`, false);
      // A "Check this" note with its checkbox, then confirmed: health FSA above the 2026 plan-year limit.
      await js(`(() => { const y = document.getElementById('year'); y.value = '2026'; y.dispatchEvent(new Event('input', { bubbles: true })); y.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
      await fill({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50' });
      await js(`document.getElementById('tab-expenses').click(), document.getElementById('sec-paycheck').open = true, 1`);
      const toNote = `(() => { const m = document.getElementById('sec-paycheck'); window.scrollTo(0, m.getBoundingClientRect().top + window.scrollY - 12); return 1; })()`;
      await js(toNote);
      await shot(`note-check-this-${W}.png`, false);
      await js(`document.querySelector('#s0-healthfsa-msg .confirm-box').click(), 1`);
      await js(toNote);
      await shot(`note-confirmed-${W}.png`, false);
    }
  } finally { clearTimeout(timer); s.close(); }
})();
