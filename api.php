<?php
require 'config.php';
function cur()
{
  static $u = false;
  if ($u !== false)
    return $u;
  $u = null;
  if (!empty($_SESSION['uid']))
    $u = q('SELECT * FROM users WHERE id=? AND aktif=1', [$_SESSION['uid']])->fetch() ?: null;
  return $u;
}
function need($roles = [])
{
  global $a;
  $u = cur();
  if (!$u)
    fail('Belum login.', 401);
  if (!empty($u['wajib_ganti']) && !in_array((string) ($a ?? ''), ['data', 'saveakun', 'logout'], true))
    fail('Anda wajib mengganti password terlebih dahulu (menu Akun Saya).', 403);
  if ($roles && !in_array($u['role'], $roles, true))
    fail('Akses ditolak.', 403);
  return $u;
}
function used($n, $ex = 0)
{
  return (int) q('SELECT COUNT(*) FROM users WHERE username=? AND id<>?', [$n, $ex])->fetchColumn() > 0;
}
function pw($p)
{
  if (strlen($p) < 8)
    fail('Password minimal 8 karakter.');
  if (!preg_match('/[A-Za-z]/', $p) || !preg_match('/\d/', $p))
    fail('Password harus mengandung huruf dan angka.');
  if (in_array(strtolower($p), ['admin123', 'password1', 'password123', '12345678', 'qwerty123', 'abc12345'], true))
    fail('Password terlalu mudah ditebak. Gunakan kombinasi lain.');
  return password_hash($p, PASSWORD_DEFAULT);
}

// ---- Disposisi ----
const SIFAT_DISP = ['biasa' => 'Biasa', 'segera' => 'Segera', 'sangat_segera' => 'Sangat Segera'];
const INSTRUKSI_DISP = [
  'Untuk diketahui',
  'Untuk dipelajari',
  'Untuk ditindaklanjuti',
  'Untuk diverifikasi kelengkapan dokumen',
  'Untuk dikoordinasikan dengan vendor / pemasok',
  'Untuk dibuatkan konsep balasan',
  'Untuk diproses pengadaannya',
  'Untuk diarsipkan',
];
function visDok($u)
{ // draft: hanya terlihat oleh pembuatnya (kecuali super admin yang melihat semua). Kerahasiaan: dokumen "rahasia" untuk pembuat, penerima disposisi, manajer, super admin, dan (bila ADMIN_LIHAT_RAHASIA) semua admin
  $id = (int) $u['id'];
  if ($u['role'] === 'superadmin')
    return ['d.dihapus_pada IS NULL', []]; // super admin melihat seluruh surat aktif (termasuk draft dan rahasia); yang di tempat sampah disembunyikan
  $dr = "d.dihapus_pada IS NULL AND (d.status<>'draft' OR d.dibuat_oleh=?)";
  if ($u['role'] === 'manajer' || (ADMIN_LIHAT_RAHASIA && $u['role'] === 'admin'))
    return [$dr, [$id]];
  return [$dr . " AND (d.kerahasiaan<>'rahasia' OR d.dibuat_oleh=? OR EXISTS(SELECT 1 FROM disposisi dp WHERE dp.dokumen_id=d.id AND dp.ke_id=? AND dp.status<>'batal'))", [$id, $id, $id]];
}
function docsVisible($u)
{
  [$vs, $vp] = visDok($u);
  return q('SELECT d.id,d.nomor,d.judul,d.kategori_id,d.keterangan,d.status,d.catatan,d.jenis_surat,d.kerahasiaan,d.tgl_surat,d.dibaca,d.dibuat_oleh,d.created_at,d.asal_tujuan,d.lampiran,d.tgl_terima,d.no_agenda FROM dokumen d WHERE ' . $vs . ' ORDER BY d.id', $vp)->fetchAll();
}
// Log aktivitas (audit trail): login/logout, upload, edit, persetujuan, disposisi, arsip, hapus/pulihkan, pengelolaan akun, dll.
function ipKlien()
{
  return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}
function logAktNama($aksi, $ket, $nama)
{ // untuk kejadian tanpa sesi (mis. login gagal)
  try {
    q('INSERT INTO log_aktivitas(waktu,user_id,nama_user,aksi,keterangan) VALUES(?,?,?,?,?)', [date('Y-m-d H:i:s'), null, mb_substr((string) $nama, 0, 100), $aksi, mb_substr((string) $ket, 0, 255)]);
  } catch (Throwable $e) {
  }
}
// Nomor agenda otomatis: M-0001/2026 (surat masuk) atau K-0001/2026 (surat keluar); urut per jenis dan tahun pencatatan
function noAgendaBaru($jn)
{
  $p = $jn === 'keluar' ? 'K' : 'M';
  $th = date('Y');
  $mx = 0;
  foreach (q('SELECT no_agenda FROM dokumen WHERE no_agenda LIKE ?', [$p . '-%/' . $th])->fetchAll() as $r)
    if (preg_match('/^' . $p . '-(\d+)\//', (string) $r['no_agenda'], $m))
      $mx = max($mx, (int) $m[1]);
  return sprintf('%s-%04d/%s', $p, $mx + 1, $th);
}
// Teks seluruh halaman PDF untuk pencarian isi dokumen (disimpan di kolom isi_teks)
function indeksPdf($nama)
{
  try {
    $t = (string) pdfTeks(UPLOAD_DIR . $nama, 0);
    $t = (string) @iconv('UTF-8', 'UTF-8//IGNORE', $t);
    $t = trim((string) preg_replace('/\s+/u', ' ', $t));
    return $t === '' ? ' ' : mb_substr($t, 0, 60000);
  } catch (Throwable $e) {
    return ' ';
  }
}
function logAkt($aksi, $ket = '', $u = null)
{
  try {
    $u = $u ?: cur();
    if (!$u)
      return;
    q('INSERT INTO log_aktivitas(waktu,user_id,nama_user,aksi,keterangan) VALUES(?,?,?,?,?)', [date('Y-m-d H:i:s'), $u['id'], $u['nama'], $aksi, mb_substr($ket, 0, 255)]);
  } catch (Throwable $e) { /* gagal mencatat log tidak boleh menggagalkan aksi utama */
  }
}

// ---- Nomor surat: wajib lengkap (contoh 001/SK/XI/2026 atau 045/PBJ/DIR/11/2026) ----
function bulanNo($s)
{ // "XI" / "11" / "011" -> 11, selain itu 0
  $rom = ['I' => 1, 'II' => 2, 'III' => 3, 'IV' => 4, 'V' => 5, 'VI' => 6, 'VII' => 7, 'VIII' => 8, 'IX' => 9, 'X' => 10, 'XI' => 11, 'XII' => 12];
  $s = strtoupper(trim($s));
  if (isset($rom[$s]))
    return $rom[$s];
  return (preg_match('/^\d{1,2}$/', $s) && (int) $s >= 1 && (int) $s <= 12) ? (int) $s : 0;
}
function cekNomorLengkap($nomor, $tg, $jenis)
{ // kembalikan pesan kesalahan, atau '' bila nomor lengkap
  $nomor = trim($nomor);
  if ($nomor === '')
    return 'Nomor dokumen wajib diisi.';
  if (mb_strlen($nomor) > 50)
    return 'Nomor dokumen maksimal 50 karakter.';
  $seg = array_map('trim', explode('/', $nomor));
  $fmt = ' Format lengkap: NOMOR URUT/KODE/BULAN/TAHUN, contoh 001/PO-IM/X/2026.';
  if (count($seg) < 4 || in_array('', $seg, true))
    return 'Nomor dokumen belum lengkap: harus terdiri dari minimal 4 bagian dipisah "/".' . $fmt;
  if (!preg_match('/^\d+[A-Za-z]?$/', $seg[0]))
    return 'Bagian pertama nomor harus berupa nomor urut (angka).' . $fmt;
  $th = $seg[count($seg) - 1];
  if (!preg_match('/^(19|20)\d{2}$/', $th))
    return 'Bagian terakhir nomor harus berupa tahun 4 digit.' . $fmt;
  $bl = bulanNo($seg[count($seg) - 2]);
  if (!$bl)
    return 'Bagian sebelum tahun harus berupa bulan (angka romawi I-XII atau angka 1-12).' . $fmt;
  if ($jenis === 'keluar' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $tg) && ($bl !== (int) substr($tg, 5, 2) || (int) $th !== (int) substr($tg, 0, 4)))
    return 'Bulan dan tahun pada nomor surat keluar harus sesuai Tanggal Surat (' . substr($tg, 5, 2) . '/' . substr($tg, 0, 4) . ').';
  return '';
}
// Kode kategori untuk nomor otomatis: inisial tiap kata nama kategori (Form Permintaan Barang -> FPB); satu kata -> 3 huruf pertama
function kodeKategori($nama)
{
  $w = preg_split('/[^\p{L}\p{N}]+/u', trim((string) $nama), -1, PREG_SPLIT_NO_EMPTY);
  $w = array_values(array_filter($w, fn($x) => !in_array(mb_strtolower($x), ['dan', 'atau', 'of', 'the', 'untuk', 'dari', 'yang'], true)));
  if (count($w) > 1)
    return mb_strtoupper(implode('', array_map(fn($x) => mb_substr($x, 0, 1), $w)));
  return mb_strtoupper(mb_substr($w[0] ?? 'DOK', 0, 3));
}

// Kode perusahaan untuk nomor surat: singkatan huruf kapital (IM) dipakai apa adanya; nama lengkap -> inisial tiap kata tanpa PT/CV/UD dst. (PT Indo Makmur -> IM)
function kodePerusahaan($nama)
{
  $nama = trim((string) $nama);
  if (preg_match('/^[A-Za-z0-9]{2,8}$/', $nama) && $nama === strtoupper($nama))
    return $nama;
  $w = preg_split('/[^\p{L}\p{N}]+/u', $nama, -1, PREG_SPLIT_NO_EMPTY);
  $w = array_values(array_filter($w, fn($x) => !in_array(mb_strtolower($x), ['pt', 'cv', 'ud', 'pd', 'tbk', 'persero', 'perum', 'firma', 'dan', 'atau', 'the', 'of', 'untuk'], true)));
  if (!$w)
    return '';
  if (count($w) === 1)
    return mb_strtoupper(mb_substr($w[0], 0, 3));
  return mb_substr(mb_strtoupper(implode('', array_map(fn($x) => mb_substr($x, 0, 1), $w))), 0, 8);
}
// ---- Membaca teks PDF (pdftotext bila ada, bila tidak parser PHP sederhana) ----
function pdfTeks($file, $maxHal = 1)
{ // $maxHal = 0 -> semua halaman
  if (function_exists('shell_exec') && !in_array('shell_exec', array_map('trim', explode(',', (string) ini_get('disable_functions'))), true)) {
    $t = @shell_exec('pdftotext ' . ($maxHal > 0 ? '-l ' . (int) $maxHal . ' ' : '') . '-layout ' . escapeshellarg($file) . ' - 2>/dev/null');
    if (is_string($t) && trim($t) !== '')
      return $t;
  }
  $raw = (string) @file_get_contents($file, false, null, 0, 6 * 1048576);
  $out = '';
  if (preg_match_all('/stream\r?\n(.*?)\r?\nendstream/s', $raw, $m)) {
    foreach (array_slice($m[1], 0, 60) as $s) {
      $x = @gzuncompress($s);
      if ($x === false)
        $x = @gzinflate(substr($s, 2));
      if ($x === false)
        $x = $s;
      if (strpos($x, 'BT') === false)
        continue;
      if (preg_match_all('/\[((?:[^\]\\\\]|\\\\.)*)\]\s*TJ|\(((?:[^()\\\\]|\\\\.)*)\)\s*Tj|(ET|T\*|Td|TD)/s', $x, $mm, PREG_SET_ORDER)) {
        foreach ($mm as $o) {
          if (!empty($o[3])) {
            $out .= "\n";
            continue;
          }
          $str = $o[1] !== '' ? $o[1] : ($o[2] ?? '');
          if ($o[1] !== '') {
            preg_match_all('/\(((?:[^()\\\\]|\\\\.)*)\)|(-?\d+(?:\.\d+)?)/s', $str, $parts, PREG_SET_ORDER);
            $str = '';
            foreach ($parts as $pt)
              $str .= ($pt[1] ?? '') !== '' ? $pt[1] : ((float) ($pt[2] ?? 0) < -200 ? ' ' : '');
          }
          $out .= preg_replace_callback('/\\\\(\d{1,3}|.)/s', fn($c) => ctype_digit($c[1]) ? chr(octdec($c[1]) & 255) : ['n' => "\n", 'r' => '', 't' => ' '][$c[1]] ?? $c[1], $str);
        }
      }
    }
  }
  return $out;
}
function cariKop($t)
{ // nama perusahaan dari kop (bagian paling atas surat, sebelum Nomor/Perihal/Kepada)
  $lines = [];
  foreach (preg_split('/\n/', str_replace("\r", '', $t)) as $ln) {
    $ln = trim(preg_replace('/\s+/', ' ', $ln));
    if ($ln === '')
      continue;
    if (preg_match('/^(nomor|no\.?|perihal|hal|lampiran|lamp|kepada|yth|tanggal|tgl)\b/i', $ln))
      break;
    $lines[] = $ln;
    if (count($lines) >= 12)
      break;
  }
  $org = '/\b(PT|CV|UD|PD|Tbk|Yayasan|Koperasi|Dinas|Badan|Kementerian|Universitas|Perum|Firma|Toko|Bank|Persero)\b\.?/i';
  $skip = '/(jl\.|jalan|telp|tel\.|fax|email|e-mail|www\.|http|@|kode pos|\b\d{5}\b)/i';
  foreach ($lines as $ln)
    if (preg_match($org, $ln) && !preg_match($skip, $ln))
      return mb_substr($ln, 0, 100);
  foreach ($lines as $ln)
    if (preg_match_all('/\p{L}/u', $ln) >= 3 && !preg_match($skip, $ln))
      return mb_substr($ln, 0, 100);
  return '';
}

$a = $_GET['a'] ?? '';
if ($a === 'view') { // tampilkan PDF (hanya untuk yang sudah login)
  $uu = need();
  [$vs, $vp] = visDok($uu);
  $vid = (int) ($_GET['id'] ?? 0);
  $d = q('SELECT d.nama_file,d.judul FROM dokumen d WHERE d.id=? AND ' . $vs, array_merge([$vid], $vp))->fetch();
  if ($d && (int) ($_GET['rev'] ?? 0)) { // versi lama (riwayat revisi)
    $rv = q('SELECT nama_file FROM revisi_dokumen WHERE id=? AND dokumen_id=?', [(int) $_GET['rev'], $vid])->fetch();
    $d = $rv ? ['nama_file' => $rv['nama_file'], 'judul' => $d['judul'] . '_revisi'] : null;
  }
  $p = $d ? UPLOAD_DIR . $d['nama_file'] : '';
  if (!$d || !is_file($p)) {
    http_response_code(404);
    exit('File tidak ditemukan');
  }
  header('Content-Type: application/pdf');
  header('Content-Disposition: inline; filename="' . preg_replace('/[^\w\-]+/', '_', $d['judul']) . '.pdf"');
  readfile($p);
  exit;
}
if ($a === 'rekap') { // unduh rekap surat masuk (diterima) dan keluar (dibuat) sebagai Excel .xlsx — admin & manajer
  $u = need(['admin', 'manajer']);
  if (!class_exists('ZipArchive'))
    fail('Ekstensi PHP zip belum aktif. Aktifkan extension=zip di php.ini lalu restart Apache.', 500);
  $w = [];
  $p = [];
  $jn = $_GET['jenis'] ?? '';
  if (in_array($jn, ['masuk', 'keluar'], true)) {
    $w[] = 'd.jenis_surat=?';
    $p[] = $jn;
  }
  if (!empty($_GET['kategori'])) {
    $w[] = 'd.kategori_id=?';
    $p[] = (int) $_GET['kategori'];
  }
  $st = $_GET['status'] ?? '';
  if (in_array($st, ['draft', 'diajukan', 'disetujui', 'ditolak'], true)) {
    $w[] = 'd.status=?';
    $p[] = $st;
  }
  foreach (['dari' => '>=', 'sampai' => '<='] as $k => $op) {
    $v = $_GET[$k] ?? '';
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) {
      $w[] = "d.tgl_surat $op ?";
      $p[] = $v;
    }
  }
  [$vs, $vp] = visDok($u);
  $w[] = $vs;
  $p = array_merge($p, $vp);
  $rows = q('SELECT d.nomor,d.judul,d.jenis_surat,k.nama AS kat,d.tgl_surat,d.created_at,d.kerahasiaan,d.status,us.nama AS pembuat,d.keterangan,d.no_agenda,d.asal_tujuan,d.lampiran,d.tgl_terima
             FROM dokumen d JOIN kategori k ON k.id=d.kategori_id LEFT JOIN users us ON us.id=d.dibuat_oleh'
    . ($w ? ' WHERE ' . implode(' AND ', $w) : '') . ' ORDER BY d.tgl_surat, d.id', $p)->fetchAll();
  $xml = '<' . '?xml version="1.0" encoding="UTF-8" standalone="yes"?' . '>';
  $x = fn($v) => htmlspecialchars((string) $v, ENT_XML1 | ENT_QUOTES, 'UTF-8');
  $cell = fn($rw, $c, $v, $s = 0) => '<c r="' . chr(65 + $c) . $rw . '" t="inlineStr"' . ($s ? ' s="' . $s . '"' : '') . '><is><t xml:space="preserve">' . $x($v) . '</t></is></c>';
  $fmt = fn($d) => $d ? date('d/m/Y', strtotime((string) $d)) : '-';
  $body = '<row r="1">' . $cell(1, 0, 'REKAP SURAT MASUK DAN KELUAR', 2) . '</row>';
  $body .= '<row r="2">' . $cell(2, 0, 'Dibuat pada ' . date('d/m/Y H:i') . ' oleh ' . $u['nama']) . '</row>';
  $head = ['No', 'No. Agenda', 'Nomor Surat', 'Perihal / Judul', 'Jenis Surat', 'Asal / Tujuan', 'Kategori', 'Tanggal Surat', 'Tanggal Terima', 'Lampiran', 'Tanggal Upload', 'Kerahasiaan', 'Status', 'Pembuat', 'Keterangan'];
  $body .= '<row r="4">';
  foreach ($head as $c => $h)
    $body .= $cell(4, $c, $h, 1);
  $body .= '</row>';
  $rw = 4;
  $nm = 0;
  $nk = 0;
  foreach ($rows as $i => $d) {
    $rw++;
    if ($d['jenis_surat'] === 'keluar')
      $nk++;
    else
      $nm++;
    $vals = [
      $i + 1,
      $d['no_agenda'] ?? '',
      $d['nomor'],
      $d['judul'],
      $d['jenis_surat'] === 'keluar' ? 'Surat Keluar' : 'Surat Masuk',
      $d['asal_tujuan'] ?? '',
      $d['kat'],
      $fmt($d['tgl_surat']),
      $d['jenis_surat'] === 'keluar' ? '-' : $fmt($d['tgl_terima'] ?? null),
      ($d['lampiran'] ?? '') !== '' ? $d['lampiran'] : '-',
      $fmt($d['created_at']),
      ucfirst($d['kerahasiaan'] ?? 'biasa'),
      ucfirst($d['status']),
      $d['pembuat'] ?? '(akun dihapus)',
      $d['keterangan'] ?? ''
    ];
    $body .= '<row r="' . $rw . '">';
    foreach ($vals as $c => $v)
      $body .= $cell($rw, $c, $v);
    $body .= '</row>';
  }
  $rw += 2;
  $body .= '<row r="' . $rw . '">' . $cell($rw, 0, "Total surat masuk (diterima): $nm   |   Total surat keluar (dibuat): $nk   |   Seluruhnya: " . count($rows), 2) . '</row>';
  $cols = '';
  foreach ([5, 14, 22, 40, 14, 28, 22, 14, 14, 16, 15, 13, 12, 20, 40] as $i => $wd)
    $cols .= '<col min="' . ($i + 1) . '" max="' . ($i + 1) . '" width="' . $wd . '" customWidth="1"/>';
  $sheet = $xml . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' . $cols . '</cols><sheetData>' . $body . '</sheetData></worksheet>';
  $tmp = tempnam(sys_get_temp_dir(), 'rkp');
  $z = new ZipArchive();
  if ($z->open($tmp, ZipArchive::OVERWRITE) !== true)
    fail('Gagal membuat file Excel.', 500);
  $z->addFromString('[Content_Types].xml', $xml . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
  $z->addFromString('_rels/.rels', $xml . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  $z->addFromString('xl/workbook.xml', $xml . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rekap Surat" sheetId="1" r:id="rId1"/></sheets></workbook>');
  $z->addFromString('xl/_rels/workbook.xml.rels', $xml . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  $z->addFromString('xl/styles.xml', $xml . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF8B2F9C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  $z->addFromString('xl/worksheets/sheet1.xml', $sheet);
  $z->close();
  header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  header('Content-Disposition: attachment; filename="rekap-surat-' . date('Y-m-d') . '.xlsx"');
  header('Content-Length: ' . filesize($tmp));
  readfile($tmp);
  @unlink($tmp);
  exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET' && $a !== 'login') { // CSRF: setiap permintaan tulis wajib membawa token sesi
  $tk = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
  if (empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $tk))
    fail('Sesi tidak valid atau sudah berakhir. Muat ulang halaman lalu coba lagi.', 403);
}

if ($a === 'revisi') { // daftar riwayat revisi file sebuah dokumen
  try {
    $uu = need();
    [$vs, $vp] = visDok($uu);
    $rid = (int) ($_GET['id'] ?? 0);
    if (!q('SELECT d.id FROM dokumen d WHERE d.id=? AND ' . $vs, array_merge([$rid], $vp))->fetch())
      fail('Dokumen tidak ditemukan.', 404);
    $rows = q('SELECT r.id,r.nomor_revisi,r.created_at,us.nama AS oleh FROM revisi_dokumen r LEFT JOIN users us ON us.id=r.diganti_oleh WHERE r.dokumen_id=? ORDER BY r.id DESC', [$rid])->fetchAll();
    out(['ok' => true, 'revisi' => array_map(fn($r) => ['id' => (int) $r['id'], 'no' => (int) $r['nomor_revisi'], 'tgl' => strtotime((string) $r['created_at']) * 1000, 'oleh' => $r['oleh']], $rows)]);
  } catch (Throwable $e) {
    fail('Terjadi kesalahan server.', 500);
  }
}
if ($a === 'cari') { // pencarian nomor, judul, asal/tujuan, keterangan, dan isi teks PDF (hanya dokumen yang boleh dilihat pengguna)
  try {
    $uu = need();
    $k = trim(str_replace(['%', '_'], '', (string) ($_GET['q'] ?? '')));
    if (mb_strlen($k) < 3)
      out(['ok' => true, 'ids' => []]);
    [$vs, $vp] = visDok($uu);
    $like = '%' . $k . '%';
    $rows = q('SELECT d.id FROM dokumen d WHERE ' . $vs . ' AND (d.nomor LIKE ? OR d.judul LIKE ? OR d.asal_tujuan LIKE ? OR d.keterangan LIKE ? OR d.isi_teks LIKE ?) ORDER BY d.id DESC', array_merge($vp, [$like, $like, $like, $like, $like]))->fetchAll();
    out(['ok' => true, 'ids' => array_map(fn($r) => (int) $r['id'], array_slice($rows, 0, 500))]);
  } catch (Throwable $e) {
    fail('Terjadi kesalahan server.', 500);
  }
}
if ($a === 'cetakdisp') { // lembar disposisi siap cetak (A4); id = salah satu baris disposisi dalam kelompok yang dimaksud
  try {
    $uu = need();
    $pid = (int) ($_GET['id'] ?? 0);
    $p0 = q('SELECT * FROM disposisi WHERE id=?', [$pid])->fetch();
    $dk = null;
    if ($p0) {
      [$vs, $vp] = visDok($uu);
      $dk = q('SELECT d.* FROM dokumen d WHERE d.id=? AND ' . $vs, array_merge([(int) $p0['dokumen_id']], $vp))->fetch();
    }
    if (!$p0 || !$dk) {
      http_response_code(404);
      exit('Disposisi tidak ditemukan');
    }
    $g = (int) ($p0['grup'] ?: $p0['id']);
    $rows = q('SELECT p.*, b.nama AS ke, a.nama AS dari FROM disposisi p LEFT JOIN users b ON b.id=p.ke_id LEFT JOIN users a ON a.id=p.dari_id WHERE p.dokumen_id=? AND (p.grup=? OR p.id=?) ORDER BY p.id', [(int) $p0['dokumen_id'], $g, $g])->fetchAll();
    if (in_array($uu['role'], ['admin', 'karyawan'], true) && !in_array((int) $uu['id'], array_map(fn($r) => (int) $r['ke_id'], $rows), true)) {
      http_response_code(403);
      exit('Akses ditolak');
    }
    $h = fn($v) => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    $tg = fn($v) => empty($v) ? '-' : date('d/m/Y', strtotime((string) $v));
    $kat = q('SELECT nama FROM kategori WHERE id=?', [(int) $dk['kategori_id']])->fetchColumn();
    $r0 = $rows[0];
    $ins = json_decode((string) ($r0['instruksi'] ?? ''), true) ?: [];
    $jn = ($dk['jenis_surat'] ?? 'masuk') === 'keluar' ? 'Surat Keluar' : 'Surat Masuk';
    $asalLbl = ($dk['jenis_surat'] ?? 'masuk') === 'keluar' ? 'Tujuan Surat' : 'Asal Surat';
    $b = '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Lembar Disposisi - ' . $h($dk['nomor']) . '</title><style>
      @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.45 "Times New Roman",serif;color:#000;margin:0;padding:18px}
      .kop{text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:10px}.kop b{font-size:18px;display:block}.kop small{font-size:12px}
      h2{text-align:center;margin:8px 0 12px;font-size:16px;letter-spacing:2px;text-decoration:underline}
      table{width:100%;border-collapse:collapse;margin-bottom:10px}td,th{border:1px solid #000;padding:5px 7px;vertical-align:top;text-align:left}
      th{background:#eee;width:30%}.ck{columns:2;border:1px solid #000;padding:6px 10px;margin-bottom:10px}.ck div{margin:2px 0}
      .ttd{display:flex;justify-content:flex-end;margin-top:14px}.ttd>div{width:230px;text-align:center}.ttd .sp{height:64px}
      .ft{margin-top:14px;font-size:11px;color:#444}.bar{margin-bottom:12px;text-align:right}.bar button{padding:7px 16px;font-size:14px;cursor:pointer}
      @media print{.bar{display:none}body{padding:0}}</style></head><body>
      <div class="bar"><button onclick="window.print()">Cetak / Simpan PDF</button></div>
      <div class="kop"><b>' . $h(NAMA_INSTANSI) . '</b><small>' . $h(ALAMAT_INSTANSI) . '</small></div>
      <h2>LEMBAR DISPOSISI</h2>
      <table><tr><th>No. Agenda</th><td>' . $h($dk['no_agenda'] ?? '-') . '</td></tr>
      <tr><th>Nomor Surat</th><td>' . $h($dk['nomor']) . '</td></tr>
      <tr><th>Jenis / Kategori</th><td>' . $h($jn) . ' / ' . $h($kat) . '</td></tr>
      <tr><th>Tanggal Surat</th><td>' . $tg($dk['tgl_surat']) . (($dk['jenis_surat'] ?? 'masuk') === 'masuk' ? ' &nbsp;|&nbsp; Diterima: ' . $tg($dk['tgl_terima'] ?? null) : '') . '</td></tr>
      <tr><th>' . $asalLbl . '</th><td>' . $h($dk['asal_tujuan'] ?? '-') . '</td></tr>
      <tr><th>Perihal</th><td>' . $h($dk['judul']) . '</td></tr>
      <tr><th>Lampiran</th><td>' . $h(($dk['lampiran'] ?? '') !== '' ? $dk['lampiran'] : '-') . '</td></tr>
      <tr><th>Kerahasiaan / Sifat</th><td>' . $h(ucfirst((string) ($dk['kerahasiaan'] ?? 'biasa'))) . ' / ' . $h(SIFAT_DISP[$r0['sifat'] ?? 'biasa'] ?? 'Biasa') . '</td></tr>
      <tr><th>Batas Waktu</th><td>' . $tg($r0['batas_waktu'] ?? null) . '</td></tr></table>
      <b>Instruksi:</b><div class="ck">';
    foreach (INSTRUKSI_DISP as $i)
      $b .= '<div>' . (in_array($i, $ins, true) ? '&#9745;' : '&#9744;') . ' ' . $h($i) . '</div>';
    $b .= '</div><b>Diteruskan kepada:</b><table><tr><th style="width:28%">Nama</th><th style="width:16%">Status</th><th>Tanggapan / Laporan tindak lanjut</th></tr>';
    $stl = ['baru' => 'Baru', 'dibaca' => 'Dibaca', 'diproses' => 'Diproses', 'selesai' => 'Selesai', 'batal' => 'Dibatalkan'];
    foreach ($rows as $r)
      $b .= '<tr><td>' . $h($r['ke'] ?? '(akun dihapus)') . '</td><td>' . $h($stl[$r['status']] ?? $r['status']) . '</td><td>' . $h($r['tanggapan'] ?? '') . '</td></tr>';
    $b .= '</table><b>Catatan / arahan:</b><table><tr><td style="height:46px">' . $h($r0['catatan'] ?? '') . '</td></tr></table>
      <div class="ttd"><div>' . $tg($r0['created_at']) . '<br>Pemberi disposisi,<div class="sp"></div><b><u>' . $h($r0['dari'] ?? '(akun dihapus)') . '</u></b></div></div>
      <div class="ft">Dicetak oleh ' . $h($uu['nama']) . ' pada ' . date('d/m/Y H:i') . ' &middot; Dokumen dihasilkan oleh sistem E-Surat.</div></body></html>';
    logAkt('Cetak disposisi', 'No. ' . $dk['nomor'], $uu);
    header('Content-Type: text/html; charset=utf-8');
    echo $b;
    exit;
  } catch (Throwable $e) {
    http_response_code(500);
    exit('Terjadi kesalahan server.');
  }
}
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$s = fn($k) => trim((string) ($in[$k] ?? ''));
try {
  switch ($a) {

    case 'login':
      if (!(int) q('SELECT COUNT(*) FROM users')->fetchColumn()) // akun awal: superadmin / admin123 (wajib diganti saat login pertama)
        q('INSERT INTO users(nama,username,password_hash,role,aktif,wajib_ganti) VALUES(?,?,?,?,1,1)', ['Super Admin', 'superadmin', password_hash('admin123', PASSWORD_DEFAULT), 'superadmin']);
      // pembatasan percobaan login per alamat IP (selain penguncian per akun)
      $ip = ipKlien();
      q('DELETE FROM login_percobaan WHERE waktu<?', [date('Y-m-d H:i:s', time() - 900)]);
      if ((int) q('SELECT COUNT(*) FROM login_percobaan WHERE ip=? AND waktu>=?', [$ip, date('Y-m-d H:i:s', time() - 300)])->fetchColumn() >= 15)
        fail('Terlalu banyak percobaan login dari jaringan Anda. Coba lagi beberapa menit lagi.', 429);
      $u = q('SELECT * FROM users WHERE username=? AND aktif=1', [$s('username')])->fetch();
      if ($u && !empty($u['kunci_sampai']) && strtotime((string) $u['kunci_sampai']) > time())
        fail('Akun terkunci sementara karena terlalu banyak percobaan gagal. Coba lagi sekitar ' . max(1, (int) ceil((strtotime((string) $u['kunci_sampai']) - time()) / 60)) . ' menit lagi.', 429);
      if (!$u || !password_verify((string) ($in['password'] ?? ''), $u['password_hash'])) {
        if ($u) {
          $g = (int) ($u['gagal'] ?? 0) + 1; // 5 kali salah = terkunci 5 menit
          if ($g >= 5)
            q('UPDATE users SET gagal=0,kunci_sampai=? WHERE id=?', [date('Y-m-d H:i:s', time() + 300), $u['id']]);
          else
            q('UPDATE users SET gagal=? WHERE id=?', [$g, $u['id']]);
        }
        q('INSERT INTO login_percobaan(ip,waktu) VALUES(?,?)', [$ip, date('Y-m-d H:i:s')]);
        logAktNama('Login gagal', 'Username "' . mb_substr($s('username'), 0, 50) . '" dari IP ' . $ip, $u ? $u['nama'] : '-');
        fail('Username/password salah atau akun nonaktif.');
      }
      q('UPDATE users SET gagal=0,kunci_sampai=NULL WHERE id=?', [$u['id']]);
      $pl = (string) ($in['password'] ?? ''); // password lemah / bawaan -> wajib diganti
      if (strlen($pl) < 8 || !preg_match('/[A-Za-z]/', $pl) || !preg_match('/\d/', $pl) || in_array(strtolower($pl), ['admin123', 'password123', '12345678'], true))
        q('UPDATE users SET wajib_ganti=1 WHERE id=?', [$u['id']]);
      session_regenerate_id(true);
      $_SESSION['uid'] = (int) $u['id'];
      $_SESSION['csrf'] = bin2hex(random_bytes(16));
      $_SESSION['last'] = time();
      logAkt('Login', '', $u);
      out(['ok' => true]);

    case 'logout':
      logAkt('Logout', '');
      session_destroy();
      out(['ok' => true]);

    case 'data':
      $u = need();
      $me = (int) $u['id'];
      if (empty($_SESSION['csrf']))
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
      $us = array_map(function ($x) use ($u, $me) {
        $x['id'] = (int) $x['id'];
        $x['aktif'] = (int) $x['aktif'] === 1;
        return ($u['role'] !== 'superadmin' && $x['id'] !== $me) ? ($u['role'] === 'manajer' ? ['id' => $x['id'], 'nama' => $x['nama'], 'role' => $x['role'], 'aktif' => $x['aktif']] : ['id' => $x['id'], 'nama' => $x['nama']]) : $x;
      }, q('SELECT id,nama,username,role,aktif FROM users ORDER BY id')->fetchAll());
      $ks = array_map(fn($k) => ['id' => (int) $k['id'], 'nama' => $k['nama']], q('SELECT id,nama FROM kategori ORDER BY id')->fetchAll());
      $rv = [];
      foreach (q('SELECT dokumen_id, COUNT(*) AS n FROM revisi_dokumen GROUP BY dokumen_id')->fetchAll() as $rr)
        $rv[(int) $rr['dokumen_id']] = (int) $rr['n'];
      $ds = array_map(
        fn($d) => [
          'id' => (int) $d['id'],
          'nomor' => $d['nomor'],
          'judul' => $d['judul'],
          'kategori_id' => (int) $d['kategori_id'],
          'keterangan' => $d['keterangan'],
          'status' => $d['status'],
          'catatan' => $d['catatan'],
          'jenis' => $d['jenis_surat'] ?? 'masuk',
          'kerahasiaan' => $d['kerahasiaan'] ?? 'biasa',
          'tgl_surat' => empty($d['tgl_surat']) ? null : substr((string) $d['tgl_surat'], 0, 10),
          'asal_tujuan' => $d['asal_tujuan'] ?? '',
          'lampiran' => $d['lampiran'] ?? '',
          'tgl_terima' => empty($d['tgl_terima']) ? null : substr((string) $d['tgl_terima'], 0, 10),
          'no_agenda' => $d['no_agenda'] ?? '',
          'status_kirim' => $d['status_kirim'] ?? 'belum',
          'tgl_kirim' => empty($d['tgl_kirim']) ? null : substr((string) $d['tgl_kirim'], 0, 10),
          'ket_kirim' => $d['ket_kirim'] ?? '',
          'rev' => $rv[(int) $d['id']] ?? 0,
          'dibaca' => (int) ($d['dibaca'] ?? 1) === 1,
          'dibuat' => $d['dibuat_oleh'] === null ? null : (int) $d['dibuat_oleh'],
          'tgl' => strtotime($d['created_at']) * 1000
        ],
        docsVisible($u)
      );
      [$avs, $avp] = visDok($u); // arsip mengikuti aturan visibilitas dokumen (draft & rahasia tetap terlindungi)
      $ars = array_map(fn($r) => [
        'id' => (int) $r['id'],
        'dokumen_id' => (int) $r['dokumen_id'],
        'lokasi' => $r['lokasi'],
        'retensi' => $r['retensi'] === null ? null : (int) $r['retensi'],
        'keterangan' => $r['keterangan'],
        'oleh' => $r['oleh'],
        'tgl' => strtotime($r['created_at']) * 1000
      ], q('SELECT a.*, us.nama AS oleh FROM arsip a JOIN dokumen d ON d.id=a.dokumen_id LEFT JOIN users us ON us.id=a.diarsipkan_oleh WHERE ' . $avs . ' ORDER BY a.id DESC', $avp)->fetchAll());
      $dq = 'SELECT p.*, dk.nomor AS nomor, dk.judul AS judul, dk.jenis_surat AS jenis, dk.kerahasiaan AS ker, dk.status AS status_dok, a.nama AS dari, b.nama AS ke FROM disposisi p JOIN dokumen dk ON dk.id=p.dokumen_id LEFT JOIN users a ON a.id=p.dari_id LEFT JOIN users b ON b.id=p.ke_id';
      $dr = "dk.dihapus_pada IS NULL AND (dk.status<>'draft' OR dk.dibuat_oleh=?)"; // disposisi atas draft milik orang lain tidak ditampilkan (kecuali super admin)
      $rowsD = $u['role'] === 'superadmin' ? q($dq . ' WHERE dk.dihapus_pada IS NULL ORDER BY p.id DESC')->fetchAll() : ($u['role'] === 'manajer' ? q($dq . ' WHERE ' . $dr . ' ORDER BY p.id DESC', [$me])->fetchAll() : q($dq . ' WHERE p.ke_id=? AND ' . $dr . ' ORDER BY p.id DESC', [$me, $me])->fetchAll());
      $ms = fn($v) => empty($v) ? null : strtotime((string) $v) * 1000;
      $dsp = [];
      foreach ($rowsD as $rw)
        $dsp[] = [
          'id' => (int) $rw['id'],
          'grup' => (int) ($rw['grup'] ?: $rw['id']), // disposisi lama (tanpa grup) berdiri sendiri
          'dokumen_id' => (int) $rw['dokumen_id'],
          'nomor' => $rw['nomor'],
          'judul' => $rw['judul'],
          'jenis' => $rw['jenis'] ?? 'masuk',
          'ker' => $rw['ker'] ?? 'biasa',
          'dari_id' => $rw['dari_id'] === null ? null : (int) $rw['dari_id'],
          'dari' => $rw['dari'],
          'ke_id' => (int) $rw['ke_id'],
          'ke' => $rw['ke'],
          'instruksi' => json_decode((string) ($rw['instruksi'] ?? ''), true) ?: [],
          'sifat' => $rw['sifat'] ?? 'biasa',
          'batas' => empty($rw['batas_waktu']) ? null : substr((string) $rw['batas_waktu'], 0, 10),
          'catatan' => $rw['catatan'],
          'tanggapan' => $rw['tanggapan'] ?? null,
          'status' => $rw['status'],
          'tgl' => strtotime($rw['created_at']) * 1000,
          'dibaca_pada' => $ms($rw['dibaca_pada'] ?? null),
          'selesai_pada' => $ms($rw['selesai_pada'] ?? null)
        ];
      $bi = $u['role'] === 'superadmin' ? (int) q("SELECT COUNT(*) FROM dokumen WHERE isi_teks IS NULL AND dihapus_pada IS NULL")->fetchColumn() : 0;
      out(['ok' => true, 'csrf' => $_SESSION['csrf'], 'belum_indeks' => $bi, 'me' => ['id' => $me, 'nama' => $u['nama'], 'role' => $u['role'], 'wajib_ganti' => !empty($u['wajib_ganti'])], 'db' => ['users' => $us, 'kategori' => $ks, 'dokumen' => $ds, 'disposisi' => $dsp, 'arsip' => $ars], 'instansi' => ['nama' => NAMA_INSTANSI, 'alamat' => ALAMAT_INSTANSI], 'opsi_disp' => ['instruksi' => INSTRUKSI_DISP, 'sifat' => SIFAT_DISP]]);

    case 'simpan': // admin: tambah / edit dokumen + upload PDF
      $u = need(['admin', 'karyawan']); // admin: semua dokumen; karyawan: hanya dokumen miliknya
      if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0)
        fail('Ukuran upload melebihi batas server (cek post_max_size di php.ini).');
      $id = (int) ($_POST['id'] ?? 0);
      $d = null;
      if ($id) {
        $d = q('SELECT * FROM dokumen WHERE id=? AND dihapus_pada IS NULL', [$id])->fetch();
        if (!$d || $d['status'] === 'disetujui')
          fail('Dokumen tidak dapat diedit.');
        if ($d['status'] === 'draft' && (int) $d['dibuat_oleh'] !== (int) $u['id'])
          fail('Dokumen draft hanya dapat dilihat dan diubah oleh pembuatnya.', 403);
        if ($u['role'] === 'karyawan' && (int) $d['dibuat_oleh'] !== (int) $u['id'])
          fail('Karyawan hanya dapat mengedit dokumen miliknya sendiri.', 403);
        if (($d['kerahasiaan'] ?? '') === 'rahasia' && (int) $d['dibuat_oleh'] !== (int) $u['id'])
          fail('Dokumen rahasia hanya dapat diubah oleh pembuatnya.', 403);
      }
      $nomor = trim($_POST['nomor'] ?? '');
      $judul = trim($_POST['judul'] ?? '');
      $kid = (int) ($_POST['kategori'] ?? 0);
      if ($nomor === '')
        fail('Nomor dokumen wajib diisi lengkap sesuai nomor surat.');
      if (!$judul || !$kid)
        fail('Judul dan kategori wajib diisi.');
      $tg = $_POST['tgl_surat'] ?? '';
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tg) || !checkdate((int) substr($tg, 5, 2), (int) substr($tg, 8, 2), (int) substr($tg, 0, 4)))
        fail('Tanggal surat tidak valid.');
      // Nomor wajib lengkap; dokumen lama yang nomornya tidak diubah tetap boleh disimpan
      if (!($d && trim((string) $d['nomor']) === $nomor && ($d['jenis_surat'] ?? '') === (($_POST['jenis'] ?? '') === 'keluar' ? 'keluar' : 'masuk')) && ($err = cekNomorLengkap($nomor, $tg, ($_POST['jenis'] ?? '') === 'keluar' ? 'keluar' : 'masuk')))
        fail($err);
      // Karyawan tidak boleh memilih kerahasiaan "Rahasia" (kecuali dokumen itu memang sudah rahasia)
      if ($u['role'] === 'karyawan' && ($_POST['kerahasiaan'] ?? '') === 'rahasia' && !($d && ($d['kerahasiaan'] ?? '') === 'rahasia'))
        fail('Karyawan tidak dapat memilih kerahasiaan Rahasia. Pilih Biasa atau Penting.', 403);
      // Aturan nomor SURAT KELUAR: nomor yang sudah dipakai tidak bisa dipakai lagi pada bulan & tahun yang sama.
      // Setelah berganti bulan/tahun nomor boleh dipakai kembali. Surat masuk tidak dibatasi.
      if (($_POST['jenis'] ?? '') === 'keluar') {
        $awal = substr($tg, 0, 7) . '-01';
        $akhir = date('Y-m-d', strtotime($awal . ' +1 month'));
        $pakai = (int) q("SELECT COUNT(*) FROM dokumen WHERE jenis_surat='keluar' AND LOWER(nomor)=LOWER(?) AND tgl_surat>=? AND tgl_surat<? AND id<>?", [$nomor, $awal, $akhir, $id])->fetchColumn();
        if ($pakai > 0)
          fail('Nomor surat keluar "' . $nomor . '" sudah digunakan pada bulan ' . date('m/Y', strtotime($awal)) . '. Gunakan nomor lain atau ubah tanggal surat ke bulan/tahun berikutnya.');
      }
      $asal = mb_substr(trim((string) ($_POST['asal_tujuan'] ?? '')), 0, 150);
      $lamp = mb_substr(trim((string) ($_POST['lampiran'] ?? '')), 0, 100);
      $jn0 = ($_POST['jenis'] ?? '') === 'keluar' ? 'keluar' : 'masuk';
      if ($asal === '' && !$d)
        fail(($jn0 === 'keluar' ? 'Tujuan surat' : 'Asal surat (pengirim)') . ' wajib diisi.');
      $tt = null;
      if ($jn0 === 'masuk') {
        $tt = trim((string) ($_POST['tgl_terima'] ?? ''));
        $ttEks = $tt !== '';
        if (!$ttEks)
          $tt = ($d && !empty($d['tgl_terima'])) ? substr((string) $d['tgl_terima'], 0, 10) : date('Y-m-d');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tt) || !checkdate((int) substr($tt, 5, 2), (int) substr($tt, 8, 2), (int) substr($tt, 0, 4)))
          fail('Tanggal terima tidak valid.');
        if ($ttEks && $tt < $tg)
          fail('Tanggal terima tidak boleh lebih awal dari tanggal surat.');
      }
      $f = $_FILES['file'] ?? null;
      $file = $d['nama_file'] ?? null;
      $new = null;
      if ($f && $f['error'] !== UPLOAD_ERR_NO_FILE) {
        if ($f['error'] !== UPLOAD_ERR_OK)
          fail('Upload gagal (cek upload_max_filesize di php.ini).');
        if ($f['size'] > MAX_MB * 1048576)
          fail('Ukuran maksimal ' . MAX_MB . ' MB.');
        if (
          strtolower(pathinfo($f['name'], PATHINFO_EXTENSION)) !== 'pdf' || (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) !== 'application/pdf'
          || file_get_contents($f['tmp_name'], false, null, 0, 5) !== '%PDF-'
        )
          fail('Hanya file PDF yang diizinkan.');
        $new = bin2hex(random_bytes(16)) . '.pdf';
      } elseif (!$d)
        fail('File PDF wajib diunggah.');
      $teks = null;
      $nrev = 0;
      if ($new) {
        if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . $new))
          fail('Gagal menyimpan file ke folder uploads. Periksa izin folder.', 500);
        if ($d) { // file lama disimpan sebagai riwayat revisi (tidak dihapus)
          $nrev = (int) q('SELECT COALESCE(MAX(nomor_revisi),0) FROM revisi_dokumen WHERE dokumen_id=?', [$id])->fetchColumn() + 1;
          q('INSERT INTO revisi_dokumen(dokumen_id,nomor_revisi,nama_file,diganti_oleh,created_at) VALUES(?,?,?,?,?)', [$id, $nrev, $d['nama_file'], $u['id'], date('Y-m-d H:i:s')]);
        }
        $file = $new;
        $teks = indeksPdf($new);
      }
      $st = ($_POST['status'] ?? '') === 'diajukan' ? 'diajukan' : 'draft';
      $ket = $_POST['keterangan'] ?? '';
      $jn = ($_POST['jenis'] ?? '') === 'keluar' ? 'keluar' : 'masuk';
      $kr = in_array($_POST['kerahasiaan'] ?? '', ['biasa', 'rahasia', 'penting'], true) ? $_POST['kerahasiaan'] : 'biasa';
      if ($d) {
        $set = 'nomor=?,judul=?,kategori_id=?,keterangan=?,nama_file=?,status=?,jenis_surat=?,tgl_surat=?,kerahasiaan=?,asal_tujuan=?,lampiran=?,tgl_terima=?,catatan=NULL,dibaca=1';
        $par = [$nomor, $judul, $kid, $ket, $file, $st, $jn, $tg, $kr, $asal, $lamp, $tt];
        if ($teks !== null) {
          $set .= ',isi_teks=?';
          $par[] = $teks;
        }
        if (($d['jenis_surat'] ?? 'masuk') !== $jn || empty($d['no_agenda'])) {
          $set .= ',no_agenda=?';
          $par[] = noAgendaBaru($jn);
        }
        $par[] = $id;
        q('UPDATE dokumen SET ' . $set . ' WHERE id=?', $par);
        logAkt('Edit dokumen', 'No. ' . $nomor . ' - ' . $judul . ($nrev ? ' (file diganti, revisi ke-' . $nrev . ' tersimpan)' : ''), $u);
      } else {
        q('INSERT INTO dokumen(nomor,judul,kategori_id,keterangan,nama_file,status,jenis_surat,tgl_surat,kerahasiaan,dibuat_oleh,created_at,asal_tujuan,lampiran,tgl_terima,no_agenda,isi_teks) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [$nomor, $judul, $kid, $ket, $file, $st, $jn, $tg, $kr, $u['id'], date('Y-m-d H:i:s'), $asal, $lamp, $tt, noAgendaBaru($jn), $teks]);
        logAkt('Upload dokumen', 'No. ' . $nomor . ' - ' . $judul . ' (surat ' . $jn . ')', $u);
      }
      out(['ok' => true]);

    case 'del': // super admin: pindahkan dokumen ke tempat sampah (file tidak dihapus; masih bisa dipulihkan)
      $u = need(['superadmin']);
      $did = (int) ($in['id'] ?? 0);
      $d = q('SELECT status,nomor,judul FROM dokumen WHERE id=? AND dihapus_pada IS NULL', [$did])->fetch();
      if (!$d)
        fail('Dokumen tidak ditemukan.');
      if ($d['status'] === 'disetujui')
        fail('Dokumen yang sudah disetujui tidak dapat dihapus. Minta manajer membatalkan persetujuan terlebih dahulu.');
      q('UPDATE dokumen SET dihapus_pada=?,dihapus_oleh=? WHERE id=?', [date('Y-m-d H:i:s'), $u['id'], $did]);
      logAkt('Hapus dokumen', 'No. ' . $d['nomor'] . ' - ' . $d['judul'] . ' (dipindah ke tempat sampah)', $u);
      out(['ok' => true]);

    case 'sampah': // super admin: daftar dokumen di tempat sampah
      need(['superadmin']);
      $o = array_map(fn($r) => ['id' => (int) $r['id'], 'nomor' => $r['nomor'], 'judul' => $r['judul'], 'jenis' => $r['jenis_surat'], 'tgl' => strtotime((string) $r['dihapus_pada']) * 1000, 'oleh' => $r['oleh']], q('SELECT d.id,d.nomor,d.judul,d.jenis_surat,d.dihapus_pada,us.nama AS oleh FROM dokumen d LEFT JOIN users us ON us.id=d.dihapus_oleh WHERE d.dihapus_pada IS NOT NULL ORDER BY d.dihapus_pada DESC')->fetchAll());
      out(['ok' => true, 'sampah' => $o]);

    case 'pulihkan':
      $u = need(['superadmin']);
      $did = (int) ($in['id'] ?? 0);
      $d = q('SELECT nomor,judul FROM dokumen WHERE id=? AND dihapus_pada IS NOT NULL', [$did])->fetch();
      if (!$d)
        fail('Dokumen tidak ada di tempat sampah.');
      q('UPDATE dokumen SET dihapus_pada=NULL,dihapus_oleh=NULL WHERE id=?', [$did]);
      logAkt('Pulihkan dokumen', 'No. ' . $d['nomor'] . ' - ' . $d['judul'], $u);
      out(['ok' => true]);

    case 'hapuspermanen': // hanya untuk dokumen yang sudah ada di tempat sampah
      $u = need(['superadmin']);
      $did = (int) ($in['id'] ?? 0);
      $d = q('SELECT nama_file,nomor,judul FROM dokumen WHERE id=? AND dihapus_pada IS NOT NULL', [$did])->fetch();
      if (!$d)
        fail('Hanya dokumen di tempat sampah yang dapat dihapus permanen.');
      foreach (q('SELECT nama_file FROM revisi_dokumen WHERE dokumen_id=?', [$did])->fetchAll() as $rv)
        @unlink(UPLOAD_DIR . $rv['nama_file']);
      @unlink(UPLOAD_DIR . $d['nama_file']);
      q('DELETE FROM revisi_dokumen WHERE dokumen_id=?', [$did]);
      q('DELETE FROM disposisi WHERE dokumen_id=?', [$did]);
      q('DELETE FROM arsip WHERE dokumen_id=?', [$did]);
      q('DELETE FROM dokumen WHERE id=?', [$did]);
      logAkt('Hapus permanen', 'No. ' . $d['nomor'] . ' - ' . $d['judul'], $u);
      out(['ok' => true]);

    case 'indeksulang': // super admin: isi indeks pencarian teks PDF untuk dokumen lama (maks. 30 dokumen per permintaan)
      need(['superadmin']);
      $stm = q('SELECT id,nama_file FROM dokumen WHERE isi_teks IS NULL AND dihapus_pada IS NULL ORDER BY id');
      $kerja = [];
      while (count($kerja) < 30 && ($rw = $stm->fetch()))
        $kerja[] = $rw;
      $stm->closeCursor();
      foreach ($kerja as $rw)
        q('UPDATE dokumen SET isi_teks=? WHERE id=?', [is_file(UPLOAD_DIR . $rw['nama_file']) ? indeksPdf($rw['nama_file']) : ' ', (int) $rw['id']]);
      out(['ok' => true, 'sisa' => (int) q('SELECT COUNT(*) FROM dokumen WHERE isi_teks IS NULL AND dihapus_pada IS NULL')->fetchColumn()]);

    case 'decide': // manajer: setujui / tolak dokumen berstatus diajukan
      $u = need(['manajer']);
      $st = $s('status');
      if (!in_array($st, ['disetujui', 'ditolak'], true))
        fail('Status tidak valid.');
      $did = (int) ($in['id'] ?? 0);
      $n = q("UPDATE dokumen SET status=?,catatan=?,diputuskan_oleh=?,dibaca=0 WHERE id=? AND status='diajukan' AND dihapus_pada IS NULL", [$st, mb_substr($s('catatan'), 0, 255), $u['id'], $did])->rowCount();
      if (!$n)
        fail('Dokumen tidak berstatus diajukan.');
      $dn = q('SELECT nomor FROM dokumen WHERE id=?', [$did])->fetchColumn();
      logAkt($st === 'disetujui' ? 'Setujui dokumen' : 'Tolak dokumen', 'No. ' . $dn . ($s('catatan') !== '' ? ' - ' . $s('catatan') : ''), $u);
      out(['ok' => true]);

    case 'batal': // manajer: batalkan persetujuan -> status kembali ke diajukan
      $u = need(['manajer']);
      $did = (int) ($in['id'] ?? 0);
      $n = q("UPDATE dokumen SET status='diajukan',catatan=NULL,diputuskan_oleh=NULL,dibaca=0 WHERE id=? AND status='disetujui' AND dihapus_pada IS NULL", [$did])->rowCount();
      if (!$n)
        fail('Dokumen tidak berstatus disetujui.');
      logAkt('Batal persetujuan', 'No. ' . q('SELECT nomor FROM dokumen WHERE id=?', [$did])->fetchColumn(), $u);
      out(['ok' => true]);

    case 'adduser':
      $u = need(['superadmin']);
      $r = $s('role');
      if (!in_array($r, ['admin', 'manajer', 'karyawan'], true) || !$s('nama') || !$s('username'))
        fail('Data tidak lengkap.');
      if (used($s('username')))
        fail('Username sudah dipakai.');
      q('INSERT INTO users(nama,username,password_hash,role,aktif,wajib_ganti) VALUES(?,?,?,?,1,1)', [$s('nama'), $s('username'), pw((string) ($in['password'] ?? '')), $r]);
      logAkt('Tambah akun', $s('username') . ' (' . $r . ') - wajib ganti password saat login pertama', $u);
      out(['ok' => true]);

    case 'setrole':
      $u = need(['superadmin']);
      if (!in_array($s('role'), ['admin', 'manajer', 'karyawan'], true))
        fail('Role tidak valid.');
      $tu = q('SELECT username FROM users WHERE id=?', [(int) ($in['id'] ?? 0)])->fetchColumn();
      q("UPDATE users SET role=? WHERE id=? AND role<>'superadmin'", [$s('role'), (int) ($in['id'] ?? 0)]);
      logAkt('Ubah role akun', $tu . ' menjadi ' . $s('role'), $u);
      out(['ok' => true]);

    case 'toggle':
      $u = need(['superadmin']);
      $tu = q('SELECT username,aktif FROM users WHERE id=?', [(int) ($in['id'] ?? 0)])->fetch();
      q("UPDATE users SET aktif=1-aktif WHERE id=? AND role<>'superadmin'", [(int) ($in['id'] ?? 0)]);
      if ($tu)
        logAkt((int) $tu['aktif'] ? 'Nonaktifkan akun' : 'Aktifkan akun', $tu['username'], $u);
      out(['ok' => true]);

    case 'deluser':
      $u = need(['superadmin']);
      $id = (int) ($in['id'] ?? 0);
      $t = q('SELECT role,username FROM users WHERE id=?', [$id])->fetch();
      if (!$t || $t['role'] === 'superadmin' || $id === (int) $u['id'])
        fail('Akun ini tidak dapat dihapus.');
      logAkt('Hapus akun', $t['username'] . ' (' . $t['role'] . ')', $u);
      q('UPDATE dokumen SET dibuat_oleh=NULL WHERE dibuat_oleh=?', [$id]);
      q('UPDATE dokumen SET diputuskan_oleh=NULL WHERE diputuskan_oleh=?', [$id]);
      q('DELETE FROM disposisi WHERE ke_id=?', [$id]);
      q('UPDATE disposisi SET dari_id=NULL WHERE dari_id=?', [$id]);
      q('UPDATE arsip SET diarsipkan_oleh=NULL WHERE diarsipkan_oleh=?', [$id]);
      q('DELETE FROM users WHERE id=?', [$id]);
      out(['ok' => true]);

    case 'saveuser':
      $u = need(['superadmin']);
      $id = (int) ($in['id'] ?? 0);
      $t = q('SELECT * FROM users WHERE id=?', [$id])->fetch();
      if (!$t || !$s('nama') || !$s('username'))
        fail('Data tidak lengkap.');
      if (used($s('username'), $id))
        fail('Username sudah dipakai.');
      $r = ($t['role'] !== 'superadmin' && in_array($s('role'), ['admin', 'manajer', 'karyawan'], true)) ? $s('role') : $t['role'];
      $h = $s('password') !== '' ? pw($s('password')) : $t['password_hash'];
      q('UPDATE users SET nama=?,username=?,role=?,password_hash=?,wajib_ganti=? WHERE id=?', [$s('nama'), $s('username'), $r, $h, $s('password') !== '' ? 1 : (int) ($t['wajib_ganti'] ?? 0), $id]);
      logAkt('Ubah akun', $s('username') . ' (' . $r . ')' . ($s('password') !== '' ? ' - password direset, wajib diganti saat login berikutnya' : ''), $u);
      out(['ok' => true]);

    case 'saveakun': // semua akun: edit akun sendiri
      $u = need();
      if (!$s('nama') || !$s('username'))
        fail('Data tidak lengkap.');
      if (used($s('username'), (int) $u['id']))
        fail('Username sudah dipakai.');
      $h = $u['password_hash'];
      $ganti = ($in['baru'] ?? '') !== '';
      if (!empty($u['wajib_ganti']) && !$ganti)
        fail('Anda wajib mengganti password sebelum dapat menggunakan aplikasi.');
      if ($ganti) {
        if (!password_verify((string) ($in['lama'] ?? ''), $h))
          fail('Password lama salah.');
        if ((string) $in['baru'] === (string) ($in['lama'] ?? ''))
          fail('Password baru tidak boleh sama dengan password lama.');
        $h = pw((string) $in['baru']);
      }
      q('UPDATE users SET nama=?,username=?,password_hash=?,wajib_ganti=? WHERE id=?', [$s('nama'), $s('username'), $h, $ganti ? 0 : (int) ($u['wajib_ganti'] ?? 0), $u['id']]);
      logAkt($ganti ? 'Ganti password' : 'Ubah profil', $s('username'), $u);
      out(['ok' => true]);

    case 'delkat': // super admin: hapus kategori (hanya jika belum dipakai dokumen)
      $u = need(['superadmin']);
      $id = (int) ($in['id'] ?? 0);
      $n = (int) q('SELECT COUNT(*) FROM dokumen WHERE kategori_id=?', [$id])->fetchColumn();
      if ($n > 0)
        fail("Kategori masih dipakai oleh $n dokumen sehingga tidak dapat dihapus.");
      $kn = q('SELECT nama FROM kategori WHERE id=?', [$id])->fetchColumn();
      q('DELETE FROM kategori WHERE id=?', [$id]);
      logAkt('Hapus kategori', (string) $kn, $u);
      out(['ok' => true]);

    case 'addkat':
      $u = need(['superadmin']);
      if (!$s('nama'))
        fail('Nama kategori wajib diisi.');
      if ((int) q('SELECT COUNT(*) FROM kategori WHERE nama=?', [$s('nama')])->fetchColumn())
        fail('Kategori sudah ada.');
      q('INSERT INTO kategori(nama) VALUES(?)', [$s('nama')]);
      logAkt('Tambah kategori', $s('nama'), $u);
      out(['ok' => true]);

    case 'tandabaca': // admin/karyawan: tandai keputusan atas dokumen miliknya sudah dibaca
      $u = need(['admin', 'karyawan']);
      q('UPDATE dokumen SET dibaca=1 WHERE dibuat_oleh=?', [$u['id']]);
      out(['ok' => true]);

    case 'nomorbaru': // nomor otomatis: 001/PO-IM/X/2026 = urut/kode kategori-kode perusahaan (dari kop surat)/bulan/tahun; urut per jenis surat, bulan, dan tahun
      need(['admin', 'karyawan']);
      $tg = $_GET['tgl'] ?? '';
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tg) || !checkdate((int) substr($tg, 5, 2), (int) substr($tg, 8, 2), (int) substr($tg, 0, 4)))
        fail('Tanggal surat tidak valid.');
      $kt = q('SELECT nama FROM kategori WHERE id=?', [(int) ($_GET['kategori'] ?? 0)])->fetch();
      if (!$kt)
        fail('Pilih kategori surat terlebih dahulu.');
      $jn = ($_GET['jenis'] ?? '') === 'keluar' ? 'keluar' : 'masuk';
      $kp = kodePerusahaan($_GET['perusahaan'] ?? '');
      if ($kp === '')
        fail('Isi nama perusahaan (kop surat) terlebih dahulu, atau pilih PDF agar kop surat terbaca.');
      $kode = kodeKategori($kt['nama']) . '-' . $kp;
      $rom = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
      $bl = (int) substr($tg, 5, 2);
      $th = (int) substr($tg, 0, 4);
      // Surat keluar: urutan melanjutkan nomor terbesar yang sudah terinput (semua dokumen, termasuk draft) pada tahun yang sama, tidak kembali ke 001 tiap bulan.
      // Surat masuk: urut per bulan.
      $pakai = [];
      $mx = 0;
      foreach (q('SELECT nomor,tgl_surat FROM dokumen WHERE jenis_surat=?', [$jn])->fetchAll() as $rw) {
        $nm = strtolower(trim((string) $rw['nomor']));
        $pakai[] = $nm;
        $sg = array_map('trim', explode('/', $nm));
        $cn = count($sg);
        if (!preg_match('/^(\d+)/', $sg[0], $m0))
          continue;
        $thn = preg_match('/^(19|20)\d{2}$/', $sg[$cn - 1]) ? (int) $sg[$cn - 1] : (int) substr((string) $rw['tgl_surat'], 0, 4);
        if ($jn === 'keluar') {
          if ($thn === $th)
            $mx = max($mx, (int) $m0[1]);
        } elseif ($cn >= 4 && bulanNo($sg[$cn - 2]) === $bl && $thn === $th)
          $mx = max($mx, (int) $m0[1]);
      }
      $n = $mx + 1;
      do {
        $cand = sprintf('%03d/%s/%s/%d', $n++, $kode, $rom[$bl], $th);
      } while (in_array(strtolower($cand), $pakai, true));
      out(['ok' => true, 'nomor' => $cand]);

    case 'bacasurat': // baca nama perusahaan dari kop surat PDF (surat masuk maupun keluar)
      need(['admin', 'karyawan']);
      $f = $_FILES['file'] ?? null;
      if (!$f || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > MAX_MB * 1048576 || file_get_contents($f['tmp_name'], false, null, 0, 5) !== '%PDF-')
        fail('File PDF tidak valid.');
      $nm = cariKop(pdfTeks($f['tmp_name']));
      out(['ok' => true, 'nama' => $nm, 'kode' => kodePerusahaan($nm)]);

    case 'adddisp': // manajer: disposisikan surat (masuk maupun keluar, selain draft) ke satu atau beberapa akun admin/karyawan
      $u = need(['manajer']);
      $did = (int) ($in['dokumen_id'] ?? 0);
      $dk = q('SELECT jenis_surat,status,dibuat_oleh,nomor FROM dokumen WHERE id=? AND dihapus_pada IS NULL', [$did])->fetch();
      if (!$dk)
        fail('Dokumen tidak ditemukan.');
      if ($dk['status'] === 'draft')
        fail('Dokumen berstatus draft belum dapat didisposisikan.');
      $ids = $in['ke_ids'] ?? [];
      $ids = array_values(array_unique(array_filter(array_map('intval', is_array($ids) ? $ids : []), fn($x) => $x > 0)));
      if (!$ids)
        fail('Pilih minimal satu penerima disposisi.');
      if (count($ids) > 30)
        fail('Penerima terlalu banyak (maksimal 30 akun).');
      foreach ($ids as $ke) {
        $tj = q('SELECT role FROM users WHERE id=? AND aktif=1', [$ke])->fetch();
        if (!$tj || !in_array($tj['role'], ['admin', 'karyawan'], true))
          fail('Penerima disposisi harus akun admin atau karyawan yang aktif.');
      }
      $ins = $in['instruksi'] ?? [];
      $ins = is_array($ins) ? array_values(array_unique(array_map('strval', $ins))) : [];
      if (!$ins)
        fail('Pilih minimal satu instruksi disposisi.');
      foreach ($ins as $i)
        if (!in_array($i, INSTRUKSI_DISP, true))
          fail('Instruksi disposisi tidak valid.');
      $ins = array_values(array_filter(INSTRUKSI_DISP, fn($i) => in_array($i, $ins, true))); // urutan baku
      $sf = $s('sifat') ?: 'biasa';
      if (!isset(SIFAT_DISP[$sf]))
        fail('Sifat disposisi tidak valid.');
      $bw = $s('batas_waktu');
      if ($bw === '')
        $bw = null;
      else {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $bw) || !checkdate((int) substr($bw, 5, 2), (int) substr($bw, 8, 2), (int) substr($bw, 0, 4)))
          fail('Batas waktu tidak valid.');
        if ($bw < date('Y-m-d'))
          fail('Batas waktu tidak boleh sebelum hari ini.');
      }
      $ct = $s('catatan');
      if (mb_strlen($ct) > 255)
        fail('Catatan disposisi maksimal 255 karakter.');
      $g = (int) q('SELECT COALESCE(MAX(grup),0) FROM disposisi')->fetchColumn() + 1; // satu grup = satu kali disposisi ke beberapa penerima
      $pdo->beginTransaction();
      try {
        foreach ($ids as $ke)
          q(
            'INSERT INTO disposisi(dokumen_id,dari_id,ke_id,grup,instruksi,sifat,batas_waktu,catatan,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
            [$did, $u['id'], $ke, $g, json_encode($ins, JSON_UNESCAPED_UNICODE), $sf, $bw, $ct, 'baru', date('Y-m-d H:i:s')]
          );
        $pdo->commit();
      } catch (Throwable $e) {
        if ($pdo->inTransaction())
          $pdo->rollBack();
        fail('Gagal menyimpan disposisi.');
      }
      logAkt('Buat disposisi', 'No. ' . $dk['nomor'] . ' kepada ' . count($ids) . ' penerima (' . $sf . ')', $u);
      out(['ok' => true, 'jumlah' => count($ids)]);

    case 'bacadisp': // penerima membuka disposisi: baru -> dibaca
      $u = need(['admin', 'karyawan']);
      q("UPDATE disposisi SET status='dibaca',dibaca_pada=? WHERE id=? AND ke_id=? AND status='baru'", [date('Y-m-d H:i:s'), (int) ($in['id'] ?? 0), $u['id']]);
      out(['ok' => true]);

    case 'tanggapdisp': // penerima melaporkan tindak lanjut: diproses (boleh diulang) atau selesai (wajib ada laporan)
      $u = need(['admin', 'karyawan']);
      $st = $s('status');
      $tg = $s('tanggapan');
      if (!in_array($st, ['diproses', 'selesai'], true))
        fail('Status tidak valid.');
      if (mb_strlen($tg) > 255)
        fail('Tanggapan maksimal 255 karakter.');
      if ($st === 'selesai' && mb_strlen($tg) < 3)
        fail('Tulis laporan tindak lanjut sebelum menandai selesai.');
      $p = q('SELECT d.status,k.nomor FROM disposisi d JOIN dokumen k ON k.id=d.dokumen_id WHERE d.id=? AND d.ke_id=?', [(int) ($in['id'] ?? 0), $u['id']])->fetch();
      if (!$p)
        fail('Disposisi tidak ditemukan.');
      if ($p['status'] === 'batal')
        fail('Disposisi ini sudah dibatalkan manajer.');
      if ($p['status'] === 'selesai')
        fail('Disposisi ini sudah Anda selesaikan.');
      $now = date('Y-m-d H:i:s');
      q(
        'UPDATE disposisi SET status=?,tanggapan=?,dibaca_pada=COALESCE(dibaca_pada,?),selesai_pada=? WHERE id=? AND ke_id=?',
        [$st, $tg, $now, $st === 'selesai' ? $now : null, (int) $in['id'], $u['id']]
      );
      logAkt($st === 'selesai' ? 'Selesaikan disposisi' : 'Proses disposisi', 'No. ' . $p['nomor'] . ($tg !== '' ? ' - ' . $tg : ''), $u);
      out(['ok' => true]);

    case 'bataldisp': // manajer: batalkan disposisi yang dibuatnya (seluruh penerima yang belum selesai)
      $u = need(['manajer']);
      $p = q('SELECT id,grup,dari_id FROM disposisi WHERE id=?', [(int) ($in['id'] ?? 0)])->fetch();
      if (!$p)
        fail('Disposisi tidak ditemukan.');
      if ((int) $p['dari_id'] !== (int) $u['id'])
        fail('Hanya pembuat disposisi yang dapat membatalkannya.', 403);
      $n = $p['grup']
        ? q("UPDATE disposisi SET status='batal' WHERE grup=? AND dari_id=? AND status NOT IN ('selesai','batal')", [(int) $p['grup'], $u['id']])->rowCount()
        : q("UPDATE disposisi SET status='batal' WHERE id=? AND status NOT IN ('selesai','batal')", [(int) $p['id']])->rowCount();
      if (!$n)
        fail('Tidak ada penerima yang dapat dibatalkan (semua sudah selesai atau sudah dibatalkan).');
      logAkt('Batalkan disposisi', 'No. ' . q('SELECT k.nomor FROM disposisi d JOIN dokumen k ON k.id=d.dokumen_id WHERE d.id=?', [(int) $p['id']])->fetchColumn() . ' (' . $n . ' penerima)', $u);
      out(['ok' => true]);

    case 'hapusdisp': // manajer: hapus permanen disposisi yang dibuatnya (seluruh penerima, status apa pun)
      $u = need(['manajer']);
      $p = q('SELECT id,grup,dari_id,dokumen_id FROM disposisi WHERE id=?', [(int) ($in['id'] ?? 0)])->fetch();
      if (!$p)
        fail('Disposisi tidak ditemukan.');
      if ((int) $p['dari_id'] !== (int) $u['id'])
        fail('Hanya pembuat disposisi yang dapat menghapusnya.', 403);
      $g = (int) ($p['grup'] ?: $p['id']);
      $nm = q('SELECT nomor FROM dokumen WHERE id=?', [(int) $p['dokumen_id']])->fetchColumn();
      $n = q('DELETE FROM disposisi WHERE dokumen_id=? AND (grup=? OR id=?) AND dari_id=?', [(int) $p['dokumen_id'], $g, $g, $u['id']])->rowCount();
      logAkt('Hapus disposisi', 'No. ' . $nm . ' (' . $n . ' penerima)', $u);
      out(['ok' => true]);

    case 'kirim': // admin: catat pengiriman surat keluar yang sudah disetujui (belum / dikirim / diterima)
      $u = need(['admin']);
      [$vs, $vp] = visDok($u);
      $did = (int) ($in['id'] ?? 0);
      $dk = q("SELECT d.id, d.nomor FROM dokumen d WHERE d.id=? AND d.jenis_surat='keluar' AND d.status='disetujui' AND d.dihapus_pada IS NULL AND " . $vs, array_merge([$did], $vp))->fetch();
      if (!$dk)
        fail('Hanya surat keluar yang sudah disetujui yang dapat dicatat pengirimannya.');
      $sk = $s('status_kirim');
      if (!in_array($sk, ['belum', 'dikirim', 'diterima'], true))
        fail('Status pengiriman tidak valid.');
      $tk = $s('tgl_kirim');
      if ($sk !== 'belum' && (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tk) || !checkdate((int) substr($tk, 5, 2), (int) substr($tk, 8, 2), (int) substr($tk, 0, 4))))
        fail('Isi tanggal pengiriman/penerimaan dengan benar.');
      q('UPDATE dokumen SET status_kirim=?, tgl_kirim=?, ket_kirim=? WHERE id=?', [$sk, $sk === 'belum' ? null : $tk, mb_substr($s('ket_kirim'), 0, 150), $did]);
      logAkt('Status pengiriman surat', 'No. ' . $dk['nomor'] . ' -> ' . $sk, $u);
      out(['ok' => true]);

    case 'log': // super admin: 1000 log terbaru (seluruh aktivitas penting)
      need(['superadmin']);
      $o = [];
      $stm = q("SELECT * FROM log_aktivitas ORDER BY id DESC");
      while (count($o) < 1000 && ($rw = $stm->fetch()))
        $o[] = [
          'id' => (int) $rw['id'],
          'tgl' => strtotime($rw['waktu']) * 1000,
          'user' => $rw['nama_user'],
          'aksi' => $rw['aksi'] === 'Simpan dokumen' ? 'Upload dokumen' : $rw['aksi'],
          'ket' => $rw['keterangan']
        ]; // catatan lama "Simpan dokumen baru" ditampilkan sebagai upload
      out(['ok' => true, 'log' => $o]);

    case 'arsipsimpan': // admin: arsipkan dokumen baru, atau ubah data arsip yang sudah ada
      $u = need(['admin']); // karyawan, manajer, dan super admin hanya dapat melihat arsip
      $aid = (int) ($in['id'] ?? 0);
      $lokasi = $s('lokasi');
      $ket = $s('keterangan');
      $rt = $s('retensi');
      if (mb_strlen($lokasi) > 100)
        fail('Lokasi simpan maksimal 100 karakter.');
      if (mb_strlen($ket) > 255)
        fail('Keterangan arsip maksimal 255 karakter.');
      if ($rt !== '' && (!ctype_digit($rt) || (int) $rt > 100))
        fail('Masa retensi harus berupa angka tahun (0-100), atau kosongkan.');
      $rt = $rt === '' ? null : (int) $rt;
      [$vs, $vp] = visDok($u);
      if ($aid) {
        $ar = q('SELECT a.id FROM arsip a JOIN dokumen d ON d.id=a.dokumen_id WHERE a.id=? AND ' . $vs, array_merge([$aid], $vp))->fetch();
        if (!$ar)
          fail('Data arsip tidak ditemukan.');
        q('UPDATE arsip SET lokasi=?,retensi=?,keterangan=? WHERE id=?', [$lokasi === '' ? null : $lokasi, $rt, $ket === '' ? null : $ket, $aid]);
        logAkt('Ubah data arsip', 'ID arsip ' . $aid, $u);
        out(['ok' => true]);
      }
      $did = (int) ($in['dokumen_id'] ?? 0);
      $dk = q('SELECT d.id FROM dokumen d WHERE d.id=? AND ' . $vs, array_merge([$did], $vp))->fetch();
      if (!$dk)
        fail('Dokumen tidak ditemukan atau tidak dapat Anda akses.');
      if ((int) q('SELECT COUNT(*) FROM arsip WHERE dokumen_id=?', [$did])->fetchColumn() > 0)
        fail('Dokumen ini sudah ada di arsip.');
      q('INSERT INTO arsip(dokumen_id,lokasi,retensi,keterangan,diarsipkan_oleh,created_at) VALUES(?,?,?,?,?,?)', [$did, $lokasi === '' ? null : $lokasi, $rt, $ket === '' ? null : $ket, $u['id'], date('Y-m-d H:i:s')]);
      logAkt('Arsipkan dokumen', 'ID dokumen ' . $did . ($lokasi !== '' ? ' - lokasi: ' . $lokasi : ''), $u);
      out(['ok' => true]);

    case 'arsiphapus': // admin: keluarkan dokumen dari arsip (dokumen aslinya tetap ada)
      $u = need(['admin']);
      [$vs, $vp] = visDok($u);
      $aid = (int) ($in['id'] ?? 0);
      $ar = q('SELECT a.id FROM arsip a JOIN dokumen d ON d.id=a.dokumen_id WHERE a.id=? AND ' . $vs, array_merge([$aid], $vp))->fetch();
      if (!$ar)
        fail('Data arsip tidak ditemukan.');
      q('DELETE FROM arsip WHERE id=?', [$aid]);
      logAkt('Keluarkan dari arsip', 'ID arsip ' . $aid, $u);
      out(['ok' => true]);

    default:
      fail('Aksi tidak dikenal.', 404);
  }
} catch (Throwable $e) {
  fail('Terjadi kesalahan server.', 500);
}
