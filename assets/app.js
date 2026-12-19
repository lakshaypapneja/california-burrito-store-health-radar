/* California Burrito Store Health Radar — Interactive Frontend (Zero Backend) */

const state = {
  data: null,
  activeTab: 'overview',
  storeFilter: { search: '', region: 'ALL', format: 'ALL', tier: 'ALL', sortKey: 'google_rating', sortDir: 'asc' },
  evidenceFilter: { search: '', region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', storeCode: 'ALL' },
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
  if (r < 4.2) return 'rating-low';
  if (r <= 4.3) return 'rating-mid';
  return 'rating-high';
}

function tierBadge(tier) {
  if (tier === 'Critical') return '<span class="badge badge-critical">Critical</span>';
  if (tier === 'Watch') return '<span class="badge badge-watch">Watch</span>';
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
  state.evidenceFilter.storeCode = storeCode;
  state.evidenceFilter.region = 'ALL';
  state.evidenceFilter.format = 'ALL';
  state.evidenceFilter.theme = 'ALL';
  state.evidenceFilter.star = 'ALL';
  state.evidenceFilter.search = '';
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

function renderHeaderAndHero(d) {
  document.getElementById('snapshotMeta').textContent =
    `Live Census: ${d.meta.total_active_stores} active outlets · ${d.meta.total_lifetime_reviews.toLocaleString()} lifetime reviews · Snapshot ${d.meta.snapshot_date}`;

  const blr = d.regional_breakdown.find((r) => r.region === 'Bengaluru');
  const ncr = d.regional_breakdown.find((r) => r.region === 'Delhi NCR');
  const bom = d.regional_breakdown.find((r) => r.region === 'Mumbai');
  const expansionStores = d.meta.total_active_stores - blr.store_count;
  const topTheme = d.themes[0];
  const secondTheme = d.themes[1];
  const spread = (bom.weighted_rating - blr.weighted_rating).toFixed(2);
  const avgLowPerStore = (d.kpis.featured_low13_count / d.meta.total_active_stores).toFixed(1);

  document.getElementById('heroHeadline').textContent =
    `Embassy Tech Village Sits at 3.8★ (786 Reviews) — and Bengaluru Holds All 5 Sub-4.2★ Outlets`;

  document.getElementById('heroSummary').innerHTML = `
    While all <strong>${expansionStores} expansion outlets</strong> across Delhi NCR, Hyderabad, Chennai, Pune, and Mumbai have <strong>zero stores below 4.2★</strong> (a <strong>${spread}★ regional spread</strong> from Mumbai at <strong>${bom.weighted_rating}★</strong> and Delhi NCR at <strong>${ncr.weighted_rating}★</strong> down to Bengaluru at <strong>${blr.weighted_rating}★</strong>), <strong>100% of sub-4.2★ outlets (${blr.stores_below_42}/${d.kpis.stores_below_42})</strong> sit in Bengaluru—led by <strong>Embassy Tech Village (3.8★ across 786 reviews)</strong> and <strong>Banashankari (3.8★ across 118 reviews)</strong>.
    Across the 650-review featured corpus (<strong>n=${d.kpis.featured_low13_count}</strong> low-star reviews, avg <strong>${avgLowPerStore}/store</strong>), <strong>${topTheme.label} (${topTheme.pct_of_low13}%)</strong> and <strong>${secondTheme.label} (${secondTheme.pct_of_low13}%)</strong> dominate complaints—one a store-floor service failure, the other a deliberate margin trade-off.
  `;

  document.getElementById('kpiFleet').textContent = d.meta.total_active_stores;
  document.getElementById('kpiFleetSub').textContent = `${d.meta.regions_count} regions · ${d.meta.cities_count} cities · ${d.meta.total_lifetime_reviews.toLocaleString()} lifetime reviews`;

  document.getElementById('kpiRating').textContent = `${spread}★ Spread`;
  document.getElementById('kpiRatingSub').textContent = `Mumbai ${bom.weighted_rating}★ & NCR ${ncr.weighted_rating}★ vs. Bengaluru ${blr.weighted_rating}★ (Fleet ${d.kpis.weighted_lifetime_rating}★)`;

  document.getElementById('kpiCritical').textContent = `${d.kpis.stores_below_42} Below 4.2★`;
  document.getElementById('kpiCriticalSub').textContent = `All 5 in Bengaluru (0/78 in expansion) · ${d.kpis.critical_stores_count} Critical total`;

  document.getElementById('kpiCorpus').textContent = `n=${d.kpis.featured_low13_count} (1–3★)`;
  document.getElementById('kpiCorpusSub').textContent = `Avg ${avgLowPerStore}/store (5 featured/store) · ${d.kpis.featured_low12_count} severe 1–2★ · ${d.kpis.featured_theme_coverage_pct}% tagged`;
}

function renderOverviewCharts(d) {
  const chartText = '#9aa4b2';
  const gridColor = 'rgba(255,255,255,0.06)';

  // 1. Regional Weighted Rating
  const regCtx = document.getElementById('chartRegionRating');
  state.charts.region = new Chart(regCtx, {
    type: 'bar',
    data: {
      labels: d.regional_breakdown.map((r) => `${r.region} (${r.store_count})`),
      datasets: [
        {
          label: 'Weighted Rating (★)',
          data: d.regional_breakdown.map((r) => r.weighted_rating),
          backgroundColor: d.regional_breakdown.map((r) =>
            r.weighted_rating < 4.45 ? '#e31f2d' : r.weighted_rating < 4.55 ? '#f59e0b' : '#22c55e'
          ),
          borderRadius: 6,
          barThickness: 28,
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
              const r = d.regional_breakdown[ctx.dataIndex];
              return ` ${r.weighted_rating}★ weighted (${r.lifetime_reviews.toLocaleString()} reviews, ${r.stores_below_42} below 4.2★)`;
            },
          },
        },
      },
      scales: {
        x: { min: 4.2, max: 4.85, grid: { color: gridColor }, ticks: { color: chartText } },
        y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
    },
  });

  // 2. Format Comparison
  const fmtCtx = document.getElementById('chartFormatRating');
  state.charts.format = new Chart(fmtCtx, {
    type: 'bar',
    data: {
      labels: d.format_breakdown.map((f) => `${f.format} (${f.store_count})`),
      datasets: [
        {
          label: 'Weighted Rating (★)',
          data: d.format_breakdown.map((f) => f.weighted_rating),
          backgroundColor: ['#e31f2d', '#f59e0b', '#22c55e'],
          borderRadius: 6,
          barThickness: 36,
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
              const f = d.format_breakdown[ctx.dataIndex];
              return ` ${f.weighted_rating}★ (${f.lifetime_reviews.toLocaleString()} reviews, ${f.critical_stores} critical stores)`;
            },
          },
        },
      },
      scales: {
        y: { min: 4.2, max: 4.65, grid: { color: gridColor }, ticks: { color: chartText } },
        x: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
    },
  });

  // 3. Store Rating Distribution Histogram
  const histCtx = document.getElementById('chartRatingHist');
  state.charts.hist = new Chart(histCtx, {
    type: 'bar',
    data: {
      labels: d.kpis.store_rating_buckets.map((b) => b.label),
      datasets: [
        {
          label: 'Stores',
          data: d.kpis.store_rating_buckets.map((b) => b.count),
          backgroundColor: ['#dc2626', '#ef4444', '#f59e0b', '#84cc16', '#22c55e', '#10b981'],
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: chartText } },
        x: { grid: { display: false }, ticks: { color: '#e2e8f0' } },
      },
    },
  });

  // 4. Featured Corpus Theme Bar (Overview snapshot)
  const themeMiniCtx = document.getElementById('chartOverviewThemes');
  state.charts.overviewThemes = new Chart(themeMiniCtx, {
    type: 'bar',
    data: {
      labels: d.themes.map((t) => t.short_label),
      datasets: [
        {
          label: '1–3★ Mentions',
          data: d.themes.map((t) => t.count_13),
          backgroundColor: d.themes.map((t) => t.color),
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
              const t = d.themes[ctx.dataIndex];
              return ` n=${t.count_13} (${t.pct_of_low13}% of 1–3★ reviews · ${t.count_12} severe 1–2★)`;
            },
          },
        },
      },
      scales: {
        x: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: chartText } },
        y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { size: 12 } } },
      },
      onClick: (_, elements) => {
        if (elements.length) {
          const t = d.themes[elements[0].index];
          jumpToThemeEvidence(t.id);
        }
      },
    },
  });
}

function renderWatchlist(d) {
  const tbody = document.getElementById('watchlistBody');
  tbody.innerHTML = d.priority_watchlist
    .map((s) => {
      const themesHtml = s.top_themes.length
        ? s.top_themes
            .map((t) => `<span class="theme-pill" data-theme="${esc(t.id)}">${esc(THEME_MAP[t.id]?.short_label || t.id)} (${t.count})</span>`)
            .join('')
        : '<span style="color:var(--text-dim)">No tagged low-star</span>';
      return `
        <tr>
          <td>
            <div style="font-weight:700;color:var(--text)">${esc(s.short_name)}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${esc(s.city)} · ${esc(s.store_code)}</div>
          </td>
          <td><span class="badge badge-neutral">${esc(s.format)}</span></td>
          <td class="num"><span class="rating-chip ${ratingClass(s.google_rating)}">${s.google_rating.toFixed(1)}★</span></td>
          <td class="num">${s.google_review_count.toLocaleString()}</td>
          <td class="num">${s.featured_low12_count} / ${s.featured_reviews_count}</td>
          <td>${tierBadge(s.risk_tier)}</td>
          <td>${themesHtml}</td>
          <td class="num">
            <button class="btn-link" data-jump-store="${esc(s.store_code)}">Reviews →</button>
          </td>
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
    d.themes.map((t) => `<option value="${esc(t.id)}">${esc(t.short_label)} (n=${t.count_13})</option>`).join('');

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
    if (q && !`${s.short_name} ${s.name} ${s.city} ${s.region} ${s.address} ${s.store_code}`.toLowerCase().includes(q)) {
      return false;
    }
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

  const tbody = document.getElementById('storesTableBody');
  tbody.innerHTML = list
    .map((s) => {
      const themesHtml = s.top_themes.length
        ? s.top_themes
            .map((t) => `<span class="theme-pill" data-theme="${esc(t.id)}">${esc(THEME_MAP[t.id]?.short_label || t.id)}</span>`)
            .join('')
        : '<span style="color:var(--text-dim)">—</span>';
      return `
        <tr>
          <td>
            <div style="font-weight:700">${esc(s.short_name)}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${esc(s.city)}, ${esc(s.state)} · ${esc(s.store_code)}</div>
          </td>
          <td>${esc(s.region)}</td>
          <td><span class="badge badge-neutral">${esc(s.format)}</span></td>
          <td class="num"><span class="rating-chip ${ratingClass(s.google_rating)}">${s.google_rating.toFixed(1)}★</span></td>
          <td class="num">${s.google_review_count.toLocaleString()}</td>
          <td class="num">${s.featured_low13_count} (${s.featured_low12_count} 1–2★)</td>
          <td>${tierBadge(s.risk_tier)}</td>
          <td>${themesHtml}</td>
          <td class="num" style="white-space:nowrap">
            ${s.featured_low13_count > 0 ? `<button class="btn-link" data-jump-store="${esc(s.store_code)}">Evidence</button> · ` : ''}
            <a href="${esc(s.google_maps_url)}" target="_blank" rel="noopener">Maps ↗</a>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderThemesTab(d) {
  // Full Theme Chart
  const ctx = document.getElementById('chartThemesFull');
  state.charts.themesFull = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: d.themes.map((t) => t.label),
      datasets: [
        {
          label: 'Severe 1–2★ Reviews',
          data: d.themes.map((t) => t.count_12),
          backgroundColor: '#e31f2d',
          borderRadius: 4,
        },
        {
          label: '3★ Reviews',
          data: d.themes.map((t) => t.count_13 - t.count_12),
          backgroundColor: '#f59e0b',
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#cbd5e1' } },
      },
      scales: {
        x: { stacked: true, beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#9aa4b2' } },
        y: { stacked: true, grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: '600' } } },
      },
      onClick: (_, elements) => {
        if (elements.length) jumpToThemeEvidence(d.themes[elements[0].index].id);
      },
    },
  });

  // Regional Theme Matrix
  const regHead = document.getElementById('regionMatrixHead');
  const regBody = document.getElementById('regionMatrixBody');
  const top6Themes = d.themes.slice(0, 6);
  regHead.innerHTML =
    '<tr><th>Region</th><th class="num">Stores</th><th class="num">1–3★ Sample</th>' +
    top6Themes.map((t) => `<th class="num">${esc(t.short_label)}</th>`).join('') +
    '</tr>';

  regBody.innerHTML = d.regional_breakdown
    .map((r) => {
      const cells = top6Themes
        .map((t) => {
          const val = r.themes?.[t.id] || 0;
          const pct = r.featured_low13 ? Math.round((val / r.featured_low13) * 100) : 0;
          const bg =
            pct >= 40
              ? 'rgba(227,31,45,0.32)'
              : pct >= 20
              ? 'rgba(245,158,11,0.25)'
              : val > 0
              ? 'rgba(148,163,184,0.14)'
              : 'transparent';
          return `<td class="num"><span class="heat-cell" style="background:${bg}">${val}</span></td>`;
        })
        .join('');
      return `<tr><td style="font-weight:700">${esc(r.region)}</td><td class="num">${r.store_count}</td><td class="num">${r.featured_low13}</td>${cells}</tr>`;
    })
    .join('');

  // Format Theme Matrix
  const fmtHead = document.getElementById('formatMatrixHead');
  const fmtBody = document.getElementById('formatMatrixBody');
  fmtHead.innerHTML =
    '<tr><th>Outlet Format</th><th class="num">Stores</th><th class="num">Weighted ★</th><th class="num">1–3★ Sample</th>' +
    top6Themes.map((t) => `<th class="num">${esc(t.short_label)}</th>`).join('') +
    '</tr>';

  fmtBody.innerHTML = d.format_breakdown
    .map((f) => {
      const cells = top6Themes
        .map((t) => {
          const val = f.themes?.[t.id] || 0;
          const pct = f.featured_low13 ? Math.round((val / f.featured_low13) * 100) : 0;
          const bg =
            pct >= 40
              ? 'rgba(227,31,45,0.32)'
              : pct >= 20
              ? 'rgba(245,158,11,0.25)'
              : val > 0
              ? 'rgba(148,163,184,0.14)'
              : 'transparent';
          return `<td class="num"><span class="heat-cell" style="background:${bg}">${val}</span></td>`;
        })
        .join('');
      return `<tr><td style="font-weight:700">${esc(f.format)}</td><td class="num">${f.store_count}</td><td class="num"><span class="rating-chip ${ratingClass(f.weighted_rating)}">${f.weighted_rating.toFixed(2)}★</span></td><td class="num">${f.featured_low13}</td>${cells}</tr>`;
    })
    .join('');
}

function syncEvidenceControls() {
  document.getElementById('evSearch').value = state.evidenceFilter.search;
  document.getElementById('evRegion').value = state.evidenceFilter.region;
  document.getElementById('evFormat').value = state.evidenceFilter.format;
  document.getElementById('evTheme').value = state.evidenceFilter.theme;
  document.getElementById('evStar').value = state.evidenceFilter.star;
  document.getElementById('evStore').value = state.evidenceFilter.storeCode;
}

function renderEvidence() {
  const { search, region, format, theme, star, storeCode } = state.evidenceFilter;
  const q = search.trim().toLowerCase();

  const filtered = state.data.evidence_feed.filter((e) => {
    if (region !== 'ALL' && e.region !== region) return false;
    if (format !== 'ALL' && e.format !== format) return false;
    if (theme !== 'ALL' && !e.tags.includes(theme)) return false;
    if (star !== 'ALL' && String(e.rating) !== star) return false;
    if (storeCode !== 'ALL' && e.store_code !== storeCode) return false;
    if (q && !`${e.text} ${e.store_name} ${e.city} ${e.region}`.toLowerCase().includes(q)) return false;
    return true;
  });

  document.getElementById('evCountLabel').textContent = `Showing ${filtered.length} of ${state.data.evidence_feed.length} anonymized 1–3★ featured reviews`;

  const container = document.getElementById('evidenceList');
  if (!filtered.length) {
    container.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted)">No reviews match the current filters.</div>';
    return;
  }

  container.innerHTML = filtered
    .map((e) => {
      const starBadge =
        e.rating === 1
          ? '<span class="badge badge-critical">1★ Severe</span>'
          : e.rating === 2
          ? '<span class="badge badge-critical">2★ Low</span>'
          : '<span class="badge badge-watch">3★ Mixed</span>';
      const pills = e.tags.length
        ? e.tags.map((tid) => `<span class="theme-pill" data-theme="${esc(tid)}">${esc(THEME_MAP[tid]?.short_label || tid)}</span>`).join('')
        : '<span class="badge badge-neutral">Untagged</span>';
      return `
        <article class="evidence-card">
          <div class="evidence-head">
            <div>
              <div class="evidence-store">${esc(e.store_name)}</div>
              <div class="evidence-meta">${esc(e.city)} · ${esc(e.format)} · Store ${e.store_rating.toFixed(1)}★ · ${esc(e.published_at || 'n/a')}</div>
            </div>
            ${starBadge}
          </div>
          <p class="evidence-text">${esc(e.text)}</p>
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

  // Delegated clicks for jump buttons & theme pills
  document.body.addEventListener('click', (e) => {
    const storeBtn = e.target.closest('[data-jump-store]');
    if (storeBtn) {
      jumpToStoreEvidence(storeBtn.dataset.jumpStore);
      return;
    }
    const themePill = e.target.closest('[data-theme]');
    if (themePill) {
      jumpToThemeEvidence(themePill.dataset.theme);
    }
  });

  // Store filters
  document.getElementById('storeSearch').addEventListener('input', (e) => {
    state.storeFilter.search = e.target.value;
    renderStoresTable();
  });
  document.getElementById('storeRegion').addEventListener('change', (e) => {
    state.storeFilter.region = e.target.value;
    renderStoresTable();
  });
  document.getElementById('storeFormat').addEventListener('change', (e) => {
    state.storeFilter.format = e.target.value;
    renderStoresTable();
  });
  document.getElementById('storeTier').addEventListener('change', (e) => {
    state.storeFilter.tier = e.target.value;
    renderStoresTable();
  });
  document.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.storeFilter.sortKey === key) {
        state.storeFilter.sortDir = state.storeFilter.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.storeFilter.sortKey = key;
        state.storeFilter.sortDir = key === 'google_rating' ? 'asc' : 'desc';
      }
      renderStoresTable();
    });
  });

  // Evidence filters
  document.getElementById('evSearch').addEventListener('input', (e) => {
    state.evidenceFilter.search = e.target.value;
    renderEvidence();
  });
  document.getElementById('evRegion').addEventListener('change', (e) => {
    state.evidenceFilter.region = e.target.value;
    renderEvidence();
  });
  document.getElementById('evFormat').addEventListener('change', (e) => {
    state.evidenceFilter.format = e.target.value;
    renderEvidence();
  });
  document.getElementById('evTheme').addEventListener('change', (e) => {
    state.evidenceFilter.theme = e.target.value;
    renderEvidence();
  });
  document.getElementById('evStar').addEventListener('change', (e) => {
    state.evidenceFilter.star = e.target.value;
    renderEvidence();
  });
  document.getElementById('evStore').addEventListener('change', (e) => {
    state.evidenceFilter.storeCode = e.target.value;
    renderEvidence();
  });
  document.getElementById('evReset').addEventListener('click', () => {
    state.evidenceFilter = { search: '', region: 'ALL', format: 'ALL', theme: 'ALL', star: 'ALL', storeCode: 'ALL' };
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
