// Kunci penyimpanan sama dengan versi lama, sehingga data lama tetap terbaca
const KEY_DATA = "sinomor_data";
const KEY_COUNTER = "sinomor_counter";
const ROMAWI = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

const $ = (id) => document.getElementById(id);
const baca = (key) => JSON.parse(localStorage.getItem(key)) || {};
let editId = null;

function hariIni() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function urutBerikutnya(tahun) {
  return (baca(KEY_COUNTER)[tahun] || 0) + 1;
}

function buatNomor(urut, tanggal) {
  const [tahun, bulan] = tanggal.split("-").map(Number);
  const kode = $("kode").value.trim().toUpperCase();
  const org = $("organisasi").value.trim().toUpperCase();
  return `${String(urut).padStart(3, "0")}/${kode}/${org}/${ROMAWI[bulan - 1]}/${tahun}`;
}

function preview() {
  const tanggal = $("tanggal").value;
  if (editId) $("preview").textContent = baca(KEY_DATA)[editId].nomor;
  else
    $("preview").textContent = tanggal
      ? buatNomor(urutBerikutnya(Number(tanggal.slice(0, 4))), tanggal)
      : "Pilih tanggal terlebih dahulu";
}

// Membuat elemen dengan teks (aman dari input berisi HTML)
function el(tag, teks) {
  const e = document.createElement(tag);
  e.textContent = teks;
  return e;
}

function tampilkan() {
  const semua = Object.values(baca(KEY_DATA));
  const sekarang = hariIni();
  $("ringkasan").textContent =
    `Total ${semua.length} surat · Tahun ini ${semua.filter((s) => s.tanggal.startsWith(sekarang.slice(0, 4))).length}` +
    ` · Bulan ini ${semua.filter((s) => s.tanggal.startsWith(sekarang.slice(0, 7))).length}`;

  const hasil = semua.sort(
    (a, b) => b.tanggal.localeCompare(a.tanggal) || b.urut - a.urut,
  );

  $("daftar").replaceChildren(
    ...hasil.map((s) => {
      const item = el("div", "");
      item.className = "list-group-item px-0";
      const tgl = new Date(s.tanggal + "T00:00").toLocaleDateString("id-ID", {
        dateStyle: "medium",
      });
      const ubah = el("button", "Edit");
      ubah.className = "btn btn-sm btn-outline-dark";
      ubah.onclick = () => mulaiEdit(s);
      const hapus = el("button", "Hapus");
      hapus.className = "btn btn-sm btn-outline-dark";
      hapus.onclick = () => hapusSurat(s);
      const aksi = el("div", "");
      aksi.className = "d-flex gap-2";
      aksi.append(ubah, hapus);
      const info = el("small", `${s.perihal} · ${s.tujuan} · ${tgl}`);
      info.className = "d-block text-secondary mb-2";
      item.append(el("strong", s.nomor), info, aksi);
      return item;
    }),
  );
  if (!hasil.length) $("daftar").append(el("p", "Belum ada data surat."));
}

// Saat edit, hanya perihal dan tujuan yang bisa diubah agar nomor tetap konsisten
function kunciNomor(kunci) {
  ["tanggal", "kode", "organisasi"].forEach((id) => ($(id).disabled = kunci));
  $("simpan").textContent = kunci ? "Simpan Perubahan" : "Buat Nomor Surat";
}

function mulaiEdit(s) {
  editId = s.id;
  ["perihal", "tujuan", "tanggal", "kode", "organisasi"].forEach(
    (id) => ($(id).value = s[id]),
  );
  kunciNomor(true);
  preview();
  $("pesan").textContent = "";
  $("form").scrollIntoView({ behavior: "smooth" });
}

function selesai() {
  editId = null;
  $("form").reset();
  $("tanggal").value = hariIni();
  kunciNomor(false);
  preview();
  tampilkan();
}

function hapusSurat(s) {
  if (!confirm(`Hapus surat ${s.nomor}?`)) return;
  const data = baca(KEY_DATA);
  delete data[s.id];
  localStorage.setItem(KEY_DATA, JSON.stringify(data)); // counter tidak dikurangi
  selesai();
}

$("form").onsubmit = (e) => {
  e.preventDefault();
  const perihal = $("perihal").value.trim();
  const tujuan = $("tujuan").value.trim();
  if (
    !perihal ||
    !tujuan ||
    !$("kode").value.trim() ||
    !$("organisasi").value.trim()
  ) {
    $("pesan").textContent = "Mohon lengkapi seluruh data.";
    return;
  }

  const data = baca(KEY_DATA);
  let pesan;
  if (editId) {
    if (data[editId]) Object.assign(data[editId], { perihal, tujuan });
    pesan = "Data surat diperbarui.";
  } else {
    const tanggal = $("tanggal").value;
    const tahun = Number(tanggal.slice(0, 4));
    const urut = urutBerikutnya(tahun);
    const nomor = buatNomor(urut, tanggal);
    const id = Date.now().toString(36);
    data[id] = {
      id,
      nomor,
      urut,
      perihal,
      tujuan,
      tanggal,
      tahun,
      kode: $("kode").value.trim().toUpperCase(),
      organisasi: $("organisasi").value.trim().toUpperCase(),
      dibuatPada: new Date().toISOString(),
    };
    const counter = baca(KEY_COUNTER);
    counter[tahun] = urut;
    localStorage.setItem(KEY_COUNTER, JSON.stringify(counter));
    pesan = `Nomor surat dibuat: ${nomor}`;
  }
  localStorage.setItem(KEY_DATA, JSON.stringify(data));
  selesai();
  $("pesan").textContent = pesan;
};

$("form").onreset = () =>
  setTimeout(() => {
    editId = null;
    $("tanggal").value = hariIni();
    kunciNomor(false);
    preview();
  });

// Pesan hanya dihapus saat tombol Reset diklik, bukan setelah menyimpan
document.querySelector('[type="reset"]').onclick = () =>
  ($("pesan").textContent = "");

$("ekspor").onclick = () => {
  const semua = Object.values(baca(KEY_DATA));
  if (!semua.length) return alert("Belum ada data untuk diekspor.");
  const kolom = ["nomor", "perihal", "tujuan", "tanggal", "kode", "organisasi"];
  const sel = (v) => {
    let t = String(v);
    if (/^[=+\-@]/.test(t)) t = "'" + t; // cegah teks dibaca sebagai rumus Excel
    return `"${t.replace(/"/g, '""')}"`;
  };
  const csv = [kolom, ...semua.map((s) => kolom.map((k) => s[k]))]
    .map((baris) => baris.map(sel).join(","))
    .join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv" }),
  );
  a.download = "arsip-surat.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

["tanggal", "kode", "organisasi"].forEach((id) => ($(id).oninput = preview));
$("tanggal").value = hariIni();
preview();
tampilkan();
