import React from "react";

export function InformasiPenelitian({ kontak }: { kontak?: string | null }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      <p>Materi, Studio AR, dan praktik terbuka setelah kamu menyelesaikan angket literasi digital, angket efikasi diri, dan pretest di menu Tes.</p>
      <p>Video wajah diproses di ponselmu. Foto hasil AR hanya tersimpan di Galeri pada perangkat ini. Aplikasi tidak mengirim video, foto, atau koordinat wajah ke server.</p>
      <p>Server mencatat lama pemakaian Studio AR, jumlah sesi, jumlah foto, jenis perangkat secara ringkas, dan tindakan seperti mengganti sikatri, menggeser titik, atau mengambil foto.</p>
      <p>Data penelitian memakai kode peserta tanpa nama. Kamu boleh mengundurkan diri dari penelitian tanpa memengaruhi penilaian pelatihan.</p>
      <p>Untuk bertanya atau meminta penghapusan data, hubungi {kontak || "instruktur kelas"}.</p>
    </div>
  );
}
