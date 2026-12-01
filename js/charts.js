/**
 * DompetKu — Custom SVG Charts (Zero external chart libraries)
 * - Donut chart: Alokasi 50/30/20 (stroke draw animation + legend)
 * - Bar chart: Pemasukan vs Pengeluaran per bulan
 * - Line chart: Tren pengeluaran 6 bulan terakhir (smooth bezier + area gradient)
 */

import { POT_META } from './calculator.js';
import { escapeHtml, formatCompactRupiah, formatRupiah } from './utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Show floating chart tooltip near pointer.
 */
function showTooltip(event, html) {
  const tooltip = document.getElementById('chart-tooltip');
  if (!tooltip) return;
  tooltip.innerHTML = html;
  tooltip.classList.add('is-visible');

  const pad = 12;
  const rect = tooltip.getBoundingClientRect();
  let x = event.clientX + pad;
  let y = event.clientY - rect.height - pad;

  if (x + rect.width > window.innerWidth - 8) {
    x = event.clientX - rect.width - pad;
  }
  if (y < 8) {
    y = event.clientY + pad;
  }
  tooltip.style.left = `${Math.max(8, x)}px`;
  tooltip.style.top = `${Math.max(8, y)}px`;
}

function hideTooltip() {
  const tooltip = document.getElementById('chart-tooltip');
  if (tooltip) tooltip.classList.remove('is-visible');
}

/**
 * Create an SVG element with attributes.
 */
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * Render Donut Chart for 50/30/20 Allocation Composition.
 * @param {HTMLElement} container
 * @param {Record<'needs'|'wants'|'savings', { allocated: number, spent: number, balance: number }>} pots
 * @param {number} totalIncome
 */
export function renderDonutChart(container, pots, totalIncome) {
  if (!container) return;
  container.innerHTML = '';

  const segments = ['needs', 'wants', 'savings'].map((key) => ({
    key,
    name: POT_META[key].shortName,
    value: Math.max(0, pots[key]?.allocated || 0),
    color: POT_META[key].color,
    gradientEnd: POT_META[key].gradientEnd
  }));

  const totalAllocated = segments.reduce((sum, s) => sum + s.value, 0);

  if (totalAllocated <= 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 24px 12px;">
        <svg viewBox="0 0 120 120" style="width:84px;height:84px;" aria-hidden="true">
          <circle cx="60" cy="60" r="42" fill="none" stroke="var(--surface-3)" stroke-width="14"/>
          <circle cx="60" cy="60" r="42" fill="none" stroke="var(--needs-start)" stroke-width="14" stroke-dasharray="40 224" stroke-linecap="round" opacity="0.45"/>
        </svg>
        <p class="text-xs text-muted">Catat pemasukan untuk melihat komposisi donut 50/30/20.</p>
      </div>
    `;
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'chart-donut-wrap';
  wrap.style.width = '100%';

  const size = 196;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 70;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${size} ${size}`,
    width: size,
    height: size,
    role: 'img',
    'aria-label': 'Grafik donat komposisi alokasi 50/30/20'
  });

  // Track background circle
  svg.appendChild(svgEl('circle', {
    cx,
    cy,
    r: radius,
    fill: 'none',
    stroke: 'var(--surface-3)',
    'stroke-width': strokeWidth
  }));

  let offsetAccumulator = 0;
  const ringCircles = [];

  segments.forEach((seg) => {
    if (seg.value <= 0) return;
    const fraction = seg.value / totalAllocated;
    const segLen = fraction * circumference;
    const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
    const drawLen = Math.max(1, segLen - gap);

    const circle = svgEl('circle', {
      cx,
      cy,
      r: radius,
      fill: 'none',
      stroke: seg.color,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'butt',
      'stroke-dasharray': `0 ${circumference}`,
      'stroke-dashoffset': -(offsetAccumulator),
      transform: `rotate(-90 ${cx} ${cy})`,
      style: 'transition: stroke-dasharray 820ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 180ms ease; cursor: pointer;'
    });

    const pct = Math.round(fraction * 100);
    circle.addEventListener('mousemove', (e) => {
      circle.setAttribute('stroke-width', String(strokeWidth + 4));
      showTooltip(
        e,
        `<strong>${escapeHtml(seg.name)} (${pct}%)</strong><br/><span class="tabular-nums">${escapeHtml(formatRupiah(seg.value))}</span>`
      );
    });
    circle.addEventListener('mouseleave', () => {
      circle.setAttribute('stroke-width', String(strokeWidth));
      hideTooltip();
    });

    svg.appendChild(circle);
    ringCircles.push({ circle, drawLen });
    offsetAccumulator += segLen;
  });

  // Center labels
  const centerTop = svgEl('text', {
    x: cx,
    y: cy - 6,
    'text-anchor': 'middle',
    fill: 'var(--text-muted)',
    'font-size': '11',
    'font-weight': '600'
  });
  centerTop.textContent = 'Total Masuk';

  const centerVal = svgEl('text', {
    x: cx,
    y: cy + 14,
    'text-anchor': 'middle',
    fill: 'var(--text-primary)',
    'font-size': '14',
    'font-weight': '800',
    class: 'tabular-nums'
  });
  centerVal.textContent = formatCompactRupiah(totalIncome || totalAllocated);

  svg.appendChild(centerTop);
  svg.appendChild(centerVal);
  wrap.appendChild(svg);

  // Legend
  const legend = document.createElement('div');
  legend.className = 'chart-legend';
  segments.forEach((seg) => {
    const pct = Math.round((seg.value / totalAllocated) * 100);
    const row = document.createElement('div');
    row.className = 'legend-item';
    row.innerHTML = `
      <div class="legend-left">
        <span class="legend-dot" style="background: ${seg.color}"></span>
        <span class="font-semibold">${escapeHtml(seg.name)} <span class="text-muted">(${pct}%)</span></span>
      </div>
      <span class="font-bold tabular-nums">${escapeHtml(formatRupiah(seg.value))}</span>
    `;
    legend.appendChild(row);
  });
  wrap.appendChild(legend);
  container.appendChild(wrap);

  // Trigger draw animation on next frame
  requestAnimationFrame(() => {
    ringCircles.forEach(({ circle, drawLen }) => {
      circle.setAttribute('stroke-dasharray', `${drawLen} ${circumference}`);
    });
  });
}

/**
 * Render Grouped Bar Chart: Pemasukan vs Pengeluaran per bulan.
 * @param {HTMLElement} container
 * @param {Array<{ label: string, income: number, expense: number }>} series
 */
export function renderBarChart(container, series) {
  if (!container) return;
  container.innerHTML = '';

  const maxVal = Math.max(
    100_000,
    ...series.flatMap((d) => [d.income, d.expense])
  );

  const width = 560;
  const height = 240;
  const pad = { top: 18, right: 16, bottom: 36, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    style: 'width: 100%; height: auto; overflow: visible;',
    role: 'img',
    'aria-label': 'Grafik batang pemasukan versus pengeluaran per bulan'
  });

  // Gridlines (4 levels)
  const ticks = 4;
  for (let i = 0; i <= ticks; i += 1) {
    const val = (maxVal / ticks) * i;
    const y = pad.top + plotH - (i / ticks) * plotH;
    svg.appendChild(svgEl('line', {
      x1: pad.left,
      y1: y,
      x2: width - pad.right,
      y2: y,
      stroke: 'var(--chart-grid)',
      'stroke-dasharray': i === 0 ? 'none' : '4 4'
    }));

    const label = svgEl('text', {
      x: pad.left - 8,
      y: y + 4,
      'text-anchor': 'end',
      fill: 'var(--text-muted)',
      'font-size': '10',
      'font-weight': '600'
    });
    label.textContent = formatCompactRupiah(val);
    svg.appendChild(label);
  }

  const groupW = plotW / Math.max(1, series.length);
  const barW = Math.min(18, Math.max(8, groupW * 0.28));
  const gap = 4;
  const animatedBars = [];

  series.forEach((item, idx) => {
    const centerX = pad.left + groupW * idx + groupW / 2;
    const incH = (item.income / maxVal) * plotH;
    const expH = (item.expense / maxVal) * plotH;
    const baseY = pad.top + plotH;

    const incBar = svgEl('rect', {
      x: centerX - barW - gap / 2,
      y: baseY,
      width: barW,
      height: 0,
      rx: 4,
      fill: '#14C38E',
      style: 'transition: height 650ms cubic-bezier(0.22, 1, 0.36, 1), y 650ms cubic-bezier(0.22, 1, 0.36, 1); cursor: pointer;'
    });

    const expBar = svgEl('rect', {
      x: centerX + gap / 2,
      y: baseY,
      width: barW,
      height: 0,
      rx: 4,
      fill: '#FF5E8A',
      style: 'transition: height 650ms cubic-bezier(0.22, 1, 0.36, 1) 80ms, y 650ms cubic-bezier(0.22, 1, 0.36, 1) 80ms; cursor: pointer;'
    });

    const bindHover = (el) => {
      el.addEventListener('mousemove', (e) => {
        showTooltip(
          e,
          `<strong>${escapeHtml(item.label)}</strong><br/>` +
          `<span style="color:#34D399">Masuk: ${escapeHtml(formatRupiah(item.income))}</span><br/>` +
          `<span style="color:#FF8EA6">Keluar: ${escapeHtml(formatRupiah(item.expense))}</span>`
        );
      });
      el.addEventListener('mouseleave', hideTooltip);
    };
    bindHover(incBar);
    bindHover(expBar);

    svg.appendChild(incBar);
    svg.appendChild(expBar);

    animatedBars.push({ el: incBar, h: Math.max(incH, item.income > 0 ? 3 : 0), baseY });
    animatedBars.push({ el: expBar, h: Math.max(expH, item.expense > 0 ? 3 : 0), baseY });

    const xLabel = svgEl('text', {
      x: centerX,
      y: height - 10,
      'text-anchor': 'middle',
      fill: 'var(--text-muted)',
      'font-size': '11',
      'font-weight': '600'
    });
    xLabel.textContent = item.label;
    svg.appendChild(xLabel);
  });

  const wrapper = document.createElement('div');
  wrapper.style.width = '100%';
  wrapper.appendChild(svg);

  // Legend pill row
  const legendRow = document.createElement('div');
  legendRow.style.cssText = 'display:flex;justify-content:flex-end;gap:16px;margin-top:8px;font-size:12px;color:var(--text-secondary);';
  legendRow.innerHTML = `
    <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-dot" style="background:#14C38E"></span>Pemasukan</span>
    <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-dot" style="background:#FF5E8A"></span>Pengeluaran</span>
  `;
  wrapper.appendChild(legendRow);
  container.appendChild(wrapper);

  requestAnimationFrame(() => {
    animatedBars.forEach(({ el, h, baseY }) => {
      el.setAttribute('height', String(h));
      el.setAttribute('y', String(baseY - h));
    });
  });
}

/**
 * Render Smooth Line Chart: Tren pengeluaran 6 bulan terakhir.
 * @param {HTMLElement} container
 * @param {Array<{ label: string, expense: number, needsSpent: number, wantsSpent: number }>} series
 */
export function renderLineChart(container, series) {
  if (!container) return;
  container.innerHTML = '';

  const maxVal = Math.max(100_000, ...series.map((d) => d.expense));
  const width = 560;
  const height = 230;
  const pad = { top: 20, right: 20, bottom: 34, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    style: 'width: 100%; height: auto; overflow: visible;',
    role: 'img',
    'aria-label': 'Grafik garis tren pengeluaran 6 bulan terakhir'
  });

  // Area gradient def
  const defs = svgEl('defs');
  const gradId = `lineAreaGrad-${Math.random().toString(36).slice(2, 7)}`;
  const grad = svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
  grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#4F7CFF', 'stop-opacity': '0.35' }));
  grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#4F7CFF', 'stop-opacity': '0.0' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Horizontal gridlines
  const ticks = 4;
  for (let i = 0; i <= ticks; i += 1) {
    const val = (maxVal / ticks) * i;
    const y = pad.top + plotH - (i / ticks) * plotH;
    svg.appendChild(svgEl('line', {
      x1: pad.left,
      y1: y,
      x2: width - pad.right,
      y2: y,
      stroke: 'var(--chart-grid)',
      'stroke-dasharray': i === 0 ? 'none' : '4 4'
    }));

    const label = svgEl('text', {
      x: pad.left - 8,
      y: y + 4,
      'text-anchor': 'end',
      fill: 'var(--text-muted)',
      'font-size': '10',
      'font-weight': '600'
    });
    label.textContent = formatCompactRupiah(val);
    svg.appendChild(label);
  }

  const count = Math.max(1, series.length);
  const points = series.map((item, i) => {
    const x = count === 1 ? pad.left + plotW / 2 : pad.left + (plotW / (count - 1)) * i;
    const y = pad.top + plotH - (item.expense / maxVal) * plotH;
    return { x, y, item };
  });

  // Smooth cubic bezier path builder
  let linePath = '';
  points.forEach((pt, idx) => {
    if (idx === 0) {
      linePath += `M ${pt.x} ${pt.y}`;
    } else {
      const prev = points[idx - 1];
      const cpX = (prev.x + pt.x) / 2;
      linePath += ` C ${cpX} ${prev.y}, ${cpX} ${pt.y}, ${pt.x} ${pt.y}`;
    }
  });

  const baseLineY = pad.top + plotH;
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${baseLineY} L ${points[0].x} ${baseLineY} Z`
    : '';

  if (areaPath) {
    const areaEl = svgEl('path', {
      d: areaPath,
      fill: `url(#${gradId})`,
      opacity: '0',
      style: 'transition: opacity 700ms ease 180ms;'
    });
    svg.appendChild(areaEl);
    requestAnimationFrame(() => areaEl.setAttribute('opacity', '1'));
  }

  const strokePath = svgEl('path', {
    d: linePath,
    fill: 'none',
    stroke: '#4F7CFF',
    'stroke-width': '3',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });
  svg.appendChild(strokePath);

  // Animate stroke drawing
  const totalLength = typeof strokePath.getTotalLength === 'function' ? strokePath.getTotalLength() : 800;
  strokePath.setAttribute('stroke-dasharray', String(totalLength));
  strokePath.setAttribute('stroke-dashoffset', String(totalLength));
  strokePath.style.transition = 'stroke-dashoffset 850ms cubic-bezier(0.22, 1, 0.36, 1)';
  requestAnimationFrame(() => {
    strokePath.setAttribute('stroke-dashoffset', '0');
  });

  // Data points & X-axis labels
  points.forEach(({ x, y, item }) => {
    const dot = svgEl('circle', {
      cx: x,
      cy: y,
      r: '5',
      fill: 'var(--surface-1)',
      stroke: '#4F7CFF',
      'stroke-width': '3',
      style: 'cursor: pointer; transition: r 150ms ease;'
    });

    dot.addEventListener('mousemove', (e) => {
      dot.setAttribute('r', '7');
      showTooltip(
        e,
        `<strong>${escapeHtml(item.label)}</strong><br/>` +
        `Total Keluar: <strong>${escapeHtml(formatRupiah(item.expense))}</strong><br/>` +
        `<span style="color:#84ADFF">Needs: ${escapeHtml(formatRupiah(item.needsSpent))}</span> • ` +
        `<span style="color:#FF8EA6">Wants: ${escapeHtml(formatRupiah(item.wantsSpent))}</span>`
      );
    });
    dot.addEventListener('mouseleave', () => {
      dot.setAttribute('r', '5');
      hideTooltip();
    });
    svg.appendChild(dot);

    const xLabel = svgEl('text', {
      x,
      y: height - 8,
      'text-anchor': 'middle',
      fill: 'var(--text-muted)',
      'font-size': '11',
      'font-weight': '600'
    });
    xLabel.textContent = item.label;
    svg.appendChild(xLabel);
  });

  container.appendChild(svg);
}
