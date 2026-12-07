/* const cambiada: const CAMPOS_PRODUCTO */
PAGINAS.productos = async () => {
  pagina({ titulo: 'Productos y precios', icono: 'box-open', sub: 'Catálogo, stock y precios por lista',
    botones: btnExcel(`exportarExcel('g_prod','Lista de precios')`) + btnPdf(`exportarPdf('g_prod','Lista de precios','',true)`) + (ES_DUENO ? `<button class="btn btn-w" onclick="preciosCambiar()"><i class="fas fa-percent"></i> Cambiar precios</button><button class="btn btn-s" onclick="productosPlanilla()"><i class="fas fa-file-excel"></i> Planilla</button><button class="btn btn-s" onclick="stockControlMasivo()"><i class="fas fa-boxes-stacked"></i> Control de stock</button><button class="btn btn-s" onclick="ivaMasivo()"><i class="fas fa-receipt"></i> IVA</button>` + btnNuevo('productoEditar()') : '') + `<button class="btn btn-s" onclick="productoColumnas()"><i class="fas fa-table-columns"></i> Columnas</button>`,
    cuerpo: `<div class="grid-4 mb3" id="prod_k"></div><div class="panel">${barraFiltros([{ k: 'texto', t: 'texto', ph: 'ID, código o nombre' }, { k: 'cat', t: 'sel', l: 'Categoría', op: OPC.categorias() }, { k: 'estado', t: 'sel', l: 'Estado', op: OPC.estado2, v: 'activo' }, { k: 'bajo', t: 'chk', l: 'Bajo mínimo' }, { k: 'sinstock', t: 'chk', l: 'Sin stock' }, { k: 'esp', t: 'sel', l: 'Precio especial', op: [['con', 'Con precio especial'], ['sin', 'Sin precio especial']] }], productosPintar)}<div id="prod_g"></div></div>` });
  PAG.prods = await rpc('abm_listar', { p_tabla: 'productos' }); productosPintar();
};
function productosPintar() {
  const f = leerFiltros(); const n = norm(f.texto || '');
  const rows = PAG.prods.filter(p => (!f.cat || p.categoria_id === Number(f.cat)) && (!f.estado || p.estado === f.estado) && (!f.bajo || (p.controla_stock && p.stock <= p.stock_minimo && p.stock_minimo > 0)) && (!f.sinstock || (p.controla_stock && p.disponible <= 0)) && (!f.esp || (f.esp === 'con') === (p.precio_lista3 != null && p.precio_lista3 !== '')) && (!n || norm(p.codigo + ' ' + p.nombre).includes(n) || String(p.id) === n.trim()))
    .map(p => ({ ...p, pub: p.precios?.PUBLICO?.final, may: p.precios?.MAYORISTA?.final, min: p.precios?.MINORISTA?.final, l3: p.precio_lista3 == null || p.precio_lista3 === '' ? null : Number(p.precio_lista3) }));
  const act = PAG.prods.filter(p => p.estado === 'activo');
  $('prod_k').innerHTML = kpi('Productos activos', act.length) + kpi('Sin stock', act.filter(p => p.controla_stock && p.disponible <= 0).length, '', 'r') + kpi('Bajo mínimo', act.filter(p => p.controla_stock && p.stock_minimo > 0 && p.stock <= p.stock_minimo).length, '', 'w')
    + (ES_DUENO ? kpi('Stock valorizado (costo)', fmt(act.reduce((s, p) => s + Math.max(0, p.stock) * Number(p.costo_promedio || 0), 0)), '', 'b') : kpi('Sin precio minorista', act.filter(p => p.precio_minorista == null).length));
  const cols = [{ t: '', k: 'foto', f: r => r.fotos && r.fotos[0] ? `<img src="${esc(r.fotos[0])}" style="width:34px;height:34px;object-fit:cover;border-radius:5px" loading="lazy">` : '', x: false }, { t: 'ID', k: 'id', f: r => `<span class="mono ss" title="Código interno de la base de datos">${r.id}</span>`, xf: r => r.id }, { t: 'Código', k: 'codigo' }, { t: 'Producto', k: 'nombre', f: r => `<b>${esc(r.nombre)}</b>${r.es_nuevo ? ' <span class="badge ba">nuevo</span>' : ''}${r.bajo_impacto ? ' <span class="badge bg">bajo impacto</span>' : ''}${r.no_disponible_salta ? ' <span class="badge br">no disp. Salta</span>' : ''}${r.marcado_sin_stock ? ' <span class="badge br">sin stock</span>' : ''}${r.destacado ? ' <span class="badge br">dest.</span>' : ''}`, xf: r => r.nombre }, { t: 'Categoría', k: 'categoria' },
    { t: 'Stock', k: 'stock', f: r => r.controla_stock ? `<span class="${r.stock <= 0 ? 'td' : r.stock <= r.stock_minimo ? 'tw2' : ''}">${fmtN(r.stock)}</span>` : '—', xf: r => r.controla_stock ? Number(r.stock) : '', cls: 'tr' },
    { t: 'Disponible', k: 'disponible', f: r => r.controla_stock ? fmtN(r.disponible) : '—', xf: r => r.controla_stock ? Number(r.disponible) : '', cls: 'tr' }];
  if (ES_DUENO) cols.push({ t: 'Costo (interno)', k: 'costo', f: 'm', cls: 'tr' });
  cols.push({ t: 'Minorista', k: 'min', f: r => r.min == null ? '<span class="td">sin precio</span>' : fmt(r.min), xf: r => r.min ?? '', cls: 'tr' }, { t: 'Mayorista', k: 'may', f: r => r.may == null ? '<span class="td">sin precio</span>' : fmt(r.may), xf: r => r.may ?? '', cls: 'tr' }, { t: 'Precio especial', k: 'l3', f: r => r.l3 == null ? '<span class="ss" title="Sin precio especial: con la lista ESPECIAL se usa el mayorista">—</span>' : fmt(r.l3), xf: r => r.l3 ?? '', cls: 'tr' }, { t: 'Bulto', k: 'bulto', f: r => [Number(r.displays_por_bulto) >= 1 ? fmtN(r.displays_por_bulto) + ' disp.' : '', Number(r.bulto) >= 1 ? 'x' + fmtN(r.bulto) : ''].filter(Boolean).join(' · ') || '—', xf: r => [Number(r.displays_por_bulto) >= 1 ? r.displays_por_bulto + ' displays' : '', r.bulto ?? ''].filter(Boolean).join(' / '), cls: 'tr' }, { t: 'Display', k: 'display', f: r => r.display ? `<span class="ss" title="${esc(r.display)}">${esc(r.display.length > 28 ? r.display.slice(0, 27) + '…' : r.display)}</span>` : '—', xf: r => r.display || '' }, { t: 'Estado', k: 'estado', f: 'e' });
  const ocultas = prodOcultas(); const vis = cols.filter(c => !ocultas.includes(c.t || 'Foto'));
  $('prod_g').innerHTML = grilla('g_prod', vis, rows, { claseFila: r => r.estado !== 'activo' ? 'anulado' : '',
    acciones: r => `<button class="btn btn-xs btn-s" title="Ver" onclick="productoVer(${r.id})"><i class="fas fa-eye"></i></button>` + (ES_DUENO ? `<button class="btn btn-xs btn-b" title="Editar en la grilla" onclick="productoLinea(${r.id}, this)"><i class="fas fa-pen"></i></button><button class="btn btn-xs ${r.estado === 'activo' ? 'btn-d' : 'btn-g'}" title="${r.estado === 'activo' ? 'Dar de baja' : 'Reactivar'}" onclick="productoEstado(${r.id})"><i class="fas fa-${r.estado === 'activo' ? 'ban' : 'rotate-left'}"></i></button>` : '') });
}
/* ---- Columnas visibles de la grilla de productos: cada uno tilda qué ver (queda guardado en esa computadora) ---- */
function prodOcultas() { if (PROD_OC_MEM) return PROD_OC_MEM; try { const v = JSON.parse(localStorage.getItem('pb_prod_ocultas')); if (Array.isArray(v)) return v; } catch (e) { } return ['Stock', 'Disponible']; }
function productoColumnas() {
  const todas = ['Foto', 'ID', 'Código', 'Producto', 'Categoría', 'Stock', 'Disponible'].concat(ES_DUENO ? ['Costo (interno)'] : []).concat(['Minorista', 'Mayorista', 'Precio especial', 'Bulto', 'Display', 'Estado']);
  const oc = prodOcultas();
  const o = showModal(modalHdr('Columnas a mostrar') + `<div class="mb2"><div class="ss mb2">Tildá lo que querés ver en la grilla. Queda guardado en esta computadora.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px">${todas.map(t => `<label class="chk"><input type="checkbox" data-c="${esc(t)}" ${oc.includes(t) ? '' : 'checked'} ${PROD_COLS_FIJAS.includes(t) ? 'disabled' : ''}> ${esc(t)}</label>`).join('')}</div></div>
    <div class="mf"><button class="btn btn-s" data-r="todo">Mostrar todo</button><button class="btn btn-p" data-r="ok">Aplicar</button></div>`, 'md-sm');
  o.querySelector('[data-r="todo"]').onclick = () => o.querySelectorAll('input[data-c]').forEach(i => i.checked = true);
  o.querySelector('[data-r="ok"]').onclick = () => {
    const ocultas = [...o.querySelectorAll('input[data-c]')].filter(i => !i.checked && !PROD_COLS_FIJAS.includes(i.dataset.c)).map(i => i.dataset.c);
    PROD_OC_MEM = ocultas; try { localStorage.setItem('pb_prod_ocultas', JSON.stringify(ocultas)); } catch (e) { }
    o.remove(); productosPintar();
  };
}
/* ---- Edición en la grilla: el lápiz abre la línea para cambiar precios, costo y bulto sin entrar a la ficha.
   Enter guarda y abre la línea siguiente · Esc cancela · ✓ guarda · la hoja abre la ficha completa ---- */
/* const cambiada: const LIN_CAMPOS */
/* const cambiada: const CAMPOS_PRECIO */
function preciosCambiar() {
  const mid = 'pc' + uid();
  const o = showModal(modalHdr('Cambiar precios') + `<div class="mb2">
    <div class="alert al-i">Los precios de venta se cargan en cada producto: <b>minorista</b>, <b>mayorista</b> y <b>especial</b> (precio final, el que paga el cliente). Acá los cambiás de a muchos. Para un solo producto, editalo con el lápiz. El costo es solo para uso interno: no cambia los precios.</div>
    <div class="flex gap2 mb3" id="${mid}_tabs"><button class="btn btn-p" data-t="pct"><i class="fas fa-percent"></i> Subir o bajar por %</button><button class="btn btn-s" data-t="xls"><i class="fas fa-file-excel"></i> Importar lista de precios (Excel)</button></div>
    <div id="${mid}_c"></div><div id="${mid}_r" class="mt3"></div></div>
    <div class="mf"><button class="btn btn-s" onclick="closeModal(this)">Cerrar</button></div>`, 'md-xl');
  const varia = (a, n) => a ? (Number(n) / Number(a) - 1) * 100 : null;
  const rojo = v => v != null && Math.abs(v) >= 50;
  const tablaPct = (items, nombre) => { const raros = items.filter(r => rojo(varia(r.actual, r.nuevo))).length;
    return (raros ? `<div class="alert al-r"><b>Revisá antes de aplicar:</b> ${raros} producto${raros > 1 ? 's cambian' : ' cambia'} más de 50 % (en rojo).</div>` : '')
      + grilla(mid + 'g', [{ t: 'Código', k: 'codigo' }, { t: 'Producto', k: 'nombre' }, { t: nombre + ' actual', k: 'actual', f: 'm', cls: 'tr' }, { t: nombre + ' nuevo', k: 'nuevo', f: 'm', cls: 'tr' },
      { t: 'Cambio', k: 'dif', f: r => { const v = varia(r.actual, r.nuevo); return v == null ? '—' : `<span class="${rojo(v) ? 'td' : ''}">${v > 0 ? '+' : ''}${fmtP(v)}</span>`; }, xf: r => varia(r.actual, r.nuevo), cls: 'tr' }], items); };
  const recargar = async () => { o.remove(); PAG.prods = await rpc('abm_listar', { p_tabla: 'productos' }); productosPintar(); };
  const verPct = () => {
    $(mid + '_r').innerHTML = '';
    $(mid + '_c').innerHTML = `<div class="fr4" style="align-items:end"><div class="fg"><label class="fl">Qué cambiar</label><select id="${mid}_campo" class="fs">${CAMPOS_PRECIO.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select></div>
      <div class="fg"><label class="fl">Categoría</label><select id="${mid}_cat" class="fs"><option value="">Todas</option>${OPC.categorias().map(c => `<option value="${c[0]}">${esc(c[1])}</option>`).join('')}</select></div>
      <div class="fg"><label class="fl">Proveedor</label><div id="${mid}_pw"></div></div>
      <div class="fg"><label class="fl req">Porcentaje</label><input id="${mid}_pct" type="number" step="0.01" class="fi mono" placeholder="10 sube · -5 baja"></div></div>
      <div class="fr4" style="align-items:end"><div class="fg"><label class="fl">Redondear el precio a</label><select id="${mid}_red" class="fs"><option value="0.01">Sin redondeo (centavos)</option><option value="1">$ 1</option><option value="10">$ 10</option><option value="50">$ 50</option><option value="100">$ 100</option></select></div>
      <div class="fg"><button class="btn btn-b" id="${mid}_ver"><i class="fas fa-eye"></i> Ver cómo quedan</button></div></div>`;
    buscador(mid + '_pw', { tipo: 'proveedor', id: mid + '_prov' });
    $(mid + '_campo').onchange = () => { $(mid + '_red').disabled = $(mid + '_campo').value === 'costo'; $(mid + '_r').innerHTML = ''; };
    const leer = () => ({ campo: $(mid + '_campo').value, pct: numIn(mid + '_pct'), categoria_id: $(mid + '_cat').value || null, proveedor_id: Number($(mid + '_prov').dataset.id || 0) || null, redondeo: Number($(mid + '_red').value) });
    $(mid + '_ver').onclick = async () => {
      const p = leer(); if (!p.pct) return toast('Poné el porcentaje (positivo sube, negativo baja).', 'r');
      const nombre = CAMPOS_PRECIO.find(c => c[0] === p.campo)[1].replace(' (uso interno)', '');
      const fn = p.campo === 'costo' ? 'precios_ajuste_masivo' : 'precios_campo_masivo';
      const r = await rpc(fn, { p: { ...p, aplicar: false } });
      if (!r.cantidad) { $(mid + '_r').innerHTML = `<div class="alert al-w">No hay productos con ${nombre.toLowerCase()} cargado para ese filtro.</div>`; return; }
      $(mid + '_r').innerHTML = `<div class="flex jb aic mb2 fw gap2"><b>${fmtN(r.cantidad)} productos · ${nombre.toLowerCase()} ${p.pct > 0 ? '+' : ''}${fmtP(p.pct)}</b><button class="btn btn-p" id="${mid}_ap"><i class="fas fa-check"></i> Aplicar a los ${fmtN(r.cantidad)} productos</button></div>` + tablaPct(r.items, nombre) + (r.cantidad > r.items.length ? `<div class="ss">Se muestran los primeros ${r.items.length}.</div>` : '');
      $(mid + '_ap').onclick = async () => {
        if (!await confirmar(`¿Cambiar el ${nombre.toLowerCase()} de <b>${fmtN(r.cantidad)}</b> productos en <b>${p.pct > 0 ? '+' : ''}${fmtP(p.pct)}</b>? El historial queda guardado.`)) return;
        const x = await rpc(fn, { p: { ...p, aplicar: true } });
        toast(`Listo: ${fmtN(x.cantidad)} productos actualizados`, 'g', 6000); await recargar();
      };
    };
  };
  const verXls = () => {
    $(mid + '_r').innerHTML = '';
    $(mid + '_c').innerHTML = `<div class="ss mb2">El archivo tiene que tener una columna con el <b>código</b> y las de precios que quieras cambiar: <b>minorista</b>, <b>mayorista</b>, <b>especial</b> y/o <b>costo</b>. La primera fila son los títulos. Las celdas vacías no cambian nada. Los códigos que no existen se informan y no se dan de alta.</div>
      <input type="file" id="${mid}_f" accept=".xlsx,.xls,.csv" class="fi"><div id="${mid}_map" class="mt3"></div>`;
    $(mid + '_f').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      let filas;
      try { const csv = /\.csv$/i.test(f.name); const wb = csv ? XLSX.read(await f.text(), { type: 'string', raw: true }) : XLSX.read(await f.arrayBuffer());
        filas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }); }
      catch (err) { return toast('No se pudo leer el archivo: ' + err.message, 'r'); }
      filas = filas.filter(r => r.some(c => String(c).trim() !== ''));
      if (filas.length < 2) return toast('El archivo no tiene datos.', 'r');
      const tit = filas[0].map(c => String(c).trim());
      const busca = re => tit.findIndex(t => re.test(norm(t)));
      const col = { codigo: Math.max(0, busca(/cod/)), precio_minorista: busca(/minor/), precio_mayorista: busca(/mayor/), precio_lista3: busca(/especial|lista\s*3/), costo: busca(/costo/) };
      const op = (sel, vacio) => (vacio ? `<option value="-1">(no viene)</option>` : '') + tit.map((t, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(t || 'Columna ' + (i + 1))}</option>`).join('');
      $(mid + '_map').innerHTML = `<div class="fr4" style="align-items:end"><div class="fg"><label class="fl">Código</label><select id="${mid}_k_codigo" class="fs">${op(col.codigo)}</select></div>
        ${CAMPOS_PRECIO.map(c => `<div class="fg"><label class="fl">${c[1]}</label><select id="${mid}_k_${c[0]}" class="fs">${op(col[c[0]], true)}</select></div>`).join('')}</div>
        <div class="flex gap2 aic mt2"><span class="ss">${fmtN(filas.length - 1)} filas en el archivo</span><button class="btn btn-b" id="${mid}_rev"><i class="fas fa-eye"></i> Revisar cambios</button></div>`;
      CAMPOS_PRECIO.forEach(c => { if (col[c[0]] < 0) $(mid + '_k_' + c[0]).value = '-1'; });
      const numero = v => { if (v === '' || v == null) return ''; if (typeof v === 'number') return String(v); let s = String(v).replace(/[$\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return s; };
      const items = () => { const ic = Number($(mid + '_k_codigo').value);
        return filas.slice(1).map(r => { const x = { codigo: String(r[ic]).trim() }; CAMPOS_PRECIO.forEach(c => { const k = Number($(mid + '_k_' + c[0]).value); if (k >= 0) x[c[0]] = numero(r[k]); }); return x; }).filter(x => x.codigo); };
      $(mid + '_rev').onclick = async () => {
        if (CAMPOS_PRECIO.every(c => $(mid + '_k_' + c[0]).value === '-1')) return toast('Elegí al menos una columna de precio o costo.', 'r');
        const its = items(); const r = await rpc('importar_precios', { p: { items: its, aplicar: false } });
        const nom = k => CAMPOS_PRECIO.find(c => c[0] === k)[1].replace(' (uso interno)', '');
        const filasCambio = r.cambian.map(x => ({ codigo: x.codigo, nombre: x.nombre, cambios: x.cambios, raro: Object.values(x.cambios).some(c => rojo(varia(c.actual, c.nuevo))) }));
        const raros = filasCambio.filter(x => x.raro).length;
        $(mid + '_r').innerHTML = `<div class="grid-4 mb3">${kpi('Cambian', fmtN(r.cambian.length), 'productos', 'b')}${kpi('Sin cambios', fmtN(r.iguales), 'mismos precios')}${kpi('No encontrados', fmtN(r.no_encontrados.length), 'código inexistente', r.no_encontrados.length ? 'w' : '')}${kpi('Con error', fmtN(r.invalidos.length), 'número inválido o repetido', r.invalidos.length ? 'r' : '')}</div>
          ${r.no_encontrados.length ? `<div class="alert al-w"><b>Códigos que no existen</b> (no se dan de alta): ${r.no_encontrados.slice(0, 60).map(esc).join(', ')}${r.no_encontrados.length > 60 ? '…' : ''}</div>` : ''}
          ${r.invalidos.length ? `<div class="alert al-r"><b>Filas con error</b>: ${r.invalidos.slice(0, 30).map(x => `fila ${x.fila + 1} (${esc(x.codigo)}): ${esc(x.motivo)}`).join(' · ')}</div>` : ''}
          ${raros ? `<div class="alert al-r"><b>Revisá antes de aplicar:</b> ${raros} producto${raros > 1 ? 's cambian' : ' cambia'} más de 50 % (en rojo). Puede ser un error en el archivo, por ejemplo comas o puntos en los números.</div>` : ''}
          ${r.cambian.length ? `<div class="flex jb aic mb2"><b>Productos que cambian</b><button class="btn btn-p" id="${mid}_ap"><i class="fas fa-check"></i> Aplicar ${fmtN(r.cambian.length)} cambios</button></div>`
            + grilla(mid + 'gi', [{ t: 'Código', k: 'codigo' }, { t: 'Producto', k: 'nombre' }, { t: 'Cambios', k: 'cambios', f: x => Object.entries(x.cambios).map(([k, c]) => `<span class="${rojo(varia(c.actual, c.nuevo)) ? 'td' : ''}">${nom(k)}: ${c.actual == null ? '—' : fmt(c.actual)} → <b>${fmt(c.nuevo)}</b></span>`).join('<br>'), xf: x => JSON.stringify(x.cambios) }], filasCambio)
            : '<div class="alert al-i">No hay precios para cambiar.</div>'}`;
        if (r.cambian.length) $(mid + '_ap').onclick = async () => {
          if (!await confirmar(`¿Actualizar los precios de <b>${fmtN(r.cambian.length)}</b> productos? El historial queda guardado.`)) return;
          const x = await rpc('importar_precios', { p: { items: its, aplicar: true } });
          toast(`Listo: ${fmtN(x.cambian.length)} productos actualizados`, 'g', 6000); await recargar();
        };
      };
    };
  };
  o.querySelectorAll(`#${mid}_tabs button`).forEach(b => b.onclick = () => { o.querySelectorAll(`#${mid}_tabs button`).forEach(x => x.className = 'btn ' + (x === b ? 'btn-p' : 'btn-s')); (b.dataset.t === 'pct' ? verPct : verXls)(); });
  verPct();
}

/* ---------- Planilla de productos: exportar con el ID interno, modificar en Excel y volver a subir ---------- */
/* const cambiada: const PLANI_COLS */
function productosPlanillaBajar() {
  const rows = [...PAG.prods].sort((a, b) => a.nombre.localeCompare(b.nombre)).map(p => [p.id, p.codigo, p.nombre, p.categoria, p.costo == null ? '' : Number(p.costo),
    p.precio_minorista == null ? '' : Number(p.precio_minorista), p.precio_mayorista == null ? '' : Number(p.precio_mayorista), p.precio_lista3 == null ? '' : Number(p.precio_lista3),
    p.bulto || '', p.display || '', p.estado]);
  const ayuda = [['1. No borres ni cambies la columna "ID (no tocar)": con ese número el sistema encuentra cada producto.'],
    ['2. Podés cambiar: Código, Producto, Categoría (escrita igual que en el sistema), Costo, Minorista, Mayorista, Precio especial (vacío = usa el mayorista), Bulto, Display y Estado (activo / inactivo).'],
    ['3. Precio vacío = el producto queda sin precio en esa lista. Costo vacío = no cambia. Bulto vacío = sin bulto.'],
    ['4. Podés borrar filas de productos que no querés tocar, o columnas enteras que no querés cambiar.'],
    ['5. No agregues productos nuevos acá: los nuevos se dan de alta con el botón Nuevo.'],
    ['6. Guardá el archivo y subilo en Productos → Planilla → Subir planilla modificada. Antes de aplicar vas a ver qué cambia.']];
  xlsxSave([{ name: 'Productos', headers: PLANI_COLS.map(c => c[1]), rows }, { name: 'Instrucciones', headers: ['Cómo usar la planilla'], rows: ayuda }], 'Planilla_productos');
}
function productosPlanilla() {
  const mid = 'pl' + uid();
  const o = showModal(modalHdr('Planilla de productos (Excel)') + `<div class="mb2">
    <div class="alert al-i">Bajás la planilla con todos los productos, la modificás en Excel y la volvés a subir. Trae el <b>ID</b> interno de cada producto: con ese número se encuentra el producto aunque le cambies el código.</div>
    <div class="panel mb3"><div class="pb"><b>1. Bajar la planilla</b><div class="ss mb2">${fmtN(PAG.prods.length)} productos (activos y dados de baja), con código, nombre, categoría, costo, precios, bulto, display y estado.</div>
      <button class="btn btn-g" id="${mid}_baj"><i class="fas fa-download"></i> Bajar planilla</button></div></div>
    <div class="panel"><div class="pb"><b>2. Subir la planilla modificada</b><div class="ss mb2">Antes de aplicar vas a ver qué cambia en cada producto. Las filas con error no se aplican.</div>
      <input type="file" id="${mid}_f" accept=".xlsx,.xls,.csv" class="fi"></div></div>
    <div id="${mid}_r" class="mt3"></div></div><div class="mf"><button class="btn btn-s" onclick="closeModal(this)">Cerrar</button></div>`, 'md-xl');
  $(mid + '_baj').onclick = productosPlanillaBajar;
  const NOM = { codigo: 'Código', nombre: 'Producto', categoria: 'Categoría', costo: 'Costo', precio_minorista: 'Minorista', precio_mayorista: 'Mayorista', precio_lista3: 'Precio especial', bulto: 'Bulto', display: 'Display', estado: 'Estado' };
  const valTxt = (k, v) => v == null || v === '' ? '—' : ['costo', 'precio_minorista', 'precio_mayorista', 'precio_lista3'].includes(k) ? fmt(v) : esc(String(v));
  $(mid + '_f').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; $(mid + '_r').innerHTML = '';
    let filas;
    try { const csv = /\.csv$/i.test(f.name); const wb = csv ? XLSX.read(await f.text(), { type: 'string', raw: true }) : XLSX.read(await f.arrayBuffer());
      filas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }); }
    catch (err) { return toast('No se pudo leer el archivo: ' + err.message, 'r'); }
    filas = filas.filter(r => r.some(c => String(c).trim() !== ''));
    if (filas.length < 2) return toast('La planilla no tiene datos.', 'r');
    const tit = filas[0].map(c => norm(String(c).trim()));
    const col = {}; PLANI_COLS.forEach(([k, , re]) => { const i = tit.findIndex(t => re.test(t)); if (i >= 0) col[k] = i; });
    if (col.id == null) return toast('La planilla no tiene la columna "ID (no tocar)". Bajá la planilla de nuevo y trabajá sobre esa.', 'r', 8000);
    const numero = v => { if (v === '' || v == null) return ''; if (typeof v === 'number') return String(v); let s = String(v).replace(/[$\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return s; };
    const items = filas.slice(1).map(r => { const x = {}; for (const [k, i] of Object.entries(col)) { const v = r[i];
      x[k] = ['costo', 'precio_minorista', 'precio_mayorista', 'precio_lista3', 'bulto'].includes(k) ? numero(v) : String(v ?? '').trim(); } return x; });
    const ver = async () => {
      const r = await rpc('productos_planilla', { p: { items, aplicar: false } });
      $(mid + '_r').innerHTML = `<div class="grid-4 mb3">${kpi('Cambian', fmtN(r.cambian.length), 'productos', 'b')}${kpi('Sin cambios', fmtN(r.iguales), 'iguales')}${kpi('Con error', fmtN(r.errores.length), 'no se aplican', r.errores.length ? 'r' : '')}${kpi('Filas', fmtN(r.filas), 'en la planilla')}</div>
        ${r.errores.length ? `<div class="alert al-r"><b>Filas con error</b> (no se aplican):<br>${r.errores.slice(0, 40).map(x => `fila ${x.fila + 1}${x.codigo ? ' (' + esc(x.codigo) + ')' : ''}: ${esc(x.motivo)}`).join('<br>')}${r.errores.length > 40 ? '<br>…' : ''}</div>` : ''}
        ${r.cambian.length ? `<div class="flex jb aic mb2"><b>Lo que cambia</b><button class="btn btn-p" id="${mid}_ap"><i class="fas fa-check"></i> Aplicar ${fmtN(r.cambian.length)} producto${r.cambian.length > 1 ? 's' : ''}</button></div>`
          + grilla(mid + 'g', [{ t: 'Código', k: 'codigo' }, { t: 'Producto', k: 'nombre' }, { t: 'Cambios', k: 'cambios', f: x => Object.entries(x.cambios).map(([k, c]) => `${NOM[k] || k}: ${valTxt(k, c.actual)} → <b>${valTxt(k, c.nuevo)}</b>`).join('<br>'), xf: x => JSON.stringify(x.cambios) }], r.cambian)
          : '<div class="alert al-i">No hay nada para cambiar.</div>'}`;
      if (r.cambian.length) $(mid + '_ap').onclick = async () => {
        if (!await confirmar(`¿Aplicar los cambios a <b>${fmtN(r.cambian.length)}</b> productos?${r.errores.length ? ` Las ${fmtN(r.errores.length)} filas con error no se aplican.` : ''} Los precios quedan en el historial.`)) return;
        const x = await rpc('productos_planilla', { p: { items, aplicar: true } });
        toast(`Listo: ${fmtN(x.cambian.length)} productos actualizados`, 'g', 6000); o.remove();
        PAG.prods = await rpc('abm_listar', { p_tabla: 'productos' }); productosPintar();
      };
    };
    await ver();
  };
}

/* ---------- Listas de precios ---------- */
/* const cambiada: const CAMPO_TXT */
function badgePre(e) { return badgeEstado(EST_PRE[e] || e); }
// Listas que se eligen en presupuestos y ventas (ESPECIAL es interna: no se asigna a clientes ni se ve en la web)
window.LISTAS_VENTA = ['MINORISTA', 'MAYORISTA', 'ESPECIAL'];
function editorPintarHdr() {
  const d = ED.det || {}; const esV = ED.modo === 'venta'; const ed = editorEditable();
  const bdg = e => esV ? badgeEstado(e) : badgePre(e);
  $('ed_est').innerHTML = d.numero ? `<b class="mono">${esc(d.numero)}</b>${d.version > 1 ? ` <span class="badge bw">versión ${d.version}</span>` : ''} ${bdg(d.estado)}` : (d.estado ? bdg(d.estado) : '<span class="badge bw">sin guardar</span>');
  const listas = (M.listas || []).filter(l => LISTAS_VENTA.includes(l.codigo) || l.id === d.lista_id).sort((a, b) => LISTAS_VENTA.indexOf(a.codigo) - LISTAS_VENTA.indexOf(b.codigo)).map(l => `<option value="${l.id}" ${l.id === d.lista_id ? 'selected' : ''}>${esc(l.nombre)}</option>`).join('');
  $('ed_hdr').innerHTML = `<div class="fr4">
    <div class="fg" style="grid-column:span 2"><label class="fl req">Cliente</label><div class="flex gap2"><div id="ed_cli_w" class="f1"></div>${ed ? '<button class="btn btn-s" title="Nuevo cliente" onclick="editorClienteNuevo()"><i class="fas fa-user-plus"></i></button>' : ''}</div></div>
    <div class="fg"><label class="fl">Lista de precios</label><select id="ed_lista" class="fs" ${ed ? '' : 'disabled'}><option value="">La del cliente</option>${listas}</select></div>
    ${esV ? `<div class="fg"><label class="fl">Condición</label><select id="ed_cond" class="fs" ${ed ? '' : 'disabled'}><option value="contado" ${d.condicion !== 'cuenta_corriente' ? 'selected' : ''}>Contado</option><option value="cuenta_corriente" ${d.condicion === 'cuenta_corriente' ? 'selected' : ''}>Cuenta corriente</option></select></div>`
          : `<div class="fg"><label class="fl">Válido hasta</label>${d.estado === 'enviado' ? `<div class="flex gap2"><input type="date" id="ed_val" class="fi" min="${hoy()}" value="${d.valido_hasta}"><button class="btn btn-s" title="Cambiar el vencimiento" onclick="presupuestoValidez()"><i class="fas fa-check"></i></button></div>` : `<input type="date" id="ed_val" class="fi" min="${hoy()}" value="${d.valido_hasta || hoy((M.empresa || {}).validez_presupuesto_dias || 2)}" ${ed ? '' : 'disabled'}>`}</div>`}
  </div><div class="fr4">
    ${esV ? `<div class="fg"><label class="fl">Recargo (neto)</label><input id="ed_rec" type="number" step="0.01" min="0" class="fi mono" value="${d.recargo_neto || 0}" ${ed ? '' : 'disabled'}></div><div class="fg"><label class="fl">Envío (neto)</label><input id="ed_env" type="number" step="0.01" min="0" class="fi mono" value="${d.envio_neto || 0}" ${ed ? '' : 'disabled'}></div>`
          : `${presupuestoFechaCampo(d, ed)}<div class="fg" style="grid-column:span 3"><label class="fl">Nota para el cliente</label><input id="ed_nota" class="fi" value="${esc(d.nota || '')}" ${ed ? '' : 'disabled'}></div>`}
  </div>${esV ? `<div class="fr"><div class="fg"><label class="fl">Nota</label><input id="ed_nota" class="fi" value="${esc(d.nota || '')}" ${ed ? '' : 'disabled'}></div><div class="fg"><label class="fl">N° de factura ARCA (si se emitió aparte)</label><input id="ed_fact" class="fi" value="${esc(d.factura_externa || '')}" ${ed ? '' : 'disabled'}></div></div>` : ''}
  ${(d.items || []).some(i => i.es_oferta) ? `<div class="alert al-w mb3" id="ed_of_w" style="display:flex;gap:10px;align-items:center"><label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin:0"><input type="checkbox" id="ed_dof" ${d.descuento_en_ofertas ? 'checked' : ''} ${ed ? '' : 'disabled'} style="width:18px;height:18px"> <b>Aplicar descuentos también a los productos en oferta</b></label><span class="ss">${d.descuento_en_ofertas ? 'Los productos en oferta llevan los descuentos (cliente, general y por monto).' : 'Sin tildar: los productos en oferta van solo al precio de la oferta. Los demás llevan sus descuentos.'}</span></div>` : ''}
  ${ed ? `<button class="btn btn-p" id="ed_hdr_ok"><i class="fas fa-floppy-disk"></i> ${ED.id ? 'Guardar cambios del encabezado' : 'Guardar encabezado y cargar productos'}</button>` : ''}`;
  const cli = d.cliente_id ? { id: d.cliente_id, label: typeof d.cliente === 'object' ? d.cliente.nombre : d.cliente } : null;
  const inp = buscador('ed_cli_w', { tipo: 'cliente', id: 'ed_cli', valor: cli, placeholder: 'Nombre, celular o documento…', onSelect: c => { if (!ED.id) { const s = $('ed_lista'); if (s) s.value = ''; } } });
  if (!ed && inp) inp.disabled = true;
  if (ed) $('ed_hdr_ok').onclick = editorGuardarHdr;
  if (ed && $('ed_dof')) $('ed_dof').onchange = async e => { const v = e.target.checked; try { await rpc('doc_descuento_ofertas', { p_tipo: ED.modo === 'venta' ? 'venta' : 'presupuesto', p_id: ED.id, p_valor: v }); toast(v ? 'Los productos en oferta llevan descuentos' : 'Los productos en oferta van sin descuento', 'g'); } finally { await editorRecargar(); } };
  if (!ED.id) { $('ed_lin_p').style.opacity = .45; $('ed_lin').innerHTML = '<div class="tdim">Guardá el encabezado para empezar a cargar productos.</div>'; $('ed_tot').innerHTML = ''; $('ed_dsc').innerHTML = ''; $('ed_fin').innerHTML = ''; $('ed_ofe').innerHTML = ''; $('ed_acc').innerHTML = ''; setTimeout(() => $('ed_cli') && $('ed_cli').focus(), 50); }
  else $('ed_lin_p').style.opacity = 1;
}
async function editorGuardarHdr() {
  const cli = Number($('ed_cli').dataset.id || 0); if (!cli) return toast('Elegí el cliente.', 'r');
  const p = { id: ED.id, cliente_id: cli, lista_id: $('ed_lista').value ? Number($('ed_lista').value) : null, nota: val('ed_nota') || null };
  const its = (ED.id && ED.det && ED.det.items) || [];
  if (its.length && p.lista_id && p.lista_id !== ED.det.lista_id) {
    const nl = ((M.listas || []).find(l => l.id === p.lista_id) || {}).nombre || 'la lista elegida';
    const man = its.filter(i => i.precio_manual).length;
    if (!await confirmar(`Vas a cambiar la lista a <b>${esc(nl)}</b>. Se recalculan los precios de ${its.length === 1 ? '<b>1</b> producto cargado' : '<b>' + its.length + '</b> productos cargados'} con esa lista.<br>Se mantienen las cantidades y los descuentos${man ? `, y ${man === 1 ? 'la línea' : 'las ' + man + ' líneas'} con precio cargado a mano no cambia${man === 1 ? '' : 'n'}` : ''}.<br>¿Continuar?`)) { $('ed_lista').value = ED.det.lista_id || ''; return; }
  }
  if (ED.modo === 'venta') { p.condicion = $('ed_cond').value; p.recargo_neto = numIn('ed_rec') || 0; p.envio_neto = numIn('ed_env') || 0; p.factura_externa = val('ed_fact') || null; ED.id = await rpc('borrador_guardar', { p }); }
  else {
    const fe = $('ed_fecha') ? $('ed_fecha').value : '';
    if (fe && fe > hoy()) return toast('La fecha del presupuesto no puede ser posterior a hoy.', 'r');
    p.valido_hasta = $('ed_val').value || null; ED.id = await rpc('presupuesto_guardar', { p });
    if (fe && fe !== String(ED.det && ED.det.fecha || hoy()).slice(0, 10)) await rpc('presupuesto_fecha', { p_id: ED.id, p_fecha: fe });
  }
  history.replaceState(null, '', '#' + (ED.modo === 'venta' ? 'ventas' : 'presupuestos'));
  toast('Encabezado guardado', 'g'); await editorRecargar();
  setTimeout(() => $('ed_prod') && $('ed_prod').focus(), 80);
}
function editorPintarLineas() {
  const d = ED.det; const ed = editorEditable(); const esV = ED.modo === 'venta';
  const items = d.items || [];
  $('ed_lista_txt').textContent = 'Lista: ' + (d.lista || '');
  const pred = Number(d.desc_linea_pred || 0), auto = d.desc_linea_auto !== false, dlIni = auto && pred > 0 ? pred : 0;
  const ctrl = !ed ? '' : ES_DUENO ? `<div class="dlp-box mb3"><div class="dlp-t"><i class="fas fa-percent"></i> Descuento por línea predeterminado</div>
      <div class="dlp-row"><div class="dlp-in"><input id="ed_dlp" type="number" step="0.01" min="0" max="99" class="fi mono" value="${pred ? Number(pred.toFixed(2)) : ''}" placeholder="0"><span>%</span></div>
      <label class="chk"><input type="checkbox" id="ed_dla" ${auto ? 'checked' : ''}> Aplicar automáticamente a nuevos productos</label>
      <button class="btn dlp-btn" id="ed_dlp_ap"><i class="fas fa-check-double"></i> Aplicar a todas las líneas</button></div>
      <div class="ss">Los productos en oferta quedan excluidos de este descuento.</div></div>`
    : (auto && pred > 0 ? `<div class="ss mb2"><i class="fas fa-percent"></i> Descuento por línea predeterminado: <b>${fmtP(pred)}</b> (lo fija el dueño; las ofertas quedan excluidas).</div>` : '');
  const fila = ed ? `<div class="fr4 mb3" style="grid-template-columns:3fr 1fr 1fr 1fr auto;align-items:end">
      <div class="fg" style="margin:0"><label class="fl">Producto</label><div id="ed_prod_w"></div></div>
      <div class="fg" style="margin:0"><label class="fl">Cantidad</label><input id="ed_cant" type="number" min="0.001" step="any" class="fi mono" value="1"></div>
      <div class="fg" style="margin:0"><label class="fl">Precio neto unit.</label><input id="ed_pu" type="number" step="0.01" class="fi mono" ${ES_DUENO ? '' : 'disabled'} placeholder="de la lista"></div>
      <div class="fg" style="margin:0"><label class="fl">Desc. línea %</label><input id="ed_dl" type="number" step="0.01" min="0" max="99" class="fi mono" value="${dlIni}" ${ES_DUENO ? '' : 'disabled'}></div>
      <div><button class="btn btn-p" id="ed_add"><i class="fas fa-plus"></i> <span id="ed_add_t">Agregar</span></button></div></div>
      <div id="ed_prod_info" class="ss mb3"></div>` : '';
  $('ed_lin').innerHTML = ctrl + fila + grilla('g_ed', [{ t: 'Código', k: 'codigo' }, { t: 'Producto', k: 'producto', f: r => esc(r.producto) + (r.es_oferta ? ' <span class="badge br">Oferta</span>' : '') + (r.sin_oferta ? ' <span class="badge bw">sin oferta</span>' : '') + (r.display ? ` <small class="ss" style="white-space:nowrap">· Display ${esc(r.display)}</small>` : '') + (r.proveedor ? ` <small class="ss" style="white-space:nowrap">· ${esc(r.proveedor)}</small>` : ''), xf: r => r.producto + (r.display ? ' (Display ' + r.display + ')' : '') + (r.proveedor ? ' [' + r.proveedor + ']' : '') }, { t: 'Cant.', k: 'cantidad', f: 'n', cls: 'tr' },
    { t: 'Precio unit. neto', k: 'precio_neto_unit', f: r => fmt(r.precio_neto_unit) + (r.precio_manual ? ' <span class="badge bw" title="Precio cargado a mano">manual</span>' : '') + (d.lista_codigo === 'ESPECIAL' && !r.precio_manual && r.precio_origen ? (r.precio_origen === 'ESPECIAL' ? ' <span class="badge bg" title="Precio especial del producto">especial</span>' : ' <span class="badge bb" title="El producto no tiene precio especial: usa el mayorista vigente">mayorista</span>') : ''), xf: r => Number(r.precio_neto_unit), cls: 'tr' },
    { t: 'Precio unit. final', k: 'pf', f: r => fmt(Number(r.precio_neto_unit) * (1 + Number(r.iva_pct) / 100)), cls: 'tr' },
    { t: 'Desc.', k: 'descuento_pct', f: r => Number(r.descuento_pct) ? fmtP(r.descuento_pct) : '', cls: 'tr' },
    { t: 'Desc. $', k: 'dpes', f: r => Number(r.descuento_pct) ? '- ' + fmt(Number(r.cantidad) * Number(r.precio_neto_unit) * Number(r.descuento_pct) / 100 * (1 + Number(r.iva_pct) / 100)) : '', cls: 'tr' },
    { t: 'Total final', k: 'tf', f: r => fmt(Number(r.cantidad) * Number(r.precio_neto_unit) * (1 - Number(r.descuento_pct) / 100) * (1 + Number(r.iva_pct) / 100)), cls: 'tr' }], items,
    { vacio: 'Todavía no hay productos', acciones: ed ? (r => `${r.es_oferta ? `<button class="btn btn-xs btn-y" title="Sacar precio de oferta" onclick="editorOferta(${r.id},true)"><i class="fas fa-tag"></i> Sacar oferta</button>` : r.sin_oferta ? `<button class="btn btn-xs btn-g" title="Volver al precio de oferta" onclick="editorOferta(${r.id},false)"><i class="fas fa-tag"></i> Poner oferta</button>` : ''}<button class="btn btn-xs btn-b" title="Modificar" onclick="editorEditarLinea(${r.id})"><i class="fas fa-pen"></i></button><button class="btn btn-xs btn-d" title="Quitar" onclick="editorQuitarLinea(${r.id})"><i class="fas fa-trash"></i></button>`) : null });
  if (ed) {
    buscador('ed_prod_w', { tipo: 'producto', id: 'ed_prod', lista: () => d.lista_id, placeholder: 'Código, nombre o categoría…', onSelect: p => {
      $('ed_prod_info').innerHTML = (p.display || p.bulto || p.displays_por_bulto ? `<b>${esc(presentacionProd(p).replace(/^ · /, ''))}</b> · ` : '') + `Precio lista: neto <b>${p.precio_neto != null ? fmt(p.precio_neto) : 'sin precio'}</b> · final <b>${p.precio_final != null ? fmt(p.precio_final) : '—'}</b>${p.controla_stock ? ' · disponible <b>' + fmtN(p.disponible) + '</b>' : ''}`;
      if ($('ed_pu') && !ED.lineaEdit) $('ed_pu').value = ''; $('ed_cant').focus(); $('ed_cant').select(); } });
    $('ed_add').onclick = editorAgregarLinea;
    if ($('ed_dlp')) { $('ed_dlp').onchange = () => editorDescLinea(false); $('ed_dla').onchange = () => editorDescLinea(false); $('ed_dlp_ap').onclick = () => editorDescLinea(true); }
    $('ed_cant').onkeydown = e => { if (e.key === 'Enter') editorAgregarLinea(); };
  }
  // totales
  let t;
  if (esV) { t = d.totales || {}; if (t.error) { $('ed_tot').innerHTML = `<div class="alert al-r">${esc(t.error)}</div>`; } }
  else t = d;
  const dcli = Number(d.descuento_cliente_pct || 0), dgen = Number(d.descuento_pct || 0);
  const detDesc = [dcli ? 'cliente ' + fmtP(dcli) : '', dgen ? 'general ' + fmtP(dgen) : ''].filter(Boolean).join(' · ');
  if (!t || !t.error) $('ed_tot').innerHTML = ''; // el recuadro de neto/IVA ya no se muestra: el resumen central cierra con el mismo total
  ED.total = Number(t.total || 0);
  // desglose de descuentos en precio final, al lado de los totales
  $('ed_ofe').innerHTML = items.length ? resumenOfertasHtml(items) : '';
  $('ed_fin').innerHTML = items.length && t && !t.error ? resumenHtml(calcResumen({ items, total: t.total, dcli, dgen, recargo: esV ? Number(d.recargo_neto || 0) : 0, envio: esV ? Number(d.envio_neto || 0) : 0 }), esV ? 'Resumen de la venta' : 'Resumen del presupuesto') : '';
  // descuento general al pie (en % o en $), antes de grabar / confirmar
  $('ed_dsc').innerHTML = !items.length ? '' : (ed ? `<div class="panel" style="margin:0"><div class="ph"><span class="pt"><span class="paso">3</span>Descuento general</span></div><div class="pb">
      ${dcli ? `<div class="ss mb2">El cliente ya tiene <b>${fmtP(dcli)}</b> de descuento propio (se aplica solo).</div>` : ''}
      <div class="flex gap2"><input id="ed_dg" type="number" step="0.01" min="0" class="fi mono" value="${dgen ? Number(dgen.toFixed(2)) : ''}" placeholder="0" ${ES_DUENO ? '' : 'disabled'}><select id="ed_dgm" class="fs" style="width:70px" ${ES_DUENO ? '' : 'disabled'}><option value="pct">%</option><option value="imp">$</option></select></div>
      <label class="fl mt2">Motivo del descuento / precio especial</label><input id="ed_dgmot" class="fi" placeholder="Obligatorio si hay descuento o precio especial" value="${esc(d.descuento_motivo || '')}" ${ES_DUENO ? '' : 'disabled'}>
      ${ES_DUENO ? `<button class="btn btn-s mt2" style="width:100%" onclick="editorDescuento()"><i class="fas fa-tag"></i> Aplicar descuento y motivo</button><div class="ss mt2">En $: es el importe que se descuenta del total con IVA.</div>` : '<div class="ss mt2">El descuento general lo autoriza el dueño.</div>'}</div></div>`
    : (dgen ? `<div class="panel" style="margin:0"><div class="pb"><b>Descuento general ${fmtP(dgen)}</b>${d.descuento_motivo ? `<div class="ss">${esc(d.descuento_motivo)}</div>` : ''}</div></div>` : ''));
  // acciones
  let acc = '';
  if (esV) {
    if (d.estado === 'borrador') acc = `<button class="btn btn-p btn-xl" onclick="ventaConfirmar()" ${items.length ? '' : 'disabled'}><i class="fas fa-check"></i> Confirmar venta</button><button class="btn btn-d" onclick="ventaDescartar(${d.id})"><i class="fas fa-trash"></i> Descartar</button>`;
    else if (d.comprobante_id) acc = `<button class="btn btn-b" onclick="verComprobante(${d.comprobante_id})"><i class="fas fa-eye"></i> Ver comprobante emitido</button>`;
  } else {
    const ok = items.length > 0;
    if (d.estado === 'borrador') acc = `<button class="btn btn-p btn-xl" onclick="presupuestoGrabar(${d.id})" ${ok ? '' : 'disabled'}><i class="fas fa-floppy-disk"></i> Grabar presupuesto</button><span class="ss">${ok ? 'Al grabarlo queda pendiente: lo mandás al cliente y, cuando confirma, lo convertís en venta.' : 'Cargá al menos un producto para grabarlo.'}</span><button class="btn btn-d" onclick="presupuestoAnular(${d.id})"><i class="fas fa-ban"></i> Anular</button>`;
    else {
      acc = `<button class="btn btn-pdf" onclick="presupuestoPdf(${d.id})"><i class="fas fa-file-pdf"></i> PDF</button><button class="btn btn-s" title="PDF solo con los productos y cantidades, sin precios ni totales" onclick="presupuestoPdf(${d.id},true)"><i class="fas fa-file-lines"></i> PDF sin precios</button>`;
      if (d.estado === 'enviado') acc += `<button class="btn btn-wa" onclick="presupuestoWa(${d.id})"><i class="fab fa-whatsapp"></i> Enviar por WhatsApp</button><button class="btn btn-p btn-xl" onclick="presupuestoConvertir(${d.id})"><i class="fas fa-cash-register"></i> Cliente confirmó: convertir en venta</button><button class="btn btn-d" onclick="presupuestoRechazar(${d.id})"><i class="fas fa-ban"></i> Rechazado</button>`;
      if (['enviado', 'vencido'].includes(d.estado) && !d.venta) acc += `<button class="btn btn-b" onclick="presupuestoModificar(${d.id})"><i class="fas fa-pen"></i> Modificar</button>`;
      acc += `<button class="btn btn-s" onclick="presupuestoDuplicar(${d.id})"><i class="fas fa-copy"></i> Duplicar</button>`;
      if (['enviado', 'vencido'].includes(d.estado) && !d.venta) acc += `<button class="btn btn-d" onclick="presupuestoAnular(${d.id})"><i class="fas fa-ban"></i> Anular</button>`;
    }
    if (d.venta) acc += `<button class="btn btn-b" onclick="verComprobante(${d.venta.id})"><i class="fas fa-eye"></i> Ver venta ${esc(d.venta.numero)}</button>`;
  }
  $('ed_acc').innerHTML = acc;
}
async function pdfComprobante(id) {
  const d = await rpc('comprobante_detalle', { p_id: id }); const ri = false; // al cliente: siempre precio final, sin texto de IVA
  const doc = pdfDocumento({ titulo: d.tipo_nombre.toUpperCase(), numero: d.numero, fecha: fmtD(d.fecha), sub: 'Comprobante interno · no válido como factura',
    receptor: { titulo: 'Cliente', lineas: [d.cliente.nombre, d.cliente.documento, d.cliente.direccion, d.cliente.celular] },
    extra: { titulo: 'Condiciones', lineas: [d.condicion === 'contado' ? 'Contado' : 'Cuenta corriente', d.lista && d.lista !== 'ESPECIAL' ? 'Lista: ' + d.lista : '', d.origen ? 'Origen: ' + d.origen.numero : '', d.factura_externa ? 'Factura ARCA: ' + d.factura_externa : '', d.pedido ? 'Pedido: ' + d.pedido : '', d.presupuesto ? 'Presupuesto: ' + d.presupuesto : ''] },
    ...pdfItems(d.items, ri),
    totales: d.tipo === 'VTA' && !ri ? totalesPdfOfertas(d, 'TOTAL DE LA VENTA') : comprobanteTotalesPdf(d, ri),
    notas: [d.motivo ? 'Motivo / nota: ' + d.motivo : '', d.tipo !== 'NC' && Number(d.saldo) > 0 ? 'Saldo pendiente: ' + fmt(d.saldo) : ''].filter(Boolean).join('\n') });
  pdfSave(doc, d.numero.replace(/\s+/g, '_'));
}

/* ----- Nota de crédito / débito ----- */
/* constantes: se modifican en el lugar */
Object.assign(CAMPOS_PRODUCTO.find(c => c.k === 'precio_lista3'), { l: 'Precio especial (lista interna)', ayuda: 'Opcional. Solo para la lista ESPECIAL de presupuestos y ventas; no se ve en la web. Vacío = con la lista ESPECIAL se usa el precio mayorista vigente.' });
LIN_CAMPOS.find(c => c[0] === 'precio_lista3')[1] = 'Precio especial';
CAMPOS_PRECIO.find(c => c[0] === 'precio_lista3')[1] = 'Precio especial';
{ const x = PLANI_COLS.find(c => c[0] === 'precio_lista3'); x[1] = 'Precio especial'; x[2] = /especial|lista\s*3/; }
CAMPO_TXT.precio_lista3 = 'Precio especial del producto (si no tiene, toma el mayorista)';
'inyectado';
