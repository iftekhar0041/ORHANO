(function () {
  'use strict';
  if (window.__orhanoSeoAdminV1) return;
  window.__orhanoSeoAdminV1 = true;

  const root = document.getElementById('orhanoSeoAdminApp');
  if (!root) return;
  const SITE = 'https://orhano-git-staging-orhano-e295.vercel.app';
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const getMeta = selector => document.head.querySelector(selector)?.content || '';
  const getCanonical = () => document.head.querySelector('link[rel="canonical"]')?.href || '';
  let active = 'overview';
  let report = null;
  let seoConfig = null;
  let endpoints = { sitemap: 'Checking…', robots: 'Checking…' };

  const sections = [
    ['overview', 'SEO Dashboard', '⌂'],
    ['settings', 'SEO Settings', '⚙'],
    ['meta', 'Meta Title & Description', 'T'],
    ['products', 'Product SEO', '▣'],
    ['sitemap', 'Sitemap & Robots.txt', '▤'],
    ['gsc', 'Google Search Console', 'G'],
    ['audit', 'SEO Audit', '✓'],
    ['keywords', 'Keyword & Ranking', '⌕']
  ];

  function auditPage() {
    const title = document.title.trim();
    const description = getMeta('meta[name="description"]');
    const canonical = getCanonical();
    const robots = getMeta('meta[name="robots"]');
    const h1 = document.querySelectorAll('h1').length;
    const images = [...document.images];
    const missingAlt = images.filter(img => !img.hasAttribute('alt') || !img.getAttribute('alt').trim()).length;
    const checks = [
      { name: 'Page title', ok: title.length >= 20 && title.length <= 60, detail: title ? title.length + ' characters' : 'Missing title' },
      { name: 'Meta description', ok: description.length >= 70 && description.length <= 160, detail: description ? description.length + ' characters' : 'Missing description' },
      { name: 'Canonical URL', ok: !!canonical && canonical.startsWith('https://'), detail: canonical || 'Missing canonical link' },
      { name: 'Robots directive', ok: !!robots && !/noindex/i.test(robots), detail: robots || 'No explicit robots meta tag' },
      { name: 'Viewport', ok: !!document.querySelector('meta[name="viewport"]'), detail: document.querySelector('meta[name="viewport"]')?.content || 'Missing viewport' },
      { name: 'Page language', ok: !!document.documentElement.lang, detail: document.documentElement.lang || 'Missing lang attribute' },
      { name: 'Main heading', ok: h1 === 1, detail: h1 + ' H1 element(s); recommended exactly one' },
      { name: 'Image alternative text', ok: missingAlt === 0, detail: missingAlt + ' of ' + images.length + ' image(s) missing alt text' },
      { name: 'Open Graph title', ok: !!getMeta('meta[property="og:title"]'), detail: getMeta('meta[property="og:title"]') || 'Missing og:title' },
      { name: 'Structured data', ok: !!document.querySelector('script[type="application/ld+json"]'), detail: document.querySelectorAll('script[type="application/ld+json"]').length + ' JSON-LD block(s)' }
    ];
    const score = Math.round(checks.filter(item => item.ok).length / checks.length * 100);
    return { title, description, canonical, robots, checks, score, missingAlt, imageCount: images.length };
  }

  async function checkEndpoints() {
    const tests = [
      ['sitemap', SITE + '/sitemap.xml'],
      ['robots', SITE + '/robots.txt']
    ];
    await Promise.all(tests.map(async ([key, url]) => {
      try {
        const response = await fetch(url, { method: 'GET', cache: 'no-store' });
        endpoints[key] = response.ok ? 'Reachable · HTTP ' + response.status : 'Unavailable · HTTP ' + response.status;
        if (key === 'sitemap' && response.ok) {
          const body = await response.text();
          endpoints.sitemap += body.includes('/api/sitemap') || body.includes('<urlset') ? ' · XML detected' : ' · Check XML content';
        }
      } catch (_) {
        endpoints[key] = 'Could not verify from this browser';
      }
      render();
    }));
  }

  function shell(content) {
    root.innerHTML = '<style>' +
      '.orhano-seo-admin{color:#28231f;font:14px/1.5 Manrope,system-ui,sans-serif;padding:16px;max-width:1500px;margin:auto}' +
      '.osa-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin:4px 0 18px}' +
      '.osa-eyebrow{font-size:10px;font-weight:800;letter-spacing:.14em;color:#d76a16}.osa-head h2{font-size:25px;margin:3px 0;color:#201b17}.osa-muted{color:#786f67;font-size:12px;margin:3px 0}' +
      '.osa-nav{display:flex;gap:7px;overflow:auto;padding:5px 0 12px;margin-bottom:14px;border-bottom:1px solid #eadfd5}' +
      '.osa-tab{white-space:nowrap;border:1px solid #e7ddd4;background:#fff;color:#554b43;border-radius:9px;padding:9px 12px;font:700 12px inherit;cursor:pointer}.osa-tab.active{background:#1d1b19;color:#fff;border-color:#1d1b19}' +
      '.osa-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.osa-card{background:#fff;border:1px solid #eee3d9;border-radius:14px;padding:16px;min-width:0;box-shadow:0 4px 14px #3b241008}.osa-card h3{font-size:14px;margin:0 0 8px;color:#28231f}.osa-value{font-size:25px;font-weight:850;letter-spacing:-.04em}.osa-label{font-size:11px;color:#81766c}.osa-status{font-size:12px;font-weight:750}.osa-ok{color:#16834a}.osa-warn{color:#a65c00}.osa-bad{color:#b42318}' +
      '.osa-row{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:11px 0;border-bottom:1px solid #f0e9e2}.osa-row:last-child{border:0}.osa-row strong{font-size:12px}.osa-row small{display:block;color:#82786f;font-size:11px;overflow-wrap:anywhere}.osa-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:9px;padding:10px 13px;background:#f47718;color:#fff;font-weight:800;font-size:12px;text-decoration:none;cursor:pointer}.osa-btn.secondary{background:#201d1b}.osa-link{color:#bd590d;font-weight:750;text-decoration:none}.osa-note{background:#fff7ed;border:1px solid #f3ddc4;border-radius:11px;padding:12px;color:#74502d;font-size:12px;margin:12px 0}.osa-table{width:100%;border-collapse:collapse}.osa-table td{padding:10px 7px;border-bottom:1px solid #f0e9e2;font-size:12px;vertical-align:top}.osa-table td:last-child{text-align:right}.osa-score{font-size:42px;font-weight:900;letter-spacing:-.06em}.osa-actions{display:flex;gap:8px;flex-wrap:wrap}.osa-kv{font-size:12px;overflow-wrap:anywhere;color:#5f554c}.osa-field{display:block;margin:12px 0}.osa-field>span{display:block;font-size:12px;font-weight:800;margin-bottom:6px}.osa-field input,.osa-field textarea{display:block;width:100%;box-sizing:border-box;border:1px solid #e7ddd4;border-radius:9px;padding:10px 11px;font:13px inherit;color:#28231f;background:#fff}.osa-field textarea{resize:vertical}.osa-field small{display:block;color:#81766c;font-size:10px;margin-top:4px}' +
      '@media(max-width:850px){.osa-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.orhano-seo-admin{padding:12px}.osa-grid{grid-template-columns:1fr}.osa-head h2{font-size:21px}.osa-card{padding:13px}.osa-score{font-size:34px}}' +
      '</style>' +
      '<div class="osa-head"><div><div class="osa-eyebrow">ORHANO SELLER CENTRE · GROWTH</div><h2>SEO Management</h2><p class="osa-muted">Search visibility, technical SEO and indexing health for the staging website.</p></div><div class="osa-actions"><button type="button" class="osa-btn secondary" data-osa-refresh>↻ Refresh audit</button></div></div>' +
      '<nav class="osa-nav" aria-label="SEO sections">' + sections.map(([id, label, icon]) => '<button type="button" class="osa-tab ' + (active === id ? 'active' : '') + '" data-osa-tab="' + id + '">' + icon + ' ' + label + '</button>').join('') + '</nav>' +
      '<div class="osa-content">' + content + '</div>';
  }

  function statusClass(ok) { return ok ? 'osa-ok' : 'osa-warn'; }
  function checkRows(checks) {
    return '<table class="osa-table"><tbody>' + checks.map(item => '<tr><td><strong>' + esc(item.name) + '</strong><small style="display:block;color:#82786f">' + esc(item.detail) + '</small></td><td><span class="osa-status ' + statusClass(item.ok) + '">' + (item.ok ? 'PASS' : 'REVIEW') + '</span></td></tr>').join('') + '</tbody></table>';
  }
  function seoNotice(message, bad) {
    const node = root.querySelector('#osaSeoNotice');
    if (node) { node.textContent = message; node.style.color = bad ? '#b42318' : '#16834a'; }
  }
  async function loadSeoConfig() {
    try {
      if (typeof sb === 'undefined' || !sb) throw new Error('Admin database session is unavailable.');
      const { data, error } = await sb.from('platform_settings').select('value').eq('key','seo_management_config').maybeSingle();
      if (error) throw error;
      seoConfig = data && data.value ? JSON.parse(data.value) : {};
      if (active === 'settings' || active === 'meta') render();
    } catch (error) { seoNotice('Could not load settings: ' + (error.message || String(error)), true); }
  }
  async function saveSeoConfig() {
    const title = root.querySelector('#osaSeoTitle')?.value.trim() || '';
    const description = root.querySelector('#osaSeoDescription')?.value.trim() || '';
    if (title.length < 20 || title.length > 70) return seoNotice('SEO title must contain 20–70 characters.', true);
    if (description.length < 50 || description.length > 300) return seoNotice('Description must contain 50–300 characters.', true);
    const config = { title, description, siteName: root.querySelector('#osaSeoSiteName')?.value.trim() || seoConfig?.siteName || 'ORHANO Seller Centre', canonical: root.querySelector('#osaSeoCanonical')?.value.trim() || seoConfig?.canonical || SITE + '/', robots: root.querySelector('#osaSeoRobots')?.value.trim() || seoConfig?.robots || 'index,follow,max-image-preview:large', image: root.querySelector('#osaSeoImage')?.value.trim() || seoConfig?.image || SITE + '/orhano-original-logo.webp' };
    try {
      if (typeof sb === 'undefined' || !sb) throw new Error('Admin database session is unavailable.');
      const { data: session } = await sb.auth.getSession();
      if (!session?.session?.user) throw new Error('Admin session expired. Please sign in again.');
      const { error } = await sb.from('platform_settings').upsert({ key: 'seo_management_config', value: JSON.stringify(config), updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) throw error;
      seoConfig = config;
      document.title = config.title;
      const setMeta = (selector, attr, value) => { let node = document.head.querySelector(selector); if (!node) { node = document.createElement('meta'); const m = selector.match(/\[(name|property)="([^"]+)"\]/); if (m) node.setAttribute(m[1], m[2]); document.head.appendChild(node); } node.setAttribute('content', value); };
      setMeta('meta[name="description"]','content',config.description);
      setMeta('meta[name="robots"]','content',config.robots);
      setMeta('meta[property="og:title"]','content',config.title);
      setMeta('meta[property="og:description"]','content',config.description);
      setMeta('meta[property="og:site_name"]','content',config.siteName);
      setMeta('meta[property="og:image"]','content',config.image);
      let canonical = document.head.querySelector('link[rel="canonical"]'); if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); } canonical.href = config.canonical;
      seoNotice('SEO settings saved successfully in the existing platform_settings table. Changes are applied to this browser preview; crawler/server metadata needs a separate server-side connection.', false);
    } catch (error) { seoNotice('Save failed: ' + (error.message || String(error)), true); }
  }
  function render() {
    report = auditPage();
    let html = '';
    if (active === 'overview') {
      html = '<div class="osa-grid">' +
        '<section class="osa-card"><div class="osa-label">ON-PAGE AUDIT SCORE</div><div class="osa-score">' + report.score + '<span style="font-size:16px">/100</span></div><div class="osa-label">Based on ' + report.checks.length + ' live page checks</div></section>' +
        '<section class="osa-card"><div class="osa-label">SITEMAP STATUS</div><div class="osa-status ' + (endpoints.sitemap.startsWith('Reachable') ? 'osa-ok' : 'osa-warn') + '">' + esc(endpoints.sitemap) + '</div><small class="osa-label">/sitemap.xml</small></section>' +
        '<section class="osa-card"><div class="osa-label">ROBOTS STATUS</div><div class="osa-status ' + (endpoints.robots.startsWith('Reachable') ? 'osa-ok' : 'osa-warn') + '">' + esc(endpoints.robots) + '</div><small class="osa-label">/robots.txt</small></section></div>' +
        '<section class="osa-card" style="margin-top:12px"><h3>Latest technical checks</h3>' + checkRows(report.checks.slice(0, 6)) + '</section>' +
        '<section class="osa-card" style="margin-top:12px"><h3>Existing SEO infrastructure</h3><div class="osa-row"><div><strong>Product crawler pages</strong><small>Server-rendered product title, description, canonical and Product structured data.</small></div><span class="osa-status osa-ok">Configured</span></div><div class="osa-row"><div><strong>Dynamic product sitemap</strong><small>Approved and active products are included by the sitemap endpoint.</small></div><span class="osa-status osa-ok">Configured</span></div><div class="osa-row"><div><strong>Organization / Website schema</strong><small>Homepage JSON-LD is present in the current document.</small></div><span class="osa-status ' + (document.querySelector('script[type="application/ld+json"]') ? 'osa-ok' : 'osa-warn') + '">' + (document.querySelector('script[type="application/ld+json"]') ? 'Detected' : 'Not detected') + '</span></div></section>';
    } else if (active === 'settings' || active === 'meta') {
      const cfg = seoConfig || {};
      const field = (id, label, value, hint) => '<label class="osa-field"><span>' + label + '</span><input id="' + id + '" value="' + esc(value || '') + '" maxlength="500"><small>' + (hint || '') + '</small></label>';
      html = '<section class="osa-card"><h3>' + (active === 'settings' ? 'Website SEO Settings' : 'Homepage Meta Title & Description') + '</h3>' +
        (active === 'settings' ? field('osaSeoSiteName','Website / brand name',cfg.siteName || 'ORHANO Seller Centre','Brand identity for SEO and social previews.') + field('osaSeoCanonical','Homepage canonical URL',cfg.canonical || SITE + '/','Use the staging URL during staging work.') + field('osaSeoRobots','Robots directive',cfg.robots || 'index,follow,max-image-preview:large','Public pages should remain indexable.') + field('osaSeoImage','Social sharing image URL',cfg.image || SITE + '/orhano-original-logo.webp','Use a public HTTPS image URL.') : '') +
        field('osaSeoTitle','Homepage SEO title',cfg.title || report.title || 'ORHANO Seller Centre | Bangladesh Marketplace','Recommended: 50–60 characters.') +
        '<label class="osa-field"><span>Homepage meta description</span><textarea id="osaSeoDescription" rows="4" maxlength="300">' + esc(cfg.description || report.description) + '</textarea><small>Recommended: 140–160 characters.</small></label>' +
        '<div class="osa-actions"><button type="button" class="osa-btn" data-osa-save-seo>Save SEO settings</button><button type="button" class="osa-btn secondary" data-osa-reload-seo>Reload saved settings</button></div><p id="osaSeoNotice" class="osa-muted" role="status" aria-live="polite">' + (seoConfig ? 'Saved settings loaded.' : 'Loading saved settings…') + '</p></section>' +
        '<div class="osa-note">সেটিংস বিদ্যমান platform_settings টেবিলে সংরক্ষিত হবে। কোনো নতুন টেবিল বা Database Schema পরিবর্তন করা হবে না। Public crawler-এর জন্য server-side প্রকাশ আলাদা ধাপে যুক্ত করতে হবে, কারণ বর্তমান RLS নীতি SEO settings-কে শুধু Admin-এর জন্য উন্মুক্ত রাখে।</div>';
    } else if (active === 'products') {
      html = '<div class="osa-grid"><section class="osa-card"><div class="osa-label">PRODUCT SEO ROUTE</div><div class="osa-value">/product/:id</div><p class="osa-muted">Crawler-specific server-rendered product pages are configured.</p></section><section class="osa-card"><div class="osa-label">PRODUCT SCHEMA</div><div class="osa-value">JSON-LD</div><p class="osa-muted">Product name, description, image, BDT offer and availability are generated from approved active product data.</p></section><section class="osa-card"><div class="osa-label">INDEXING SOURCE</div><div class="osa-value">Sitemap</div><p class="osa-muted">Only approved and active products are listed by the current sitemap API.</p></section></div><div class="osa-note">Product-specific SEO fields such as custom SEO title, SEO description and focus keyword are not currently stored separately. No database schema has been changed.</div><div class="osa-actions"><a class="osa-btn" href="' + SITE + '/sitemap.xml" target="_blank" rel="noopener">Open product sitemap</a><a class="osa-btn secondary" href="' + SITE + '/api/sitemap" target="_blank" rel="noopener">View generated XML</a></div>';
    } else if (active === 'sitemap') {
      html = '<div class="osa-grid"><section class="osa-card"><h3>Sitemap XML</h3><div class="osa-status ' + (endpoints.sitemap.startsWith('Reachable') ? 'osa-ok' : 'osa-warn') + '">' + esc(endpoints.sitemap) + '</div><p class="osa-muted">Contains the sitemap index and points to the dynamic product sitemap API.</p><a class="osa-link" href="' + SITE + '/sitemap.xml" target="_blank" rel="noopener">Open sitemap.xml ↗</a></section><section class="osa-card"><h3>Robots.txt</h3><div class="osa-status ' + (endpoints.robots.startsWith('Reachable') ? 'osa-ok' : 'osa-warn') + '">' + esc(endpoints.robots) + '</div><p class="osa-muted">Current file allows public crawling and declares the sitemap location.</p><a class="osa-link" href="' + SITE + '/robots.txt" target="_blank" rel="noopener">Open robots.txt ↗</a></section></div><div class="osa-note">Staging sitemap URLs are intentionally scoped to the staging domain. Production domain migration must update sitemap and canonical URLs together.</div>';
    } else if (active === 'gsc') {
      html = '<section class="osa-card"><h3>Google Search Console</h3><p class="osa-muted">Open Search Console to inspect indexing, sitemap processing, search performance and ownership access.</p><div class="osa-actions" style="margin:14px 0"><a class="osa-btn" href="https://search.google.com/search-console" target="_blank" rel="noopener">Open Google Search Console ↗</a><a class="osa-btn secondary" href="' + SITE + '/sitemap.xml" target="_blank" rel="noopener">Open submitted sitemap ↗</a></div><div class="osa-row"><div><strong>Verified staging site</strong><small>' + SITE + '</small></div><span class="osa-status osa-ok">Configured in project</span></div></section><div class="osa-note">Search Console performance and coverage metrics require an authenticated Google Search Console connection. This dashboard does not fabricate clicks, impressions, indexing counts or owner permissions.</div>';
    } else if (active === 'audit') {
      html = '<section class="osa-card"><div class="osa-head" style="margin:0"><div><h3>Live page audit</h3><p class="osa-muted">Checks run against the current document in this browser.</p></div><div class="osa-score">' + report.score + '/100</div></div>' + checkRows(report.checks) + '</section><div class="osa-note">A browser audit is a quick technical check, not a substitute for Google indexing reports, Core Web Vitals field data or a full crawl of every product URL.</div>';
    } else if (active === 'keywords') {
      html = '<section class="osa-card"><h3>Keyword & Ranking</h3><p class="osa-muted">Keyword positions, impressions, clicks and CTR must come from Search Console or a rank-tracking data source.</p><div class="osa-row"><div><strong>Search performance</strong><small>Connect / open Search Console to review real query data.</small></div><a class="osa-link" href="https://search.google.com/search-console" target="_blank" rel="noopener">Open ↗</a></div><div class="osa-row"><div><strong>Keyword tracking</strong><small>No rank-tracking feed is connected; no ranking values are being estimated.</small></div><span class="osa-status osa-warn">Not connected</span></div></section>';
    }
    shell(html);
  }

  root.addEventListener('click', event => {
    const tab = event.target.closest('[data-osa-tab]');
    if (tab) { active = tab.dataset.osaTab; render(); return; }
    if (event.target.closest('[data-osa-save-seo]')) { saveSeoConfig(); return; }
    if (event.target.closest('[data-osa-reload-seo]')) { loadSeoConfig(); return; }
    if (event.target.closest('[data-osa-refresh]')) {
      render();
      checkEndpoints();
    }
  });
  render();
  loadSeoConfig();
  checkEndpoints();
})();