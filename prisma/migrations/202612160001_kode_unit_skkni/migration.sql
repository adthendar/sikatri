-- SIK-23: kode unit Merias Wajah Sikatri menurut SKKNI (Kepmenaker 180 Tahun 2021).
-- Hanya kolom kode_unit dan judul_unit yang diubah. Kolom dan data lain tidak tersentuh.
UPDATE angkatan SET kode_unit = 'S.96KEC01.081.2' WHERE kode_unit = 'S.96KEC01.032.2';
UPDATE angkatan SET judul_unit = 'Merias Wajah Sikatri'
WHERE judul_unit IN ('Rias Wajah Sikatri', 'Rias Wajah Sikatri (Korektif Kelainan Kulit Wajah)');
