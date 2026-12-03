/* Lightweight SVG charts (no external libraries). */
'use strict';

const C = {
  red: '#D6102D', char: '#343A42', green: '#12804A', amber: '#E59A1E', bad: '#C81E1E', blue: '#2257D6', grey: '#C3C8CF', faint: '#E4E7EB',
};

const Charts = {
  bar(data, o = {}) {
    const W = 560, H = o.h || 200, pl = 34, pr = 8, pt = 16, pb = 30;
    const max = o.max || Math.max(1, ...data.map(d => d.value)) * 1.15;
    const iw = W - pl - pr, ih = H - pt - pb, bw = iw / data.length;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = pt + ih - (ih * i) / 4, v = (max * i) / 4;
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="${C.faint}" stroke-width="1"/>`;
      g += `<text x="${pl - 6}" y="${y + 3.5}" font-size="10" fill="#8A919B" text-anchor="end">${o.money ? '£' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)) : Math.round(v)}${o.unit || ''}</text>`;
    }
    data.forEach((d, i) => {
      const h = Math.max(0, (d.value / max) * ih), x = pl + i * bw + bw * 0.18, w = bw * 0.64, y = pt + ih - h;
      const col = d.color || o.color || C.red;
      g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${col}"><title>${esc(d.label)}: ${esc(d.display || d.value)}</title></rect>`;
      g += `<text x="${x + w / 2}" y="${y - 4}" font-size="10.5" font-weight="700" fill="#3F4650" text-anchor="middle">${esc(d.display != null ? d.display : d.value)}</text>`;
      g += `<text x="${x + w / 2}" y="${H - 10}" font-size="10" fill="#6B7280" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || 'Bar chart')}">${g}</svg>`;
  },

  line(labels, series, o = {}) {
    const W = 560, H = o.h || 210, pl = 34, pr = 12, pt = 16, pb = 30;
    const all = series.flatMap(s => s.values);
    const max = o.max || Math.max(1, ...all) * 1.1, min = o.min || 0;
    const iw = W - pl - pr, ih = H - pt - pb;
    const X = i => pl + (labels.length === 1 ? iw / 2 : (iw * i) / (labels.length - 1));
    const Y = v => pt + ih - ((v - min) / (max - min)) * ih;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4, y = Y(v);
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="${C.faint}"/>`;
      g += `<text x="${pl - 6}" y="${y + 3.5}" font-size="10" fill="#8A919B" text-anchor="end">${Math.round(v)}${o.unit || ''}</text>`;
    }
    labels.forEach((l, i) => { const anc = i === labels.length - 1 && labels.length > 1 ? 'end' : i === 0 && labels.length > 1 ? 'start' : 'middle'; g += `<text x="${X(i) + (anc === 'end' ? 4 : anc === 'start' ? -4 : 0)}" y="${H - 10}" font-size="10" fill="#6B7280" text-anchor="${anc}">${esc(l)}</text>`; });
    if (o.marker != null) {
      const x = X(o.marker);
      g += `<line x1="${x}" x2="${x}" y1="${pt}" y2="${pt + ih}" stroke="${C.char}" stroke-dasharray="3 3"/><text x="${x + 4}" y="${pt + 9}" font-size="9.5" fill="#3F4650">${esc(o.markerLabel || '')}</text>`;
    }
    series.forEach(s => {
      const pts = s.values.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
      if (s.area) g += `<polygon points="${X(0)},${Y(min)} ${pts} ${X(s.values.length - 1)},${Y(min)}" fill="${s.color}" opacity=".08"/>`;
      g += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
      s.values.forEach((v, i) => {
        const last = i === s.values.length - 1;
        g += `<circle cx="${X(i)}" cy="${Y(v)}" r="${last ? 4.5 : 3}" fill="${last ? s.color : '#fff'}" stroke="${s.color}" stroke-width="2"><title>${esc(s.name)} – ${esc(labels[i])}: ${v}${o.unit || ''}</title></circle>`;
      });
      const lv = s.values[s.values.length - 1];
      g += `<text x="${X(s.values.length - 1) - 6}" y="${Y(lv) - 9}" font-size="10.5" font-weight="700" fill="${s.color}" text-anchor="end">${lv}${o.unit || ''}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || 'Line chart')}">${g}</svg>`;
  },

  donut(segs, center, sub, size = 150) {
    const total = segs.reduce((a, s) => a + s.value, 0) || 1;
    const r = 56, cx = 75, cy = 75, sw = 18, circ = 2 * Math.PI * r;
    let off = 0, g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.faint}" stroke-width="${sw}"/>`;
    segs.forEach(s => {
      const len = (s.value / total) * circ;
      if (len > 0) g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${sw}" stroke-dasharray="${Math.max(0, len - 1.5)} ${circ}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(s.label)}: ${s.value}</title></circle>`;
      off += len;
    });
    g += `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="24" font-weight="800" fill="#1E2227">${esc(center)}</text>`;
    if (sub) g += `<text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="10" fill="#6B7280">${esc(sub)}</text>`;
    const legend = segs.map(s => `<div><i style="background:${s.color}"></i>${esc(s.label)}<b>${s.value}</b></div>`).join('');
    return `<div class="donut-wrap"><svg width="${size}" height="${size}" viewBox="0 0 150 150" role="img" aria-label="Donut chart">${g}</svg><div class="donut-legend">${legend}</div></div>`;
  },

  gauge(value, label) {
    const v = Math.max(0, Math.min(100, value));
    const col = v >= 85 ? C.green : v >= 65 ? C.amber : C.bad;
    const r = 70, cx = 90, cy = 88, circ = Math.PI * r;
    return `<svg class="chart" viewBox="0 0 180 104" style="max-width:240px;margin:0 auto" role="img" aria-label="${esc(label)} ${v}%">
      <path d="M20 88 A70 70 0 0 1 160 88" fill="none" stroke="${C.faint}" stroke-width="14" stroke-linecap="round"/>
      <path d="M20 88 A70 70 0 0 1 160 88" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(v / 100) * circ} ${circ}"/>
      <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="28" font-weight="800" fill="#1E2227">${v}%</text>
      <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="10" fill="#6B7280">${esc(label)}</text></svg>`;
  },

  hbars(data, o = {}) {
    const max = o.max || Math.max(1, ...data.map(d => d.value));
    return `<div class="hbars">${data.map(d => {
      const p = Math.round((d.value / max) * 100);
      const cls = d.cls || (o.rag ? (d.value >= 85 ? '' : d.value >= 65 ? 'amber' : 'red') : '');
      return `<div class="hb"><span class="lb" title="${esc(d.label)}">${esc(d.label)}</span><div class="bar"><i class="${cls}" style="width:${p}%"></i></div><span class="vl">${d.value}${o.unit || ''}</span></div>`;
    }).join('')}</div>`;
  },
};
