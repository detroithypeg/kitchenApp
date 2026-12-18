// ===== app4.js: смета (расчёт себестоимости) =====
// ВАЖНО: цены по умолчанию условные. Замените их своими на вкладке «Цены».

const PRICE_DEFS = [
  ['Материалы', [
    ['waste', 'Отходы раскроя', '%', 12],
    ['ldsp_body', 'ЛДСП 16 мм (корпус)', 'м²', 800],
    ['front_ldsp', 'Фасады: ЛДСП 16 мм', 'м²', 800],
    ['front_film', 'Фасады: МДФ в плёнке', 'м²', 5000],
    ['front_enamel', 'Фасады: МДФ эмаль (условная цена)', 'м²', 6500],
    ['front_panel_egger', 'Фасады: МДФ панели Egger', 'м²', 3000],
    ['front_panel_agt', 'Фасады: МДФ панели AGT', 'м²', 3000],
    ['front_wood', 'Фасады: массив', 'м²', 14000],
    ['hdf', 'ЛХДФ 3 мм (задняя стенка)', 'м²', 200],
    ['cut_body', 'Распил и кромление корпуса', 'м²', 1000],
    ['cut_front', 'Распил и кромка фасадов (ЛДСП и МДФ панели)', 'м²', 1000]
  ]],
  ['Фурнитура', [
    ['hinge', 'Петля с доводчиком (универсальная)', 'шт.', 150],
    ['hinge_blum', 'Петля Blum', 'шт.', 500],
    ['hinge_hettich', 'Петля Hettich', 'шт.', 350],
    ['hinge_hafele', 'Петля Häfele (цена не задана)', 'шт.', 150],
    ['handle', 'Ручка', 'шт.', 350],
    ['leg', 'Ножка цоколя', 'шт.', 40],
    ['confirm', 'Евровинт (конфирмат 7х50)', 'шт.', 2.7],
    ['drawer_ball', 'Ящик: шариковые направляющие (комплект)', 'шт.', 700],
    ['drawer_tandembox', 'Ящик: Blum TANDEMBOX (комплект)', 'шт.', 5000],
    ['drawer_legrabox', 'Ящик: Blum LEGRABOX (комплект)', 'шт.', 10000],
    ['drawer_merivobox', 'Ящик: Blum MERIVOBOX (комплект)', 'шт.', 6000],
    ['drawer_quadro', 'Ящик: Hettich Quadro V6 скрытого монтажа (направляющие)', 'шт.', 2000],
    ['drawer_atira', 'Ящик: Hettich InnoTech Atira (комплект)', 'шт.', 4000],
    ['drawer_indigo', 'Ящик: Makmart Indigo (комплект)', 'шт.', 3000],
    ['lift_default', 'Подъёмный механизм (условная цена)', 'шт.', 3000]
  ]],
  ['Столешница', [
    ['ct_post', 'Постформинг', 'м.п.', 4000],
    ['ct_compact', 'Компакт-плита (условная цена)', 'м²', 25000],
    ['ct_stone', 'Искусственный камень (условная цена)', 'м²', 40000],
    ['ct_quartz', 'Кварц (условная цена)', 'м²', 55000]
  ]],
  ['Работа и прочее', [
    ['appliances', 'Техника, мойка, смесители (вручную)', 'сумма', 0],
    ['markup', 'Наценка на себестоимость', '%', 120],
    ['delivery', 'Доставка (добавляется после наценки)', 'сумма', 2000]
  ]]
];

const COST_STORE = 'kitchenPrices_v4';
const costPrices = {};
let costCurrency = '₽';
let costFrontType = 'front_ldsp';
(function loadPrices() {
  PRICE_DEFS.forEach(g => g[1].forEach(d => { costPrices[d[0]] = d[3]; }));
  try {
    const s = JSON.parse(localStorage.getItem(COST_STORE) || '{}');
    Object.keys(s).forEach(k => { if (k === '_cur') costCurrency = s[k]; else if (k in costPrices && isFinite(s[k])) costPrices[k] = Number(s[k]); });
  } catch (e) {}
})();
function costSavePrices() {
  try { localStorage.setItem(COST_STORE, JSON.stringify(Object.assign({ _cur: costCurrency }, costPrices))); } catch (e) {}
}

// ==PURE==
function costHingeCount(h) { const H = Math.round(h) + 4; return H < 1000 ? 2 : (H <= 1500 ? 3 : (H <= 2000 ? 4 : 5)); }

function costModule(u, P) {
  const W = u.W, H = u.H, D = u.D, T = u.T, L = u.Legs_H;
  const r = { body: 0, front: 0, hdf: 0, edgeF: 0, edgeB: 0, hinges: 0, handles: 0, drawers: 0, legs: 0, lift: 0, liftN: 0, confirm: 0 };
  const a = (w, h) => w * h / 1e6, mm = v => v / 1000;
  const up = (layerOf(u) === 'up');
  const body = (w, h) => { r.body += a(w, h); };
  const edgeB = len => { r.edgeB += mm(len); };
  const front = (w, h, edge) => { r.front += a(w, h); if (edge !== false) r.edgeF += mm(2 * (w + h)); };
  const door = (w, h) => { front(w, h); r.hinges += costHingeCount(h); r.handles += 1; };
  const shelf = () => { body(W - 2 * T - 2, D - 20); edgeB(W - 2 * T - 2); };
  const liftPrice = () => {
    const o = (typeof LIFT_OPTIONS !== 'undefined') ? LIFT_OPTIONS.find(x => x.id === u.liftMech) : null;
    return (o && o.price > 0) ? o.price : P.lift_default;
  };
  const drawerBox = (frontH) => {
    const ds = HARDWARE.drawer.find(x => x.id === currentDrawer) || HARDWARE.drawer[0];
    const boxD = D - 50, boxH = Math.max(80, frontH - 50), boxW = W - 2 * T - 40;
    body(boxW, boxD);
    if (ds.style === 'metal') {
      const sh = Math.min(ds.sideH, frontH - 30);
      body(boxW - 2 * ds.thk, sh - 10);
    } else {
      body(boxD, boxH); body(boxD, boxH); body(boxW - 2 * T, boxH);
    }
    r.drawers += 1; r.handles += 1;
  };

  r.confirm = up ? 8 : 12;
  body(W, D); edgeB(W);
  body(H - T, D); body(H - T, D); edgeB(2 * (H - T));
  if (u.type === 'tower' || up) { body(W - 2 * T, D); edgeB(W - 2 * T); }
  else { body(W - 2 * T, 80); body(W - 2 * T, 80); edgeB(2 * (W - 2 * T)); }
  r.hdf += a(W - 4, H - 4);
  if (!up) { front(W, L, false); r.legs = 4; }
  if (u.fp && u.fp !== 'none') { front(50, H - 4); front(50, L, false); }

  const t = u.type;
  if (t === 'door1' || t === 'wall1') { shelf(); door(W - 4, H - 4); }
  else if (t === 'door2' || t === 'wall2') { shelf(); const fw = (W - 6) / 2; door(fw, H - 4); door(fw, H - 4); }
  else if (t === 'mezz') { const fw = (W - 6) / 2; door(fw, H - 4); door(fw, H - 4); }
  else if (t === 'wallLift') { shelf(); front(W - 4, H - 4); r.handles += 1; r.lift += liftPrice(); r.liftN += 1; }
  else if (t === 'corner') {
    shelf();
    const doorW = Math.min(600, Math.max(350, W - 650)), blindW = W - doorW - 6;
    front(blindW, H - 4); door(doorW, H - 4);
  } else if (t === 'drawers2' || t === 'drawers3') {
    const n = (t === 'drawers2') ? 2 : 3, fh = (H - (n + 1) * 3) / n;
    for (let i = 0; i < n; i++) { front(W - 4, fh); drawerBox(fh); }
  } else if (t === 'tower') {
    for (let i = 0; i < 3; i++) { body(W - 2 * T, D); edgeB(W - 2 * T); }
    front(567, 357); drawerBox(357);
    const fH = towerFacadeH(u);
    if (u.upper === 'double') { const fw = (W - 6) / 2; door(fw, fH); door(fw, fH); }
    else door(W - 4, fH);
    const n = towerShelfLayout(u).ys.length;
    for (let i = 0; i < n; i++) shelf();
    if (u.lift) {
      body(W - 2 * T, D); edgeB(W - 2 * T);
      front(W - 4, u.liftH);
      if (u.liftOpen !== 'push') r.handles += 1;
      r.lift += liftPrice(); r.liftN += 1;
    }
  }
  if (typeof u.handleCount === 'number') r.handles = u.handleCount;
  if (typeof u.hingeCount === 'number') r.hinges = u.hingeCount;
  return r;
}

function costCalc(P, frontKey, mods, ctInfo, hingeKey, drawerKey, drawerName) {
  hingeKey = hingeKey || 'hinge';
  drawerKey = drawerKey || 'drawer_ball';
  const cutF = (frontKey === 'front_ldsp' || frontKey.indexOf('front_panel') === 0);
  const w = 1 + P.waste / 100;
  const tot = { body: 0, front: 0, hdf: 0, edgeF: 0, edgeB: 0, hinges: 0, handles: 0, drawers: 0, legs: 0, lift: 0, liftN: 0, confirm: 0 };
  const perModule = [];
  mods.forEach(u => {
    const r = costModule(u, P);
    Object.keys(tot).forEach(k => { tot[k] += r[k]; });
    const sum = r.body * w * P.ldsp_body + r.front * w * P[frontKey] + r.hdf * w * P.hdf +
      r.body * P.cut_body + (cutF ? r.front * P.cut_front : 0) + r.hinges * P[hingeKey] + r.handles * P.handle +
      r.drawers * P[drawerKey] + r.legs * P.leg + r.confirm * P.confirm + r.lift;
    perModule.push({ u, sum });
  });
  const lines = [
    ['Материалы', 'ЛДСП 16 мм (корпус), с отходами', tot.body * w, 'м²', P.ldsp_body],
    ['Материалы', 'Фасады и цоколь, с отходами', tot.front * w, 'м²', P[frontKey]],
    ['Материалы', 'ЛХДФ 3 мм (задняя стенка), с отходами', tot.hdf * w, 'м²', P.hdf],
    ['Материалы', 'Распил и кромление корпуса', tot.body, 'м²', P.cut_body],
    ['Материалы', 'Распил и кромка фасадов', cutF ? tot.front : 0, 'м²', P.cut_front],
    ['Фурнитура', 'Петли', tot.hinges, 'шт.', P[hingeKey]],
    ['Фурнитура', 'Евровинты', tot.confirm, 'шт.', P.confirm],
    ['Фурнитура', 'Ручки', tot.handles, 'шт.', P.handle],
    ['Фурнитура', 'Ящики: ' + (drawerName || 'шариковые направляющие'), tot.drawers, 'шт.', P[drawerKey]],
    ['Фурнитура', 'Ножки', tot.legs, 'шт.', P.leg],
    ['Фурнитура', 'Подъёмные механизмы', tot.liftN, 'шт.', tot.liftN ? tot.lift / tot.liftN : 0]
  ];
  if (ctInfo && ctInfo.area > 0) {
    if (ctInfo.type === 'post') lines.push(['Столешница', ctInfo.name, ctInfo.len / 1000, 'м.п.', P.ct_post]);
    else lines.push(['Столешница', ctInfo.name + ', длина ' + Math.round(ctInfo.len) + ' мм', ctInfo.area, 'м²', P['ct_' + ctInfo.type]]);
  }
  if (P.appliances) lines.push(['Работа и прочее', 'Техника, мойка, смесители', 1, 'сумма', P.appliances]);
  const rows = lines.filter(l => l[2] > 0.0001).map(l => ({ group: l[0], name: l[1], qty: l[2], unit: l[3], price: l[4], sum: l[2] * l[4] }));
  const cost = rows.reduce((s, x) => s + x.sum, 0);
  const markupSum = cost * P.markup / 100;
  const price = cost + markupSum + P.delivery;
  return { rows, cost, markupSum, delivery: P.delivery, price, tot, perModule };
}
// ==/PURE==

// ---- сбор данных со сцены ----
const COST_NAMES = { door1: 'Тумба 1 дверь', door2: 'Тумба 2 двери', drawers2: 'Тумба 2 ящика', drawers3: 'Тумба 3 ящика', corner: 'Угловая тумба', tower: 'Пенал', wall1: 'Навесной 1 дверь', wall2: 'Навесной 2 двери', wallLift: 'Навесной с подъёмником', mezz: 'Антресоль' };
const COST_WALLS = { back: 'задняя стена', left: 'левая стена', right: 'правая стена' };
const CT_NAMES = { post: 'Столешница постформинг', compact: 'Столешница компакт-плита', stone: 'Столешница искусственный камень', quartz: 'Столешница кварц' };

function costCollect() {
  let ctInfo = null;
  if (typeof CT !== 'undefined' && CT.on && typeof ctLayout === 'function') {
    let area = 0, len = 0;
    ctLayout().forEach(r => { const L = r.end - r.start; if (L >= 20) { area += L * r.depth / 1e6; len += L; } });
    ctInfo = { area, len, type: CT.type, name: CT_NAMES[CT.type] };
  }
  const HK = { generic: 'hinge', blum_clip: 'hinge_blum', hettich_sensys: 'hinge_hettich', hafele_metalla: 'hinge_hafele' };
  const DK = { generic: 'drawer_ball', blum_tandembox: 'drawer_tandembox', blum_legrabox: 'drawer_legrabox', blum_merivobox: 'drawer_merivobox', hettich_quadro: 'drawer_quadro', hettich_innotech: 'drawer_atira', makmart_indigo: 'drawer_indigo' };
  const dsys = HARDWARE.drawer.find(x => x.id === currentDrawer);
  return costCalc(costPrices, costFrontType, modules.map(m => m.userData), ctInfo, HK[currentHinge] || 'hinge', DK[currentDrawer] || 'drawer_ball', dsys ? dsys.name : '');
}

// ---- форматирование ----
function costFmt(n) { return Math.round(n).toLocaleString('ru-RU') + ' ' + costCurrency; }
function costQty(n) { return (Math.round(n * 100) / 100).toLocaleString('ru-RU'); }

// ---- интерфейс ----
let costTab = 'sum';
const costModal = document.createElement('div');
costModal.id = 'cost-modal';
costModal.style.cssText = 'display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,94vw);max-height:88dvh;overflow:hidden;flex-direction:column;z-index:60;border-radius:28px;padding:18px;box-sizing:border-box;background:var(--glass);backdrop-filter:blur(var(--blur)) saturate(180%);-webkit-backdrop-filter:blur(var(--blur)) saturate(180%);border:var(--glass-border);box-shadow:var(--glass-shadow);';
costModal.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
    <h2 style="margin:0;">Смета</h2>
    <div style="display:flex;gap:8px;">
      <button class="btn-small" id="cost-csv">Скачать CSV</button>
      <button class="btn-small" id="cost-close">Закрыть ✕</button>
    </div>
  </div>
  <div class="mat-tabs" style="margin-bottom:12px;">
    <div class="mat-tab active" id="cost-tab-sum">Расчёт</div>
    <div class="mat-tab" id="cost-tab-prices">Цены</div>
  </div>
  <div id="cost-body" style="overflow:auto;flex:1;min-height:0;-webkit-overflow-scrolling:touch;"></div>`;
document.body.appendChild(costModal);

const costBtn = document.createElement('button');
costBtn.className = 'btn-small';
costBtn.textContent = '💰 Смета';
costBtn.style.cssText = 'position:absolute;top:16px;left:calc(50% + 110px);z-index:11;font-weight:700;min-height:48px;padding:0 20px;';
document.body.appendChild(costBtn);

function costTd(t, right, bold) { return '<td style="padding:6px 8px;' + (right ? 'text-align:right;white-space:nowrap;' : '') + (bold ? 'font-weight:700;' : '') + '">' + t + '</td>'; }

function costRenderSum() {
  const res = costCollect();
  if (!modules.length) { return '<div style="padding:20px;text-align:center;color:var(--ink2);">Добавьте модули, и здесь появится расчёт.</div>'; }
  let html = '<table style="width:100%;border-collapse:collapse;font-size:13px;">';
  let g = '';
  res.rows.forEach(x => {
    if (x.group !== g) { g = x.group; html += '<tr><td colspan="4" style="padding:12px 8px 4px;font-size:11px;font-weight:700;color:var(--ink2);text-transform:uppercase;letter-spacing:.8px;">' + g + '</td></tr>'; }
    html += '<tr style="border-top:1px solid rgba(255,255,255,.6);">' + costTd(x.name) + costTd(costQty(x.qty) + ' ' + x.unit, true) + costTd(costFmt(x.price), true) + costTd(costFmt(x.sum), true, true) + '</tr>';
  });
  html += '</table>';
  html += '<div style="margin-top:14px;padding:14px;border-radius:18px;background:rgba(255,255,255,.45);font-size:14px;">' +
    '<div style="display:flex;justify-content:space-between;"><span>Себестоимость</span><b>' + costFmt(res.cost) + '</b></div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:4px;color:var(--ink2);"><span>Наценка ' + costPrices.markup + '%</span><span>' + costFmt(res.markupSum) + '</span></div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:4px;color:var(--ink2);"><span>Доставка</span><span>' + costFmt(res.delivery) + '</span></div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:18px;color:var(--accent);"><b>Цена для клиента</b><b>' + costFmt(res.price) + '</b></div></div>';
  html += '<h3>Себестоимость по модулям</h3><table style="width:100%;border-collapse:collapse;font-size:13px;">';
  res.perModule.forEach((p, i) => {
    const u = p.u;
    html += '<tr style="border-top:1px solid rgba(255,255,255,.6);">' + costTd((i + 1) + '. ' + (COST_NAMES[u.type] || u.type) + ' ' + u.W + ' мм, ' + (COST_WALLS[u.wall] || '')) + costTd(costFmt(p.sum), true, true) + '</tr>';
  });
  html += '</table><div style="font-size:11px;color:var(--ink2);margin-top:10px;line-height:1.4;">Расчёт ориентировочный: площади и кромка считаются по размерам модели, количество петель и ручек совпадает с нарисованным в 3D. Цены условные, замените их на вкладке «Цены».</div>';
  return html;
}

function costRenderPrices() {
  let html = '<div class="control-group"><label>Валюта (подпись)</label><input type="text" id="cost-cur" value="' + costCurrency + '" style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,.8);border-radius:14px;box-sizing:border-box;font-size:15px;background:rgba(255,255,255,.6);"></div>';
  html += '<div style="font-size:12px;color:var(--ink2);margin-bottom:6px;">Цены сохраняются в этом браузере.</div>';
  PRICE_DEFS.forEach(g => {
    html += '<h3>' + g[0] + '</h3>';
    g[1].forEach(d => {
      html += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;"><span style="flex:1;font-size:13px;">' + d[1] + '</span>' +
        '<input type="number" step="any" data-pk="' + d[0] + '" value="' + costPrices[d[0]] + '" style="width:110px;padding:10px;border:1px solid rgba(255,255,255,.8);border-radius:12px;font-size:14px;background:rgba(255,255,255,.6);box-sizing:border-box;">' +
        '<span style="width:44px;font-size:12px;color:var(--ink2);">' + d[2] + '</span></div>';
    });
  });
  return html;
}

function costRender() {
  const body = document.getElementById('cost-body');
  document.getElementById('cost-tab-sum').classList.toggle('active', costTab === 'sum');
  document.getElementById('cost-tab-prices').classList.toggle('active', costTab === 'prices');
  body.scrollTop = 0;
  if (costTab === 'sum') {
    try { body.innerHTML = costRenderSum(); }
    catch (e) { body.innerHTML = '<div style="padding:16px;color:#b00;">Ошибка расчёта: ' + e.message + '</div>'; }
  } else {
    body.innerHTML = costRenderPrices();
    body.querySelectorAll('input[data-pk]').forEach(inp => {
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        costPrices[inp.dataset.pk] = isFinite(v) ? v : 0;
        costSavePrices();
      });
    });
    document.getElementById('cost-cur').addEventListener('input', (e) => { costCurrency = e.target.value || '₽'; costSavePrices(); });
  }
}

function costOpen() { costTab = 'sum'; costRender(); costModal.style.display = 'flex'; }
function costClose() { costModal.style.display = 'none'; }
costBtn.onclick = costOpen;
document.getElementById('cost-close').onclick = costClose;
document.getElementById('cost-tab-sum').onclick = () => { costTab = 'sum'; costRender(); };
document.getElementById('cost-tab-prices').onclick = () => { costTab = 'prices'; costRender(); };

document.getElementById('cost-csv').onclick = () => {
  const res = costCollect();
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  let csv = '\ufeff' + ['Группа', 'Позиция', 'Количество', 'Ед.', 'Цена', 'Сумма'].map(q).join(';') + '\n';
  res.rows.forEach(x => { csv += [x.group, x.name, costQty(x.qty), x.unit, Math.round(x.price), Math.round(x.sum)].map(q).join(';') + '\n'; });
  csv += ['', 'Себестоимость', '', '', '', Math.round(res.cost)].map(q).join(';') + '\n';
  csv += ['', 'Наценка %', '', '', '', costPrices.markup].map(q).join(';') + '\n';
  csv += ['', 'Доставка', '', '', '', Math.round(res.delivery)].map(q).join(';') + '\n';
  csv += ['', 'Цена для клиента', '', '', '', Math.round(res.price)].map(q).join(';') + '\n\n';
  csv += ['Модуль', 'Ширина', 'Высота', 'Глубина', 'Стена', 'Себестоимость'].map(q).join(';') + '\n';
  res.perModule.forEach(p => { const u = p.u; csv += [COST_NAMES[u.type] || u.type, u.W, u.H + u.Legs_H, u.D, COST_WALLS[u.wall] || '', Math.round(p.sum)].map(q).join(';') + '\n'; });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'smeta.csv';
  a.click();
};

// ---- МДФ панели (Kastamonu / Egger) ----
let mdfBrand = 'egger';
function mdfApply(d, el) {
  clearActive(el);
  document.getElementById('front-name').textContent = d.name;
  doorMat.roughness = 0.4;
  if (!d.file) { setSurface(doorMat, d.color || '#ffffff'); return; }
  loadDecorTexture(d, (tex) => setSurface(doorMat, 0xffffff, tex));
}
function mdfBuild() {
  const box = document.getElementById('front-palette');
  box.innerHTML = '';
  const tabs = document.createElement('div');
  tabs.className = 'mat-tabs';
  tabs.style.cssText = 'grid-column:1/-1;';
  [['egger', 'Egger'], ['agt', 'AGT']].forEach(([id, label]) => {
    const t = document.createElement('div');
    t.className = 'mat-tab' + (mdfBrand === id ? ' active' : '');
    t.textContent = label;
    t.onclick = () => { mdfBrand = id; costFrontType = 'front_panel_' + id; mdfBuild(); };
    tabs.appendChild(t);
  });
  box.appendChild(tabs);
  let list = [];
  if (mdfBrand === 'egger') {
    const codes = (typeof MDF_EGGER_CODES !== 'undefined') ? MDF_EGGER_CODES.map(c => String(c).toLowerCase()) : [];
    const lib = (typeof LDSP_DECORS !== 'undefined') ? LDSP_DECORS : [];
    codes.forEach(c => { const d = lib.find(x => String(x.name).toLowerCase() === c); if (d) list.push(d); });
  } else {
    list = (typeof MDF_AGT !== 'undefined') ? MDF_AGT : [];
  }
  if (!list.length) {
    const h = document.createElement('div');
    h.style.cssText = 'grid-column:1/-1;font-size:12px;color:#5b5e66;line-height:1.4;';
    h.textContent = 'Декоры ещё не добавлены. Цена в смете уже считается по выбранному бренду.';
    box.appendChild(h);
  }
  list.forEach(d => addSwatch(box, d, mdfApply));
  document.getElementById('front-name').textContent = '';
}
(function addPanelTab() {
  const wood = document.querySelector('.mat-tab[onclick*="Дерево"]');
  if (!wood) return;
  const t = document.createElement('div');
  t.className = 'mat-tab';
  t.setAttribute('onclick', "setMaterialType(this,'МДФ Панели')");
  t.textContent = 'МДФ Панели';
  wood.parentElement.insertBefore(t, wood);
})();

// ---- точный подсчёт ручек: считаем, сколько реально нарисовано в 3D ----
(function handleCounter() {
  let n = 0, nh = 0;
  const origHandle = window.makeHandle, origBuild = window.buildModuleGeometry, origHinge = window.makeHinge;
  if (typeof origHandle !== 'function' || typeof origBuild !== 'function' || typeof origHinge !== 'function') return;
  window.makeHandle = function () { n++; return origHandle.apply(this, arguments); };
  window.makeHinge = function () { nh++; return origHinge.apply(this, arguments); };
  // число петель на двери зависит от её высоты: до 1000 мм — 2, до 1500 — 3, до 2000 — 4
  window.addHinges = function (pivot, side, doorH) {
    const k = costHingeCount(doorH);
    for (let i = 0; i < k; i++) makeHinge(pivot, side, 100 + (doorH - 200) * i / (k - 1));
  };
  window.buildModuleGeometry = function (group) {
    n = 0; nh = 0;
    const r = origBuild.apply(this, arguments);
    if (group && group.userData) { group.userData.handleCount = n; group.userData.hingeCount = nh; }
    return r;
  };
})();

// ---- системы ящиков: свой список ----
(function drawerSystems() {
  if (typeof HARDWARE === 'undefined' || typeof fillSelect !== 'function') return;
  const list = [
    { id: 'generic', brand: 'Универсальные', name: 'Шариковые направляющие (ЛДСП ящик)', style: 'wood' },
    { id: 'blum_tandembox', brand: 'Blum', name: 'TANDEMBOX', style: 'metal', sideH: 90, thk: 14, color: 0xe6e6e6 },
    { id: 'blum_legrabox', brand: 'Blum', name: 'LEGRABOX', style: 'metal', sideH: 80, thk: 13, color: 0x7d8186 },
    { id: 'blum_merivobox', brand: 'Blum', name: 'MERIVOBOX', style: 'metal', sideH: 90, thk: 13, color: 0xd9d9d9 },
    { id: 'hettich_quadro', brand: 'Hettich', name: 'Quadro V6 скрытого монтажа (ЛДСП ящик)', style: 'wood' },
    { id: 'hettich_innotech', brand: 'Hettich', name: 'InnoTech Atira', style: 'metal', sideH: 90, thk: 13, color: 0xe0e0e0 },
    { id: 'makmart_indigo', brand: 'Makmart', name: 'Indigo', style: 'metal', sideH: 90, thk: 13, color: 0xcfd2d6 }
  ];
  HARDWARE.drawer.length = 0;
  list.forEach(x => HARDWARE.drawer.push(x));
  const sel = document.getElementById('drawer-select');
  if (sel) { sel.innerHTML = ''; fillSelect(sel, HARDWARE.drawer); sel.value = currentDrawer; }
})();

// ---- связь с остальным интерфейсом ----
(function hook() {
  const origMat = window.setMaterialType;
  const MAP = { 'ЛДСП': 'front_ldsp', 'МДФ Пленка': 'front_film', 'МДФ Эмаль': 'front_enamel', 'Дерево': 'front_wood' };
  if (typeof origMat === 'function') {
    window.setMaterialType = function (tab, type) {
      costFrontType = (type === 'МДФ Панели') ? 'front_panel_' + mdfBrand : (MAP[type] || 'front_ldsp');
      const r = origMat(tab, type);
      if (type === 'МДФ Панели') mdfBuild();
      return r;
    };
  }
  const origPresent = window.setPresent;
  if (typeof origPresent === 'function') {
    window.setPresent = function (on) {
      costBtn.style.display = on ? 'none' : 'block';
      if (on) costClose();
      return origPresent(on);
    };
  }
})();
