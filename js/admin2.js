'use strict';
/* ERA Portal — admin2.js : CMS bagian 2 (inquiries • file • PDF • statistik • pengguna • audit • pengaturan) */

/* ============================================================
   INQUIRIES (admin)
   ============================================================ */
const INQ_ST = { new: ['New', 'b-solid'], in_review: ['In review', 'b-warn'], followed_up: ['Followed up', 'b-info'], closed: ['Closed', 'b-neu'] };
const inqPill = s => `<span class="badge dot ${(INQ_ST[s] || ['', 'b-neu'])[1]}">${esc((INQ_ST[s] || [s])[0])}</span>`;
Pages.inquiries = async function (p, q, T) {
  const main = Shell.admin('inq', 'Inquiries'), st = { type: 'all', status: 'all', q: '', page: 1 }; let data = null, seq = 0;
  main.innerHTML = head('Public & institutional', 'Public Inquiries Inbox', 'Pengajuan kolaborasi, kemitraan, relawan, dan pesan dari formulir publik.', `<button class="btn btn-o" id="xi">${icon('download', 's16')} Export CSV</button>`) + `<div class="pnl" style="margin-top:20px"><div class="ct-tabs" id="it"></div><div class="filters" style="grid-template-columns:2fr 1fr auto;box-shadow:none;margin-bottom:16px"><div><label class="f" for="iq">Cari</label><div class="inp-ic">${icon('search')}<input class="inp" id="iq" type="search" placeholder="Nama, email, institusi, nomor ref…"></div></div><div><label class="f" for="is">Status</label><select class="inp" id="is"><option value="all">Semua</option>${Object.keys(INQ_ST).map(k => `<option value="${k}">${INQ_ST[k][0]}</option>`).join('')}</select></div><button class="btn btn-o" id="ir">Reset</button></div><div id="ib">${Views.lines(5)}</div></div>`;
  async function load() {
    const my = ++seq;
    try {
      const args = { type: st.type, status: st.status, q: st.q, page: st.page, size: 15 }, show = d => { if (my !== seq || !T.ok()) return; data = d; draw(); };
      if (st.q) show(await API.call('inq.list', args)); else await API.swrAuth('inq.list', args, show);
    } catch (e) { if (my === seq && T.ok()) $('#ib', main).innerHTML = errBox(e); }
  }
  function draw() {
    const d = data;
    $('#it', main).innerHTML = [{ key: 'all', label: 'All' }].concat(d.types).map(t => `<button data-t="${t.key}" class="${st.type === t.key ? 'on' : ''}">${esc(t.label)}<i>${d.counts[t.key] || 0}</i></button>`).join('');
    $('#ib', main).innerHTML = d.rows.length ? `<div class="tbl-w"><table class="tbl"><thead><tr><th>Sender / Institution</th><th>Scope</th><th>Received</th><th>Status</th><th></th></tr></thead><tbody>${d.rows.map(r => `<tr data-id="${esc(r.id)}" ${r.status === 'new' ? 'style="font-weight:600"' : ''}><td><b>${esc(r.name)}</b><div class="muted xs" style="font-weight:400">${esc(r.organization || r.email)}</div></td><td><span class="badge">${esc(r.typeLabel)}</span><div class="code" style="font-weight:400">${esc(r.id)}</div></td><td class="muted sm" style="font-weight:400">${esc(ago(r.createdAt))}</td><td>${inqPill(r.status)}</td><td><button class="btn btn-p btn-sm" data-o="${esc(r.id)}">Open</button></td></tr>`).join('')}</tbody></table></div>` + pager(d.total, d.page, d.size) : Views.empty('Tidak ada pengajuan', 'Pengajuan dari formulir publik akan muncul di sini.', '', 'inbox');
  }
  function openDrawer(r) {
    const dr = Drawer.open(`<div class="mono xs muted">${esc(r.id)} · ${esc(r.typeLabel)}</div><h2 style="margin:6px 0 4px">${esc(r.name)}</h2><div class="muted sm">${esc(r.organization || '')}</div>
    <div class="kv" style="margin:16px 0"><div>Email</div><div><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></div><div>Telepon</div><div>${esc(r.phone || '—')}</div><div>Diterima</div><div>${esc(fmtDT(r.createdAt))}</div>${Object.keys(r.extra || {}).map(k => `<div>${esc(k)}</div><div>${esc(r.extra[k])}</div>`).join('')}</div>
    <div class="eyebrow">Subjek</div><b>${esc(r.subject || '—')}</b><div class="card hl pad" style="margin:10px 0 16px;white-space:pre-wrap">${esc(r.message)}</div>
    ${r.attachmentUrl ? `<div class="notice" style="margin-bottom:16px">${icon('file')}<div class="sm"><a href="${esc(r.attachmentUrl)}" target="_blank" rel="noopener noreferrer">Buka lampiran di Drive</a> <span class="muted">(hanya dapat dibuka akun pemilik Drive)</span></div></div>` : ''}
    <div class="fgrid" style="margin-bottom:12px"><div><label class="f" for="ds">Status</label><select class="inp" id="ds">${Object.keys(INQ_ST).map(k => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${INQ_ST[k][0]}</option>`).join('')}</select></div><div><label class="f" for="da">Ditugaskan ke</label><input class="inp" id="da" value="${esc(r.assignedTo || '')}" placeholder="Nama PIC"></div><div class="full"><label class="f" for="dn">Catatan internal</label><textarea class="inp" id="dn" rows="3">${esc(r.adminNote || '')}</textarea></div><div class="full"><label class="f" for="dr">Balas via email (opsional)</label><textarea class="inp" id="dr" rows="4" placeholder="Tulis balasan — akan dikirim ke ${esc(r.email)}"></textarea></div></div>
    <div class="row"><button class="btn btn-p" id="dsv">${icon('check', 's16')} Simpan</button><button class="btn btn-a" id="dsd">${icon('send', 's16')} Simpan & Kirim balasan</button></div>`);
    const save = async (btn, reply) => { const rep = reply ? $('#dr', dr.el).value.trim() : ''; if (reply && !rep) { toast('Tulis balasan terlebih dahulu.', 'warn'); return; } await guard(btn, async () => { await API.call('inq.update', { id: r.id, status: $('#ds', dr.el).value, assignedTo: $('#da', dr.el).value, adminNote: $('#dn', dr.el).value, reply: rep }); dr.close(); load(); Shell.refreshBadges(true); }, reply ? 'Balasan terkirim.' : 'Tersimpan.'); };
    $('#dsv', dr.el).onclick = e => save(e.currentTarget, false); $('#dsd', dr.el).onclick = e => save(e.currentTarget, true);
    if (r.status === 'new') API.call('inq.update', { id: r.id, status: 'in_review' }).then(() => { Shell.refreshBadges(true); }).catch(() => { });
  }
  main.addEventListener('click', e => {
    const t = e.target.closest('#it [data-t]'); if (t) { st.type = t.dataset.t; st.page = 1; load(); return; }
    const pg = e.target.closest('[data-p]'); if (pg && !pg.disabled) { st.page = Number(pg.dataset.p); load(); return; }
    const o = e.target.closest('[data-o]'); if (o) { const r = data.rows.filter(x => x.id === o.dataset.o)[0]; if (r) openDrawer(r); }
  });
  $('#iq', main).addEventListener('input', debounce(e => { st.q = e.target.value.trim(); st.page = 1; load(); }, 350));
  $('#is', main).onchange = e => { st.status = e.target.value; st.page = 1; load(); };
  $('#ir', main).onclick = () => { st.q = ''; st.status = 'all'; st.type = 'all'; st.page = 1; $('#iq', main).value = ''; $('#is', main).value = 'all'; load(); };
  $('#xi', main).onclick = async e => { const d = await guard(e.currentTarget, () => API.call('export.data', { entity: 'inquiries' })); if (d) downloadText(d.filename, d.csv, 'text/csv;charset=utf-8'); };
  load();
};

/* ============================================================
   FILE MANAGER
   ============================================================ */
Pages.files = async function (p, q, T) {
  const adm = Auth.isAdmin, main = Shell.admin('files', 'File Manager'), st = { category: 'all', access: 'all', q: '', page: 1 }; let data = null, seq = 0;
  main.innerHTML = head('Drive repository', 'File Manager', 'Berkas terhubung ke Google Drive. Berkas diunggah sebagai internal dan otomatis dibuka publik saat kontennya diterbitkan.', `<button class="btn btn-p" id="up">${icon('upload', 's16')} Upload File</button>`) + `<div class="grid" style="grid-template-columns:230px 1fr;gap:24px;margin-top:20px"><aside class="pnl" style="margin:0;padding:14px;align-self:start" id="fc">${Views.lines(6)}</aside><div class="pnl" style="margin:0"><div class="row" style="margin-bottom:14px"><div class="inp-ic" style="flex:1;min-width:200px">${icon('search')}<input class="inp" id="fq" type="search" placeholder="Cari nama berkas…"></div><select class="inp" id="fa" style="width:auto"><option value="all">Semua akses</option><option value="public">Public</option><option value="internal">Internal</option></select></div><div id="fb">${Views.lines(5)}</div></div></div>`;
  async function load() {
    const my = ++seq;
    try { const d = await API.call('file.list', { category: st.category, access: st.access, q: st.q, page: st.page, size: 20 }); if (my !== seq || !T.ok()) return; data = d; draw(); } catch (e) { if (my === seq && T.ok()) $('#fb', main).innerHTML = errBox(e); }
  }
  function draw() {
    const d = data;
    $('#fc', main).innerHTML = ['all'].concat(d.categories).map(c => `<button class="qa" data-c="${c}" style="${st.category === c ? 'background:var(--tint)' : ''};padding:9px 12px;margin-bottom:4px">${icon('folder', 's16')}<b class="sm">${c === 'all' ? 'Semua berkas' : esc(c.replace(/_/g, ' '))}</b></button>`).join('');
    $('#fb', main).innerHTML = d.rows.length ? `<div class="tbl-w"><table class="tbl"><thead><tr><th>Name</th><th>Category</th><th>Owner</th><th>Access</th><th>Size</th><th>Uploaded</th><th></th></tr></thead><tbody>${d.rows.map(f => `<tr data-id="${esc(f.id)}"><td><div class="row" style="flex-wrap:nowrap">${icon(/image/.test(f.mime) ? 'image' : 'file')}<div style="min-width:0"><b class="sm">${esc(f.name)}</b>${f.note ? `<div class="xs muted">${esc(f.note)}</div>` : ''}</div></div></td><td class="sm">${esc(String(f.category).replace(/_/g, ' '))}</td><td class="sm">${esc(f.owner)}</td><td><span class="badge ${f.access === 'public' ? 'b-ok' : 'b-neu'}">${f.access === 'public' ? 'Public' : 'Internal'}</span></td><td class="sm">${esc(fmtBytes(f.size))}</td><td class="muted sm">${esc(ago(f.uploadedAt))}</td><td class="acts"><button class="btn btn-o btn-sm btn-ic" data-a="copy" title="Salin tautan" aria-label="Salin tautan">${icon('link', 's16')}</button><button class="btn btn-o btn-sm btn-ic" data-a="dl" title="Unduh" aria-label="Unduh">${icon('download', 's16')}</button>${adm ? `<button class="btn btn-o btn-sm btn-ic" data-a="acc" title="Ubah akses" aria-label="Ubah akses">${icon(f.access === 'public' ? 'lock' : 'globe', 's16')}</button>` : ''}<button class="btn btn-d btn-sm btn-ic" data-a="del" title="Hapus" aria-label="Hapus">${icon('trash', 's16')}</button></td></tr>`).join('')}</tbody></table></div>` + pager(d.total, d.page, d.size) : Views.empty('Belum ada berkas', 'Unggah berkas pertama Anda.', '', 'folder');
  }
  main.addEventListener('click', async e => {
    const c = e.target.closest('[data-c]'); if (c) { st.category = c.dataset.c; st.page = 1; load(); return; }
    const pg = e.target.closest('[data-p]'); if (pg && !pg.disabled) { st.page = Number(pg.dataset.p); load(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return; const f = data.rows.filter(x => x.id === a.closest('tr').dataset.id)[0];
    if (a.dataset.a === 'copy') { navigator.clipboard && navigator.clipboard.writeText(f.url).then(() => toast('Tautan disalin.')); }
    if (a.dataset.a === 'dl') { const d = await guard(a, () => API.call('file.download', { id: f.id })); if (d) downloadB64(d.name, d.mime, d.b64); }
    if (a.dataset.a === 'acc') { const to = f.access === 'public' ? 'internal' : 'public'; if (await Modal.confirm({ title: 'Ubah akses ke ' + to + '?', msg: to === 'public' ? 'Siapa pun dengan tautan dapat melihat berkas ini.' : 'Berkas tidak lagi dapat dibuka publik — gambar pada situs mungkin tidak tampil.', ok: 'Ubah' })) { await guard(a, () => API.call('file.update', { id: f.id, access: to }), 'Akses diperbarui.'); load(); } }
    if (a.dataset.a === 'del') { if (await Modal.confirm({ title: 'Hapus berkas?', html: '<b>' + esc(f.name) + '</b><br>Berkas dipindahkan ke trash Drive. Konten yang memakainya akan kehilangan gambar.', danger: true, ok: 'Hapus' })) { a.closest('tr').style.opacity = .4; await guard(null, () => API.call('file.delete', { id: f.id }), 'Berkas dihapus.'); load(); } }
  });
  $('#fq', main).addEventListener('input', debounce(e => { st.q = e.target.value.trim(); st.page = 1; load(); }, 350));
  $('#fa', main).onchange = e => { st.access = e.target.value; st.page = 1; load(); };
  $('#up', main).onclick = () => {
    const cats = data ? data.categories : [], m = Modal.open({ title: 'Upload File', body: `<div class="drop" id="dz" tabindex="0" role="button">${icon('upload', 's32')}<div><b>Seret berkas ke sini</b> atau klik untuk memilih</div><div class="xs">Gambar, PDF, Office, CSV · maks. ${data ? data.maxMb : 8} MB</div><input type="file" id="uf" hidden></div><div id="un" class="sm" style="margin:10px 0"></div><div class="fgrid"><div><label class="f" for="uc">Kategori</label><select class="inp" id="uc">${cats.map(c => `<option value="${c}">${esc(c.replace(/_/g, ' '))}</option>`).join('')}</select></div>${adm ? `<div><label class="f">Akses</label><label class="chk"><input type="radio" name="ua" value="internal" checked> Internal</label><label class="chk"><input type="radio" name="ua" value="public"> Public</label></div>` : ''}</div>`, footer: '<button class="btn btn-o" data-n>Batal</button><button class="btn btn-p" id="ugo" disabled>Unggah</button>' });
    let file = null; const dz = $('#dz', m.el), uf = $('#uf', m.el), set = f => { file = f; $('#un', m.el).innerHTML = f ? icon('file', 's16') + ' <b>' + esc(f.name) + '</b> · ' + esc(fmtBytes(f.size)) : ''; $('#ugo', m.el).disabled = !f; };
    dz.onclick = () => uf.click(); dz.onkeydown = e => { if (e.key === 'Enter') uf.click(); }; uf.onchange = () => set(uf.files[0]);
    ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop', e => set(e.dataTransfer.files[0]));
    $('[data-n]', m.el).onclick = () => m.close();
    $('#ugo', m.el).onclick = async e => { const b = e.currentTarget; b.textContent = 'Mengunggah…'; await guard(b, async () => { const b64 = await readFileB64(file, (data ? data.maxMb : 8) * 1048576); await API.call('file.upload', { name: file.name, b64: b64, category: $('#uc', m.el).value, access: (m.el.querySelector('[name=ua]:checked') || {}).value || 'internal' }); m.close(); load(); }, 'Berkas diunggah.'); b.textContent = 'Unggah'; };
  };
  load();
};

/* ============================================================
   PDF GENERATOR (wizard 4 langkah)
   ============================================================ */
Pages.pdf = async function (p, q, T) {
  const main = Shell.admin('pdf', 'PDF Generator'), W = { step: 1, type: '', entity: '', f: { status: 'all', from: '', to: '', locationId: '' }, rows: [], sel: new Set(), title: '', force: false, res: null };
  const TYPES = [['expedition', 'Expedition / Activity Report', 'Laporan ekspedisi lapangan dan aktivitas.', 'compass', 'expeditions'], ['research', 'Research Report', 'Laporan penelitian terstruktur.', 'flask', 'research'], ['species', 'Species Catalogue', 'Katalog taksa dengan lembar fakta.', 'fish', 'species'], ['specimens', 'Specimen Catalogue', 'Katalog baucer spesimen digital.', 'layers', 'specimens'], ['recap', 'Filtered Data Recap', 'Rekap tabel dari kategori pilihan.', 'list', '']];
  const can = t => !t[4] || Auth.can(SCH()[t[4]].perm);
  main.innerHTML = head('Auto-report', 'PDF Generator', 'Susun laporan PDF dari data ERA. Dokumen dibuat di Google Docs lalu dikonversi dan disimpan di Drive; data sumber tidak berubah.') + `<div class="stepper" id="stp"></div><div class="pnl" id="stage"></div><div class="pnl"><div class="pnl-h"><h2>Generated reports</h2></div><div id="hist">${Views.lines(3)}</div></div>`;
  const stage = $('#stage', main);
  const stepper = () => { $('#stp', main).innerHTML = ['Select Report Type', 'Select Data', 'Validate', 'Result'].map((s, i) => `<div class="${W.step === i + 1 ? 'on' : W.step > i + 1 ? 'done' : ''}"><i>${W.step > i + 1 ? '✓' : i + 1}</i>${s}</div>`).join(''); };
  async function history() { try { const d = await API.call('pdf.list', {}); $('#hist', main).innerHTML = d.rows.length ? `<div class="tbl-w"><table class="tbl"><thead><tr><th>Name</th><th>Note</th><th>By</th><th>Date</th><th></th></tr></thead><tbody>${d.rows.map(r => `<tr><td><b class="sm">${esc(r.name)}</b></td><td class="sm muted">${esc(r.note || '')}</td><td class="sm">${esc(r.owner)}</td><td class="muted sm">${esc(fmtDT(r.uploadedAt))}</td><td><button class="btn btn-o btn-sm" data-dl="${esc(r.id)}">${icon('download', 's16')} Unduh</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Belum ada laporan.</p>'; } catch (e) { $('#hist', main).innerHTML = errBox(e); } }
  async function loadRows() { stage.innerHTML = Views.lines(5); try { const d = await API.call('pdf.options', { type: W.type, entity: W.entity, status: W.f.status, from: W.f.from, to: W.f.to, locationId: W.f.locationId }); W.rows = d.rows; W.entity = d.entity; W.sel = new Set([...W.sel].filter(id => d.rows.some(r => r.id === id))); render(); } catch (e) { stage.innerHTML = errBox(e); } }
  function render() {
    stepper();
    if (W.step === 1) {
      stage.innerHTML = `<div class="grid g3">${TYPES.filter(can).map(t => `<button class="opt ${W.type === t[0] ? 'on' : ''}" data-t="${t[0]}" style="text-align:left;font:inherit;color:inherit">${icon(t[3], 's24')}<h3 style="font-size:17px;margin:8px 0 4px">${t[1]}</h3><div class="muted sm">${t[2]}</div></button>`).join('')}</div>${W.type === 'recap' ? `<div style="margin-top:16px;max-width:320px"><label class="f" for="re">Kategori data</label><select class="inp" id="re">${Object.keys(SCH()).filter(k => Auth.can(SCH()[k].perm)).map(k => `<option value="${k}" ${W.entity === k ? 'selected' : ''}>${esc(SCH()[k].label)}</option>`).join('')}</select></div>` : ''}<div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn btn-p" id="n1" ${W.type ? '' : 'disabled'}>Next ${icon('arrowR', 's16')}</button></div>`;
    } else if (W.step === 2) {
      stage.innerHTML = `<div class="filters" style="grid-template-columns:repeat(4,1fr) auto;box-shadow:none"><div><label class="f" for="p1">Status</label><select class="inp" id="p1"><option value="all">Semua</option>${['draft', 'submitted', 'approved', 'published'].map(s => `<option value="${s}" ${W.f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label class="f" for="p2">Dari tanggal</label><input class="inp" id="p2" type="date" value="${esc(W.f.from)}"></div><div><label class="f" for="p3">Sampai</label><input class="inp" id="p3" type="date" value="${esc(W.f.to)}"></div><div><label class="f" for="p4">Lokasi</label><select class="inp" id="p4"><option value="">Semua</option>${((ERA.S.lists || {}).locations || []).map(l => `<option value="${esc(l.id)}" ${W.f.locationId === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div><button class="btn btn-o" id="pa">Terapkan</button></div>
      <div class="row sp" style="margin:6px 0 12px"><label class="chk"><input type="checkbox" id="pall"> Pilih semua</label><span class="badge b-solid" id="pcnt">Selected: ${W.sel.size} items</span></div>${W.rows.length ? `<div class="tbl-w" style="max-height:420px"><table class="tbl"><thead><tr><th style="width:36px"></th><th>Title</th><th>Date</th><th>Location</th><th>Status</th><th>Kelengkapan</th></tr></thead><tbody>${W.rows.map(r => `<tr><td><input type="checkbox" data-r="${esc(r.id)}" ${W.sel.has(r.id) ? 'checked' : ''} aria-label="Pilih"></td><td><b class="sm">${esc(r.title)}</b><div class="code">${esc(r.id)}</div></td><td class="sm">${esc(fmtDate(r.date))}</td><td class="sm">${esc(r.location || '—')}</td><td>${stPill(r.status)}</td><td>${r.missing.length ? `<span class="badge b-warn" title="${esc(r.missing.join(', '))}">${r.missing.length} kosong</span>` : '<span class="badge b-ok">Lengkap</span>'}</td></tr>`).join('')}</tbody></table></div>` : Views.empty('Tidak ada data', 'Ubah filter.', '', 'list')}<div class="row sp" style="margin-top:20px"><button class="btn btn-o" id="b2">${icon('arrowL', 's16')} Back</button><button class="btn btn-p" id="n2" ${W.sel.size ? '' : 'disabled'}>Next ${icon('arrowR', 's16')}</button></div>`;
    } else if (W.step === 3) {
      const sel = W.rows.filter(r => W.sel.has(r.id)), bad = sel.filter(r => r.missing.length);
      stage.innerHTML = `<h2 style="font-size:20px">Validasi sebelum membuat PDF</h2><div class="chk-i ${bad.length ? 'w' : ''}">${icon(bad.length ? 'alert' : 'checkC')}<div><b>${sel.length - bad.length} dari ${sel.length} entri lengkap</b>${bad.length ? `<div class="xs">${bad.length} entri memiliki kolom wajib kosong.</div>` : ''}</div></div>${bad.map(r => `<div class="chk-i w">${icon('alert')}<div><b>${esc(r.title)}</b><div class="xs">Kosong: ${esc(r.missing.join(', '))} · <a href="#/app/edit/${W.entity}/${esc(r.id)}">Perbaiki</a></div></div></div>`).join('')}${bad.length ? `<label class="chk"><input type="checkbox" id="force" ${W.force ? 'checked' : ''}> Tetap buat PDF meski ada data belum lengkap</label>` : ''}<div style="max-width:520px;margin-top:16px"><label class="f" for="ptt">Judul laporan</label><input class="inp" id="ptt" value="${esc(W.title || (TYPES.filter(t => t[0] === W.type)[0] || [])[1] || '')}"></div><div class="row sp" style="margin-top:20px"><button class="btn btn-o" id="b3">${icon('arrowL', 's16')} Back</button><button class="btn btn-p" id="gen" ${bad.length && !W.force ? 'disabled' : ''}>${icon('file', 's16')} Generate & Render PDF</button></div>`;
    } else {
      stage.innerHTML = W.res && W.res.error ? `<div class="notice bad">${icon('alert')}<div><b>PDF gagal dibuat.</b><div class="sm">${esc(W.res.error)}</div></div></div><div class="row" style="margin-top:16px"><button class="btn btn-o" id="b4">${icon('arrowL', 's16')} Kembali</button><button class="btn btn-p" id="gen">Coba lagi</button></div>` : `<div class="tc" style="padding:20px"><div class="stat" style="justify-content:center;border:0"><div class="ico" style="background:var(--ok-bg);color:var(--ok);width:64px;height:64px;border-radius:50%">${icon('check', 's32')}</div></div><h2 style="margin-top:10px">PDF berhasil dibuat</h2><div class="mono sm">${esc(W.res.name)}</div><div class="muted sm">${W.res.count} entri · ${esc(fmtBytes(W.res.size))}</div><div class="row" style="justify-content:center;margin-top:16px"><button class="btn btn-p" id="dlr">${icon('download', 's16')} Download PDF</button><a class="btn btn-o" href="${esc(W.res.url)}" target="_blank" rel="noopener noreferrer">Open in Drive ${icon('ext', 's16')}</a><button class="btn btn-o" id="again">Generate another</button></div></div>`;
    }
  }
  main.addEventListener('click', async e => {
    const t = e.target.closest('[data-t]'); if (t && W.step === 1) { W.type = t.dataset.t; W.entity = (TYPES.filter(x => x[0] === W.type)[0] || [])[4] || Object.keys(SCH()).filter(k => Auth.can(SCH()[k].perm))[0]; W.sel.clear(); render(); return; }
    const dl = e.target.closest('[data-dl]'); if (dl) { const d = await guard(dl, () => API.call('file.download', { id: dl.dataset.dl })); if (d) downloadB64(d.name, d.mime, d.b64); return; }
    const id = e.target.id;
    if (id === 'n1') { await loadLists(); W.step = 2; loadRows(); }
    else if (id === 'b2') { W.step = 1; render(); } else if (id === 'n2') { W.step = 3; render(); } else if (id === 'b3') { W.step = 2; render(); } else if (id === 'b4') { W.step = 3; render(); }
    else if (id === 'pa') { W.f = { status: $('#p1').value, from: $('#p2').value, to: $('#p3').value, locationId: $('#p4').value }; loadRows(); }
    else if (id === 'again') { W.step = 1; W.sel.clear(); W.res = null; render(); }
    else if (id === 'dlr') { const d = await guard(e.target, () => API.call('file.download', { id: W.res.id })); if (d) downloadB64(d.name, d.mime, d.b64); }
    else if (id === 'gen') {
      const b = e.target; b.disabled = true; b.textContent = 'Membuat PDF… (±10–30 dtk)'; const ttl = $('#ptt'); if (ttl) W.title = ttl.value;
      try { W.res = await API.call('pdf.generate', { type: W.type, entity: W.entity, ids: Array.from(W.sel), title: W.title, force: W.force }); W.step = 4; render(); history(); } catch (er) { W.res = { error: er.message }; W.step = 4; render(); }
    }
  });
  main.addEventListener('change', e => {
    if (e.target.id === 're') { W.entity = e.target.value; W.sel.clear(); }
    if (e.target.id === 'pall') { W.rows.forEach(r => e.target.checked ? W.sel.add(r.id) : W.sel.delete(r.id)); $$('[data-r]', main).forEach(c => { c.checked = e.target.checked; }); $('#pcnt').textContent = 'Selected: ' + W.sel.size + ' items'; $('#n2').disabled = !W.sel.size; }
    if (e.target.dataset.r) { e.target.checked ? W.sel.add(e.target.dataset.r) : W.sel.delete(e.target.dataset.r); $('#pcnt').textContent = 'Selected: ' + W.sel.size + ' items'; $('#n2').disabled = !W.sel.size; }
    if (e.target.id === 'force') { W.force = e.target.checked; $('#gen').disabled = !W.force; }
  });
  render(); history();
};

/* ============================================================
   REPORTS & STATISTICS
   ============================================================ */
Pages.stats = async function (p, q, T) {
  Libs.load('chart').catch(() => { });
  const main = Shell.admin('stats', 'Reports & Statistics'), f = { from: '', to: '' }; let last = null;
  main.innerHTML = head('Analytics', 'Reports & Statistics', 'Ringkasan data penelitian, ekspedisi, taksa, dan publikasi.', `<button class="btn btn-o" id="xs">${icon('download', 's16')} Export CSV</button>`) + `<div class="filters" style="grid-template-columns:1fr 1fr auto auto;margin-top:20px"><div><label class="f" for="sf1">Dibuat dari</label><input class="inp" id="sf1" type="date"></div><div><label class="f" for="sf2">Sampai</label><input class="inp" id="sf2" type="date"></div><button class="btn btn-p" id="sa">Apply</button><button class="btn btn-o" id="sr">Reset</button></div><div id="sb">${Views.lines(6)}</div>`;
  async function load() {
    try {
      const d = await API.call('stats.get', f); if (!T.ok()) return; last = d;
      const adm = Auth.isAdmin, K = o => Object.keys(o || {});
      $('#sb', main).innerHTML = `<div class="kpis">${[['flask', 'Research', d.totals.research], ['compass', 'Expeditions', d.totals.expeditions], ['book', 'Publications', d.totals.publications], ['fish', 'Taxa', d.totals.species]].map(x => `<div class="kpi"><span class="ico">${icon(x[0])}</span><small>${x[1]}</small><b>${fmtNum(x[2])}</b></div>`).join('')}</div>
      <div class="grid g2">${[['c1', 'Research per Field'], ['c2', 'Expeditions per Year'], ['c3', 'Species per Organism Group'], ['c4', 'Publications per Type'], ['c5', 'Content Status Breakdown'], ['c6', adm ? 'Inquiries per Month' : 'Species by IUCN status']].map(c => `<div class="pnl"><div class="pnl-h"><h2>${c[1]}</h2></div><div class="chart-box"><canvas id="${c[0]}" aria-label="${c[1]}"></canvas></div></div>`).join('')}</div>`;
      const bar = (id, o, horiz) => Charts.make($('#' + id), { type: 'bar', data: { labels: K(o), datasets: [{ data: K(o).map(k => o[k]), backgroundColor: Charts.pal[0], borderRadius: 6 }] }, options: { indexAxis: horiz ? 'y' : 'x', plugins: { legend: { display: false } }, scales: { [horiz ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0 } } } } });
      bar('c1', d.researchByField, true); const yrs = K(d.expeditionsByYear).sort();
      Charts.make($('#c2'), { type: 'line', data: { labels: yrs, datasets: [{ data: yrs.map(y => d.expeditionsByYear[y]), borderColor: Charts.pal[1], backgroundColor: 'rgba(32,184,176,.15)', fill: true, tension: .3 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
      Charts.make($('#c3'), { type: 'doughnut', data: { labels: K(d.speciesByGroup), datasets: [{ data: K(d.speciesByGroup).map(k => d.speciesByGroup[k]), backgroundColor: Charts.pal, borderWidth: 0 }] }, options: { cutout: '60%', plugins: { legend: { position: 'right' } } } });
      bar('c4', d.publicationsByType, true); bar('c5', d.statusBreakdown, false);
      if (adm) { const m = K(d.inquiriesByMonth || {}).sort(); Charts.make($('#c6'), { type: 'line', data: { labels: m, datasets: [{ data: m.map(x => d.inquiriesByMonth[x]), borderColor: Charts.pal[2], tension: .3 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } }); } else bar('c6', d.speciesByIucn, false);
    } catch (e) { $('#sb', main).innerHTML = errBox(e); }
  }
  $('#sa', main).onclick = () => { f.from = $('#sf1', main).value; f.to = $('#sf2', main).value; load(); };
  $('#sr', main).onclick = () => { f.from = f.to = ''; $('#sf1', main).value = $('#sf2', main).value = ''; load(); };
  $('#xs', main).onclick = () => { if (!last) return; const rows = [['Metrik', 'Kategori', 'Jumlah']]; [['Research per field', last.researchByField], ['Ekspedisi per tahun', last.expeditionsByYear], ['Spesies per kelompok', last.speciesByGroup], ['Spesies per IUCN', last.speciesByIucn], ['Publikasi per tipe', last.publicationsByType], ['Status konten', last.statusBreakdown], ['Pengajuan per bulan', last.inquiriesByMonth || {}]].forEach(g => Object.keys(g[1]).forEach(k => rows.push([g[0], k, g[1][k]]))); downloadText('ERA-statistik-' + new Date().toISOString().slice(0, 10) + '.csv', '\ufeff' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv;charset=utf-8'); };
  load();
};

/* ============================================================
   USERS (admin)
   ============================================================ */
Pages.users = async function (p, q, T) {
  const main = Shell.admin('users', 'User Management'); main.innerHTML = Views.lines(6); let d;
  async function load() {
    try { d = await API.call('user.list', {}); } catch (e) { if (T.ok()) main.innerHTML = errBox(e); return; } if (!T.ok()) return;
    const act = r => d.users.filter(u => u.status === 'active' && u.role === r).length;
    main.innerHTML = head('Governance', 'User Management', 'Daftarkan akun Google peneliti dan atur izin kategori.', `<button class="btn btn-p" id="au">${icon('plus', 's16')} Add User</button>`) + `<div class="row" style="margin:14px 0"><span class="badge b-navy">Admins ${act('admin')}/${d.max.admin}</span><span class="badge">Members ${act('member')}/${d.max.member}</span></div><div class="pnl"><div class="tbl-w"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Permitted categories</th><th>Last login</th><th></th></tr></thead><tbody>${d.users.map(u => `<tr><td><b>${esc(u.name)}</b><div class="xs muted">${esc(u.email)}</div>${u.title ? `<div class="xs muted">${esc(u.title)}</div>` : ''}</td><td><span class="badge ${u.role === 'admin' ? 'b-navy' : ''}">${esc(u.role)}</span></td><td>${u.status === 'active' ? '<span class="badge dot b-ok">Active</span>' : '<span class="badge dot b-neu">Inactive</span>'}</td><td>${u.role === 'admin' ? '<span class="muted sm">Semua kategori</span>' : String(u.categories || '').split(',').filter(Boolean).map(c => `<span class="badge" style="margin:2px">${esc(entLabel(c))}</span>`).join('') || '<span class="muted sm">—</span>'}</td><td class="muted sm">${esc(u.lastLogin ? ago(u.lastLogin) : 'Belum pernah')}</td><td class="acts"><button class="btn btn-o btn-sm" data-e="${esc(u.id)}">${icon('edit', 's16')} Edit</button></td></tr>`).join('')}</tbody></table></div></div>`;
    $('#au', main).onclick = () => form(null); main.onclick = e => { const b = e.target.closest('[data-e]'); if (b) form(d.users.filter(u => u.id === b.dataset.e)[0]); };
  }
  function form(u) {
    u = u || { role: 'member', status: 'active', categories: '' }; const cats = String(u.categories || '').split(',');
    const m = Modal.open({ title: u.id ? 'Edit User' : 'Add User', size: '', body: `<div class="fgrid">${fld('Nama lengkap', 'name', { val: u.name, req: 1 })}${fld('Email Google', 'email', { val: u.email, req: 1, type: 'email', help: 'Harus sama dengan akun Google yang dipakai login.' })}${fld('Jabatan', 'title', { val: u.title })}${fld('Telepon', 'phone', { val: u.phone, type: 'tel' })}${fld('Role', 'role', { type: 'select', opts: [['member', 'Member'], ['admin', 'Admin']], val: u.role })}${fld('Status', 'status', { type: 'select', opts: [['active', 'Active'], ['inactive', 'Inactive']], val: u.status })}<div class="full" id="cw"><label class="f">Permitted categories (member)</label><div class="grid g3" style="gap:4px 12px">${d.perms.map(c => `<label class="chk"><input type="checkbox" value="${c}" ${cats.indexOf(c) >= 0 ? 'checked' : ''}> ${esc(entLabel(c))}</label>`).join('')}</div></div></div><div id="ue" class="fe hide"></div>`, footer: '<button class="btn btn-o" data-n>Batal</button><button class="btn btn-p" id="us">Simpan</button>' });
    const sync = () => { $('#cw', m.el).classList.toggle('hide', $('#f_role', m.el).value === 'admin'); }; sync(); $('#f_role', m.el).onchange = sync; $('[data-n]', m.el).onclick = () => m.close();
    $('#us', m.el).onclick = async e => { const g = n => $('#f_' + n, m.el).value; await guard(e.currentTarget, async () => { await API.call('user.save', { id: u.id, name: g('name'), email: g('email'), title: g('title'), phone: g('phone'), role: g('role'), status: g('status'), categories: $$('#cw input:checked', m.el).map(c => c.value).join(',') }); m.close(); load(); }, 'Pengguna disimpan.'); };
  }
  load();
};

/* ============================================================
   AUDIT LOGS (admin)
   ============================================================ */
Pages.audit = async function (p, q, T) {
  const main = Shell.admin('audit', 'Audit Logs'), st = { user: '', action: '', from: '', to: '', page: 1 }; let d = null, seq = 0;
  main.innerHTML = head('Governance', 'Audit Logs', 'Catatan perubahan sistem yang tidak dapat dihapus dari dashboard.') + `<div class="filters" style="grid-template-columns:1.5fr 1.5fr 1fr 1fr auto;margin-top:20px"><div><label class="f" for="au1">Pengguna</label><input class="inp" id="au1" placeholder="nama / email"></div><div><label class="f" for="au2">Aksi</label><select class="inp" id="au2"><option value="">Semua</option></select></div><div><label class="f" for="au3">Dari</label><input class="inp" id="au3" type="date"></div><div><label class="f" for="au4">Sampai</label><input class="inp" id="au4" type="date"></div><button class="btn btn-o" id="au5">Reset</button></div><div class="pnl" id="ab">${Views.lines(6)}</div>`;
  async function load() {
    const my = ++seq;
    try { const r = await API.call('audit.list', { user: st.user, action: st.action, from: st.from, to: st.to, page: st.page, size: 25 }); if (my !== seq || !T.ok()) return; d = r; const sel = $('#au2', main); if (sel.options.length === 1) r.actions.forEach(a => sel.add(new Option(a.replace(/_/g, ' '), a))); sel.value = st.action;
      $('#ab', main).innerHTML = r.rows.length ? `<div class="tbl-w"><table class="tbl"><thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Object</th><th>Description</th></tr></thead><tbody>${r.rows.map(l => `<tr data-id="${esc(l.id)}" style="cursor:pointer"><td class="mono xs">${esc(fmtDT(l.time))}</td><td class="sm"><b>${esc(l.name || l.email)}</b><div class="xs muted">${esc(l.role || '')}</div></td><td><span class="badge ${/HAPUS|TOLAK|REJECT|GAGAL|DITOLAK/.test(l.action) ? 'b-bad' : /TERBIT|PUBLISH|APPROVE/.test(l.action) ? 'b-ok' : /LOGIN/.test(l.action) ? 'b-neu' : 'b-info'}">${esc(l.action.replace(/_/g, ' '))}</span></td><td class="sm">${esc(l.entity || '')}<div class="code">${esc(l.objectId || '')}</div></td><td class="sm muted">${esc(l.detail || '')}</td></tr>`).join('')}</tbody></table></div>` + pager(r.total, r.page, r.size) + `<div class="muted sm" style="margin-top:8px">${r.total} catatan</div>` : Views.empty('Tidak ada catatan', '', '', 'hist');
    } catch (e) { if (my === seq && T.ok()) $('#ab', main).innerHTML = errBox(e); }
  }
  main.addEventListener('click', e => { const pg = e.target.closest('[data-p]'); if (pg && !pg.disabled) { st.page = Number(pg.dataset.p); load(); return; } const tr = e.target.closest('tr[data-id]'); if (tr) { const l = d.rows.filter(x => x.id === tr.dataset.id)[0]; Modal.open({ title: 'Detail catatan', body: `<div class="kv"><div>ID</div><div class="mono">${esc(l.id)}</div><div>Waktu</div><div>${esc(fmtDT(l.time))}</div><div>Pengguna</div><div>${esc(l.name)} (${esc(l.email)})</div><div>Aksi</div><div>${esc(l.action)}</div><div>Objek</div><div>${esc(l.entity)} ${esc(l.objectId)}</div><div>Detail</div><div style="white-space:pre-wrap">${esc(l.detail)}</div></div>` }); } });
  const refresh = debounce(() => { st.user = $('#au1', main).value.trim(); st.action = $('#au2', main).value; st.from = $('#au3', main).value; st.to = $('#au4', main).value; st.page = 1; load(); }, 300);
  ['au1', 'au2', 'au3', 'au4'].forEach(i => $('#' + i, main).addEventListener(i === 'au1' ? 'input' : 'change', refresh));
  $('#au5', main).onclick = () => { ['au1', 'au2', 'au3', 'au4'].forEach(i => { $('#' + i, main).value = ''; }); Object.assign(st, { user: '', action: '', from: '', to: '', page: 1 }); load(); };
  load();
};

/* ============================================================
   SETTINGS (admin)
   ============================================================ */
Pages.settings = async function (p, q, T) {
  const main = Shell.admin('settings', 'Settings'); let tab = q.get('tab') || 'identity'; main.innerHTML = Views.lines(6);
  let S, org, sec;
  try { [S, org, sec] = await Promise.all([API.call('settings.get', {}), API.call('org.get', {}), API.call('rahasia.status', {})]); } catch (e) { if (T.ok()) main.innerHTML = errBox(e); return; }
  if (!T.ok()) return;
  const val = k => (S.settings.filter(s => s.key === k)[0] || {}).value || '';
  const LBL = { SITE_NAME: 'Nama situs (tiap kata tampil di baris sendiri di header)', SITE_TAGLINE: 'Tagline (sublogo)', HERO_TITLE: 'Judul hero beranda', HERO_SUBTITLE: 'Subjudul hero', HERO_IMAGE: 'Gambar hero (URL)', LOGO_URL: 'Logo (URL)', ADDRESS: 'Alamat', EMAIL: 'Email resmi', PHONE: 'Telepon / WhatsApp', OFFICE_HOURS: 'Jam layanan', SOCIAL_INSTAGRAM: 'Instagram (URL)', SOCIAL_YOUTUBE: 'YouTube (URL)', SOCIAL_LINKEDIN: 'LinkedIn (URL)', SOCIAL_GITHUB: 'GitHub (URL)', SOCIAL_ZENODO: 'Zenodo (URL)', SOCIAL_X: 'X / Twitter (URL)', TRACK_ENABLED: 'Hitung statistik pengunjung (anonim — tanpa cookie & alamat IP)', NOTIF_RECEIPT: 'Kirim tanda terima ke pengaju', NOTIF_ADMIN_NEW: 'Email admin saat ada pengajuan / konten baru', NOTIF_REVIEW: 'Email kontributor saat ada keputusan review', NOTIF_EXTRA_EMAIL: 'Email penerima tambahan (pisahkan koma)', FILE_MAX_MB: 'Batas ukuran unggahan (MB)', MAX_ADMIN: 'Kuota admin aktif', MAX_MEMBER: 'Kuota anggota aktif', PDF_ORG_NAME: 'Nama lembaga pada PDF', PDF_FOOTER: 'Footer PDF' };
  const field = k => { const v = val(k); if (/^(NOTIF_(RECEIPT|ADMIN_NEW|REVIEW)|TRACK_ENABLED)$/.test(k)) return `<label class="row full" style="gap:12px;min-height:44px"><span class="tog"><input type="checkbox" data-k="${k}" ${v !== '0' ? 'checked' : ''}><span></span></span><span>${LBL[k]}</span></label>`; return `<div class="${k === 'HERO_SUBTITLE' || k === 'ADDRESS' ? 'full' : ''}"><label class="f" for="s_${k}">${LBL[k]}</label>${k === 'HERO_SUBTITLE' ? `<textarea class="inp" id="s_${k}" data-k="${k}" rows="3">${esc(v)}</textarea>` : `<input class="inp" id="s_${k}" data-k="${k}" value="${esc(v)}" ${/MAX|MB/.test(k) ? 'type="number" min="1"' : ''}>${k === 'HERO_IMAGE' ? '<div class="help">Gunakan foto lanskap lebar (min. 1600 px) — <b>bukan logo</b>. Kosongkan untuk latar gradien bawaan.</div>' : ''}${/HERO_IMAGE|LOGO_URL/.test(k) && validUrl(v) ? `<div class="prevbox" style="max-width:260px;margin-top:8px;background:#fff">${img(v, 'Pratinjau', k, 'wave')}</div>` : ''}${/HERO_IMAGE|LOGO_URL/.test(k) ? `<div class="row" style="margin-top:6px"><button type="button" class="btn btn-o btn-sm" data-pu="s_${k}">${icon('upload', 's16')} Unggah (publik)</button><input type="file" hidden accept="image/*" data-pf="s_${k}"></div>` : ''}`}</div>`; };
  const saveBtn = '<div class="row" style="margin-top:20px"><button class="btn btn-p" id="sv">' + icon('check', 's16') + ' Simpan perubahan</button></div>';
  const tabs = [['identity', 'Identity'], ['contact', 'Contact & Social'], ['org', 'Organization Profile'], ['team', 'Team & Partners'], ['ops', 'Notifications & Ops'], ['security', 'Security'], ['backup', 'Backup']];
  function render() {
    let body = '';
    if (tab === 'identity') body = `<div class="fgrid">${['SITE_NAME', 'SITE_TAGLINE', 'HERO_TITLE', 'HERO_SUBTITLE', 'HERO_IMAGE', 'LOGO_URL'].map(field).join('')}</div>${saveBtn}`;
    else if (tab === 'contact') body = `<div class="fgrid">${['ADDRESS', 'EMAIL', 'PHONE', 'OFFICE_HOURS', 'SOCIAL_INSTAGRAM', 'SOCIAL_YOUTUBE', 'SOCIAL_LINKEDIN', 'SOCIAL_GITHUB', 'SOCIAL_ZENODO', 'SOCIAL_X'].map(field).join('')}</div>${saveBtn}`;
    else if (tab === 'org') body = `<div class="notice" style="margin-bottom:16px">${icon('info')}<div class="sm">Pisahkan paragraf dengan baris kosong. <b>Misi</b>: satu butir per baris. <b>Tujuan</b>: <code>Judul|Deskripsi</code> per baris. <b>Struktur organisasi</b> kini dikelola di kartu di bawah (nama, jabatan, dan foto per divisi).</div></div><div class="fgrid">${[['who', 'Who We Are'], ['background', 'Background'], ['vision', 'Vision'], ['mission', 'Mission'], ['objectives', 'Objectives']].map(o => `<div class="full"><label class="f" for="o_${o[0]}">${o[1]}</label><textarea class="inp" id="o_${o[0]}" data-o="${o[0]}" rows="${o[0] === 'vision' ? 3 : 6}">${esc(org.org[o[0]] || '')}</textarea></div>`).join('')}</div><a class="qa" href="#/app/content/structure" style="text-decoration:none;margin-top:18px">${icon('layers')}<div><b>Organizational Structure</b><small>Kelola kotak bagan: nama, jabatan, dan unggah foto tiap divisi</small></div></a>${saveBtn}`;
    else if (tab === 'team') body = `<div class="grid g2"><a class="qa" href="#/app/content/team" style="text-decoration:none">${icon('users')}<div><b>Our Team</b><small>Kelola anggota tim, foto, dan urutan tampil</small></div></a><a class="qa" href="#/app/content/partners" style="text-decoration:none">${icon('handshake')}<div><b>Our Partners</b><small>Kelola mitra, logo, dan tautan</small></div></a></div>`;
    else if (tab === 'ops') body = `<div class="fgrid">${['TRACK_ENABLED', 'NOTIF_RECEIPT', 'NOTIF_ADMIN_NEW', 'NOTIF_REVIEW', 'NOTIF_EXTRA_EMAIL', 'FILE_MAX_MB', 'MAX_ADMIN', 'MAX_MEMBER', 'PDF_ORG_NAME', 'PDF_FOOTER'].map(field).join('')}</div>${saveBtn}`;
    else if (tab === 'security') body = `<div class="grid g2"><div class="card pad"><h3>${icon('key')} Google Client ID</h3><p class="muted sm">Diperlukan untuk Login dengan Google. Dibuat di Google Cloud Console → Credentials → OAuth client (Web). Tambahkan domain GitHub Pages Anda pada <i>Authorized JavaScript origins</i>.</p><div class="notice ${sec.rahasia.GOOGLE_CLIENT_ID.ada ? 'ok' : 'warn'}" style="margin-bottom:12px">${icon(sec.rahasia.GOOGLE_CLIENT_ID.ada ? 'checkC' : 'alert')}<div class="sm mono">${sec.rahasia.GOOGLE_CLIENT_ID.ada ? esc(sec.rahasia.GOOGLE_CLIENT_ID.samar) : 'Belum diisi'}</div></div><div class="notice info" style="margin-bottom:12px">${icon('info')}<div class="sm">Daftarkan <b>origin situs ini</b> pada <i>Authorized JavaScript origins</i>:<div class="row" style="margin-top:6px"><code class="mono" style="background:var(--card);padding:4px 8px;border-radius:6px">${esc(location.origin || '')}</code><button type="button" class="btn btn-o btn-sm" data-copy="${esc(location.origin || '')}">${icon('copy', 's16')} Salin</button></div></div></div><label class="f" for="gci">Client ID baru</label><input class="inp" id="gci" placeholder="123456-abc.apps.googleusercontent.com" autocomplete="off"><div class="row" style="margin-top:12px"><button class="btn btn-p" id="gcs">Simpan</button>${sec.rahasia.GOOGLE_CLIENT_ID.ada ? '<button class="btn btn-d" id="gcd">Hapus</button>' : ''}</div></div>
    <div class="card pad"><h3>${icon('lock')} Akses darurat</h3><p class="muted sm">Pengguna saat ini: <b class="mono">${esc(sec.emergencyUser || '—')}</b> ${sec.emergencyRotated ? '<span class="badge b-ok">sudah dirotasi</span>' : '<span class="badge b-warn">masih bawaan</span>'}</p><div class="col"><div><label class="f" for="eu">Nama pengguna</label><input class="inp" id="eu" value="${esc(sec.emergencyUser || 'darurat')}" autocomplete="off"></div><div><label class="f" for="ep">Kata sandi baru (min. 12, huruf + angka)</label><input class="inp" id="ep" type="password" autocomplete="new-password"></div><button class="btn btn-p" id="ers">Rotasi kredensial</button></div></div></div>
    <div class="card pad" style="margin-top:24px"><h3>Sesi</h3><p class="muted sm">Akhiri sesi akun Anda di semua perangkat. Untuk mencabut <b>seluruh</b> sesi semua pengguna, jalankan fungsi <code>rotasiSecretSesi()</code> di editor Apps Script.</p><button class="btn btn-o" id="lo">${icon('logout', 's16')} Keluar dari semua perangkat</button></div>`;
    else if (tab === 'backup') body = `<div class="card pad"><h3>${icon('db')} Cadangan database</h3><p class="muted">Menyalin seluruh Spreadsheet ke folder <code>10_Backups</code> di Drive (12 salinan terakhir disimpan).</p><div class="notice" style="margin:12px 0">${icon('clock')}<div class="sm">Cadangan terakhir: <b>${sec.lastBackup ? esc(fmtDT(sec.lastBackup)) : 'belum pernah'}</b>. Untuk cadangan harian otomatis jalankan <code>pasangTriggerBackup()</code> sekali di editor Apps Script.</div></div><button class="btn btn-p" id="bk">${icon('db', 's16')} Run Backup Now</button><div id="bkr" style="margin-top:12px"></div></div>`;
    main.innerHTML = head('Administration', 'Website Settings', 'Identitas situs, profil lembaga, notifikasi, keamanan, dan cadangan.') + `<div class="pnl" style="margin-top:20px"><div class="ct-tabs">${tabs.map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>${body}</div>`;
  }
  render();
  main.addEventListener('click', async e => {
    const t = e.target.closest('.ct-tabs [data-t]'); if (t) { tab = t.dataset.t; render(); return; }
    const pu = e.target.closest('[data-pu]'); if (pu) { main.querySelector('[data-pf="' + pu.dataset.pu + '"]').click(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'sv') { await guard(b, async () => { if (tab === 'org') { const items = {}; $$('[data-o]', main).forEach(x => { items[x.dataset.o] = x.value; }); const r = await API.call('org.save', { items: items }); org = r; } else { const items = {}; $$('[data-k]', main).forEach(x => { items[x.dataset.k] = x.type === 'checkbox' ? (x.checked ? '1' : '0') : x.value; }); S = await API.call('settings.save', { items: items }); API.prune(); } }, 'Pengaturan disimpan. Situs publik diperbarui dalam beberapa menit (cache).'); }
    if (b.id === 'gcs') { const v = $('#gci').value.trim(); if (!v) { toast('Isi Client ID.', 'warn'); return; } await guard(b, async () => { await API.call('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: v }); sec = await API.call('rahasia.status', {}); render(); }, 'Client ID tersimpan. Login Google aktif.'); }
    if (b.id === 'gcd' && await Modal.confirm({ title: 'Hapus Client ID?', msg: 'Login Google akan nonaktif; hanya akses darurat yang bisa masuk.', danger: true, ok: 'Hapus' })) { await guard(b, async () => { await API.call('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: '__HAPUS__' }); sec = await API.call('rahasia.status', {}); render(); }, 'Dihapus.'); }
    if (b.id === 'ers') { if (!await Modal.confirm({ title: 'Rotasi kredensial darurat?', msg: 'Sesi darurat saat ini akan berakhir dan Anda harus masuk ulang. Catat kata sandi baru dengan aman.', ok: 'Rotasi' })) return; await guard(b, async () => { await API.call('kredensial.rotasi', { username: $('#eu').value, password: $('#ep').value }); Auth.clear(); Shell.type = ''; toast('Kredensial diperbarui. Silakan masuk kembali.'); Router.go('/login'); }); }
    if (b.id === 'lo') { await guard(b, async () => { await API.call('auth.logout', {}); Auth.clear(); Shell.type = ''; Router.go('/login'); }); }
    if (b.id === 'bk') { await guard(b, async () => { const r = await API.call('backup.run', {}); $('#bkr').innerHTML = `<div class="notice ok">${icon('checkC')}<div class="sm"><b>${esc(r.name)}</b><br><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Buka salinan</a></div></div>`; }, 'Cadangan dibuat.'); }
  });
  main.addEventListener('change', async e => {
    const f = e.target.dataset.pf; if (!f || !e.target.files[0]) return; const file = e.target.files[0];
    await guard(null, async () => { const b64 = await readFileB64(file, 9 * 1048576); const r = await API.call('file.upload', { name: file.name, b64: b64, category: 'profile', access: 'public' }); $('#' + f, main).value = r.url; toast('Diunggah. Klik "Simpan perubahan" untuk menerapkan.'); });
  });
};

/* ============================================================
   VISITORS — statistik pengunjung anonim (admin)
   ============================================================ */
function ccName(cc) { if (cc === 'XX' || !cc) return 'Tidak diketahui'; try { return new Intl.DisplayNames(['id'], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } }
function ccFlag(cc) { if (!/^[A-Z]{2}$/.test(cc || '') || cc === 'XX') return '🌐'; return String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)); }
function pageLabel(p) {
  if (p === '/') return 'Beranda';
  const s = p.split('/').filter(Boolean), cap = x => x.charAt(0).toUpperCase() + x.slice(1).replace(/-/g, ' ');
  if (s[0] === 'view') return cap(s[1]) + ' · ' + s[2];
  return s.map(cap).join(' › ');
}
function trendHtml(cur, prev) {
  if (!prev) return cur ? '<span class="badge b-ok">baru</span>' : '';
  const pc = Math.round((cur - prev) / prev * 100), up = pc >= 0;
  return `<span class="badge ${up ? 'b-ok' : 'b-bad'}" title="Dibanding periode sebelumnya (${fmtNum(prev)})">${up ? '▲' : '▼'} ${Math.abs(pc)}%</span>`;
}
Pages.visitors = async function (p, q, T) {
  const main = Shell.admin('visitors', 'Visitors'); let days = [7, 30, 90, 365].indexOf(Number(q.get('d'))) >= 0 ? Number(q.get('d')) : 30, last = null;
  Libs.load('chart').catch(() => { });
  main.innerHTML = head('Analytics', 'Visitor Analytics', 'Statistik kunjungan anonim — tanpa cookie dan tanpa menyimpan alamat IP.', `<button class="btn btn-o" id="vx">${icon('download', 's16')} Export CSV</button>`) +
    `<div class="row" style="margin:16px 0" id="vr">${[[7, '7 hari'], [30, '30 hari'], [90, '90 hari'], [365, '1 tahun']].map(r => `<button class="chip ${r[0] === days ? 'on' : ''}" data-d="${r[0]}">${r[1]}</button>`).join('')}</div><div id="vb">${Views.loading(4, 'g4')}</div>`;
  function render(d) {
    if (!T.ok()) return; last = d;
    const t = d.totals, none = !t.pageviews && !t.visitors;
    const ratio = t.sessions ? (t.pageviews / t.sessions).toFixed(1) : '0';
    const totalV = d.countries.reduce((a, c) => a + c.visitors, 0) || 1, top = d.countries.slice(0, 10), maxV = (top[0] || { visitors: 1 }).visitors || 1;
    $('#vb', main).innerHTML = (none ? `<div class="notice" style="margin-bottom:16px">${icon('info')}<div class="sm"><b>Belum ada data pada rentang ini.</b> Penghitungan dimulai sejak versi ini dipasang. Data dituliskan ke Sheets tiap ±25 kunjungan, ±3 menit, atau saat halaman ini dibuka. Admin dan anggota yang sedang login tidak dihitung.</div></div>` : '') +
      `<div class="kpis">${[['users', 'Pengunjung', t.visitors, trendHtml(t.visitors, d.prev.visitors)], ['eye', 'Tayangan halaman', t.pageviews, trendHtml(t.pageviews, d.prev.pageviews) || ratio + ' hal/sesi'], ['act', 'Sesi', t.sessions, ratio + ' halaman / sesi'], ['user', 'Pengunjung baru', t.newVisitors, t.visitors ? Math.round(t.newVisitors / t.visitors * 100) + '% dari pengunjung' : ''], ['globe', 'Negara', t.countries, 'asal kunjungan'], ['clock', 'Hari ini', d.today.visitors, 'kemarin: ' + fmtNum(d.yesterday.visitors)]].map(x => `<div class="kpi"><span class="ico">${icon(x[0])}</span><small>${x[1]}</small><b>${fmtNum(x[2])}</b><span>${x[3]}</span></div>`).join('')}</div>
    <div class="pnl"><div class="pnl-h"><div><h2>Kunjungan per hari</h2><div class="muted sm">${esc(fmtDate(d.range.from))} – ${esc(fmtDate(d.range.to))} · pengunjung = browser unik per hari</div></div></div><div class="chart-box"><canvas id="vc" aria-label="Grafik kunjungan harian"></canvas></div></div>
    <div class="grid" style="grid-template-columns:1.5fr 1fr;gap:24px"><div class="pnl"><div class="pnl-h"><div><h2>Asal pengunjung (negara)</h2><div class="muted sm">${d.countries.length} negara / wilayah tercatat</div></div>${d.countries.length > 10 ? '<button class="btn btn-o btn-sm" id="va">Lihat semua</button>' : ''}</div>${top.length ? top.map((c, i) => `<div style="display:grid;grid-template-columns:26px 28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)"><span class="mono xs muted">${i + 1}</span><span style="font-size:20px;line-height:1" aria-hidden="true">${ccFlag(c.cc)}</span><div style="min-width:0"><div class="row sp" style="gap:8px"><b class="sm">${esc(ccName(c.cc))}</b><span class="mono xs muted">${esc(c.cc)}</span></div><div style="height:6px;background:var(--surface);border-radius:9px;margin-top:5px;overflow:hidden"><div style="height:100%;width:${Math.max(3, Math.round(c.visitors / maxV * 100))}%;background:var(--accent);border-radius:9px"></div></div></div><div style="text-align:right"><b>${fmtNum(c.visitors)}</b><div class="xs muted">${Math.round(c.visitors / totalV * 100)}%</div></div></div>`).join('') : Views.empty('Belum ada data negara', '', '', 'globe')}</div>
    <div class="pnl"><div class="pnl-h"><h2>Perangkat</h2></div><div class="chart-box" style="height:210px"><canvas id="vd" aria-label="Grafik perangkat"></canvas></div></div></div>
    <div class="grid g2"><div class="pnl"><div class="pnl-h"><h2>Halaman teratas</h2></div>${d.pages.length ? d.pages.slice(0, 10).map(x => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:nowrap"><div style="min-width:0"><b class="sm">${esc(pageLabel(x.path))}</b><div class="code" style="word-break:break-all">${esc(x.path)}</div></div><b>${fmtNum(x.views)}</b></div>`).join('') : '<p class="muted">Belum ada data.</p>'}</div>
    <div class="pnl"><div class="pnl-h"><h2>Sumber kunjungan</h2></div>${d.refs.length ? d.refs.slice(0, 10).map(x => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:nowrap"><b class="sm">${x.ref === 'langsung' ? 'Langsung / tanpa rujukan' : esc(x.ref)}</b><b>${fmtNum(x.views)}</b></div>`).join('') : '<p class="muted">Belum ada data.</p>'}</div></div>
    <div class="notice" style="margin-top:4px">${icon('shield')}<div class="sm"><b>Privasi.</b> Negara ditentukan dari alamat IP <i>di browser pengunjung</i> dan hanya kode negaranya yang dikirim; IP tidak pernah disimpan. Tanpa cookie. "Pengunjung" adalah perkiraan (satu browser per hari) — pengguna yang memblokir pelacak, memakai mode Do-Not-Track, atau VPN dapat terhitung berbeda.</div></div>`;
    Charts.make($('#vc'), { type: 'line', data: { labels: d.daily.map(x => x.date.slice(5)), datasets: [{ label: 'Pengunjung', data: d.daily.map(x => x.visitors), borderColor: '#20B8B0', backgroundColor: 'rgba(32,184,176,.15)', fill: true, tension: .3, pointRadius: d.daily.length > 40 ? 0 : 3 }, { label: 'Tayangan halaman', data: d.daily.map(x => x.pageviews), borderColor: '#0B2D4D', tension: .3, pointRadius: 0, borderDash: [5, 4] }] }, options: { interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { maxTicksLimit: 10 } } } } });
    const lbl = { mobile: 'Ponsel', tablet: 'Tablet', desktop: 'Desktop' };
    Charts.make($('#vd'), { type: 'doughnut', data: { labels: d.devices.map(x => lbl[x.device] || x.device), datasets: [{ data: d.devices.map(x => x.visitors), backgroundColor: Charts.pal, borderWidth: 0 }] }, options: { cutout: '60%', plugins: { legend: { position: 'right' } } } });
  }
  async function load() { $('#vb', main).innerHTML = Views.loading(4, 'g4'); try { await API.swrAuth('visits.get', { days: days }, render); } catch (e) { if (T.ok()) $('#vb', main).innerHTML = errBox(e); } }
  main.addEventListener('click', e => {
    const c = e.target.closest('#vr [data-d]'); if (c) { days = Number(c.dataset.d); $$('#vr .chip', main).forEach(x => x.classList.toggle('on', x === c)); load(); return; }
    if (e.target.closest('#va') && last) Modal.open({ size: 'lg', title: 'Semua negara (' + last.countries.length + ')', body: `<div class="tbl-w"><table class="tbl"><thead><tr><th>Negara</th><th>Kode</th><th>Pengunjung</th><th>Halaman</th><th>Sesi</th></tr></thead><tbody>${last.countries.map(c => `<tr><td><span aria-hidden="true">${ccFlag(c.cc)}</span> <b>${esc(ccName(c.cc))}</b></td><td class="mono">${esc(c.cc)}</td><td>${fmtNum(c.visitors)}</td><td>${fmtNum(c.pageviews)}</td><td>${fmtNum(c.sessions)}</td></tr>`).join('')}</tbody></table></div>` });
    if (e.target.closest('#vx') && last) {
      const rows = [['Bagian', 'Kunci', 'Pengunjung / Tayangan', 'Tayangan halaman', 'Sesi']];
      last.daily.forEach(x => rows.push(['Harian', x.date, x.visitors, x.pageviews, x.sessions])); last.countries.forEach(c => rows.push(['Negara', c.cc + ' ' + ccName(c.cc), c.visitors, c.pageviews, c.sessions]));
      last.pages.forEach(x => rows.push(['Halaman', x.path, x.views, '', ''])); last.refs.forEach(x => rows.push(['Rujukan', x.ref, x.views, '', '']));
      downloadText('ERA-pengunjung-' + last.range.from + '_' + last.range.to + '.csv', '\ufeff' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv;charset=utf-8');
    }
  });
  load();
};
