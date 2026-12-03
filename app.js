/* versi 2026-11-20: filter kategori, nomor urut, kerahasiaan karyawan; sebelumnya 2026-11-19: lonceng notifikasi, halaman persetujuan manajer, grafik dashboard baru, nomor surat otomatis masuk/keluar, paginasi rekap, log ringkas; sebelumnya: kerahasiaan, kunci login, sesi, CSRF, log aktivitas, nomor otomatis, notifikasi, disposisi, filter dashboard, pagination, pratinjau PDF, toast, peran karyawan */
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/* ===== Ikon SVG (garis) untuk menu, kartu, dan tabel ===== */
const ICO = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 8l9 6 9-6"/>',
  arsip: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9"/><path d="M10 13h4"/>',
  upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3"/>',
  rekap: '<path d="M5 20V11M12 20V4M19 20v-6"/><path d="M3 20h18"/>',
  disp: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  kat: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.6.2 4.5 2 4.5 5"/>',
  log: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  trash: '<path d="M4 7h16"/><path d="M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12"/><path d="M9 7V4h6v3M10 11v6M14 11v6"/>',
  akun: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  inb: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
  outb: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
  files: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
  x: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16z"/>',
};
const ico = (k, s = 20) =>
  `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ""}</svg>`;
const EMPTY_SVG =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 38l6-18h32l6 18v14a3 3 0 01-3 3H13a3 3 0 01-3-3z"/><path d="M10 38h14a8 8 0 0016 0h14"/><path d="M24 11h16M28 5h8"/></svg>';
const emp = (t, s = "") => `<div class="emp">${EMPTY_SVG}<b>${t}</b>${s ? `<span>${s}</span>` : ""}</div>`;
/* tabel -> kartu di layar kecil: beri label kolom pada setiap sel */
function respTables() {
  document.querySelectorAll(".main table").forEach((t) => {
    t.classList.add("rt");
    const rows = [...t.querySelectorAll("tr")];
    const head = rows.find((r) => r.querySelector("th"));
    if (!head) return;
    head.classList.add("rh");
    const h = [...head.children].map((x) => x.textContent.replace(/[▲▼]/g, "").trim());
    rows.forEach((r) => {
      if (r === head) return;
      [...r.children].forEach((c, j) => {
        if (c.tagName == "TD" && !c.hasAttribute("colspan") && h[j]) c.dataset.l = h[j];
      });
    });
  });
}
const closeSide = () => document.querySelector(".side")?.classList.remove("open");
const salam = () => {
  const h = new Date().getHours();
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
};

/* ===== Tampilan loading: lembar surat dipindai, garis teks tertulis, centang muncul; cincin dan amplop mengorbit ===== */
const LOAD_MIN = 450,
  T0 = performance.now();
let BOOT = true; /* LOAD_MIN = lama minimal loader tampil saat halaman dibuka (ms) */
const LOADER_HTML = `<div id="gw-loader" role="status" aria-live="polite"><div class="gl-box">
<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
<linearGradient id="gl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#2f6bff"/></linearGradient>
<linearGradient id="gl-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset="1" stop-color="#22d3ee" stop-opacity=".55"/></linearGradient>
<radialGradient id="gl-r"><stop offset="0" stop-color="#4f7dff" stop-opacity=".55"/><stop offset="1" stop-color="#4f7dff" stop-opacity="0"/></radialGradient>
<clipPath id="gl-c"><rect x="-30" y="-38" width="60" height="76" rx="9"/></clipPath></defs>
<circle r="96" fill="url(#gl-r)"/>
<circle r="80" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
<circle r="80" fill="none" stroke="url(#gl-g)" stroke-width="5" stroke-linecap="round" stroke-dasharray="150 360"><animateTransform attributeName="transform" type="rotate" values="0;360" dur="2.2s" repeatCount="indefinite"/></circle>
<circle r="68" fill="none" stroke="#9ad7ff" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="46 380"><animateTransform attributeName="transform" type="rotate" values="360;0" dur="3.4s" repeatCount="indefinite"/></circle>
<g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="7s" repeatCount="indefinite"/>
<g transform="translate(0,-80)"><g><animateTransform attributeName="transform" type="rotate" values="0;-360" dur="7s" repeatCount="indefinite"/><rect x="-11" y="-8" width="22" height="16" rx="3.5" fill="#fff"/><path d="M-9 -5 L0 2 L9 -5" stroke="#2f6bff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>
<g transform="translate(0,80)"><g><animateTransform attributeName="transform" type="rotate" values="0;-360" dur="7s" repeatCount="indefinite"/><circle r="6" fill="#22d3ee"/><circle r="11" fill="#22d3ee" fill-opacity=".25"/></g></g></g>
<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="2.4s" repeatCount="indefinite"/>
<rect x="-30" y="-38" width="60" height="76" rx="9" fill="#fff"/>
<path d="M12 -38 h9 a9 9 0 0 1 9 9 v9 h-18z" fill="#dbe7ff"/>
<rect x="-20" y="-28" width="20" height="6" rx="3" fill="url(#gl-g)"/>
<g fill="#b9ccf5"><rect x="-20" y="-10" width="40" height="5" rx="2.5" opacity=".35"/><rect x="-20" y="2" width="40" height="5" rx="2.5" opacity=".35"/><rect x="-20" y="14" width="26" height="5" rx="2.5" opacity=".35"/></g>
<g fill="#2f6bff"><rect x="-20" y="-10" width="0" height="5" rx="2.5"><animate attributeName="width" values="0;40;40;0" keyTimes="0;.25;.9;1" dur="3s" repeatCount="indefinite"/></rect>
<rect x="-20" y="2" width="0" height="5" rx="2.5"><animate attributeName="width" values="0;0;40;40;0" keyTimes="0;.2;.45;.9;1" dur="3s" repeatCount="indefinite"/></rect>
<rect x="-20" y="14" width="0" height="5" rx="2.5"><animate attributeName="width" values="0;0;26;26;0" keyTimes="0;.4;.65;.9;1" dur="3s" repeatCount="indefinite"/></rect></g>
<g clip-path="url(#gl-c)"><rect x="-30" y="-52" width="60" height="22" fill="url(#gl-s)"><animate attributeName="y" values="-52;24;-52" dur="3s" repeatCount="indefinite"/></rect></g>
<g transform="translate(24,34)"><g><animateTransform attributeName="transform" type="scale" values="0;0;1.25;1;1;0" keyTimes="0;.62;.72;.78;.92;1" dur="3s" repeatCount="indefinite"/><circle r="13" fill="#10b981"/><path d="M-6 0.5 l4.5 4.5 l8.5 -9" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>
</g></svg>
<b class="gl-n">E-SURAT</b><p class="gl-t">Memuat data<span class="gl-d"><i>.</i><i>.</i><i>.</i></span></p><i class="gl-bar"></i></div></div>`;
function showLoading() {
  let e = document.getElementById("gw-loader");
  if (!e) {
    document.body.insertAdjacentHTML("beforeend", LOADER_HTML);
    e = document.getElementById("gw-loader");
  }
  e.classList.remove("hide");
}
function hideLoading() {
  const e = document.getElementById("gw-loader");
  if (!e) return;
  e.classList.add("hide");
  setTimeout(() => {
    if (e.classList.contains("hide")) e.remove();
  }, 450);
}
showLoading();

/* ===== Latar login: jaringan digital (titik terhubung garis, paket data berpendar, bereaksi pada kursor) ===== */
function skyAnim(cv) {
  if (!cv) return;
  const ctx = cv.getContext("2d"),
    still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let W = 0,
    H = 0,
    N = [],
    pk = [],
    last = performance.now();
  const mouse = { x: -999, y: -999, on: false };
  const LINK = 150;
  function layout() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.max(28, Math.min(95, Math.round((W * H) / 15000)));
    N = [...Array(n)].map(() => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1.3 + Math.random() * 2.2,
      p: Math.random() * 6.3,
      hub: Math.random() < 0.12,
    }));
    pk = [];
  }
  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    /* gerak titik */
    for (const a of N) {
      a.x += a.vx * dt * 0.06;
      a.y += a.vy * dt * 0.06;
      if (a.x < -20) a.x = W + 20;
      if (a.x > W + 20) a.x = -20;
      if (a.y < -20) a.y = H + 20;
      if (a.y > H + 20) a.y = -20;
      if (mouse.on) {
        const dx = a.x - mouse.x,
          dy = a.y - mouse.y,
          q = dx * dx + dy * dy;
        if (q < 14000 && q > 1) {
          const k = (1 - q / 14000) * 0.5;
          a.x += (dx / Math.sqrt(q)) * k;
          a.y += (dy / Math.sqrt(q)) * k;
        }
      }
    }
    /* garis antar titik */
    const edges = [];
    for (let i = 0; i < N.length; i++)
      for (let j = i + 1; j < N.length; j++) {
        const a = N[i],
          b = N[j],
          dx = a.x - b.x,
          dy = a.y - b.y,
          q = dx * dx + dy * dy;
        if (q < LINK * LINK) {
          const al = (1 - Math.sqrt(q) / LINK) * 0.5;
          edges.push([a, b, al]);
          ctx.strokeStyle = "rgba(140,210,255," + al.toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    /* garis ke kursor */
    if (mouse.on)
      for (const a of N) {
        const dx = a.x - mouse.x,
          dy = a.y - mouse.y,
          q = Math.sqrt(dx * dx + dy * dy);
        if (q < 190) {
          ctx.strokeStyle = "rgba(23,180,245," + ((1 - q / 190) * 0.75).toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    /* paket data berjalan di sepanjang garis */
    if (!still && edges.length && pk.length < 22 && Math.random() < 0.08) {
      const e = edges[(Math.random() * edges.length) | 0];
      pk.push({ a: e[0], b: e[1], u: 0, s: 0.004 + Math.random() * 0.006 });
    }
    pk = pk.filter((p) => p.u < 1);
    for (const p of pk) {
      p.u += p.s * dt * 0.06;
      const x = p.a.x + (p.b.x - p.a.x) * p.u,
        y = p.a.y + (p.b.y - p.a.y) * p.u,
        g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, "rgba(255,255,255,.95)");
      g.addColorStop(0.35, "rgba(23,180,245,.55)");
      g.addColorStop(1, "rgba(23,180,245,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, 7);
      ctx.fill();
    }
    /* titik */
    for (const a of N) {
      const pulse = 0.65 + 0.35 * Math.sin(t / 700 + a.p);
      if (a.hub) {
        ctx.strokeStyle = "rgba(108,203,247," + (0.35 * pulse).toFixed(3) + ")";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r + 4 + pulse * 3, 0, 7);
        ctx.stroke();
      }
      ctx.fillStyle = a.hub ? "#BFE6FF" : "rgba(220,240,255," + (0.55 + 0.4 * pulse).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.hub ? a.r + 1.2 : a.r, 0, 7);
      ctx.fill();
    }
  }
  function loop(t) {
    if (!document.body.contains(cv)) return;
    const dt = Math.min(t - last, 50);
    last = t;
    draw(t, dt);
    requestAnimationFrame(loop);
  }
  const host = cv.parentElement || cv;
  host.addEventListener("pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.on = true;
  });
  host.addEventListener("pointerleave", () => (mouse.on = false));
  layout();
  addEventListener("resize", () => {
    if (document.body.contains(cv)) layout();
  });
  if (still) draw(performance.now(), 0);
  else requestAnimationFrame(loop);
}

let me = null,
  CSRF = "",
  db = { users: [], kategori: [], dokumen: [], disposisi: [], arsip: [] };
let view = "dash",
  editId = null,
  msg = sessionStorage.getItem("msg") || "",
  filt = {
    q: sessionStorage.getItem("q") || "",
    st: sessionStorage.getItem("st") || "",
    jn: "",
    kt: "",
  };
sessionStorage.removeItem("msg");
sessionStorage.removeItem("q");
sessionStorage.removeItem("st");
const Q = new URLSearchParams(location.search);
const ROUTE = {
  login: "login.html",
  dash: "dashboard.html",
  docs: "dokumen.html",
  upload: "upload.html",
  users: "user.html",
  useredit: "user.html",
  kat: "kategori.html",
  rekap: "rekap.html",
  disp: "disposisi.html",
  arsip: "arsip.html",
  dmasuk: "surat-masuk.html",
  dkeluar: "surat-keluar.html",
  log: "log.html",
  sampah: "sampah.html",
  akun: "akun.html",
};
const go = (v, id = null) => {
  sessionStorage.setItem("msg", msg);
  location.href =
    ROUTE[v] + (id ? (v == "useredit" ? "?edit=" : "?id=") + id : "");
};
const kn = (id) =>
  (db.kategori.find((x) => x.id == id) || {}).nama || "(akun dihapus)";
const un = (id) =>
  (db.users.find((x) => x.id == id) || {}).nama || "(akun dihapus)";
function render() {
  if (me) {
    const x = db.users.find((u) => u.id == me.id && u.aktif);
    if (x) me.role = x.role;
    else me = null;
  }
  document.body.className = me ? "" : "login";
  if (!me) {
    if (view != "login") location.href = ROUTE.login;
    else loginView();
    return;
  }
  if (me.wajib_ganti && view != "akun") {
    msg = "Demi keamanan, Anda wajib mengganti password terlebih dahulu.";
    go("akun");
    return;
  }
  const r = me.role,
    ok = {
      dash: 1,
      docs: 1,
      upload: r == "admin" || r == "karyawan",
      users: r == "superadmin",
      kat: r == "superadmin",
      log: r == "superadmin",
      sampah: r == "superadmin",
      disp: 1,
      arsip: 1,
      dmasuk: 1,
      dkeluar: 1,
      rekap: r == "admin" || r == "manajer",
      akun: 1,
      useredit: r == "superadmin",
    };
  if (!ok[view]) {
    go("dash");
    return;
  }
  const M = [
    ["dash", "dash", "Dashboard"],
    ["g", "mail", "Surat", [["dmasuk", "Surat Masuk", "inb"], ["dkeluar", "Surat Keluar", "outb"]]],
    ["arsip", "arsip", "Arsip"],
    ...(r == "admin" || r == "karyawan"
      ? [["upload", "upload", "Upload Dokumen"]]
      : []),
    ...(r == "admin" || r == "manajer" ? [["rekap", "rekap", "Rekap Surat"]] : []),
    ...(r != "superadmin"
      ? [
          ["disp", "disp", "Disposisi"],
          ["-", "", "Menu Lainnya"],
        ]
      : []),
    ...(r == "superadmin"
      ? [
          ["disp", "disp", "Pantau Disposisi"],
          ["kat", "kat", "Kategori"],
          ["users", "users", "User"],
          ["log", "log", "Log Aktivitas"],
          ["sampah", "trash", "Tempat Sampah"],
        ]
      : []),
    ["akun", "akun", "Akun Saya"],
  ];
  const T = {
    dash: "Dashboard",
    docs: "Semua Dokumen",
    upload: editId ? "Edit Dokumen" : "Upload Dokumen",
    users: "Kelola User",
    akun: "Akun Saya",
    useredit: "Edit User",
    kat: "Kategori Dokumen",
    rekap: "Rekap Surat",
    arsip: "Arsip Dokumen",
    dmasuk: "Surat Masuk",
    dkeluar: "Surat Keluar",
    log: "Log Aktivitas",
    sampah: "Tempat Sampah",
    disp: r == "superadmin" ? "Pantau Disposisi" : "Disposisi Surat",
  };
  const SUBT = {
    dash: "Ringkasan aktivitas persuratan Anda",
    docs: "Seluruh surat masuk dan surat keluar",
    dmasuk: "Surat yang diterima perusahaan",
    dkeluar: "Surat yang dikirim ke pihak luar",
    upload: "Isi data surat lalu unggah file PDF-nya",
    arsip: "Penyimpanan surat jangka panjang",
    rekap: "Rekap, unduh Excel, dan cetak buku agenda",
    disp: r == "superadmin" ? "Pantau seluruh disposisi dan progresnya" : "Instruksi dan tindak lanjut surat",
    users: "Kelola akun, peran, dan status pengguna",
    useredit: "Ubah data akun pengguna",
    kat: "Kelola kategori surat",
    log: "Jejak aktivitas semua pengguna",
    sampah: "Dokumen yang telah dihapus",
    akun: "Profil dan keamanan akun Anda",
  };
  $("#app").innerHTML =
    `<div class="shell"><aside class="side"><div class="brand"><div class="bl"><img src="logo.png?v=20261202a" alt="E-Surat"></div></div>
  ${M.map((m) => {
    if (m[0] == "-") return `<div class="side-h">${m[2]}</div>`;
    if (m[0] == "g") {
      const on = m[3].some((c) => c[0] == view);
      return `<div class="grp${on ? " open" : ""}"><a class="gh${on ? " has" : ""}" onclick="this.parentNode.classList.toggle('open')"><i>${ico(m[1])}</i>${m[2]}<em>▾</em></a><div class="sub">${m[3].map((c) => `<a class="${view == c[0] ? "on" : ""}" onclick="go('${c[0]}')"><i>${ico(c[2], 17)}</i>${c[1]}</a>`).join("")}</div></div>`;
    }
    return `<a class="${view == m[0] ? "on" : ""}" onclick="go('${m[0]}')"><i>${ico(m[1])}</i>${m[2]}</a>`;
  }).join("")}
  <a class="out" onclick="logout()"><i>${ico("out")}</i>Logout</a></aside><div class="scrim" onclick="closeSide()"></div>
  <section class="main"><header><button class="menu-btn" onclick="document.querySelector('.side').classList.toggle('open')" aria-label="Buka menu">${ico("menu", 22)}</button><h1>${T[view]}<small>${SUBT[view] || ""}</small></h1>
  <div class="sbox">${ico("search", 18)}<input class="search" placeholder="Cari nomor / judul / isi surat" value="${esc(filt.q)}" onkeydown="if(event.key=='Enter'){sessionStorage.setItem('q',this.value);go('docs')}"></div>
  ${bell()}<div class="user"><span class="av">${esc(me.nama[0])}</span><div><b>${esc(me.nama)}</b><small>${r}</small></div></div></header>
  ${window[view]()}</section></div>`;
  respTables();
  if (msg) {
    toast(msg);
    msg = "";
  }
  lastOto = "";
}
const IC_USER =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>';
const IC_LOCK =
  '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const EYE =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEOFF =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
function togglePw() {
  const i = $("#pw"),
    b = $(".eye"),
    show = i.type == "password";
  i.type = show ? "text" : "password";
  b.innerHTML = show ? EYEOFF : EYE;
  b.title = show ? "Sembunyikan password" : "Tampilkan password";
}
/* Ilustrasi kantor beranimasi (SVG + SMIL): arsip, mengetik, stempel, kurir */
const OFFICE_SVG = `<svg class="of" viewBox="0 0 780 580" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi suasana kantor: pegawai mengarsip, mengetik, dan mengecap surat" font-family="Inter,Segoe UI,sans-serif">
<defs><radialGradient id="of-glow" cx="50%" cy="45%" r="42%"><stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
<rect x="0" y="0" width="780" height="580" fill="url(#of-glow)"/>
<rect x="14" y="30" width="752" height="442" rx="26" fill="#ffffff" fill-opacity=".10" stroke="#ffffff" stroke-opacity=".28"/>
<path d="M14 470 H766 V548 a26 26 0 0 1 -26 26 H40 a26 26 0 0 1 -26 -26Z" fill="#06124e" fill-opacity=".38"/><rect x="14" y="466" width="752" height="6" fill="#ffffff" fill-opacity=".22"/>
<g transform="translate(398,104)"><circle r="34" fill="#fff"/><circle r="34" fill="none" stroke="#2f6bff" stroke-width="5"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(0)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(30)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(60)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(90)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(120)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(150)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(180)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(210)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(240)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(270)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(300)"/><rect x="-1.2" y="-29" width="2.4" height="5" fill="#7d8fc0" transform="rotate(330)"/><g><rect x="-2" y="-18" width="4" height="20" rx="2" fill="#0b1c6b"/><animateTransform attributeName="transform" type="rotate" values="0 0 0;360 0 0" keyTimes="0;1" dur="240s" repeatCount="indefinite"/></g><g><rect x="-1.5" y="-26" width="3" height="28" rx="1.5" fill="#2f6bff"/><animateTransform attributeName="transform" type="rotate" values="0 0 0;360 0 0" keyTimes="0;1" dur="20s" repeatCount="indefinite"/></g><circle r="3.5" fill="#ff7a59"/></g>
<g><rect x="60" y="168" width="250" height="7" rx="3" fill="#dbe7ff"/>
<rect x="70" y="124" width="17" height="44" rx="3" fill="#ff9f43"/><rect x="74" y="132" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="91" y="130" width="17" height="38" rx="3" fill="#34d399"/><rect x="95" y="138" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="112" y="122" width="17" height="46" rx="3" fill="#7dd3fc"/><rect x="116" y="130" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="133" y="132" width="17" height="36" rx="3" fill="#fcd34d"/><rect x="137" y="140" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="154" y="126" width="17" height="42" rx="3" fill="#a5b4fc"/><rect x="158" y="134" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="175" y="128" width="17" height="40" rx="3" fill="#ff7a9a"/><rect x="179" y="136" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="196" y="122" width="17" height="46" rx="3" fill="#7dd3fc"/><rect x="200" y="130" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="217" y="130" width="17" height="38" rx="3" fill="#34d399"/><rect x="221" y="138" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<rect x="238" y="124" width="17" height="44" rx="3" fill="#ff9f43"/><rect x="242" y="132" width="9" height="4" rx="2" fill="#fff" fill-opacity=".7"/>
<g transform="translate(272,168)"><path d="M-12 0 L-9 -22 H9 L12 0Z" fill="#ff9f43"/><path d="M0 -22 C-18 -34 -22 -52 -8 -60 C-4 -46 0 -36 0 -22Z" fill="#34d399"/><path d="M0 -22 C16 -36 24 -50 12 -62 C4 -48 2 -36 0 -22Z" fill="#10b981"/><path d="M0 -22 C-2 -40 4 -54 0 -66 C-6 -52 -4 -38 0 -22Z" fill="#6ee7b7"/><animateTransform attributeName="transform" type="rotate" values="-2 0 0;2 0 0;-2 0 0" keyTimes="0;0.5;1" dur="5s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1"/></g></g>
<g><rect x="530" y="62" width="200" height="134" rx="10" fill="#fff"/><rect x="530" y="62" width="200" height="134" rx="10" fill="none" stroke="#dbe7ff" stroke-width="5"/>
<rect x="546" y="76" width="64" height="40" rx="3" fill="#fef3c7"/><rect x="552" y="84" width="40" height="4" rx="2" fill="#fcd34d"/><rect x="552" y="93" width="48" height="4" rx="2" fill="#fcd34d"/><rect x="552" y="102" width="30" height="4" rx="2" fill="#fcd34d"/><circle cx="578" cy="76" r="3" fill="#ff7a59"/>
<rect x="622" y="76" width="50" height="40" rx="3" fill="#d1fae5"/><path d="M632 106 l8 -10 l7 6 l9 -14 l8 8" stroke="#10b981" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="647" cy="76" r="3" fill="#2f6bff"/>
<rect x="684" y="76" width="32" height="40" rx="3" fill="#fce7f3"/><circle cx="700" cy="90" r="7" fill="#ff7a9a"/><rect x="690" y="102" width="20" height="4" rx="2" fill="#ff7a9a"/>
<rect x="550" y="144" width="14" height="26" rx="3" fill="#2f6bff"><animate attributeName="height" values="26;44;32;26" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/><animate attributeName="y" values="144;126;138;144" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
<rect x="574" y="130" width="14" height="40" rx="3" fill="#22d3ee"><animate attributeName="height" values="40;30;46;40" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/><animate attributeName="y" values="130;140;124;130" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
<rect x="598" y="148" width="14" height="22" rx="3" fill="#2f6bff"><animate attributeName="height" values="22;38;28;22" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/><animate attributeName="y" values="148;132;142;148" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
<rect x="622" y="126" width="14" height="44" rx="3" fill="#22d3ee"><animate attributeName="height" values="44;28;40;44" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/><animate attributeName="y" values="126;142;130;126" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
<rect x="646" y="140" width="14" height="30" rx="3" fill="#2f6bff"><animate attributeName="height" values="30;46;34;30" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/><animate attributeName="y" values="140;124;136;140" keyTimes="0;0.33;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
<rect x="544" y="170" width="150" height="3" rx="1.5" fill="#c7d5f8"/></g>
<rect x="60" y="262" width="130" height="208" rx="10" fill="#c9d8fb"/><rect x="64" y="266" width="122" height="200" rx="8" fill="#b4c6f3"/>
<g><rect x="68" y="270" width="114" height="44" rx="6" fill="#eef3ff"/><rect x="68" y="306" width="114" height="8" rx="4" fill="#d7e3fb"/><rect x="104" y="280" width="42" height="12" rx="3" fill="#fff" stroke="#c7d5f8"/><rect x="112" y="284" width="26" height="3" rx="1.5" fill="#9db3ea"/><rect x="110" y="297" width="30" height="6" rx="3" fill="#7d8fc0"/></g>
<g><rect x="68" y="318" width="114" height="44" rx="6" fill="#eef3ff"/><rect x="68" y="354" width="114" height="8" rx="4" fill="#d7e3fb"/><rect x="104" y="328" width="42" height="12" rx="3" fill="#fff" stroke="#c7d5f8"/><rect x="112" y="332" width="26" height="3" rx="1.5" fill="#9db3ea"/><rect x="110" y="345" width="30" height="6" rx="3" fill="#7d8fc0"/></g>
<g><rect x="68" y="414" width="114" height="44" rx="6" fill="#eef3ff"/><rect x="68" y="450" width="114" height="8" rx="4" fill="#d7e3fb"/><rect x="104" y="424" width="42" height="12" rx="3" fill="#fff" stroke="#c7d5f8"/><rect x="112" y="428" width="26" height="3" rx="1.5" fill="#9db3ea"/><rect x="110" y="441" width="30" height="6" rx="3" fill="#7d8fc0"/></g>
<rect x="68" y="366" width="114" height="16" rx="3" fill="#0f1f66"/><rect x="76" y="369" width="18" height="11" rx="2" fill="#ff9f43"/><rect x="104" y="369" width="18" height="11" rx="2" fill="#34d399"/><rect x="132" y="369" width="18" height="11" rx="2" fill="#fcd34d"/><rect x="158" y="369" width="18" height="11" rx="2" fill="#ff7a9a"/><g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 13;0 13;0 0;0 0" keyTimes="0;0.12;0.24;0.58;0.7;1" dur="8s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="68" y="366" width="114" height="44" rx="6" fill="#eef3ff"/><rect x="68" y="402" width="114" height="8" rx="4" fill="#d7e3fb"/><rect x="104" y="376" width="42" height="12" rx="3" fill="#fff" stroke="#c7d5f8"/><rect x="112" y="380" width="26" height="3" rx="1.5" fill="#9db3ea"/><rect x="110" y="393" width="30" height="6" rx="3" fill="#7d8fc0"/></g>
<g transform="translate(258,470) scale(1)"><rect x="-14" y="-72" width="12" height="64" rx="4" fill="#1e2a78"/><rect x="2" y="-72" width="12" height="64" rx="4" fill="#1e2a78"/><rect x="-21" y="-9" width="19" height="9" rx="4.5" fill="#0b1a5c"/><rect x="2" y="-9" width="19" height="9" rx="4.5" fill="#0b1a5c"/><rect x="-22" y="-130" width="44" height="64" rx="16" fill="#ffffff"/><rect x="-5" y="-137" width="10" height="9" fill="#f3c9a5"/><circle cx="-1" cy="-152" r="17" fill="#f3c9a5"/><path d="M-19 -155 C-21 -178 15 -180 16 -156 C9 -164 -9 -166 -19 -155Z" fill="#1b1f3b"/><circle cx="-10" cy="-151" r="1.9" fill="#1b1f3b"/><circle cx="0" cy="-151" r="1.9" fill="#1b1f3b"/><path d="M-10 -144 q5 4 9 0" stroke="#7a3b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/><g transform="translate(-16,-118)"><g><animateTransform attributeName="transform" type="rotate" values="0 0 0;0 0 0;76 0 0;76 0 0;0 0 0;0 0 0" keyTimes="0;0.25;0.38;0.52;0.62;1" dur="8s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="-5" y="-3" width="10" height="69" rx="5" fill="#ffffff"/><circle cy="66" r="6.5" fill="#f3c9a5"/><g><animate attributeName="opacity" values="1;1;0;0;1;1" keyTimes="0;0.44;0.48;0.82;0.9;1" dur="8s" repeatCount="indefinite"/><rect x="-13" y="56" width="26" height="32" rx="3" fill="#ff9f43"/><rect x="-13" y="56" width="12" height="6" rx="2" fill="#f97316"/><rect x="-8" y="74" width="16" height="3" rx="1.5" fill="#fff" fill-opacity=".8"/></g></g></g><g transform="translate(16,-118)"><g><animateTransform attributeName="transform" type="rotate" values="-4 0 0;4 0 0;-4 0 0" keyTimes="0;0.5;1" dur="4s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="-5" y="-3" width="10" height="55" rx="5" fill="#ffffff"/><circle cy="52" r="6.5" fill="#f3c9a5"/></g></g></g>
<rect x="300" y="368" width="186" height="10" rx="4" fill="#f4f7ff"/><rect x="306" y="378" width="66" height="92" rx="4" fill="#c9d6f7"/><rect x="312" y="386" width="54" height="36" rx="4" fill="#dbe5fb"/><rect x="312" y="428" width="54" height="36" rx="4" fill="#dbe5fb"/><rect x="333" y="400" width="12" height="4" rx="2" fill="#7d8fc0"/><rect x="333" y="442" width="12" height="4" rx="2" fill="#7d8fc0"/><rect x="474" y="378" width="8" height="92" rx="3" fill="#c9d6f7"/>
<rect x="512" y="334" width="12" height="82" rx="6" fill="#ff9f43"/><rect x="470" y="410" width="54" height="10" rx="5" fill="#ff9f43"/><rect x="494" y="420" width="6" height="40" fill="#7d8fc0"/><rect x="474" y="458" width="46" height="6" rx="3" fill="#7d8fc0"/><circle cx="476" cy="468" r="4" fill="#4b5d97"/><circle cx="518" cy="468" r="4" fill="#4b5d97"/>
<rect x="448" y="404" width="56" height="14" rx="7" fill="#1e2a78"/><rect x="448" y="404" width="14" height="58" rx="6" fill="#1e2a78"/><rect x="438" y="458" width="26" height="10" rx="5" fill="#0b1a5c"/>
<rect x="478" y="350" width="44" height="64" rx="16" fill="#7dd3fc"/><rect x="494" y="342" width="10" height="9" fill="#c68e63"/><circle cx="496" cy="326" r="17" fill="#c68e63"/><circle cx="504" cy="305" r="8" fill="#3a2a22"/><path d="M478 324 C476 299 514 299 513 324 C506 312 488 311 478 324Z" fill="#3a2a22"/><circle cx="487" cy="327" r="1.9" fill="#1b1f3b"/><circle cx="497" cy="327" r="1.9" fill="#1b1f3b"/><path d="M487 334 q5 4 9 0" stroke="#7a3b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<g transform="translate(488,362)"><g><animateTransform attributeName="transform" type="rotate" values="80 0 0;70 0 0;80 0 0" keyTimes="0;0.5;1" dur="0.5s" repeatCount="indefinite"/><rect x="-5" y="-3" width="10" height="47" rx="5" fill="#7dd3fc"/><circle cy="44" r="6.5" fill="#c68e63"/></g></g><g transform="translate(494,364)"><g><animateTransform attributeName="transform" type="rotate" values="72 0 0;82 0 0;72 0 0" keyTimes="0;0.5;1" dur="0.5s" repeatCount="indefinite"/><rect x="-5" y="-3" width="10" height="47" rx="5" fill="#38bdf8"/><circle cy="44" r="6.5" fill="#c68e63"/></g></g>
<rect x="372" y="358" width="14" height="10" fill="#7d8fc0"/><rect x="360" y="366" width="38" height="4" rx="2" fill="#7d8fc0"/>
<rect x="324" y="290" width="124" height="74" rx="8" fill="#1b2a6b"/><rect x="330" y="296" width="112" height="62" rx="4" fill="#0f1f66"/>
<rect x="338" y="304" width="30" height="5" rx="2.5" fill="#7fb2ff"/><rect x="338" y="316" width="60" height="4" rx="2" fill="#22d3ee"><animate attributeName="width" values="10;60;60;10" keyTimes="0;0.5;0.9;1" dur="3s" repeatCount="indefinite"/></rect><rect x="338" y="326" width="44" height="4" rx="2" fill="#7fb2ff"><animate attributeName="width" values="44;16;44;44" keyTimes="0;0.4;0.8;1" dur="4s" repeatCount="indefinite"/></rect><rect x="338" y="336" width="52" height="4" rx="2" fill="#7fb2ff"><animate attributeName="width" values="8;52;52;8" keyTimes="0;0.6;0.9;1" dur="5s" repeatCount="indefinite"/></rect><rect x="404" y="304" width="30" height="24" rx="4" fill="#34d399"/><path d="M411 317 l5 5 l10 -10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="404" y="334" width="30" height="16" rx="3" fill="#2f6bff"><animate attributeName="opacity" values="1;0.35;1" keyTimes="0;0.5;1" dur="1.6s" repeatCount="indefinite"/></rect>
<rect x="452" y="362" width="44" height="6" rx="3" fill="#dbe7ff"/>
<g transform="translate(458,346)"><rect x="0" y="0" width="14" height="16" rx="3" fill="#fff"/><path d="M14 4 h4 a4 4 0 0 1 0 8 h-4" stroke="#fff" stroke-width="2.5" fill="none"/><path d="M4 -4 q-3 -5 0 -9 M9 -4 q-3 -5 0 -9" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"><animate attributeName="stroke-opacity" values="0.2;0.9;0.2" keyTimes="0;0.5;1" dur="2.4s" repeatCount="indefinite"/></path></g>
<g transform="translate(705,470) scale(1)"><rect x="-22" y="-130" width="44" height="64" rx="16" fill="#a5b4fc"/><rect x="-5" y="-137" width="10" height="9" fill="#8d5a3b"/><circle cx="-1" cy="-152" r="17" fill="#8d5a3b"/><path d="M-19 -155 C-21 -178 15 -180 16 -156 C9 -164 -9 -166 -19 -155Z" fill="#101010"/><circle cx="-10" cy="-151" r="1.9" fill="#1b1f3b"/><circle cx="0" cy="-151" r="1.9" fill="#1b1f3b"/><path d="M-10 -144 q5 4 9 0" stroke="#7a3b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/><g transform="translate(-16,-118)"><g><animateTransform attributeName="transform" type="rotate" values="75 0 0;75 0 0;53 0 0;53 0 0;75 0 0;75 0 0" keyTimes="0;0.35;0.45;0.55;0.7;1" dur="5s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="-5" y="-3" width="10" height="77" rx="5" fill="#a5b4fc"/><circle cy="74" r="6.5" fill="#8d5a3b"/></g></g><g transform="translate(16,-118)"><g><animateTransform attributeName="transform" type="rotate" values="-6 0 0;-2 0 0;-6 0 0" keyTimes="0;0.5;1" dur="4s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="-5" y="-3" width="10" height="50" rx="5" fill="#a5b4fc"/><circle cy="47" r="6.5" fill="#8d5a3b"/></g></g></g>
<rect x="586" y="404" width="166" height="14" rx="5" fill="#f4f7ff"/><rect x="594" y="418" width="150" height="52" rx="4" fill="#c9d6f7"/><rect x="606" y="428" width="60" height="30" rx="4" fill="#dbe5fb"/><rect x="630" y="440" width="12" height="4" rx="2" fill="#7d8fc0"/><rect x="684" y="428" width="48" height="30" rx="4" fill="#dbe5fb"/><rect x="702" y="440" width="12" height="4" rx="2" fill="#7d8fc0"/>
<path d="M606 404 h50 l6 -8 h-50z" fill="#fff"/><path d="M606 404 h50 l6 -8" stroke="#c7d5f8" fill="none"/><rect x="620" y="397" width="26" height="3" rx="1.5" fill="#c7d5f8" transform="skewX(-50) translate(255,0)"/>
<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.46;0.5;0.92;1" dur="5s" repeatCount="indefinite"/><rect x="622" y="392" width="30" height="10" rx="3" fill="#10b981" transform="skewX(-35) translate(250,0)"/><path d="M631 397 l4 4 l8 -8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g><animateTransform attributeName="transform" type="translate" values="617 371;617 371;630 396;630 396;617 371;617 371" keyTimes="0;0.35;0.45;0.55;0.7;1" dur="5s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1;0.42 0 0.28 1"/><rect x="-5" y="-18" width="10" height="14" rx="4" fill="#ff7a59"/><rect x="-13" y="-5" width="26" height="9" rx="3" fill="#0b1a5c"/></g>
<rect x="702" y="392" width="30" height="12" rx="2" fill="#fcd34d"/><rect x="705" y="386" width="30" height="12" rx="2" fill="#7dd3fc"/>
<g><animateMotion dur="6s" repeatCount="indefinite" begin="0s" path="M365,282 Q250,110 130,236" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.6 1"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur="6s" repeatCount="indefinite" begin="0s"/><rect x="-14" y="-10" width="28" height="20" rx="4" fill="#fff"/><path d="M-12 -7 L0 3 L12 -7" stroke="#2f6bff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g><animateMotion dur="6s" repeatCount="indefinite" begin="-2.2s" path="M628,388 Q520,170 424,282" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.6 1"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur="6s" repeatCount="indefinite" begin="-2.2s"/><rect x="-14" y="-10" width="28" height="20" rx="4" fill="#fff"/><path d="M-12 -7 L0 3 L12 -7" stroke="#2f6bff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g><animateMotion dur="9s" repeatCount="indefinite" begin="-5s" path="M130,240 Q300,60 640,360" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.6 1"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur="9s" repeatCount="indefinite" begin="-5s"/><rect x="-14" y="-10" width="28" height="20" rx="4" fill="#fff"/><path d="M-12 -7 L0 3 L12 -7" stroke="#2f6bff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g transform="translate(262,236)"><g><animateTransform attributeName="transform" type="translate" values="0 10;0 -10" keyTimes="0;1" dur="5s" repeatCount="indefinite" begin="0s"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur="5s" repeatCount="indefinite" begin="0s"/><rect width="134" height="30" rx="15" fill="#fff" stroke="#dbe7ff"/><circle cx="16" cy="15" r="9" fill="#2f6bff"/><g transform="translate(16,15)"><rect x="-5" y="-3.5" width="10" height="7" rx="1.5" fill="#fff"/></g><text x="31" y="19.5" font-size="12" font-weight="700" fill="#0b1c6b">Surat masuk +1</text></g></g>
<g transform="translate(560,318)"><g><animateTransform attributeName="transform" type="translate" values="0 10;0 -10" keyTimes="0;1" dur="5s" repeatCount="indefinite" begin="-1.8s"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur="5s" repeatCount="indefinite" begin="-1.8s"/><rect width="98" height="30" rx="15" fill="#fff" stroke="#dbe7ff"/><circle cx="16" cy="15" r="9" fill="#10b981"/><g transform="translate(16,15)"><path d="M-4 0 l3 3 l6 -6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><text x="31" y="19.5" font-size="12" font-weight="700" fill="#0b1c6b">Disetujui</text></g></g>
<g transform="translate(52,214)"><g><animateTransform attributeName="transform" type="translate" values="0 10;0 -10" keyTimes="0;1" dur="8s" repeatCount="indefinite" begin="-3s"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur="8s" repeatCount="indefinite" begin="-3s"/><rect width="92" height="30" rx="15" fill="#fff" stroke="#dbe7ff"/><circle cx="16" cy="15" r="9" fill="#ff9f43"/><g transform="translate(16,15)"><rect x="-4.5" y="-4" width="9" height="8" rx="1.5" fill="#fff"/></g><text x="31" y="19.5" font-size="12" font-weight="700" fill="#0b1c6b">Terarsip</text></g></g>
<g><animateTransform attributeName="transform" type="translate" values="860 552;-120 552" keyTimes="0;1" dur="17s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" keyTimes="0;0.5;1" dur="0.5s" repeatCount="indefinite"/><g transform="scale(.82)"><g><rect x="-6" y="-72" width="13" height="66" rx="5" fill="#1e2a78"/><rect x="-14" y="-9" width="22" height="9" rx="4.5" fill="#0b1a5c"/><animateTransform attributeName="transform" type="rotate" values="-26 0 -72;26 0 -72;-26 0 -72" keyTimes="0;0.5;1" dur="0.9s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1"/></g><g><rect x="-6" y="-72" width="13" height="66" rx="5" fill="#2a3a95"/><rect x="-14" y="-9" width="22" height="9" rx="4.5" fill="#0b1a5c"/><animateTransform attributeName="transform" type="rotate" values="26 0 -72;-26 0 -72;26 0 -72" keyTimes="0;0.5;1" dur="0.9s" repeatCount="indefinite" calcMode="spline" keySplines="0.42 0 0.28 1;0.42 0 0.28 1"/></g><rect x="-22" y="-130" width="44" height="64" rx="16" fill="#fcd34d"/><rect x="-5" y="-137" width="10" height="9" fill="#f0b98d"/><circle cx="-1" cy="-152" r="17" fill="#f0b98d"/><path d="M-19 -156 C-19 -176 16 -176 16 -156Z" fill="#5a3825"/><rect x="-27" y="-158" width="22" height="5" rx="2.5" fill="#5a3825"/><circle cx="-10" cy="-151" r="1.9" fill="#1b1f3b"/><circle cx="0" cy="-151" r="1.9" fill="#1b1f3b"/><path d="M-10 -144 q5 4 9 0" stroke="#7a3b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-12 -112 L-38 -92" stroke="#fcd34d" stroke-width="11" stroke-linecap="round"/><circle cx="-40" cy="-90" r="6" fill="#f0b98d"/><g><rect x="-66" y="-132" width="46" height="46" rx="6" fill="#f5c978"/><rect x="-66" y="-132" width="46" height="10" rx="5" fill="#e8b25a"/><rect x="-56" y="-108" width="26" height="6" rx="3" fill="#fff" fill-opacity=".85"/><rect x="-60" y="-146" width="34" height="16" rx="3" fill="#fff"/><rect x="-54" y="-141" width="22" height="3" rx="1.5" fill="#c7d5f8"/><rect x="-54" y="-135" width="16" height="3" rx="1.5" fill="#c7d5f8"/></g><path d="M10 -112 L-24 -96" stroke="#fde68a" stroke-width="11" stroke-linecap="round"/><circle cx="-26" cy="-95" r="6" fill="#f0b98d"/></g></g></g>
</svg>`;
function capsLock(ev) {
  const w = $("#cap");
  if (w) w.hidden = !(ev.getModifierState && ev.getModifierState("CapsLock"));
}
function loginView() {
  $("#app").innerHTML =
    `<div class="lg">
<aside class="lg-art" aria-hidden="true"><canvas id="sky" class="sky-cv"></canvas>
<div class="office">${OFFICE_SVG}</div></aside>
<main class="lg-side"><form class="lg-card" onsubmit="login(event)">
<div class="lg-logo"><img src="logo.png?v=20261202a" alt="PT Karya Utama"></div>
<h1>Selamat Datang</h1><p class="lg-sub">Masuk ke E-Surat &middot; Sistem Informasi Persuratan</p>
<label>Username</label><div class="lg-in"><span class="ic">${IC_USER}</span><input name="u" placeholder="Masukkan username" required autofocus autocomplete="username"></div>
<label>Password</label><div class="lg-in"><span class="ic">${IC_LOCK}</span><input type="password" name="p" id="pw" placeholder="Masukkan password" required autocomplete="current-password" onkeyup="capsLock(event)" onkeydown="capsLock(event)"><button type="button" class="eye" onclick="togglePw()" title="Tampilkan password" aria-label="Tampilkan atau sembunyikan password">${EYE}</button></div>
<p class="lg-cap" id="cap" hidden>&#9888; Caps Lock sedang aktif</p>
<button class="lg-btn"><span>Masuk</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
<p class="lg-help">Lupa password? Hubungi administrator.</p>
<small class="lg-ft">&copy; PT Karya Utama &middot; Digital Administration Solutions</small></form></main></div>`;
  skyAnim($("#sky"));
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) { const sv = document.querySelector(".office svg"); if (sv && sv.pauseAnimations) sv.pauseAnimations(); }
}
const donut = (n, tot, c) => {
  const R = 42,
    C = 2 * Math.PI * R,
    p = tot ? n / tot : 0;
  return `<svg viewBox="0 0 110 110" class="dn"><circle cx="55" cy="55" r="${R}" fill="none" stroke="${c}33" stroke-width="16"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="${c}" stroke-width="16" stroke-dasharray="${p * C} ${C}" transform="rotate(-90 55 55)"/><circle cx="55" cy="55" r="30" fill="#fff"/><text x="55" y="61" text-anchor="middle" font-weight="700" font-size="17">${n}</text></svg>`;
};
const donutM = (parts, tot) => {
  const R = 52,
    C = 2 * Math.PI * R;
  let off = 0;
  const seg = parts
    .map(([n, c]) => {
      const l = tot ? (n / tot) * C : 0,
        s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${c}" stroke-width="18" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
      off += l;
      return s;
    })
    .join("");
  return `<svg viewBox="0 0 140 140" class="dn" role="img" aria-label="Komposisi status dokumen"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#e8eefc" stroke-width="18"/>${seg}<text x="70" y="69" text-anchor="middle" font-size="26" font-weight="800" fill="#0b1c6b">${tot}</text><text x="70" y="86" text-anchor="middle" font-size="11" fill="#5b6b85">dokumen</text></svg>`;
};
const HERO_ART =
  '<svg viewBox="0 0 220 170" aria-hidden="true"><g class="ha1"><rect x="58" y="30" width="92" height="116" rx="12" fill="#fff" fill-opacity=".35" transform="rotate(-9 104 88)"/></g><g class="ha2"><rect x="72" y="18" width="92" height="116" rx="12" fill="#fff"/><rect x="86" y="34" width="30" height="7" rx="3.5" fill="#2f6bff"/><rect x="86" y="54" width="62" height="6" rx="3" fill="#cfdcf8"/><rect x="86" y="68" width="62" height="6" rx="3" fill="#cfdcf8"/><rect x="86" y="82" width="62" height="6" rx="3" fill="#cfdcf8"/><rect x="86" y="96" width="38" height="6" rx="3" fill="#cfdcf8"/><circle cx="150" cy="122" r="17" fill="#10b981"/><path d="M142 122l6 6 11-12" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><g class="ha3"><rect x="14" y="70" width="46" height="34" rx="7" fill="#fff"/><path d="M18 76l19 15 19-15" stroke="#2f6bff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
function dash() {
  const D = dashFiltered(),
    c = (s) => D.filter((d) => d.status == s).length,
    tot = D.length,
    r = me.role,
    pct = (n) => (tot ? Math.round((n / tot) * 100) : 0) + "% dari total";
  const col = { draft: "#9aa8bf", diajukan: "#f59e0b", disetujui: "#10b981", ditolak: "#ef4444" };
  const cm = db.kategori.map((k) => ({ n: k.nama, v: D.filter((d) => d.kategori_id == k.id).length }));
  /* hal yang perlu ditindaklanjuti menurut peran */
  const byNew = (a, b) => (b.tgl || 0) - (a.tgl || 0);
  const dp = r == "superadmin" ? 0 : (db.disposisi || []).filter((x) => x.ke_id == me.id && ["baru", "dibaca", "diproses"].includes(x.status)).length;
  const todo =
    r == "manajer" || r == "superadmin"
      ? db.dokumen.filter((d) => d.status == "diajukan").sort(byNew).map((d) => ({ d, t: r == "manajer" ? "Menunggu persetujuan Anda" : "Menunggu persetujuan manajer", k: "warn" }))
      : db.dokumen.filter((d) => d.dibuat == me.id && (d.status == "ditolak" || d.status == "draft")).sort(byNew).map((d) => ({ d, t: d.status == "ditolak" ? "Ditolak, perlu diperbaiki" : "Draft belum diajukan", k: d.status == "ditolak" ? "bad" : "gray" }));
  const ringkas = [];
  if (r == "manajer") ringkas.push(todo.length + " surat menunggu persetujuan Anda");
  else if (r == "superadmin" && todo.length) ringkas.push(todo.length + " surat menunggu persetujuan manajer");
  else if (r != "superadmin" && todo.length) ringkas.push(todo.length + " surat perlu Anda tindak lanjuti");
  if (dp) ringkas.push(dp + " disposisi menunggu tindak lanjut");
  const hero = `<section class="hero"><div class="hero-t"><span class="hero-d">${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
  <h2>${salam()}, ${esc(me.nama)}</h2><p>${ringkas.length ? ringkas.join(" dan ") + "." : "Semua pekerjaan Anda sudah beres. Selamat bekerja!"}</p>
  <div class="hero-a">${r == "admin" || r == "karyawan" ? `<button onclick="go('upload')">${ico("upload", 16)}Upload Dokumen</button>` : ""}${r == "manajer" ? `<button onclick="sessionStorage.setItem('st','diajukan');go('docs')">${ico("check", 16)}Tinjau Persetujuan</button>` : ""}${r != "superadmin" ? `<button class="gl" onclick="go('disp')">${ico("disp", 16)}Disposisi</button>` : ""}<button class="gl" onclick="go('arsip')">${ico("arsip", 16)}Arsip</button></div></div><div class="hero-art">${HERO_ART}</div></section>`;
  const stat = (n, lbl, ic, k) => `<div class="stat ${k}"><div><b>${n}</b><small>${lbl}</small><em>${pct(n)}</em></div><span class="st-i">${ico(ic, 26)}</span></div>`;
  const rec = [...D].sort(byNew).slice(0, 6);
  const todoHtml =
    (dp ? `<div class="todo" tabindex="0" onclick="go('disp')" onkeydown="if(event.key=='Enter')go('disp')"><span class="rec-i keluar">${ico("disp", 18)}</span><div class="todo-b"><b>${dp} disposisi menunggu</b><small>Buka menu Disposisi untuk menindaklanjuti</small></div><button class="sm">Buka</button></div>` : "") +
    todo.slice(0, 5).map(({ d, t, k }) => `<div class="todo ${k}"><span class="rec-i ${d.jenis == "keluar" ? "keluar" : "masuk"}">${ico(d.jenis == "keluar" ? "outb" : "inb", 18)}</span><div class="todo-b"><b>${esc(d.judul)}</b><small>${esc(t)} &middot; ${esc(d.nomor)}</small>${d.status == "ditolak" && d.catatan ? `<small class="cat">Catatan: ${esc(d.catatan)}</small>` : ""}</div><button class="sm" onclick="lihat(${d.id})">Lihat</button></div>`).join("");
  return `${dashFilter()}${hero}<div class="stats">
  ${stat(tot, "Total Dokumen", "files", "s1")}${stat(c("diajukan"), "Menunggu Persetujuan", "clock", "s2")}${stat(c("disetujui"), "Disetujui", "check", "s3")}${stat(c("ditolak"), "Ditolak", "x", "s4")}</div>
  <div class="grid">${chartSurat()}<div class="card"><h3>Perlu Tindakan${todo.length + dp ? ` <span class="bdg2">${todo.length + dp}</span>` : ""}</h3>${todoHtml || emp("Semua beres", "Tidak ada yang perlu ditindaklanjuti saat ini.")}${todo.length > 5 ? `<small class="more">+${todo.length - 5} lainnya di menu Surat</small>` : ""}</div></div>
  <div class="grid"><div class="card"><div class="ch-h"><h3>Surat Terbaru</h3><button class="gray sm" onclick="go('docs')">Lihat semua</button></div>${
    rec.map((d) => `<div class="rec" tabindex="0" onclick="lihat(${d.id})" onkeydown="if(event.key=='Enter')lihat(${d.id})"><span class="rec-i ${d.jenis == "keluar" ? "keluar" : "masuk"}">${ico(d.jenis == "keluar" ? "outb" : "inb", 18)}</span><div class="rec-m"><b>${esc(d.judul)}</b><small>${esc(d.nomor)} &middot; ${esc(d.asal_tujuan || "-")}</small></div><div class="rec-r"><span class="tag ${d.status}">${d.status}</span><small>${fmtTgl(d.tgl_surat)}</small></div></div>`).join("") || emp("Belum ada surat", "Surat yang diunggah akan tampil di sini.")
  }</div>
  <div class="card"><h3>Status Dokumen</h3><div class="donut-w">${donutM(Object.keys(col).map((s) => [c(s), col[s]]), tot)}<div class="dleg">${Object.keys(col).map((s) => `<div><i style="background:${col[s]}"></i>${s[0].toUpperCase() + s.slice(1)}<b>${c(s)}</b></div>`).join("")}</div></div></div></div>
  <div class="card"><h3>Dokumen per Kategori</h3>${hbar(cm)}</div>`;
}

function docs(J = "") {
  const r = me.role,
    q = filt.q.toLowerCase(),
    S = ["draft", "diajukan", "disetujui", "ditolak"];
  const kf =
    {
      nomor: (d) => (d.nomor || "").toLowerCase(),
      judul: (d) => (d.judul || "").toLowerCase(),
      tgl_surat: (d) => d.tgl_surat || "",
      tgl: (d) => d.tgl || 0,
      status: (d) => d.status,
      id: (d) => d.id,
    }[PG.sort] || ((d) => d.id);
  const L = db.dokumen
    .filter(
      (d) =>
        (!filt.st || d.status == filt.st) &&
        (!(J || filt.jn) || d.jenis == (J || filt.jn)) &&
        (!filt.kt || d.kategori_id == filt.kt) &&
        (!q ||
          (d.judul + " " + d.nomor + " " + (d.asal_tujuan || "") + " " + (d.no_agenda || "") + " " + (d.keterangan || "")).toLowerCase().includes(q) ||
          (filt.ids && filt.ids.includes(d.id))) &&
        (!filt.dari || (d.tgl_surat || "") >= filt.dari) &&
        (!filt.sampai || (d.tgl_surat || "") <= filt.sampai),
    )
    .sort((a, b) => {
      const x = kf(a),
        y = kf(b);
      return (x < y ? -1 : x > y ? 1 : 0) * (PG.dir == "asc" ? 1 : -1);
    });
  const V = pg("docs", L);
  const th = (k, t) =>
    `<th class="srt" onclick="urut('${k}')">${t}${PG.sort == k ? (PG.dir == "asc" ? " ▲" : " ▼") : ""}</th>`;
  const canEdit = (d) =>
    d.status != "disetujui" &&
    ((r == "admin" && (d.kerahasiaan != "rahasia" || d.dibuat == me.id)) ||
      (r == "karyawan" && d.dibuat == me.id));
  const nw =
    r == "manajer"
      ? db.dokumen.filter((d) => d.status == "diajukan").length
      : 0;
  return `${r == "manajer" ? `<div class="card qk"><button class="${filt.st == "diajukan" ? "" : "gray"}" onclick="filt.st='diajukan';PG.page=1;render()">⏳ Menunggu persetujuan (${nw})</button><button class="${filt.st == "disetujui" ? "" : "gray"}" onclick="filt.st='disetujui';PG.page=1;render()">✅ Sudah disetujui</button><button class="${filt.st ? "gray" : ""}" onclick="filt.st='';PG.page=1;render()">Semua dokumen</button></div>` : ""}<div class="card"><form class="row" onsubmit="event.preventDefault();cariDok(this,${J ? `'${J}'` : "null"})">
  <input name="q" placeholder="Cari nomor / judul / asal / isi PDF" value="${esc(filt.q)}"><select name="st"><option value="">Semua status</option>
  ${S.map((s) => `<option ${filt.st == s ? "selected" : ""}>${s}</option>`).join("")}</select>${J ? "" : `<select name="jn"><option value="">Semua surat</option><option value="masuk" ${filt.jn == "masuk" ? "selected" : ""}>Surat masuk</option><option value="keluar" ${filt.jn == "keluar" ? "selected" : ""}>Surat keluar</option></select>`}<select name="kt"><option value="">Semua kategori</option>${db.kategori.map((c) => `<option value="${c.id}" ${filt.kt == c.id ? "selected" : ""}>${esc(c.nama)}</option>`).join("")}</select><label class="dr">Tgl surat <input type="date" name="dari" value="${filt.dari || ""}"></label><label class="dr">s/d <input type="date" name="sampai" value="${filt.sampai || ""}"></label><button>Filter</button></form></div>
  <div class="card"><table><tr><th>No</th>${th("nomor", "Nomor Surat")}${th("judul", "Judul")}<th>Jenis</th>${th("tgl_surat", "Tgl Surat")}${th("status", "Status")}<th>Aksi</th></tr>
  ${
    V.map(
      (
        d,
        i,
      ) => `<tr><td>${(PGS.docs.page - 1) * PGS.docs.per + i + 1}</td><td><span class="nom">${esc(d.nomor)}</span>${d.no_agenda ? `<small>Agenda: ${esc(d.no_agenda)}</small>` : ""}</td><td><b class="ttl">${esc(d.judul)}${d.rev ? ` <span class="tag baru">${d.rev} revisi</span>` : ""}</b><small>${d.jenis == "keluar" ? "Tujuan" : "Asal"}: ${esc(d.asal_tujuan || "-")}${d.lampiran ? " &middot; Lampiran: " + esc(d.lampiran) : ""}</small>${d.keterangan ? `<small class="ket">${esc(d.keterangan)}</small>` : ""}<div class="meta"><span class="chp">${esc(kn(d.kategori_id))}</span><small>oleh ${esc(un(d.dibuat))} &middot; diunggah ${fmtTgl(d.tgl)}</small></div></td><td><span class="tag ${d.jenis == "keluar" ? "keluar" : "masuk"}">${ico(d.jenis == "keluar" ? "outb" : "inb", 13)}${d.jenis == "keluar" ? "Keluar" : "Masuk"}</span>${(d.kerahasiaan || "biasa") != "biasa" ? `<br><span class="tag k-${d.kerahasiaan}">${kr(d.kerahasiaan)}</span>` : ""}</td><td class="nw">${fmtTgl(d.tgl_surat)}</td>
  <td><span class="tag ${d.status}">${d.status}</span>${d.dibaca === false && d.dibuat == me.id ? ' <span class="tag baru">Baru</span>' : ""}${d.catatan ? `<br><small>${esc(d.catatan)}</small>` : ""}${d.jenis == "keluar" && d.status == "disetujui" ? `<br><span class="tag ${d.status_kirim == "belum" ? "diajukan" : "disetujui"}">${{ belum: "Belum dikirim", dikirim: "Dikirim", diterima: "Diterima tujuan" }[d.status_kirim] || "Belum dikirim"}</span>${d.tgl_kirim ? ` <small>${fmtTgl(d.tgl_kirim)}</small>` : ""}` : ""}</td><td><div class="act">
  <button class="gray" onclick="lihat(${d.id})">Lihat PDF</button>
  ${canEdit(d) ? `<button onclick="go('upload',${d.id})">Edit</button>` : ""}
  ${r == "superadmin" && d.status != "disetujui" ? `<button class="red" onclick="del(${d.id})">Hapus</button>` : ""}
  ${bisaDisp(d) ? `<button onclick="go('disp',${d.id})">Disposisi</button>` : ""}
  ${r == "manajer" && d.status == "diajukan" ? `<div class="apv"><input id="c${d.id}" placeholder="Catatan keputusan (opsional)"><span><button class="green" onclick="decide(${d.id},'disetujui')">Setujui</button><button class="red" onclick="decide(${d.id},'ditolak')">Tolak</button></span></div>` : ""}
  ${r == "manajer" && d.status == "disetujui" ? `<button class="red" onclick="batal(${d.id})">Batal setuju</button>` : ""}
  ${r == "admin" && d.jenis == "keluar" && d.status == "disetujui" ? `<button onclick="kirimSurat(${d.id})">Pengiriman</button>` : ""}
  </div></td></tr>`,
    ).join("") || '<tr><td colspan="7" class="empty">${emp("Belum ada surat", "Surat akan tampil di sini setelah diunggah, atau coba ubah filter pencarian.")}</td></tr>'
  }</table>
  ${pager("docs", L.length)}</div>`;
}
async function cariDok(f, J) {
  filt = { q: f.q.value, st: f.st.value, jn: J || f.jn.value, kt: f.kt.value, dari: f.dari.value, sampai: f.sampai.value, ids: null };
  if (filt.q.trim().length >= 3) {
    const j = await api("cari&q=" + encodeURIComponent(filt.q.trim()));
    if (j.ok) filt.ids = j.ids;
  }
  PG.page = 1;
  render();
}
function upload() {
  const d = (editId && db.dokumen.find((x) => x.id == editId)) || {};
  return `<div class="card fcard"><div class="fc-h"><span class="st-i">${ico(d.id ? "edit" : "upload", 24)}</span><div><h2>${d.id ? "Edit" : "Upload"} Dokumen</h2><p>Lengkapi data surat, lalu unggah file PDF-nya.</p></div></div>
  <form class="fg" onsubmit="simpan(event)" oninput="cekNomor()" onchange="cekNomor()">
  <div class="f2"><label>Nomor Dokumen</label><input name="nomor" value="${esc(d.nomor)}" placeholder="contoh: 001/PO-IM/X/2026" maxlength="50" required>
  <small id="hintNomor" style="color:var(--mut)">${hintNo(d.jenis)}</small>
  <div class="act" style="margin-top:8px"><button type="button" class="gray" onclick="nomorOto()">⚙ Buat nomor otomatis</button><button type="button" class="gray" onclick="bacaPdf(false)">📄 Baca kop surat dari PDF</button></div></div>
  <div class="f2"><label>Judul</label><input name="judul" value="${esc(d.judul)}" required></div>
  <div><label>Nama Perusahaan (kop surat)</label><input name="perusahaan" placeholder="terisi otomatis dari kop PDF, atau ketik: PT Indo Makmur / IM" onchange="jenisBerubah()"></div>
  <div><label>Kategori</label><select name="kategori" onchange="jenisBerubah()" required><option value="">- pilih -</option>
  ${db.kategori.map((k) => `<option value="${k.id}" ${d.kategori_id == k.id ? "selected" : ""}>${esc(k.nama)}</option>`).join("")}</select></div>
  <div><label>Jenis Surat</label><select name="jenis" onchange="jenisBerubah()"><option value="masuk" ${d.jenis != "keluar" ? "selected" : ""}>Surat Masuk</option><option value="keluar" ${d.jenis == "keluar" ? "selected" : ""}>Surat Keluar</option></select></div>
  <div><label>Tanggal Surat</label><input type="date" name="tgl_surat" value="${d.tgl_surat || hariIni()}" onchange="jenisBerubah()" required></div>
  <div><label id="lblAsal">${d.jenis == "keluar" ? "Tujuan Surat" : "Asal Surat (Pengirim)"}</label><input name="asal_tujuan" value="${esc(d.asal_tujuan)}" maxlength="150" placeholder="contoh: PT Mahakam Sejahtera" ${d.id ? "" : "required"}></div>
  <div id="boxTerima" style="${d.jenis == "keluar" ? "display:none" : ""}"><label>Tanggal Diterima</label><input type="date" name="tgl_terima" value="${d.tgl_terima || hariIni()}"></div>
  <div><label>Lampiran</label><input name="lampiran" value="${esc(d.lampiran)}" maxlength="100" placeholder="contoh: 2 berkas, atau tanda -">
  <small style="color:var(--mut)">${d.no_agenda ? "No. Agenda: <b>" + esc(d.no_agenda) + "</b> (otomatis)" : "No. Agenda dibuat otomatis saat disimpan."}</small></div>
  <div><label>Kerahasiaan Dokumen</label><select name="kerahasiaan"><option value="biasa" ${(d.kerahasiaan || "biasa") == "biasa" ? "selected" : ""}>Biasa</option>${me.role == "karyawan" && d.kerahasiaan != "rahasia" ? "" : `<option value="rahasia" ${d.kerahasiaan == "rahasia" ? "selected" : ""}>Rahasia</option>`}<option value="penting" ${d.kerahasiaan == "penting" ? "selected" : ""}>Penting</option></select>${me.role == "karyawan" ? '<small style="color:var(--mut)">Kerahasiaan Rahasia hanya dapat dipilih oleh admin.</small>' : ""}</div>
  <div class="f2"><label>Keterangan</label><textarea name="keterangan" rows="3">${esc(d.keterangan)}</textarea></div>
  <div><label>Status Upload</label><select name="status"><option value="draft" ${d.status == "draft" ? "selected" : ""}>Draft</option>
  <option value="diajukan" ${d.status == "diajukan" ? "selected" : ""}>Pengajuan</option></select></div>
  <div class="f2"><label>File PDF (maks 10 MB)${d.id ? " - kosongkan jika tidak diganti" : ""}</label><label class="dz" id="dz" ondragover="event.preventDefault();this.classList.add('on')" ondragleave="this.classList.remove('on')" ondrop="dropPdf(event)"><input type="file" name="file" accept="application/pdf" onchange="$('#dzn').textContent=this.files[0]?this.files[0].name:'';bacaPdf(true)"><span>📄 Tarik file PDF ke sini atau klik untuk memilih</span><b id="dzn"></b></label></div>
  <div class="f2 fa"><button>Simpan</button> <button type="button" class="gray" onclick="go('docs')">Batal</button></div></form></div>`;
}
function users() {
  return `<div class="card"><h3>Tambah User</h3><form class="row" onsubmit="addUser(event)"><input name="nama" placeholder="Nama lengkap" required>
  <input name="username" placeholder="Username" required><input type="password" name="password" placeholder="Password awal (min. 8, huruf+angka)" minlength="8" required>
  <select name="role"><option value="admin">Admin</option><option value="manajer">Manajer (Approval)</option><option value="karyawan">Karyawan</option></select><button>Tambah</button></form></div>
  <div class="card"><table><tr><th>Nama</th><th>Username</th><th>Role</th><th>Status</th><th>Aksi</th></tr>
  ${db.users
    .map((x) => {
      const sa = x.role == "superadmin";
      return `<tr><td>${esc(x.nama)}</td><td>${esc(x.username)}</td><td>${
        sa
          ? "superadmin"
          : `<select onchange="setRole(${x.id},this.value)" style="width:auto"><option value="admin" ${x.role == "admin" ? "selected" : ""}>admin</option><option value="manajer" ${x.role == "manajer" ? "selected" : ""}>manajer</option><option value="karyawan" ${x.role == "karyawan" ? "selected" : ""}>karyawan</option></select>`
      }</td>
  <td>${x.aktif ? "Aktif" : "Nonaktif"}</td><td><button onclick="go('useredit',${x.id})">Edit</button>
  ${sa ? "" : `<button class="gray" onclick="toggle(${x.id})">${x.aktif ? "Nonaktifkan" : "Aktifkan"}</button> <button class="red" onclick="hapusUser(${x.id})">Hapus</button>`}</td></tr>`;
    })
    .join("")}</table></div>`;
}
function useredit() {
  const x = db.users.find((u) => u.id == editId);
  if (!x) return '<div class="card">User tidak ditemukan.</div>';
  return `<div class="card" style="max-width:520px"><form onsubmit="saveUser(event)"><label>Nama</label><input name="nama" value="${esc(x.nama)}" required>
  <label>Username</label><input name="username" value="${esc(x.username)}" required>
  ${x.role == "superadmin" ? "" : `<label>Role</label><select name="role"><option value="admin" ${x.role == "admin" ? "selected" : ""}>Admin</option><option value="manajer" ${x.role == "manajer" ? "selected" : ""}>Manajer (Approval)</option><option value="karyawan" ${x.role == "karyawan" ? "selected" : ""}>Karyawan</option></select>`}
  <label>Password Baru (kosongkan jika tidak diubah; min. 8, huruf + angka; pengguna wajib menggantinya saat login)</label><input type="password" name="password"><br><br>
  <button>Simpan</button> <button type="button" class="gray" onclick="go('users')">Batal</button></form></div>`;
}
function akun() {
  const x = db.users.find((u) => u.id == me.id),
    w = !!me.wajib_ganti;
  return `<div class="card" style="max-width:520px">${w ? '<div class="warn"><b>Wajib ganti password.</b><br>Password Anda masih bawaan/lemah atau baru direset. Buat password baru (minimal 8 karakter, kombinasi huruf dan angka) untuk melanjutkan.</div>' : ""}<form onsubmit="saveAkun(event)"><label>Nama</label><input name="nama" value="${esc(x.nama)}" required>
  <label>Username</label><input name="username" value="${esc(x.username)}" required>
  <label>Password Lama ${me.wajib_ganti ? "(wajib)" : "(wajib jika mengganti password)"}</label><input type="password" name="lama" ${me.wajib_ganti ? "required" : ""}>
  <label>Password Baru (min. 8 karakter, huruf + angka)</label><input type="password" name="baru" minlength="8" ${me.wajib_ganti ? "required" : ""}><br><br><button>Simpan Perubahan</button></form></div>`;
}
function kat() {
  return `<div class="card" style="max-width:520px"><h2>Tambah Kategori Dokumen</h2><form class="row" onsubmit="addKat(event)">
  <input name="nama" placeholder="Nama kategori" required><button style="flex:0">Tambah</button></form></div>
  <div class="card" style="max-width:520px"><table><tr><th>Kategori</th><th>Jumlah Dokumen</th><th>Aksi</th></tr>
  ${db.kategori
    .map((k) => {
      const n = db.dokumen.filter((d) => d.kategori_id == k.id).length;
      return `<tr><td>${esc(k.nama)}</td><td>${n}</td><td><button class="red" onclick="hapusKat(${k.id})" ${n ? 'disabled title="Masih dipakai dokumen"' : ""}>Hapus</button></td></tr>`;
    })
    .join("")}</table></div>`;
}
/* ===== Backend: semua data lewat api.php (PHP + database) ===== */
async function api(a, body, isForm) {
  const o = {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    headers: { "X-CSRF-Token": CSRF },
  };
  if (body) {
    if (isForm) o.body = body;
    else {
      o.headers["Content-Type"] = "application/json";
      o.body = JSON.stringify(body);
    }
  }
  const lt = BOOT
    ? 0
    : setTimeout(
        showLoading,
        350,
      ); /* loader muncul bila server lebih dari 0,35 detik */
  try {
    const r = await fetch("api.php?a=" + a, o);
    return await r.json();
  } catch (e) {
    return { ok: false, error: "Tidak dapat terhubung ke server PHP." };
  } finally {
    if (lt) {
      clearTimeout(lt);
      hideLoading();
    }
  }
}
async function load() {
  const j = await api("data");
  if (j.ok) {
    me = j.me;
    db = j.db;
    window.OPSI_DISP = j.opsi_disp || null;
    window.INSTANSI = j.instansi || { nama: "E-Surat", alamat: "" };
    window.BELUM_INDEKS = j.belum_indeks || 0;
    CSRF = j.csrf || "";
  } else {
    me = null;
  }
}
async function start() {
  await load();
  if (me && view == "log") {
    const j = await api("log");
    LG = j.ok ? j.log : [];
  }
  if (me && view == "sampah") await muatSampah();
  if (me && ["docs", "dmasuk", "dkeluar"].includes(view) && filt.q.trim().length >= 3) {
    const j = await api("cari&q=" + encodeURIComponent(filt.q.trim()));
    if (j.ok) filt.ids = j.ids;
  }
  render();
  BOOT = false;
  setTimeout(hideLoading, Math.max(0, LOAD_MIN - (performance.now() - T0)));
  if (
    me &&
    ["docs", "dmasuk", "dkeluar"].includes(view) &&
    (me.role == "admin" || me.role == "karyawan") &&
    db.dokumen.some((d) => d.dibaca === false && d.dibuat == me.id)
  )
    await api("tandabaca", {});
}
async function act(a, body, m, nav) {
  const j = await api(a, body);
  if (!j.ok) {
    toastErr(j.error || "Gagal.");
    return false;
  }
  msg = m;
  if (nav) go(nav);
  else {
    await load();
    render();
  }
  return true;
}
async function login(e) {
  e.preventDefault();
  const f = e.target.elements;
  const j = await api("login", {
    username: f.u.value.trim(),
    password: f.p.value,
  });
  if (!j.ok) return toastErr(j.error || "Login gagal.");
  go("dash");
}
async function logout() {
  await api("logout", {});
  location.href = ROUTE.login;
}
function lihat(id) {
  pratinjau(id);
}
async function del(id) {
  if (
    me.role == "superadmin" &&
    (await konfirm("Pindahkan dokumen ini ke Tempat Sampah? Dokumen masih dapat dipulihkan.", "Ya, pindahkan"))
  )
    act("del", { id }, "Dokumen dipindahkan ke Tempat Sampah.");
}
async function decide(id, s, cid) {
  const el = $("#" + (cid || "c" + id));
  if (
    await act(
      "decide",
      { id, status: s, catatan: el ? el.value : "" },
      "Status dokumen diperbarui.",
    )
  )
    document.querySelectorAll(".pv").forEach((p) => p.parentNode.remove());
}
async function batal(id) {
  if (
    (await konfirm(
      "Batalkan persetujuan dokumen ini? Status kembali menjadi Diajukan.",
      "Ya, batalkan",
    )) &&
    (await act("batal", { id }, "Persetujuan dibatalkan."))
  )
    document.querySelectorAll(".pv").forEach((p) => p.parentNode.remove());
}
function dupKeluar(g) {
  const nm = g.nomor.value.trim().toLowerCase(),
    tg = g.tgl_surat.value;
  return (
    g.jenis.value == "keluar" &&
    nm &&
    tg &&
    db.dokumen.some(
      (x) =>
        x.jenis == "keluar" &&
        x.id != editId &&
        (x.nomor || "").trim().toLowerCase() == nm &&
        (x.tgl_surat || "").slice(0, 7) == tg.slice(0, 7),
    )
  );
}
function cekNomor() {
  const f = document.querySelector('form[onsubmit^="simpan"]'),
    h = $("#hintNomor");
  if (!f || !h) return;
  const g = f.elements,
    tg = g.tgl_surat.value,
    dup = dupKeluar(g);
  h.textContent = dup
    ? "Nomor ini sudah dipakai pada bulan " +
      tg.slice(5, 7) +
      "/" +
      tg.slice(0, 4) +
      ". Gunakan nomor lain atau ubah tanggal ke bulan/tahun berikutnya."
    : hintNo(g.jenis.value);
  const lm = editId && db.dokumen.find((x) => x.id == editId),
    er =
      lm && (lm.nomor || "").trim() == g.nomor.value.trim() && lm.jenis == g.jenis.value
        ? ""
        : errNomor(g.nomor.value, tg, g.jenis.value);
  if (!dup && er && g.nomor.value.trim()) h.textContent = er;
  h.style.color = dup || (er && g.nomor.value.trim()) ? "#E04456" : "";
}
/* Nomor surat wajib lengkap: NOMOR URUT/KODE/BULAN/TAHUN (mis. 001/SK/XI/2026) */
const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
function bulanNo(s) {
  s = (s || "").trim().toUpperCase();
  if (ROM[s]) return ROM[s];
  return /^\d{1,2}$/.test(s) && +s >= 1 && +s <= 12 ? +s : 0;
}
function errNomor(nomor, tg, jenis) {
  nomor = (nomor || "").trim();
  if (!nomor) return "Nomor dokumen wajib diisi.";
  const fmt = " Format lengkap: NOMOR URUT/KODE/BULAN/TAHUN, contoh 001/PO-IM/X/2026.",
    s = nomor.split("/").map((x) => x.trim());
  if (s.length < 4 || s.includes(""))
    return 'Nomor dokumen belum lengkap: minimal 4 bagian dipisah "/".' + fmt;
  if (!/^\d+[A-Za-z]?$/.test(s[0]))
    return "Bagian pertama nomor harus berupa nomor urut (angka)." + fmt;
  const th = s[s.length - 1],
    bl = bulanNo(s[s.length - 2]);
  if (!/^(19|20)\d{2}$/.test(th))
    return "Bagian terakhir nomor harus berupa tahun 4 digit." + fmt;
  if (!bl)
    return "Bagian sebelum tahun harus berupa bulan (romawi I-XII atau angka 1-12)." + fmt;
  if (jenis == "keluar" && tg && (bl != +tg.slice(5, 7) || +th != +tg.slice(0, 4)))
    return "Bulan dan tahun pada nomor surat keluar harus sesuai Tanggal Surat (" + tg.slice(5, 7) + "/" + tg.slice(0, 4) + ").";
  return "";
}
async function simpan(e) {
  e.preventDefault();
  const f = e.target,
    file = f.elements.file.files[0];
  if (
    file &&
    (!file.name.toLowerCase().endsWith(".pdf") || file.size > 10 * 1048576)
  )
    return toastErr("Hanya file PDF, maksimal 10 MB.");
  {
    const g = f.elements,
      lama = editId && db.dokumen.find((x) => x.id == editId),
      sama =
        lama &&
        (lama.nomor || "").trim() == g.nomor.value.trim() &&
        lama.jenis == g.jenis.value,
      er = sama ? "" : errNomor(g.nomor.value, g.tgl_surat.value, g.jenis.value);
    if (er) {
      g.nomor.focus();
      return toastErr(er);
    }
  }
  if (dupKeluar(f.elements)) {
    const g = f.elements;
    return toastErr(
      'Nomor surat keluar "' +
        g.nomor.value.trim() +
        '" sudah digunakan pada bulan ' +
        g.tgl_surat.value.slice(5, 7) +
        "/" +
        g.tgl_surat.value.slice(0, 4) +
        ". Gunakan nomor lain atau ubah tanggal surat ke bulan/tahun berikutnya.",
    );
  }
  const fd = new FormData(f);
  if (editId) fd.append("id", editId);
  const j = await api("simpan", fd, true);
  if (!j.ok) return toastErr(j.error || "Gagal menyimpan.");
  msg = editId ? "Dokumen diperbarui." : "Dokumen diunggah.";
  go(f.elements.jenis.value == "keluar" ? "dkeluar" : "dmasuk");
}
function addUser(e) {
  e.preventDefault();
  const g = e.target.elements;
  act(
    "adduser",
    {
      nama: g.nama.value,
      username: g.username.value,
      password: g.password.value,
      role: g.role.value,
    },
    "User ditambahkan.",
  );
}
function setRole(id, r) {
  act("setrole", { id, role: r }, "Role diubah.");
}
function toggle(id) {
  act("toggle", { id }, "Status akun diubah.");
}
async function hapusUser(id) {
  const x = db.users.find((u) => u.id == id);
  if (
    x &&
    (await konfirm(
      'Hapus akun "' +
        x.nama +
        '"? Dokumen yang pernah diunggah tetap tersimpan.',
    ))
  )
    act("deluser", { id }, "Akun dihapus.");
}
function saveUser(e) {
  e.preventDefault();
  const g = e.target.elements;
  act(
    "saveuser",
    {
      id: editId,
      nama: g.nama.value,
      username: g.username.value,
      role: g.role ? g.role.value : "",
      password: g.password.value,
    },
    "Akun diperbarui.",
    "users",
  );
}
function saveAkun(e) {
  e.preventDefault();
  const g = e.target.elements;
  act(
    "saveakun",
    {
      nama: g.nama.value,
      username: g.username.value,
      lama: g.lama.value,
      baru: g.baru.value,
    },
    "Akun diperbarui.",
    me.wajib_ganti ? "dash" : "akun",
  );
}
function addKat(e) {
  e.preventDefault();
  act(
    "addkat",
    { nama: e.target.elements.nama.value },
    "Kategori ditambahkan.",
  );
}

/* ===== Tanggal, kerahasiaan, hapus kategori, rekap surat ===== */
const fmtTgl = (v) => {
  if (!v) return "-";
  const d =
    typeof v == "number"
      ? new Date(v)
      : new Date(String(v).slice(0, 10) + "T00:00:00");
  return isNaN(d)
    ? "-"
    : d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};
const kr = (v) => ({ rahasia: "Rahasia", penting: "Penting" })[v] || "Biasa";
const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 6e4)
    .toISOString()
    .slice(0, 10);
async function hapusKat(id) {
  const k = db.kategori.find((x) => x.id == id);
  if (k && (await konfirm('Hapus kategori "' + k.nama + '"?')))
    act("delkat", { id }, "Kategori dihapus.");
}
let RK = { jn: "", kat: "", st: "", dari: "", sampai: "" };
function rekapList() {
  return db.dokumen
    .filter(
      (d) =>
        (!RK.jn || d.jenis == RK.jn) &&
        (!RK.kat || d.kategori_id == RK.kat) &&
        (!RK.st || d.status == RK.st) &&
        (!RK.dari || (d.tgl_surat || "") >= RK.dari) &&
        (!RK.sampai || (d.tgl_surat || "") <= RK.sampai),
    )
    .sort(
      (a, b) =>
        (a.tgl_surat || "").localeCompare(b.tgl_surat || "") || a.id - b.id,
    );
}
function rekap() {
  const L = rekapList(),
    V = pg("rekap", L),
    m = L.filter((d) => d.jenis != "keluar").length,
    k = L.length - m,
    S = ["draft", "diajukan", "disetujui", "ditolak"];
  return `<div class="stats"><div class="stat s1"><div><b>${m}</b><small>Surat masuk (diterima)</small></div><span class="st-i">${ico("inb", 26)}</span></div>
  <div class="stat s2"><div><b>${k}</b><small>Surat keluar (dibuat)</small></div><span class="st-i">${ico("outb", 26)}</span></div>
  <div class="stat s3"><div><b>${L.length}</b><small>Total dalam rekap</small></div><span class="st-i">${ico("files", 26)}</span></div></div>
  <div class="card"><h3>Filter Rekap</h3>
  <form class="row" onsubmit="event.preventDefault();RK={jn:this.jn.value,kat:this.kat.value,st:this.st.value,dari:this.dari.value,sampai:this.sampai.value};RP.page=1;render()">
  <div><label>Jenis surat</label><select name="jn"><option value="">Semua (masuk dan keluar)</option><option value="masuk" ${RK.jn == "masuk" ? "selected" : ""}>Surat masuk (diterima)</option><option value="keluar" ${RK.jn == "keluar" ? "selected" : ""}>Surat keluar (dibuat)</option></select></div>
  <div><label>Kategori</label><select name="kat"><option value="">Semua kategori</option>${db.kategori.map((c) => `<option value="${c.id}" ${RK.kat == c.id ? "selected" : ""}>${esc(c.nama)}</option>`).join("")}</select></div>
  <div><label>Status</label><select name="st"><option value="">Semua status</option>${S.map((s) => `<option ${RK.st == s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
  <div><label>Tanggal surat dari</label><input type="date" name="dari" value="${RK.dari}"></div>
  <div><label>Sampai</label><input type="date" name="sampai" value="${RK.sampai}"></div>
  <div style="align-self:end"><button>Terapkan</button></div></form>
  <p style="margin:14px 0 0"><button onclick="unduhRekap()">⬇ Download Excel (.xlsx)</button> <button class="gray" onclick="cetakRekap()">🖨 Cetak buku agenda</button> <small>File berisi ${L.length} surat sesuai filter di atas.</small></p></div>
  <div class="card"><table><tr><th>No</th><th>Nomor</th><th>Judul</th><th>Jenis</th><th>Kategori</th><th>Asal / Tujuan</th><th>Tgl Surat</th><th>Kerahasiaan</th><th>Status</th></tr>
  ${V.map((d, i) => `<tr><td>${(RP.page - 1) * RP.per + i + 1}</td><td>${esc(d.nomor)}</td><td>${esc(d.judul)}</td><td><span class="tag ${d.jenis == "keluar" ? "keluar" : "masuk"}">${d.jenis == "keluar" ? "Keluar" : "Masuk"}</span></td><td>${esc(kn(d.kategori_id))}</td><td>${esc(d.asal_tujuan || "-")}</td><td class="nw">${fmtTgl(d.tgl_surat)}</td><td><span class="tag k-${d.kerahasiaan || "biasa"}">${kr(d.kerahasiaan)}</span></td><td><span class="tag ${d.status}">${d.status}</span></td></tr>`).join("") || '<tr><td colspan="9" class="empty">${emp("Tidak ada surat yang cocok", "Coba ubah filter rekap di atas.")}</td></tr>'}</table>${pager("rekap", L.length)}</div>`;
}
async function unduhRekap() {
  const q = new URLSearchParams({
    a: "rekap",
    jenis: RK.jn,
    kategori: RK.kat,
    status: RK.st,
    dari: RK.dari,
    sampai: RK.sampai,
  });
  try {
    const r = await fetch("api.php?" + q, { credentials: "same-origin" });
    if (!r.ok) {
      let e = {};
      try {
        e = await r.json();
      } catch (x) {}
      return toastErr(e.error || "Gagal membuat file Excel.");
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = "rekap-surat-" + hariIni() + ".xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  } catch (e) {
    toastErr("Tidak dapat terhubung ke server.");
  }
}

/* ===== Notifikasi, toast, dialog, pratinjau ===== */
const toastErr = (m) => toast(m, "err");
function toast(m, t) {
  let c = $("#toasts");
  if (!c) {
    c = document.createElement("div");
    c.id = "toasts";
    document.body.appendChild(c);
  }
  const e = document.createElement("div");
  e.className = "toast" + (t == "err" ? " err" : "");
  e.textContent = m;
  c.appendChild(e);
  setTimeout(() => e.classList.add("hide"), t == "err" ? 5000 : 2800);
  setTimeout(() => e.remove(), 5400);
}
function konfirm(m, ok = "Ya, lanjutkan") {
  return new Promise((res) => {
    const o = document.createElement("div");
    o.className = "ov";
    o.innerHTML = `<div class="dlg"><p>${esc(m)}</p><div class="row"><button class="gray" id="kb">Batal</button><button class="red" id="ky">${esc(ok)}</button></div></div>`;
    document.body.appendChild(o);
    const done = (v) => {
      o.remove();
      res(v);
    };
    o.querySelector("#kb").onclick = () => done(false);
    o.querySelector("#ky").onclick = () => done(true);
    o.onclick = (e) => {
      if (e.target == o) done(false);
    };
  });
}
/* Disposisi: hanya manajer; berlaku untuk surat masuk maupun keluar; dokumen draft belum boleh didisposisikan */
function bisaDisp(d) {
  return !!d && me.role == "manajer" && d.status != "draft";
}
function pratinjau(id) {
  const d = db.dokumen.find((x) => x.id == id),
    o = document.createElement("div");
  o.className = "ov";
  const ap =
    me.role == "manajer" && d && d.status == "diajukan"
      ? `<div class="pvf"><input id="pc" placeholder="Catatan keputusan (opsional)"><button class="green" onclick="decide(${id},'disetujui','pc')">Setujui</button><button class="red" onclick="decide(${id},'ditolak','pc')">Tolak</button></div>`
      : "";
  const bt =
    me.role == "manajer" && d && d.status == "disetujui"
      ? `<div class="pvf"><small style="flex:1;align-self:center">Dokumen ini sudah disetujui.</small><button class="red" onclick="batal(${id})">Batal setuju</button></div>`
      : "";
  const ds = bisaDisp(d)
    ? `<div class="pvf"><small style="flex:1;align-self:center">Teruskan surat ini ke admin/karyawan (disposisi).</small><button onclick="this.closest('.ov').remove();go('disp',${id})">Disposisi</button></div>`
    : "";
  o.innerHTML = `<div class="pv"><div class="pvh"><b>${esc(d ? d.nomor + " - " + d.judul : "Dokumen")}</b><span><button class="gray" onclick="window.open('api.php?a=view&id=${id}','_blank')">Buka di tab baru</button> <button id="pvx">Tutup</button></span></div><iframe src="api.php?a=view&id=${id}"></iframe>${ap}${bt}${ds}</div>`;
  document.body.appendChild(o);
  if (d && d.rev)
    api("revisi&id=" + id).then((j) => {
      if (!j.ok || !j.revisi.length) return;
      const sl = document.createElement("select");
      sl.style.width = "auto";
      sl.innerHTML = '<option value="">Versi terbaru</option>' + j.revisi.map((r) => `<option value="${r.id}">Versi lama ke-${r.no} (diganti ${fmtWkt(r.tgl)}${r.oleh ? " oleh " + esc(r.oleh) : ""})</option>`).join("");
      sl.onchange = () => {
        o.querySelector("iframe").src = "api.php?a=view&id=" + id + (sl.value ? "&rev=" + sl.value : "");
      };
      o.querySelector(".pvh span").prepend(sl);
    });
  o.querySelector("#pvx").onclick = () => o.remove();
  o.onclick = (e) => {
    if (e.target == o) o.remove();
  };
}

/* ===== Lonceng notifikasi ===== */
let NI = [];
function notifItems() {
  const r = me.role,
    o = [];
  if (r == "manajer")
    db.dokumen
      .filter((d) => d.status == "diajukan")
      .sort((a, b) => b.id - a.id)
      .forEach((d) =>
        o.push({
          i: "⏳",
          t: "Menunggu persetujuan: " + d.nomor,
          s: d.judul + " · diajukan oleh " + un(d.dibuat),
          go: "docs",
          st: "diajukan",
        }),
      );
  if (r == "admin" || r == "karyawan")
    db.dokumen
      .filter((d) => d.dibaca === false && d.dibuat == me.id)
      .sort((a, b) => b.id - a.id)
      .forEach((d) =>
        o.push({
          i:
            d.status == "disetujui" ? "✅" : d.status == "ditolak" ? "❌" : "↩",
          t:
            (d.status == "disetujui"
              ? "Dokumen disetujui: "
              : d.status == "ditolak"
                ? "Dokumen ditolak: "
                : "Persetujuan dibatalkan: ") + d.nomor,
          s: d.judul + (d.catatan ? " · " + d.catatan : ""),
          go: "docs",
          q: d.nomor,
        }),
      );
  if (r != "superadmin")
    db.disposisi
      .filter((p) => p.ke_id == me.id && p.status == "baru")
      .forEach((p) =>
        o.push({
          i: p.sifat == "biasa" ? "📨" : "🚨",
          t: "Disposisi baru: " + p.nomor,
          s:
            "Dari " + (p.dari || "-") +
            (p.sifat != "biasa" ? " · " + (SIFAT_LBL[p.sifat] || "") : "") +
            (p.batas ? " · batas " + fmtTgl(p.batas) : "") +
            (p.catatan ? " · " + p.catatan : ""),
          go: "disp",
        }),
      );
  if (r == "manajer") {
    const seen = dispSeen();
    db.disposisi
      .filter((p) => p.status == "selesai" && p.dari_id == me.id && (p.selesai_pada || 0) > seen)
      .forEach((p) =>
        o.push({
          i: "✅",
          t: "Disposisi selesai: " + p.nomor,
          s: (p.ke || "-") + (p.tanggapan ? " · " + p.tanggapan : ""),
          go: "disp",
        }),
      );
  }
  const hr = tglIni();
  db.disposisi
    .filter((p) => ["baru", "dibaca", "diproses"].includes(p.status) && p.batas && p.batas < hr && (r == "manajer" ? p.dari_id == me.id : r != "superadmin" && p.ke_id == me.id))
    .forEach((p) =>
      o.push({
        i: "⏰",
        t: "Disposisi terlambat: " + p.nomor,
        s: (r == "manajer" ? "Penerima: " + (p.ke || "-") : "Dari " + (p.dari || "-")) + " · batas " + fmtTgl(p.batas),
        go: "disp",
      }),
    );
  return o;
}
function bell() {
  NI = notifItems();
  const n = NI.length;
  return `<div class="bell"><button type="button" class="bell-btn" onclick="toggleBell(event)" aria-label="Notifikasi${n ? " (" + n + " baru)" : ""}" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>${n ? `<b class="bdg">${n > 99 ? "99+" : n}</b>` : ""}</button>
  <div class="bell-pop" id="bellpop" hidden><div class="bell-h">Notifikasi${n ? ` <span>${n} baru</span>` : ""}</div>${
    NI.slice(0, 8)
      .map(
        (x, i) =>
          `<button type="button" class="ni" onclick="bellGo(${i})"><span class="ni-i">${x.i}</span><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></button>`,
      )
      .join("") || '<p class="bell-e">Tidak ada notifikasi baru.</p>'
  }${n > 8 ? `<p class="bell-e">+${n - 8} notifikasi lainnya</p>` : ""}</div></div>`;
}
function tutupBell() {
  const p = $("#bellpop");
  if (p && !p.hidden) {
    p.hidden = true;
    const b = $(".bell-btn");
    if (b) b.setAttribute("aria-expanded", "false");
    return b;
  }
}
function toggleBell(e) {
  e.stopPropagation();
  const p = $("#bellpop"),
    show = p.hidden;
  p.hidden = !show;
  e.currentTarget.setAttribute("aria-expanded", show);
}
document.addEventListener("click", (e) => {
  if (!e.target.closest(".bell")) tutupBell();
});
document.addEventListener("keydown", (e) => {
  if (e.key == "Escape") {
    const b = tutupBell();
    if (b) b.focus();
  }
});
function bellGo(i) {
  const x = NI[i];
  if (!x) return;
  if (x.q) sessionStorage.setItem("q", x.q);
  if (x.st) sessionStorage.setItem("st", x.st);
  go(x.go);
}

/* ===== Dashboard: filter periode + grafik surat masuk vs keluar per bulan ===== */
let DF = { thn: "", bln: "" },
  PG = { page: 1, per: 10, sort: "id", dir: "desc" },
  RP = { page: 1, per: 10 },
  LP = { page: 1, per: 25 },
  LG = [],
  CH = { m: "7" };
const PGS = { docs: PG, rekap: RP, log: LP };
const BLN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
function dashFiltered() {
  return db.dokumen.filter(
    (d) =>
      (!DF.thn || (d.tgl_surat || "").slice(0, 4) == DF.thn) &&
      (!DF.bln || (d.tgl_surat || "").slice(5, 7) == DF.bln),
  );
}
function dashFilter() {
  const ys = [
    ...new Set([
      new Date().getFullYear(),
      ...db.dokumen
        .map((d) => +(d.tgl_surat || "").slice(0, 4))
        .filter(Boolean),
    ]),
  ].sort((a, b) => b - a);
  return `<form class="fbar" onsubmit="event.preventDefault();DF={thn:this.thn.value,bln:this.bln.value};render()"><span class="fb-l">${ico("cal", 17)}Periode</span>
  <select name="thn" onchange="this.form.requestSubmit()"><option value="">Semua tahun</option>${ys.map((y) => `<option ${DF.thn == y ? "selected" : ""}>${y}</option>`).join("")}</select>
  <select name="bln" onchange="this.form.requestSubmit()"><option value="">Semua bulan</option>${BLN.map((b, i) => {
    const v = String(i + 1).padStart(2, "0");
    return `<option value="${v}" ${DF.bln == v ? "selected" : ""}>${b}</option>`;
  }).join("")}</select>
  ${DF.thn || DF.bln ? `<button type="button" class="gray sm" onclick="DF={thn:'',bln:''};render()">Reset</button>` : ""}</form>`;
}
const HR = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
  isoD = (d) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 6e4)
      .toISOString()
      .slice(0, 10);
function gbar(lab, A, B, ttl) {
  const n = lab.length,
    W = Math.max(380, Math.round(innerWidth <= 960 ? innerWidth - 28 - 44 : (innerWidth - 272 - 68 - 18) * 0.6 - 44)),
    H = 250,
    L = 34,
    T = 22,
    Bm = 48,
    pw = W - L - 10,
    ph = H - T - Bm,
    mx = Math.max(4, Math.ceil(Math.max(...A, ...B) / 4) * 4),
    st = pw / n,
    bw = Math.min(28, st / 2 - 4),
    y = (v) => T + ph - (v / mx) * ph;
  let o = `<svg viewBox="0 0 ${W} ${H}" class="gb" role="img" aria-label="${esc(ttl)}">`;
  for (let i = 0; i <= 4; i++) {
    const v = (mx / 4) * i;
    o += `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#e3eaf9"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="#5B6B85">${v}</text>`;
  }
  lab.forEach((t, i) => {
    const x0 = L + st * i + st / 2;
    [
      [A[i], -bw - 1, "#2f6bff", "#1a3fd1", "Surat masuk"],
      [B[i], 1, "#22d3ee", "#0e7490", "Surat keluar"],
    ].forEach(([v, dx, c, tc, nm]) => {
      o +=
        `<rect x="${x0 + dx}" y="${y(v)}" width="${bw}" height="${(v / mx) * ph}" rx="3" fill="${c}"><title>${nm}: ${v}</title></rect>` +
        (v
          ? `<text x="${x0 + dx + bw / 2}" y="${y(v) - 5}" text-anchor="middle" font-size="12" font-weight="700" fill="${tc}">${v}</text>`
          : "");
    });
    String(t)
      .split("|")
      .forEach((l, k) => {
        o += `<text x="${x0}" y="${T + ph + 18 + k * 15}" text-anchor="middle" font-size="12" fill="#10213F">${esc(l)}</text>`;
      });
  });
  return o + "</svg>";
}
function chartSurat() {
  const y = DF.thn || String(new Date().getFullYear()),
    D = db.dokumen;
  let lab, A, B, sub;
  if (CH.m == "7") {
    const hari = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - 6 + i);
      return d;
    });
    lab = hari.map(
      (d) =>
        HR[d.getDay()] + "|" + isoD(d).slice(8) + "/" + isoD(d).slice(5, 7),
    );
    A = hari.map(
      (d) =>
        D.filter((x) => x.jenis != "keluar" && x.tgl_surat == isoD(d)).length,
    );
    B = hari.map(
      (d) =>
        D.filter((x) => x.jenis == "keluar" && x.tgl_surat == isoD(d)).length,
    );
    sub = "7 hari terakhir (termasuk hari ini), berdasarkan tanggal surat.";
  } else {
    const Y = D.filter((d) => (d.tgl_surat || "").slice(0, 4) == y),
      mm = (i) => String(i + 1).padStart(2, "0");
    lab = BLN;
    A = BLN.map(
      (_, i) =>
        Y.filter((d) => d.jenis != "keluar" && d.tgl_surat.slice(5, 7) == mm(i))
          .length,
    );
    B = BLN.map(
      (_, i) =>
        Y.filter((d) => d.jenis == "keluar" && d.tgl_surat.slice(5, 7) == mm(i))
          .length,
    );
    sub =
      "Tahun " +
      y +
      ", berdasarkan tanggal surat. Ganti tahun lewat filter di atas.";
  }
  const sum = (a) => a.reduce((p, q) => p + q, 0);
  return `<div class="card"><div class="ch-h"><h3>Surat Masuk dan Surat Keluar</h3><div class="tabs"><button class="${CH.m == "7" ? "on" : ""}" onclick="CH.m='7';render()">7 Hari Terakhir</button><button class="${CH.m == "y" ? "on" : ""}" onclick="CH.m='y';render()">Per Bulan (${y})</button></div></div>
  ${gbar(lab, A, B, "Grafik batang surat masuk dan surat keluar")}<div class="leg"><span><i style="background:#2f6bff"></i>Surat masuk (${sum(A)})</span><span><i style="background:#22d3ee"></i>Surat keluar (${sum(B)})</span></div><small>${sub}</small></div>`;
}
function hbar(cm) {
  const mx = Math.max(1, ...cm.map((x) => x.v)),
    pal = ["#0048A0", "#17B4F5", "#1A9B6C", "#F2A516", "#5B6EE1"];
  return `<div class="hb">${
    [...cm]
      .sort((a, b) => b.v - a.v || a.n.localeCompare(b.n))
      .map(
        (x, i) =>
          `<div class="hb-r"><span class="hb-l">${esc(x.n)}</span><span class="hb-t"><i style="width:${(x.v / mx) * 100}%;background:linear-gradient(90deg,#2f6bff,#22d3ee)"></i></span><b>${x.v}</b></div>`,
      )
      .join("") || "<small>Belum ada kategori.</small>"
  }</div>`;
}

/* ===== Tabel dokumen: urut kolom & halaman ===== */
function urut(k) {
  if (PG.sort == k) PG.dir = PG.dir == "asc" ? "desc" : "asc";
  else {
    PG.sort = k;
    PG.dir = "asc";
  }
  PG.page = 1;
  render();
}
function pg(k, L) {
  const P = PGS[k],
    n = Math.max(1, Math.ceil(L.length / P.per));
  if (P.page > n) P.page = n;
  if (P.page < 1) P.page = 1;
  return L.slice((P.page - 1) * P.per, P.page * P.per);
}
function pager(k, total) {
  const P = PGS[k],
    n = Math.max(1, Math.ceil(total / P.per));
  return `<div class="pager"><span>${total} data</span><span><button class="gray" ${P.page <= 1 ? "disabled" : ""} onclick="hal('${k}',-1)">‹ Sebelumnya</button> Halaman ${P.page} / ${n} <button class="gray" ${P.page >= n ? "disabled" : ""} onclick="hal('${k}',1)">Berikutnya ›</button></span>
  <select onchange="perHal('${k}',+this.value)" aria-label="Jumlah data per halaman">${[10, 25, 50].map((v) => `<option value="${v}" ${P.per == v ? "selected" : ""}>${v} per halaman</option>`).join("")}</select></div>`;
}
function hal(k, d) {
  PGS[k].page += d;
  render();
}
function perHal(k, v) {
  PGS[k].per = v;
  PGS[k].page = 1;
  render();
}

/* ===== Upload: nomor otomatis & drag-drop PDF ===== */
const hintNo = (j) =>
  j == "keluar"
    ? "Surat keluar: nomor yang sudah dipakai tidak bisa dipakai lagi pada bulan dan tahun yang sama; boleh dipakai kembali setelah berganti bulan atau tahun. Format nomor: 001/PO-IM/X/2026 (urut / kode kategori - kode perusahaan dari kop surat / bulan / tahun)."
    : "Surat masuk: isi nomor dari pengirim, atau buat otomatis: 001/PO-IM/X/2026 (urut / kode kategori - kode perusahaan dari kop surat / bulan / tahun).";
let lastOto = "";
async function bacaPdf(diam) {
  const g = document.querySelector('form[onsubmit^="simpan"]').elements,
    file = g.file.files[0];
  if (!file) return diam ? 0 : toastErr("Pilih file PDF terlebih dahulu.");
  const fd = new FormData();
  fd.append("file", file);
  const j = await api("bacasurat", fd, true);
  if (!j.ok) return diam ? 0 : toastErr(j.error || "Gagal membaca PDF.");
  if (!j.nama)
    return toast("Kop surat tidak terbaca (mungkin PDF hasil scan). Ketik nama perusahaan secara manual.");
  g.perusahaan.value = j.nama;
  toast("Kop surat terbaca: " + j.nama + " (kode " + j.kode + ")");
  jenisBerubah();
}
async function nomorOto(diam) {
  const f = document.querySelector('form[onsubmit^="simpan"]').elements;
  if (!f.kategori.value || !f.perusahaan.value.trim()) {
    if (!diam)
      toastErr(
        !f.kategori.value
          ? "Pilih kategori surat terlebih dahulu."
          : "Isi nama perusahaan (kop surat) atau pilih PDF agar kop surat terbaca.",
      );
    return;
  }
  try {
    const r = await fetch(
        "api.php?a=nomorbaru&jenis=" +
          f.jenis.value +
          "&tgl=" +
          f.tgl_surat.value +
          "&kategori=" +
          f.kategori.value +
          "&perusahaan=" +
          encodeURIComponent(f.perusahaan.value.trim()),
        { credentials: "same-origin" },
      ),
      j = await r.json();
    if (!j.ok) {
      if (!diam) toastErr(j.error || "Gagal membuat nomor.");
      return;
    }
    f.nomor.value = lastOto = j.nomor;
    cekNomor();
  } catch (e) {
    if (!diam) toastErr("Tidak dapat terhubung ke server.");
  }
}
function jenisBerubah() {
  const f = document.querySelector('form[onsubmit^="simpan"]').elements,
    v = f.nomor.value.trim(),
    jk = f.jenis.value == "keluar",
    lb = document.getElementById("lblAsal"),
    bx = document.getElementById("boxTerima");
  if (lb) lb.textContent = jk ? "Tujuan Surat" : "Asal Surat (Pengirim)";
  if (bx) bx.style.display = jk ? "none" : "";
  if (!editId && (!v || v == lastOto)) nomorOto(true);
  else cekNomor();
}
function dropPdf(e) {
  e.preventDefault();
  e.currentTarget.classList.remove("on");
  const f = e.dataTransfer.files[0],
    i = document.querySelector("#dz input");
  if (!f) return;
  if (!f.name.toLowerCase().endsWith(".pdf"))
    return toastErr("Hanya file PDF yang diizinkan.");
  const dt = new DataTransfer();
  dt.items.add(f);
  i.files = dt.files;
  $("#dzn").textContent = f.name;
  bacaPdf(true);
}

/* ===== Disposisi =====
   Manajer mengarahkan surat (masuk/keluar, selain draft) ke satu atau beberapa akun admin/karyawan dengan
   instruksi, sifat, batas waktu, dan catatan. Tiap penerima punya status sendiri:
   baru -> dibaca -> diproses -> selesai (wajib laporan tindak lanjut). Manajer dapat membatalkan yang belum selesai. */
const SIFAT_LBL = { biasa: "Biasa", segera: "Segera", sangat_segera: "Sangat Segera" };
const STS_LBL = { baru: "Baru", dibaca: "Dibaca", diproses: "Diproses", selesai: "Selesai", batal: "Dibatalkan" };
let DS = { tab: null, q: "" };
PGS.disp = { page: 1, per: 10 };
const tglIni = () => {
  const d = new Date(),
    z = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
};
const fmtWkt = (ms) => (ms ? new Date(ms).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
/* Penanda "sudah dilihat" untuk notifikasi disposisi selesai milik manajer (disimpan di browser) */
function dispSeen() {
  const k = "gw_dsp_seen_" + (me ? me.id : 0);
  try {
    let v = +localStorage.getItem(k);
    if (!v) {
      v = Date.now();
      localStorage.setItem(k, v);
    }
    return v;
  } catch (e) {
    return Date.now();
  }
}
function dispTandaiLihat() {
  try {
    localStorage.setItem("gw_dsp_seen_" + me.id, Date.now());
  } catch (e) {}
}
/* Kelompokkan baris disposisi (satu baris per penerima) menjadi satu kartu per kali disposisi */
function dispGrup() {
  const m = new Map(),
    hari = tglIni();
  [...db.disposisi]
    .sort((a, b) => b.tgl - a.tgl || b.id - a.id)
    .forEach((p) => {
      if (!m.has(p.grup)) m.set(p.grup, []);
      m.get(p.grup).push(p);
    });
  return [...m.values()].map((rows) => {
    rows.sort((a, b) => String(a.ke || "").localeCompare(String(b.ke || "")));
    const h = rows[0],
      sel = rows.filter((p) => p.status == "selesai").length,
      buka = rows.filter((p) => ["baru", "dibaca", "diproses"].includes(p.status)).length,
      umum = buka == 0 && sel < rows.length ? "batal" : buka == 0 ? "selesai" : "berjalan",
      mine = rows.find((p) => p.ke_id == me.id) || null;
    return {
      grup: h.grup,
      h,
      rows,
      sel,
      umum,
      mine,
      perlu: !!mine && ["baru", "dibaca", "diproses"].includes(mine.status),
      telat: umum == "berjalan" && !!h.batas && h.batas < hari,
      bisaBatal: me.role == "manajer" && h.dari_id == me.id && umum == "berjalan",
    };
  });
}
function dispKartu(g) {
  const h = g.h,
    mine = g.mine,
    r = me.role,
    umumTag =
      g.umum == "batal"
        ? '<span class="tag ds-batal">Dibatalkan</span>'
        : g.umum == "selesai"
          ? '<span class="tag ds-selesai">Selesai</span>'
          : `<span class="tag ds-diproses">Berjalan ${g.sel}/${g.rows.length}</span>`,
    aksi = [`<button class="gray" onclick="lihatDisp(${h.dokumen_id},${mine ? mine.id : 0})">Lihat PDF</button>`];
  if (mine && g.perlu) {
    aksi.push(
      mine.status == "diproses"
        ? `<button class="gray" onclick="tanggapDisp(${mine.id},'diproses')">Perbarui progres</button>`
        : `<button class="gray" onclick="tanggapDisp(${mine.id},'diproses')">Mulai diproses</button>`,
    );
    aksi.push(`<button class="green" onclick="tanggapDisp(${mine.id},'selesai')">Selesaikan</button>`);
  }
  if (g.umum != "batal") aksi.push(`<button class="gray" onclick="window.open('api.php?a=cetakdisp&id=${h.id}','_blank')">🖨 Cetak lembar</button>`);
  if (g.bisaBatal) aksi.push(`<button class="red" onclick="batalDisp(${h.id})">Batalkan</button>`);
  if (r == "manajer" && h.dari_id == me.id) aksi.push(`<button class="red" onclick="hapusDisp(${h.id})">🗑 Hapus</button>`);
  return `<div class="card dsp dsf-${h.sifat}${g.umum == "batal" ? " dsp-batal" : ""}">
  <div class="dsp-top"><div><b>${esc(h.nomor)}</b><br><small>${esc(h.judul)}</small></div>
  <div class="dsp-tags"><span class="tag ${h.jenis == "keluar" ? "keluar" : "masuk"}">${h.jenis == "keluar" ? "Keluar" : "Masuk"}</span> <span class="tag k-${h.ker || "biasa"}">${kr(h.ker)}</span> <span class="tag sf-${h.sifat}">${SIFAT_LBL[h.sifat] || "Biasa"}</span> ${umumTag}${g.telat ? ' <span class="tag ditolak">Terlambat</span>' : ""}</div></div>
  <p class="dsp-meta">Dari <b>${esc(h.dari || "(akun dihapus)")}</b> · ${fmtWkt(h.tgl)}${h.batas ? ` · Batas waktu: <b>${fmtTgl(h.batas)}</b>` : ""}</p>
  ${h.instruksi.length ? `<div class="dsp-ins">${h.instruksi.map((i) => `<span class="chp">${esc(i)}</span>`).join("")}</div>` : ""}
  ${h.catatan ? `<p class="dsp-note">“${esc(h.catatan)}”</p>` : ""}
  <div class="dsp-rec">${g.rows
    .map(
      (p) => `<div class="dsp-r${mine && p.id == mine.id ? " me" : ""}"><span><b>${esc(p.ke || "(akun dihapus)")}</b>${mine && p.id == mine.id ? " <small>(Anda)</small>" : ""}</span><span class="tag ds-${p.status}">${STS_LBL[p.status] || p.status}</span>
      ${p.tanggapan ? `<div class="dsp-tg">${esc(p.tanggapan)}</div>` : ""}
      ${p.selesai_pada ? `<small class="dsp-w">Selesai ${fmtWkt(p.selesai_pada)}</small>` : p.dibaca_pada ? `<small class="dsp-w">Dibaca ${fmtWkt(p.dibaca_pada)}</small>` : ""}</div>`,
    )
    .join("")}</div>
  <div class="act">${aksi.join("")}</div></div>`;
}
function disp() {
  const r = me.role,
    did = editId,
    dk = did && db.dokumen.find((x) => x.id == did),
    cand = db.users.filter((u) => (u.role == "admin" || u.role == "karyawan") && u.aktif !== false),
    opsi = window.OPSI_DISP || { instruksi: [], sifat: SIFAT_LBL };
  if (r == "manajer") setTimeout(dispTandaiLihat, 0);
  let form = "";
  if (r == "manajer") {
    if (dk && !bisaDisp(dk))
      form = `<div class="card"><small>Dokumen berstatus draft belum dapat didisposisikan. Tunggu sampai dokumen diajukan oleh pembuatnya.</small></div>`;
    else if (dk) {
      const grp = (role, lbl) => {
        const L = cand.filter((u) => u.role == role);
        return L.length ? `<div class="cbg"><b>${lbl}</b>${L.map((u) => `<label class="cb"><input type="checkbox" name="ke" value="${u.id}"> ${esc(u.nama)}</label>`).join("")}</div>` : "";
      };
      form = `<div class="card" style="max-width:720px"><h3>Disposisikan: ${esc(dk.nomor)} - ${esc(dk.judul)}</h3>
   <small>Surat ${dk.jenis == "keluar" ? "keluar" : "masuk"} · ${kr(dk.kerahasiaan)}${dk.kerahasiaan == "rahasia" ? " · penerima disposisi otomatis dapat melihat dokumen rahasia ini" : ""}</small>
   <form onsubmit="addDisp(event)"><label>Teruskan kepada</label>
   <div class="cbx">${grp("admin", "Admin") + grp("karyawan", "Karyawan") || "<small>Belum ada akun admin/karyawan yang aktif.</small>"}</div>
   <label>Instruksi</label><div class="cbx cbx2">${opsi.instruksi.map((i) => `<label class="cb"><input type="checkbox" name="ins" value="${esc(i)}"> ${esc(i)}</label>`).join("")}</div>
   <div class="row"><div><label>Sifat</label><select name="sifat">${Object.keys(opsi.sifat).map((k) => `<option value="${k}">${esc(opsi.sifat[k])}</option>`).join("")}</select></div>
   <div><label>Batas waktu (opsional)</label><input type="date" name="batas" min="${tglIni()}"></div></div>
   <label>Catatan / arahan (opsional)</label><textarea name="catatan" rows="3" maxlength="255" placeholder="Contoh: Mohon dicek kesesuaian harga dengan penawaran sebelumnya."></textarea><br>
   <button>Kirim Disposisi</button> <button type="button" class="gray" onclick="go('disp')">Semua disposisi</button></form></div>`;
    } else
      form = '<div class="card"><small>Untuk membuat disposisi, buka menu Dokumen lalu klik tombol Disposisi pada surat (selain draft).</small></div>';
  }
  const G = dispGrup().filter((g) => !did || g.h.dokumen_id == did),
    tabs = r == "manajer" || r == "superadmin" ? [["berjalan", "Berjalan"], ["selesai", "Selesai"], ["batal", "Dibatalkan"], ["", "Semua"]] : [["perlu", "Perlu tindakan"], ["selesai", "Sudah saya selesaikan"], ["batal", "Dibatalkan"], ["", "Semua"]],
    cocok = (g, t) => (t == "perlu" ? g.perlu : t == "berjalan" ? g.umum == "berjalan" : t == "selesai" ? (r == "manajer" || r == "superadmin" ? g.umum == "selesai" : !!g.mine && g.mine.status == "selesai") : t == "batal" ? g.umum == "batal" : true);
  if (DS.tab === null) DS.tab = G.length && !G.some((g) => cocok(g, tabs[0][0])) ? "" : tabs[0][0];
  const qq = DS.q.trim().toLowerCase(),
    L = G.filter((g) => cocok(g, DS.tab)).filter((g) => !qq || [g.h.nomor, g.h.judul, g.h.dari, g.h.catatan, g.h.instruksi.join(" "), g.rows.map((p) => p.ke).join(" ")].some((x) => String(x || "").toLowerCase().includes(qq))),
    V = pg("disp", L);
  const info = r == "superadmin" ? `<div class="card"><small>Mode pemantauan: Anda dapat melihat seluruh disposisi beserta progres dan laporan tiap penerima, tetapi tidak dapat membuat, menindaklanjuti, atau membatalkan disposisi.</small></div>` : "";
  return (
    info +
    form +
    `<div class="card qk">${tabs.map((t) => `<button class="${DS.tab == t[0] ? "" : "gray"}" onclick="DS.tab='${t[0]}';PGS.disp.page=1;render()">${t[1]} (${G.filter((g) => cocok(g, t[0])).length})</button>`).join("")}
   <form class="row" style="flex:1;min-width:220px" onsubmit="event.preventDefault();DS.q=this.q.value;PGS.disp.page=1;render()"><input name="q" placeholder="Cari nomor, judul, pengirim, penerima" value="${esc(DS.q)}"><button>Cari</button></form></div>` +
    (V.map(dispKartu).join("") || `<div class="card">${emp(G.length ? "Tidak ada disposisi pada tampilan ini" : "Belum ada disposisi", G.length ? "Coba ganti tab atau kata kunci pencarian." : r == "manajer" || r == "superadmin" ? "Disposisi yang dibuat akan muncul di sini." : "Disposisi yang ditujukan kepada Anda akan muncul di sini.")}</div>`) +
    (L.length ? `<div class="card">${pager("disp", L.length)}</div>` : "")
  );
}
function addDisp(e) {
  e.preventDefault();
  const f = e.target,
    ke = [...f.querySelectorAll('input[name="ke"]:checked')].map((x) => +x.value),
    ins = [...f.querySelectorAll('input[name="ins"]:checked')].map((x) => x.value);
  if (!ke.length) return toastErr("Pilih minimal satu penerima disposisi.");
  if (!ins.length) return toastErr("Pilih minimal satu instruksi.");
  act(
    "adddisp",
    { dokumen_id: editId, ke_ids: ke, instruksi: ins, sifat: f.elements.sifat.value, batas_waktu: f.elements.batas.value, catatan: f.elements.catatan.value },
    "Disposisi terkirim kepada " + ke.length + " penerima.",
    "disp",
  );
}
/* Penerima membuka PDF: status otomatis menjadi "dibaca" */
async function lihatDisp(dokId, id) {
  lihat(dokId);
  const p = id && db.disposisi.find((x) => x.id == id);
  if (p && p.ke_id == me.id && p.status == "baru") {
    await api("bacadisp", { id });
    await load();
    render();
  }
}
/* Penerima: perbarui progres (catatan opsional) atau selesaikan (laporan wajib) */
async function tanggapDisp(id, mode) {
  const p = db.disposisi.find((x) => x.id == id);
  if (!p) return;
  if (p.status == "baru") await api("bacadisp", { id });
  const sel = mode == "selesai",
    o = document.createElement("div");
  o.className = "ov";
  o.innerHTML = `<div class="dlg"><h3 style="margin:0 0 4px">${sel ? "Selesaikan disposisi" : "Perbarui progres"}</h3><small>${esc(p.nomor)} - ${esc(p.judul)}</small>
  <label>${sel ? "Laporan tindak lanjut (wajib)" : "Catatan progres (opsional)"}</label>
  <textarea id="tgp" rows="4" maxlength="255" placeholder="${sel ? "Jelaskan apa yang sudah dikerjakan." : "Contoh: Sedang menunggu konfirmasi vendor."}">${esc(p.tanggapan || "")}</textarea>
  <div class="row" style="margin-top:14px"><button class="gray" id="tb">Batal</button><button class="${sel ? "green" : ""}" id="ty">${sel ? "Tandai selesai" : "Simpan progres"}</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector("#tgp").focus();
  o.querySelector("#tb").onclick = () => {
    o.remove();
    if (p.status == "baru") load().then(render);
  };
  o.onclick = (e) => {
    if (e.target == o) o.querySelector("#tb").onclick();
  };
  o.querySelector("#ty").onclick = async () => {
    const v = o.querySelector("#tgp").value.trim();
    if (sel && v.length < 3) return toastErr("Tulis laporan tindak lanjut sebelum menandai selesai.");
    if (await act("tanggapdisp", { id, status: mode, tanggapan: v }, sel ? "Disposisi ditandai selesai." : "Progres disposisi disimpan.")) o.remove();
  };
}
async function batalDisp(id) {
  if (!(await konfirm("Batalkan disposisi ini? Penerima yang belum selesai tidak lagi menerimanya, dan akses khusus ke dokumen rahasia ikut dicabut.", "Ya, batalkan"))) return;
  act("bataldisp", { id }, "Disposisi dibatalkan.");
}

async function hapusDisp(id) {
  if (!(await konfirm("Hapus disposisi ini secara permanen? Seluruh penerima beserta laporan tindak lanjutnya ikut terhapus dan tidak dapat dikembalikan. Surat aslinya tidak terhapus.", "Ya, hapus"))) return;
  act("hapusdisp", { id }, "Disposisi dihapus.");
}

/* ===== Arsip =====
   Admin mengelola arsip (arsipkan dokumen, ubah lokasi/retensi/keterangan, keluarkan dari arsip).
   Karyawan, manajer, dan super admin hanya dapat melihat dan membuka PDF. Hak akses dijaga juga di api.php. */
let AR = { q: "", kt: "", jn: "" };
PGS.arsip = { page: 1, per: 10 };
const kelolaArsip = () => me.role == "admin";
function arsipList(J = "") {
  const q = AR.q.trim().toLowerCase();
  return (db.arsip || [])
    .map((a) => ({ a, d: db.dokumen.find((x) => x.id == a.dokumen_id) }))
    .filter(
      ({ a, d }) =>
        d &&
        (!AR.kt || d.kategori_id == AR.kt) &&
        (!(J || AR.jn) || d.jenis == (J || AR.jn)) &&
        (!q || [d.nomor, d.judul, a.lokasi, a.keterangan].some((v) => String(v || "").toLowerCase().includes(q))),
    );
}
function arsip(J = "") {
  const L = arsipList(J),
    V = pg("arsip", L),
    sudah = new Set((db.arsip || []).map((a) => a.dokumen_id)),
    cand = db.dokumen.filter((d) => !sudah.has(d.id) && (!J || d.jenis == J)).sort((a, b) => b.id - a.id),
    adm = kelolaArsip();
  const form = adm
    ? `<div class="card" style="max-width:720px"><h3>Arsipkan Dokumen</h3>
  <form onsubmit="addArsip(event)"><label>Dokumen</label><select name="dok" required><option value="">- pilih dokumen -</option>${cand.map((d) => `<option value="${d.id}">${esc(d.nomor)} - ${esc(d.judul)} (${d.jenis == "keluar" ? "keluar" : "masuk"})</option>`).join("")}</select>
  ${cand.length ? "" : "<small>Semua dokumen yang dapat Anda akses sudah diarsipkan.</small>"}
  <div class="row"><div><label>Lokasi simpan (opsional)</label><input name="lokasi" maxlength="100" placeholder="Contoh: Lemari A, Rak 2, Map 5"></div>
  <div><label>Masa retensi, tahun (opsional)</label><input type="number" name="retensi" min="0" max="100" placeholder="Contoh: 5"></div></div>
  <label>Keterangan (opsional)</label><input name="keterangan" maxlength="255"><br><br><button>Arsipkan</button></form></div>`
    : `<div class="card"><small>Anda dapat melihat dan membuka dokumen arsip. Pengelolaan arsip (menambah, mengubah, dan mengeluarkan dokumen dari arsip) hanya dilakukan oleh admin.</small></div>`;
  return `${jtArsip()}${form}<div class="card"><form class="row" onsubmit="event.preventDefault();AR={q:this.q.value,kt:this.kt.value,jn:${J ? `'${J}'` : "this.jn.value"}};PGS.arsip.page=1;render()">
  <input name="q" placeholder="Cari nomor, judul, lokasi, keterangan" value="${esc(AR.q)}">${J ? "" : `<select name="jn"><option value="">Semua surat</option><option value="masuk" ${AR.jn == "masuk" ? "selected" : ""}>Surat masuk</option><option value="keluar" ${AR.jn == "keluar" ? "selected" : ""}>Surat keluar</option></select>`}
  <select name="kt"><option value="">Semua kategori</option>${db.kategori.map((c) => `<option value="${c.id}" ${AR.kt == c.id ? "selected" : ""}>${esc(c.nama)}</option>`).join("")}</select><button>Filter</button></form></div>
  <div class="card"><table><tr><th>No</th><th>Nomor Dokumen</th><th>Judul</th><th>Jenis</th><th>Kategori</th><th>Tgl Surat</th><th>Lokasi</th><th>Retensi</th><th>Diarsipkan</th><th>Aksi</th></tr>
  ${
    V.map(
      ({ a, d }, i) => `<tr><td>${(PGS.arsip.page - 1) * PGS.arsip.per + i + 1}</td><td>${esc(d.nomor)}</td><td>${esc(d.judul)}${a.keterangan ? `<br><small>${esc(a.keterangan)}</small>` : ""}</td>
  <td><span class="tag ${d.jenis == "keluar" ? "keluar" : "masuk"}">${d.jenis == "keluar" ? "Keluar" : "Masuk"}</span><br><span class="tag k-${d.kerahasiaan || "biasa"}">${kr(d.kerahasiaan)}</span></td><td>${esc(kn(d.kategori_id))}</td><td>${fmtTgl(d.tgl_surat)}</td>
  <td>${esc(a.lokasi || "-")}</td><td>${a.retensi == null ? "-" : a.retensi + " th"}</td><td>${fmtTgl(a.tgl)}<br><small>${esc(a.oleh || "-")}</small></td>
  <td><div class="act"><button class="gray" onclick="lihat(${d.id})">Lihat PDF</button>${adm ? `<button onclick="editArsip(${a.id})">Edit</button><button class="red" onclick="hapusArsip(${a.id})">Keluarkan</button>` : ""}</div></td></tr>`,
    ).join("") || `<tr><td colspan="10" class="empty">${emp((db.arsip || []).length ? "Tidak ada arsip yang cocok" : "Arsip masih kosong", (db.arsip || []).length ? "Coba ubah filter pencarian." : "Dokumen yang diarsipkan admin akan tampil di sini.")}</td></tr>`
  }</table>${pager("arsip", L.length)}</div>`;
}
/* Menu Surat Masuk / Surat Keluar memakai fungsi docs() yang sama dengan filter jenis */
function dmasuk() {
  return docs("masuk");
}
function dkeluar() {
  return docs("keluar");
}
function addArsip(e) {
  e.preventDefault();
  const g = e.target.elements;
  if (!g.dok.value) return toastErr("Pilih dokumen yang akan diarsipkan.");
  act(
    "arsipsimpan",
    { dokumen_id: +g.dok.value, lokasi: g.lokasi.value, retensi: g.retensi.value, keterangan: g.keterangan.value },
    "Dokumen diarsipkan.",
  );
}
function editArsip(id) {
  const a = (db.arsip || []).find((x) => x.id == id),
    d = a && db.dokumen.find((x) => x.id == a.dokumen_id);
  if (!a || !d) return;
  const o = document.createElement("div");
  o.className = "ov";
  o.innerHTML = `<div class="dlg"><h3 style="margin:0 0 4px">Edit data arsip</h3><small>${esc(d.nomor)} - ${esc(d.judul)}</small>
  <label>Lokasi simpan</label><input id="ar_l" maxlength="100" value="${esc(a.lokasi || "")}">
  <label>Masa retensi (tahun)</label><input id="ar_r" type="number" min="0" max="100" value="${a.retensi == null ? "" : a.retensi}">
  <label>Keterangan</label><textarea id="ar_k" rows="3" maxlength="255">${esc(a.keterangan || "")}</textarea>
  <div class="row" style="margin-top:14px"><button class="gray" id="ab">Batal</button><button id="ay">Simpan</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector("#ar_l").focus();
  o.querySelector("#ab").onclick = () => o.remove();
  o.onclick = (e) => {
    if (e.target == o) o.remove();
  };
  o.querySelector("#ay").onclick = async () => {
    if (
      await act(
        "arsipsimpan",
        { id, lokasi: o.querySelector("#ar_l").value, retensi: o.querySelector("#ar_r").value, keterangan: o.querySelector("#ar_k").value },
        "Data arsip diperbarui.",
      )
    )
      o.remove();
  };
}
async function hapusArsip(id) {
  if (await konfirm("Keluarkan dokumen ini dari arsip? Dokumen aslinya tetap tersimpan di menu Dokumen.", "Ya, keluarkan"))
    act("arsiphapus", { id }, "Dokumen dikeluarkan dari arsip.");
}

/* ===== Log aktivitas (super admin) ===== */
let LGF = { q: "", a: "" };
function log() {
  const aks = [...new Set(LG.map((l) => l.aksi))].sort(),
    qq = LGF.q.trim().toLowerCase(),
    L = LG.filter((l) => (!LGF.a || l.aksi == LGF.a) && (!qq || ((l.user || "") + " " + l.aksi + " " + (l.ket || "")).toLowerCase().includes(qq))),
    V = pg("log", L),
    idx = window.BELUM_INDEKS ? `<div class="card"><b>Pemeliharaan pencarian isi PDF</b><br><small>${window.BELUM_INDEKS} dokumen lama belum diindeks sehingga isi PDF-nya belum bisa dicari.</small> <button onclick="indeksUlang()">Indeks sekarang</button></div>` : "";
  return `${idx}<div class="card"><small>Log (audit trail) mencatat login/logout dan login gagal, upload dan edit dokumen, persetujuan, disposisi, arsip, hapus/pulihkan, serta pengelolaan akun, beserta pelakunya (maks. 1000 terbaru).</small>
  <form class="row" onsubmit="event.preventDefault();LGF={q:this.q.value,a:this.a.value};PGS.log.page=1;render()"><input name="q" value="${esc(LGF.q)}" placeholder="Cari pengguna / keterangan"><select name="a"><option value="">Semua aksi</option>${aks.map((a) => `<option ${LGF.a == a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select><button>Filter</button></form>
  <table><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Keterangan</th></tr>
  ${V.map((l) => `<tr><td>${new Date(l.tgl).toLocaleString("id-ID")}</td><td>${esc(l.user || "-")}</td><td><b>${esc(l.aksi)}</b></td><td>${esc(l.ket || "")}</td></tr>`).join("") || '<tr><td colspan="4" class="empty">${emp("Belum ada aktivitas", "Aktivitas pengguna akan tercatat di sini.")}</td></tr>'}</table>${pager("log", L.length)}</div>`;
}
async function indeksUlang() {
  toast("Mengindeks dokumen, mohon tunggu...");
  let sisa = 1,
    guard = 0;
  while (sisa > 0 && guard++ < 200) {
    const j = await api("indeksulang", {});
    if (!j.ok) return toastErr(j.error || "Gagal mengindeks.");
    sisa = j.sisa;
  }
  msg = "Indeks pencarian isi PDF selesai.";
  await load();
  const r = await api("log");
  LG = r.ok ? r.log : LG;
  render();
}
let SP = [];
async function muatSampah() {
  const j = await api("sampah");
  SP = j.ok ? j.sampah : [];
}
function sampah() {
  return `<div class="card"><small>Dokumen yang dihapus dipindahkan ke sini lebih dulu. File PDF dan riwayat revisinya tetap tersimpan sampai Anda menghapusnya secara permanen.</small>
  <table><tr><th>Nomor</th><th>Judul</th><th>Jenis</th><th>Dihapus</th><th>Oleh</th><th>Aksi</th></tr>
  ${SP.map((d) => `<tr><td>${esc(d.nomor)}</td><td>${esc(d.judul)}</td><td>${d.jenis == "keluar" ? "Keluar" : "Masuk"}</td><td>${fmtWkt(d.tgl)}</td><td>${esc(d.oleh || "-")}</td><td><div class="act"><button class="green" onclick="pulihkan(${d.id})">Pulihkan</button><button class="red" onclick="hapusPermanen(${d.id})">Hapus permanen</button></div></td></tr>`).join("") || '<tr><td colspan="6">Tempat sampah kosong.</td></tr>'}</table></div>`;
}
async function pulihkan(id) {
  const j = await api("pulihkan", { id });
  if (!j.ok) return toastErr(j.error || "Gagal memulihkan.");
  msg = "Dokumen dipulihkan.";
  await muatSampah();
  await load();
  render();
}
async function hapusPermanen(id) {
  if (!(await konfirm("Hapus PERMANEN dokumen ini beserta file PDF, revisi, disposisi, dan arsipnya? Tindakan ini tidak dapat dibatalkan.", "Ya, hapus permanen"))) return;
  const j = await api("hapuspermanen", { id });
  if (!j.ok) return toastErr(j.error || "Gagal menghapus.");
  msg = "Dokumen dihapus permanen.";
  await muatSampah();
  render();
}

/* ===== Cetak buku agenda dari Rekap Surat dan pengingat retensi arsip (versi 2026-12-03) ===== */
function cetakRekap() {
  const L = rekapList(), I = window.INSTANSI || {};
  const per = RK.dari || RK.sampai ? `${fmtTgl(RK.dari)} s.d. ${fmtTgl(RK.sampai)}` : "Semua periode";
  const grup = [["masuk", "MASUK", "Asal"], ["keluar", "KELUAR", "Tujuan"]]
    .map(([j, lb, at]) => [j, lb, at, L.filter((d) => (d.jenis == "keluar" ? "keluar" : "masuk") == j && d.status != "draft")])
    .filter((g) => g[3].length);
  const w = window.open("", "_blank");
  if (!w) return toast("Izinkan pop-up untuk mencetak.");
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Buku Agenda</title><style>
  @page{size:A4 landscape;margin:12mm}body{font:12px/1.4 "Times New Roman",serif;margin:0;padding:16px}
  .kop{text-align:center;border-bottom:3px double #000;padding-bottom:6px;margin-bottom:8px}.kop b{font-size:17px;display:block}
  h2{text-align:center;margin:10px 0 2px;font-size:15px}p.s{text-align:center;margin:0 0 8px}
  table{width:100%;border-collapse:collapse;margin-bottom:14px}td,th{border:1px solid #000;padding:4px 6px;vertical-align:top;text-align:left}th{background:#eee}
  .ttd{margin:18px 0 0 auto;width:220px;text-align:center}.ttd div{height:56px}.bar{text-align:right;margin-bottom:8px}@media print{.bar{display:none}}</style></head><body>
  <div class="bar"><button onclick="print()">Cetak / Simpan PDF</button></div>
  <div class="kop"><b>${esc(I.nama)}</b><small>${esc(I.alamat)}</small></div>
  ${grup.map(([j, lb, at, G]) => `<h2>BUKU AGENDA SURAT ${lb}</h2><p class="s">${esc(per)}</p>
  <table><tr><th>No</th><th>No. Agenda</th><th>Nomor Surat</th><th>Tgl Surat</th>${j == "masuk" ? "<th>Tgl Diterima</th>" : ""}<th>${at}</th><th>Perihal</th><th>Lampiran</th></tr>
  ${G.map((d, i) => `<tr><td>${i + 1}</td><td>${esc(d.no_agenda || "-")}</td><td>${esc(d.nomor)}</td><td>${fmtTgl(d.tgl_surat)}</td>${j == "masuk" ? `<td>${fmtTgl(d.tgl_terima)}</td>` : ""}<td>${esc(d.asal_tujuan || "-")}</td><td>${esc(d.judul)}</td><td>${esc(d.lampiran || "-")}</td></tr>`).join("")}</table>`).join("") || "<p class='s'>Tidak ada surat pada filter ini.</p>"}
  <div class="ttd">Dicetak ${fmtTgl(hariIni())}<div></div>(__________________)</div></body></html>`);
  w.document.close();
}
/* Arsip yang masa retensinya sudah lewat (tgl arsip + retensi tahun); retensi 0/kosong = tidak dihitung */
function jtArsip() {
  const now = Date.now(), byId = new Map(db.dokumen.map((d) => [d.id, d]));
  const L = (db.arsip || []).filter((a) => {
    if (!a.retensi) return false;
    const t = new Date(a.tgl); t.setFullYear(t.getFullYear() + +a.retensi);
    return t.getTime() <= now && byId.has(a.dokumen_id);
  });
  if (!L.length) return "";
  return `<div class="card" style="border-left:4px solid #E8A33D"><h3>⏰ Arsip jatuh tempo retensi (${L.length})</h3>
  <small>Masa retensi sudah terlewati. Tinjau untuk diperpanjang, dimusnahkan, atau dipindah ke arsip permanen sesuai kebijakan perusahaan.</small>
  <table><tr><th>Nomor</th><th>Judul</th><th>Lokasi</th><th>Retensi</th><th>Diarsipkan</th></tr>${L.slice(0, 10).map((a) => { const d = byId.get(a.dokumen_id); return `<tr><td>${esc(d.nomor)}</td><td>${esc(d.judul)}</td><td>${esc(a.lokasi || "-")}</td><td>${a.retensi} th</td><td>${fmtTgl(a.tgl)}</td></tr>`; }).join("")}</table>${L.length > 10 ? `<small>…dan ${L.length - 10} lainnya.</small>` : ""}</div>`;
}

/* ===== Status pengiriman surat keluar (versi 2026-12-03) ===== */
function kirimSurat(id) {
  const d = db.dokumen.find((x) => x.id == id);
  if (!d) return;
  const o = document.createElement("div");
  o.className = "ov";
  o.innerHTML = `<div class="dlg"><h3 style="margin:0 0 4px">Status pengiriman</h3><small>${esc(d.nomor)} - ${esc(d.judul)}</small>
  <label>Status</label><select id="kk_s">${[["belum", "Belum dikirim"], ["dikirim", "Dikirim"], ["diterima", "Diterima tujuan (ada tanda terima)"]].map((x) => `<option value="${x[0]}" ${d.status_kirim == x[0] ? "selected" : ""}>${x[1]}</option>`).join("")}</select>
  <label>Tanggal dikirim / diterima</label><input id="kk_t" type="date" value="${d.tgl_kirim || hariIni()}">
  <label>Keterangan (kurir, nama penerima, no. resi)</label><input id="kk_k" maxlength="150" value="${esc(d.ket_kirim || "")}">
  <div class="row" style="margin-top:14px"><button class="gray" id="kb">Batal</button><button id="ky">Simpan</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector("#kb").onclick = () => o.remove();
  o.onclick = (e) => { if (e.target == o) o.remove(); };
  o.querySelector("#ky").onclick = async () => {
    if (await act("kirim", { id, status_kirim: o.querySelector("#kk_s").value, tgl_kirim: o.querySelector("#kk_t").value, ket_kirim: o.querySelector("#kk_k").value }, "Status pengiriman disimpan.")) o.remove();
  };
}

const PAGE = document.body.dataset.page;
if (PAGE == "upload" || PAGE == "disposisi") editId = +Q.get("id") || null;
if (PAGE == "user") editId = +Q.get("edit") || null;
view = {
  login: "login",
  dashboard: "dash",
  dokumen: "docs",
  upload: "upload",
  user: editId ? "useredit" : "users",
  akun: "akun",
  kategori: "kat",
  rekap: "rekap",
  log: "log",
  sampah: "sampah",
  disposisi: "disp",
  arsip: "arsip",
  suratmasuk: "dmasuk",
  suratkeluar: "dkeluar",
}[PAGE];
start();