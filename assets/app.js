/* California Burrito Store Health Radar — 90-Day Chronological Frontend (Zero Backend) */

const state = {
  data: null,
  activeTab: 'overview',
  storeFilter: { search: '', region: 'ALL', format: 'ALL', tier: 'ALL', sortKey: 'r90_avg_rating', sortDir: 'asc' },
  evidenceFilter: { search: '', region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', reply: 'ALL', storeCode: 'ALL' },
  charts: {},
};

const THEME_MAP = {};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ratingClass(r) {
  if (r == null) return '';
  if (r < 4.0) return 'rating-low';
  if (r < 4.3) return 'rating-mid';
  return 'rating-high';
}

function tierBadge(tier) {
  if (tier === 'Critical') return '<span class="badge badge-critical">Critical</span>';
  if (tier === 'Watch') return '<span class="badge badge-watch">Watch</span>';
  if (tier === 'Insufficient Recent Data') return '<span class="badge badge-neutral">Insufficient Data (n&lt;10)</span>';
  return '<span class="badge badge-healthy">Healthy</span>';
}

function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabId}`);
  });
}

function jumpToStoreEvidence(storeCode) {
  state.evidenceFilter = { search: '', region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', reply: 'ALL', storeCode };
  syncEvidenceControls();
  renderEvidence();
  switchTab('evidence');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function jumpToThemeEvidence(themeId) {
  state.evidenceFilter.theme = themeId;
  state.evidenceFilter.storeCode = 'ALL';
  syncEvidenceControls();
  renderEvidence();
  switchTab('evidence');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function jumpToKeywordEvidence(keyword) {
  const token = keyword.split('/')[0].trim();
  state.evidenceFilter = { search: token, region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', reply: 'ALL', storeCode: 'ALL' };
  syncEvidenceControls();
  renderEvidence();
  switchTab('evidence');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderKeywordsHtml(list) {
  if (!list || !list.length) return '<span style="color:var(--text-dim)">—</span>';
  return list
    .map((k) => `<span class="theme-pill" data-keyword="${esc(k.keyword)}">${esc(k.keyword)} (${k.count})</span>`)
    .join('');
}

function renderHeaderAndHero(d) {
  document.getElementById('snapshotMeta').textContent =
    `${d.meta.total_active_stores}/130 outlets · ${d.meta.total_90d_reviews.toLocaleString()} 90-day reviews (124/130 uncapped, since ${d.meta.cutoff_date}) · ${d.meta.total_lifetime_reviews.toLocaleString()} lifetime`;

  const blr = d.regional_breakdown.find((r) => r.region === 'Bengaluru');
  const ncr = d.regional_breakdown.find((r) => r.region === 'Delhi NCR');
  const pnq = d.regional_breakdown.find((r) => r.region === 'Pune');
  const bom = d.regional_breakdown.find((r) => r.region === 'Mumbai');
  const topTheme = d.themes[0];
  const secondTheme = d.themes[1];
  const spread90Ncr = (ncr.r90_avg_rating - blr.r90_avg_rating).toFixed(2);
  const unanswered12 = d.kpis.r90_low12_count - d.kpis.r90_reply_12_count;
  const unansweredPct = (100 - d.kpis.r90_reply_12_pct).toFixed(1);

  document.getElementById('heroHeadline').textContent =
    `${unansweredPct}% of Severe 1–2★ Reviews (${unanswered12} of ${d.kpis.r90_low12_count}) Got Zero Management Reply — While Bengaluru Runs ${blr.r90_low12_pct}% Severe Complaints`;

  document.getElementById('heroSummary').innerHTML = `
    Across <strong>${d.meta.total_90d_reviews.toLocaleString()} chronological 90-day Google Maps reviews</strong> spanning <strong>all ${d.meta.total_active_stores} active outlets</strong> (<strong>124/130 stores 100% uncapped</strong>; 6 mega-stores capped at 150–300),
    <strong>${unanswered12} of ${d.kpis.r90_low12_count} severe 1–2★ complaints (${unansweredPct}%) received no owner response</strong>—with Maharashtra furthest behind (<strong>Pune ${pnq.r90_reply12_count}/${pnq.r90_low12} = ${pnq.r90_reply12_pct}%</strong> across ${pnq.r90_reviews} reviews, <strong>Mumbai ${bom.r90_reply12_count}/${bom.r90_low12} = 0%</strong> across ${bom.r90_reviews} reviews) versus <strong>57.9%–60.2%</strong> in Bengaluru, Chennai, Hyderabad, and Delhi NCR.
    On ratings, <strong>Bengaluru averages ${blr.r90_avg_rating}★ (${blr.store_count} outlets, ${blr.r90_low12_pct}% severe 1–2★, n=${blr.r90_reviews.toLocaleString()})</strong>, trailing <strong>Delhi NCR (${ncr.r90_avg_rating}★, ${ncr.store_count} outlets, ${ncr.r90_low12_pct}% 1–2★, n=${ncr.r90_reviews.toLocaleString()})</strong> by <strong>${spread90Ncr}★</strong> (2.4× the severe complaint rate).
    In written 90-day complaints (<strong>n=${d.kpis.r90_substantive_complaints}</strong>), <strong>${topTheme.label} (${topTheme.pct_of_substantive}%)</strong> and <strong>${secondTheme.label} (${secondTheme.pct_of_substantive}%)</strong> lead—one a store-floor service problem, the other a deliberate margin trade-off.
  `;

  document.getElementById('kpiReply').textContent = `${unansweredPct}%`;
  document.getElementById('kpiReplySub').textContent = `${unanswered12}/${d.kpis.r90_low12_count} severe 1–2★ unanswered · Pune 15.4% (6/39) & Mumbai 0% (0/14)`;

  document.getElementById('kpiSpread').textContent = `${spread90Ncr}★ Gap`;
  document.getElementById('kpiSpreadSub').textContent = `90d avg: Delhi NCR ${ncr.r90_avg_rating}★ (n=${ncr.r90_reviews.toLocaleString()}) vs Bengaluru ${blr.r90_avg_rating}★ (n=${blr.r90_reviews.toLocaleString()})`;

  document.getElementById('kpiLow12').textContent = `${d.kpis.r90_low12_pct}%`;
  document.getElementById('kpiLow12Sub').textContent = `${d.kpis.r90_low12_count} severe 1–2★ (${d.kpis.critical_stores_count} Critical outlets, all shown below)`;

  document.getElementById('kpiNoise').textContent = `${d.kpis.r90_low_effort_5_pct}% of all reviews`;
  document.getElementById('kpiNoiseSub').textContent = `${d.kpis.r90_blank_5_count.toLocaleString()} blank + ${d.kpis.r90_short_5_count.toLocaleString()} ≤5-word 5★ reviews out of ${d.meta.total_90d_reviews.toLocaleString()} total`;
}

function renderOverviewCharts(d) {
  const chartText = '#9aa4b2';
  const gridColor = 'rgba(255,255,255,0.06)';

  // 1. 90-Day vs Lifetime Regional Rating
  state.charts.region = new Chart(document.getElementById('chartRegionRating'), {
    type: 'bar',
    data: {
      labels: d.regional_breakdown.map((r) => `${r.region} (n=${r.r90_reviews})`),
      datasets: [
        {
          label: '90-Day Avg ★',
          data: d.regional_breakdown.map((r) => r.r90_avg_rating),
          backgroundColor: '#e31f2d',
          borderRadius: 5,
        },
        {
          label: 'Lifetime Weighted ★',
          data: d.regional_breakdown.map((r) => r.weighted_rating),
          backgroundColor: 'rgba(148, 163, 184, 0.45)',
          borderRadius: 5,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1' } } },
      scales: {
        x: { min: 3.9, max: 5.0, grid: { color: gridColor }, ticks: { color: chartText } },
        y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
    },
  });

  // 2. 90-Day Severe 1-2★ Share by Region
  state.charts.low12 = new Chart(document.getElementById('chartRegionLow12'), {
    type: 'bar',
    data: {
      labels: d.regional_breakdown.map((r) => r.region),
      datasets: [
        {
          label: '90-Day 1–2★ Share (%)',
          data: d.regional_breakdown.map((r) => r.r90_low12_pct),
          backgroundColor: d.regional_breakdown.map((r) => (r.r90_low12_pct >= 15 ? '#e31f2d' : r.r90_low12_pct >= 10 ? '#f59e0b' : '#22c55e')),
          borderRadius: 6,
          barThickness: 32,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const r = d.regional_breakdown[ctx.dataIndex];
              return ` ${r.r90_low12_pct}% (${r.r90_low12} of ${r.r90_reviews} reviews)`;
            },
          },
        },
      },
      scales: {
        y: { beginAtZero: true, max: 22, grid: { color: gridColor }, ticks: { color: chartText, callback: (v) => `${v}%` } },
        x: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
    },
  });

  // 3. Owner Reply Rate on 1-2★ by Region
  state.charts.reply = new Chart(document.getElementById('chartReplyRate'), {
    type: 'bar',
    data: {
      labels: d.regional_breakdown.map((r) => `${r.region} (${r.r90_reply12_count}/${r.r90_low12})`),
      datasets: [
        {
          label: '1–2★ Owner Reply Rate (%)',
          data: d.regional_breakdown.map((r) => r.r90_reply12_pct ?? 0),
          backgroundColor: d.regional_breakdown.map((r) => ((r.r90_reply12_pct ?? 0) >= 65 ? '#22c55e' : (r.r90_reply12_pct ?? 0) >= 50 ? '#f59e0b' : '#e31f2d')),
          borderRadius: 6,
          barThickness: 26,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, max: 100, grid: { color: gridColor }, ticks: { color: chartText, callback: (v) => `${v}%` } },
        y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { size: 12 } } },
      },
    },
  });

  // 4. Operational Themes (Overview)
  const activeThemes = d.themes.filter((t) => t.count_13 > 0);
  state.charts.overviewThemes = new Chart(document.getElementById('chartOverviewThemes'), {
    type: 'bar',
    data: {
      labels: activeThemes.map((t) => t.short_label),
      datasets: [
        {
          label: '90-Day Written 1–3★ Mentions',
          data: activeThemes.map((t) => t.count_13),
          backgroundColor: activeThemes.map((t) => t.color),
          borderRadius: 5,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const t = activeThemes[ctx.dataIndex];
              return ` n=${t.count_13} (${t.pct_of_substantive}% of written 1–3★ · ${t.count_12} severe 1–2★)`;
            },
          },
        },
      },
      scales: {
        x: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: chartText } },
        y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { size: 12 } } },
      },
      onClick: (_, elements) => {
        if (elements.length) jumpToThemeEvidence(activeThemes[elements[0].index].id);
      },
    },
  });
}

function renderWatchlist(d) {
  document.getElementById('watchlistTitle').textContent =
    `Inspection Watchlist — All ${d.priority_watchlist.length} Critical Outlets`;
  const tbody = document.getElementById('watchlistBody');
  tbody.innerHTML = d.priority_watchlist
    .map((s) => {
      const repStr = s.r90_low12_count ? `${s.r90_reply12_count}/${s.r90_low12_count} (${s.r90_reply12_pct}%)` : '—';
      const deltaStr =
        s.r90_delta != null
          ? `<span style="font-weight:700;color:${s.r90_delta <= -0.5 ? '#f87171' : s.r90_delta < 0 ? '#fbbf24' : '#4ade80'}">${s.r90_delta > 0 ? '+' : ''}${s.r90_delta.toFixed(2)}★</span>`
          : '—';
      return `
        <tr>
          <td>
            <div style="font-weight:700;color:var(--text)">${esc(s.short_name)}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${esc(s.city)} · ${esc(s.store_code)}</div>
          </td>
          <td><span class="badge badge-neutral">${esc(s.format)}</span></td>
          <td class="num"><span class="rating-chip ${ratingClass(s.google_rating)}">${s.google_rating.toFixed(1)}★</span> <span style="font-size:11px;color:var(--text-dim)">(${s.google_review_count.toLocaleString()})</span></td>
          <td class="num"><span class="rating-chip ${ratingClass(s.r90_avg_rating)}">${s.r90_avg_rating != null ? s.r90_avg_rating.toFixed(2) + '★' : 'n/a'}</span> <span style="font-size:11px;color:var(--text-dim)">(n=${s.r90_count})</span></td>
          <td class="num">${deltaStr}</td>
          <td class="num"><strong style="color:#f87171">${s.r90_low12_count}/${s.r90_count}</strong> <span style="font-size:11px;color:var(--text-dim)">(${s.r90_low12_pct}%)</span></td>
          <td class="num">${repStr}</td>
          <td>${renderKeywordsHtml(s.top_keywords)}</td>
          <td class="num"><button class="btn-link" data-jump-store="${esc(s.store_code)}">Reviews →</button></td>
        </tr>
      `;
    })
    .join('');
}

function populateFilters(d) {
  const regions = [...new Set(d.stores.map((s) => s.region))].sort();
  const formats = [...new Set(d.stores.map((s) => s.format))].sort();

  const fillSelect = (id, items, defaultLabel) => {
    const sel = document.getElementById(id);
    sel.innerHTML = `<option value="ALL">${defaultLabel}</option>` + items.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
  };

  fillSelect('storeRegion', regions, 'All Regions');
  fillSelect('storeFormat', formats, 'All Formats');
  fillSelect('evRegion', regions, 'All Regions');
  fillSelect('evFormat', formats, 'All Formats');

  const evTheme = document.getElementById('evTheme');
  evTheme.innerHTML =
    '<option value="ALL">All Themes</option>' +
    d.themes
      .filter((t) => t.count_13 > 0)
      .map((t) => `<option value="${esc(t.id)}">${esc(t.short_label)} (n=${t.count_13})</option>`)
      .join('');

  const evStore = document.getElementById('evStore');
  const storesWithEvidence = [...new Map(d.evidence_feed.map((e) => [e.store_code, `${e.store_name} (${e.city})`])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]));
  evStore.innerHTML =
    '<option value="ALL">All Outlets</option>' +
    storesWithEvidence.map(([code, label]) => `<option value="${esc(code)}">${esc(label)}</option>`).join('');
}

function renderStoresTable() {
  const { search, region, format, tier, sortKey, sortDir } = state.storeFilter;
  const q = search.trim().toLowerCase();

  let list = state.data.stores.filter((s) => {
    if (region !== 'ALL' && s.region !== region) return false;
    if (format !== 'ALL' && s.format !== format) return false;
    if (tier !== 'ALL' && s.risk_tier !== tier) return false;
    if (q && !`${s.short_name} ${s.name} ${s.city} ${s.region} ${s.address} ${s.store_code}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const dir = sortDir === 'asc' ? 1 : -1;
  list.sort((a, b) => {
    const va = a[sortKey];
    const vb = b[sortKey];
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va || '').localeCompare(String(vb || '')) * dir;
  });

  document.getElementById('storesCountLabel').textContent = `Showing ${list.length} of ${state.data.stores.length} active outlets`;

  document.getElementById('storesTableBody').innerHTML = list
    .map((s) => `
      <tr>
        <td>
          <div style="font-weight:700">${esc(s.short_name)}</div>
          <div style="font-size:11.5px;color:var(--text-muted)">${esc(s.city)}, ${esc(s.state)} · ${esc(s.store_code)}</div>
        </td>
        <td>${esc(s.region)}</td>
        <td><span class="badge badge-neutral">${esc(s.format)}</span></td>
        <td class="num"><span class="rating-chip ${ratingClass(s.r90_avg_rating)}">${s.r90_avg_rating != null ? s.r90_avg_rating.toFixed(2) + '★' : 'n/a'}</span> <span style="font-size:11px;color:var(--text-dim)">(n=${s.r90_count})</span></td>
        <td class="num"><span class="rating-chip ${ratingClass(s.google_rating)}">${s.google_rating.toFixed(1)}★</span></td>
        <td class="num">${s.google_review_count.toLocaleString()}</td>
        <td class="num">${s.r90_low12_pct}% <span style="font-size:11px;color:var(--text-dim)">(${s.r90_low12_count}/${s.r90_count})</span></td>
        <td>${renderKeywordsHtml(s.top_keywords)}</td>
        <td>${tierBadge(s.risk_tier)}</td>
        <td class="num" style="white-space:nowrap">
          ${s.r90_low13_count > 0 ? `<button class="btn-link" data-jump-store="${esc(s.store_code)}">Evidence</button> · ` : ''}
          <a href="${esc(s.google_maps_url)}" target="_blank" rel="noopener">Maps ↗</a>
        </td>
      </tr>
    `)
    .join('');
}

function renderThemesTab(d) {
  const kwWrap = document.getElementById('fleetKeywordsWrap');
  if (kwWrap && d.top_keywords_fleet) {
    kwWrap.innerHTML = d.top_keywords_fleet
      .map((k) => `<span class="theme-pill" style="font-size:12.5px;padding:6px 11px" data-keyword="${esc(k.keyword)}"><strong>${esc(k.keyword)}</strong> · n=${k.count} (${k.pct_of_substantive}%)</span>`)
      .join('');
  }
  const activeThemes = d.themes.filter((t) => t.count_13 > 0);
  state.charts.themesFull = new Chart(document.getElementById('chartThemesFull'), {
    type: 'bar',
    data: {
      labels: activeThemes.map((t) => t.label),
      datasets: [
        {
          label: 'Severe 1–2★ Reviews',
          data: activeThemes.map((t) => t.count_12),
          backgroundColor: '#e31f2d',
          borderRadius: 4,
        },
        {
          label: '3★ Reviews',
          data: activeThemes.map((t) => t.count_13 - t.count_12),
          backgroundColor: '#f59e0b',
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1' } } },
      scales: {
        x: { stacked: true, beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#9aa4b2' } },
        y: { stacked: true, grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
      onClick: (_, elements) => {
        if (elements.length) jumpToThemeEvidence(activeThemes[elements[0].index].id);
      },
    },
  });

  const top6Themes = activeThemes.slice(0, 6);
  document.getElementById('regionMatrixHead').innerHTML =
    '<tr><th>Region</th><th class="num">90d Revs</th><th class="num">90d ★</th><th class="num">1–3★</th>' +
    top6Themes.map((t) => `<th class="num">${esc(t.short_label)}</th>`).join('') +
    '</tr>';

  document.getElementById('regionMatrixBody').innerHTML = d.regional_breakdown
    .map((r) => {
      const cells = top6Themes
        .map((t) => {
          const val = r.themes?.[t.id] || 0;
          const pct = r.r90_low13 ? Math.round((val / r.r90_low13) * 100) : 0;
          const bg = pct >= 30 ? 'rgba(227,31,45,0.32)' : pct >= 15 ? 'rgba(245,158,11,0.25)' : val > 0 ? 'rgba(148,163,184,0.14)' : 'transparent';
          return `<td class="num"><span class="heat-cell" style="background:${bg}">${val}</span></td>`;
        })
        .join('');
      return `<tr><td style="font-weight:700">${esc(r.region)}</td><td class="num">${r.r90_reviews}</td><td class="num"><span class="rating-chip ${ratingClass(r.r90_avg_rating)}">${r.r90_avg_rating.toFixed(2)}★</span></td><td class="num">${r.r90_low13}</td>${cells}</tr>`;
    })
    .join('');

  document.getElementById('formatMatrixHead').innerHTML =
    '<tr><th>Outlet Format</th><th class="num">Stores</th><th class="num">90d ★</th><th class="num">1–3★</th>' +
    top6Themes.map((t) => `<th class="num">${esc(t.short_label)}</th>`).join('') +
    '</tr>';

  document.getElementById('formatMatrixBody').innerHTML = d.format_breakdown
    .map((f) => {
      const cells = top6Themes
        .map((t) => {
          const val = f.themes?.[t.id] || 0;
          const pct = f.r90_low13 ? Math.round((val / f.r90_low13) * 100) : 0;
          const bg = pct >= 30 ? 'rgba(227,31,45,0.32)' : pct >= 15 ? 'rgba(245,158,11,0.25)' : val > 0 ? 'rgba(148,163,184,0.14)' : 'transparent';
          return `<td class="num"><span class="heat-cell" style="background:${bg}">${val}</span></td>`;
        })
        .join('');
      return `<tr><td style="font-weight:700">${esc(f.format)}</td><td class="num">${f.store_count}</td><td class="num"><span class="rating-chip ${ratingClass(f.r90_avg_rating)}">${f.r90_avg_rating.toFixed(2)}★</span></td><td class="num">${f.r90_low13}</td>${cells}</tr>`;
    })
    .join('');
}

function syncEvidenceControls() {
  document.getElementById('evSearch').value = state.evidenceFilter.search;
  document.getElementById('evRegion').value = state.evidenceFilter.region;
  document.getElementById('evFormat').value = state.evidenceFilter.format;
  document.getElementById('evTheme').value = state.evidenceFilter.theme;
  document.getElementById('evStar').value = state.evidenceFilter.star;
  document.getElementById('evReply').value = state.evidenceFilter.reply;
  document.getElementById('evStore').value = state.evidenceFilter.storeCode;
}

function renderEvidence() {
  const { search, region, format, theme, star, reply, storeCode } = state.evidenceFilter;
  const q = search.trim().toLowerCase();

  const filtered = state.data.evidence_feed.filter((e) => {
    if (region !== 'ALL' && e.region !== region) return false;
    if (format !== 'ALL' && e.format !== format) return false;
    if (theme !== 'ALL' && !e.tags.includes(theme)) return false;
    if (star !== 'ALL' && String(e.rating) !== star) return false;
    if (reply === 'YES' && !e.has_owner_reply) return false;
    if (reply === 'NO' && e.has_owner_reply) return false;
    if (storeCode !== 'ALL' && e.store_code !== storeCode) return false;
    if (q && !`${e.text} ${e.store_name} ${e.city} ${e.region}`.toLowerCase().includes(q)) return false;
    return true;
  });

  document.getElementById('evCountLabel').textContent = `Showing ${filtered.length} of ${state.data.evidence_feed.length} anonymized 90-day 1–3★ reviews`;

  const container = document.getElementById('evidenceList');
  if (!filtered.length) {
    container.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted)">No reviews match the current filters.</div>';
    return;
  }

  container.innerHTML = filtered
    .map((e) => {
      const starBadge =
        e.rating <= 2
          ? `<span class="badge badge-critical">${e.rating}★ Severe</span>`
          : '<span class="badge badge-watch">3★ Mixed</span>';
      const replyBadge = e.has_owner_reply
        ? '<span class="badge badge-healthy">Owner Replied</span>'
        : '<span class="badge badge-neutral">Unanswered</span>';
      const pills = e.tags.length
        ? e.tags.map((tid) => `<span class="theme-pill" data-theme="${esc(tid)}">${esc(THEME_MAP[tid]?.short_label || tid)}</span>`).join('')
        : '<span class="badge badge-neutral">No text / untagged</span>';
      const textBody = e.text ? esc(e.text) : '<em style="color:var(--text-dim)">[Star-only rating with no written comment]</em>';
      return `
        <article class="evidence-card">
          <div class="evidence-head">
            <div>
              <div class="evidence-store">${esc(e.store_name)}</div>
              <div class="evidence-meta">${esc(e.city)} · ${esc(e.format)} · Life ${e.store_rating.toFixed(1)}★ · ${esc(e.published_at || 'n/a')}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${starBadge}${replyBadge}</div>
          </div>
          <p class="evidence-text">${textBody}</p>
          <div class="evidence-foot">
            <div>${pills}</div>
            <a href="${esc(e.google_maps_url)}" target="_blank" rel="noopener" style="font-size:12px">Google Maps ↗</a>
          </div>
        </article>
      `;
    })
    .join('');
}

function wireEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.body.addEventListener('click', (e) => {
    const storeBtn = e.target.closest('[data-jump-store]');
    if (storeBtn) {
      jumpToStoreEvidence(storeBtn.dataset.jumpStore);
      return;
    }
    const themePill = e.target.closest('[data-theme]');
    if (themePill) {
      jumpToThemeEvidence(themePill.dataset.theme);
      return;
    }
    const kwPill = e.target.closest('[data-keyword]');
    if (kwPill) jumpToKeywordEvidence(kwPill.dataset.keyword);
  });

  document.getElementById('storeSearch').addEventListener('input', (e) => { state.storeFilter.search = e.target.value; renderStoresTable(); });
  document.getElementById('storeRegion').addEventListener('change', (e) => { state.storeFilter.region = e.target.value; renderStoresTable(); });
  document.getElementById('storeFormat').addEventListener('change', (e) => { state.storeFilter.format = e.target.value; renderStoresTable(); });
  document.getElementById('storeTier').addEventListener('change', (e) => { state.storeFilter.tier = e.target.value; renderStoresTable(); });
  document.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.storeFilter.sortKey === key) {
        state.storeFilter.sortDir = state.storeFilter.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.storeFilter.sortKey = key;
        state.storeFilter.sortDir = key.includes('rating') ? 'asc' : 'desc';
      }
      renderStoresTable();
    });
  });

  document.getElementById('evSearch').addEventListener('input', (e) => { state.evidenceFilter.search = e.target.value; renderEvidence(); });
  document.getElementById('evRegion').addEventListener('change', (e) => { state.evidenceFilter.region = e.target.value; renderEvidence(); });
  document.getElementById('evFormat').addEventListener('change', (e) => { state.evidenceFilter.format = e.target.value; renderEvidence(); });
  document.getElementById('evTheme').addEventListener('change', (e) => { state.evidenceFilter.theme = e.target.value; renderEvidence(); });
  document.getElementById('evStar').addEventListener('change', (e) => { state.evidenceFilter.star = e.target.value; renderEvidence(); });
  document.getElementById('evReply').addEventListener('change', (e) => { state.evidenceFilter.reply = e.target.value; renderEvidence(); });
  document.getElementById('evStore').addEventListener('change', (e) => { state.evidenceFilter.storeCode = e.target.value; renderEvidence(); });
  document.getElementById('evReset').addEventListener('click', () => {
    state.evidenceFilter = { search: '', region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', reply: 'ALL', storeCode: 'ALL' };
    syncEvidenceControls();
    renderEvidence();
  });
}

async function init() {
  try {
    const res = await fetch('data/dashboard-data.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.data = data;
    for (const t of data.themes) THEME_MAP[t.id] = t;

    renderHeaderAndHero(data);
    renderOverviewCharts(data);
    renderWatchlist(data);
    populateFilters(data);
    renderStoresTable();
    renderThemesTab(data);
    renderEvidence();
    wireEvents();
  } catch (err) {
    document.querySelector('.container').innerHTML = `
      <div class="card" style="border-color:var(--cb-red)">
        <h2 style="margin-bottom:8px">Unable to load dashboard data</h2>
        <p style="color:var(--text-muted)">Serve this folder over HTTP (e.g. <code>npx serve .</code> or GitHub Pages) so <code>data/dashboard-data.json</code> can load. Error: ${esc(err.message)}</p>
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', init);
