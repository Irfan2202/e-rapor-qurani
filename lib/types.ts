export type UserRole = "admin" | "guru" | "operator";
export type SemesterType = "Ganjil" | "Genap";
export type JenisKelamin = "L" | "P";
export type StatusSiswa = "aktif" | "nonaktif" | "lulus";
export type ProgramKelas = "FKQ" | "Tahsin" | "Tahfiz";
export type HariType =
  | "Senin"
  | "Selasa"
  | "Rabu"
  | "Kamis"
  | "Jumat"
  | "Sabtu"
  | "Ahad";
export type StatusKehadiran = "H" | "I" | "S" | "A";
export type JenisAgenda = "FKQ" | "Tahsin" | "Tahfiz" | "Amaliyah";

export interface TahunAjaran {
  id: string;
  nama: string;
  semester: SemesterType;
  is_active: boolean;
}

export interface SurahMaster {
  id: number;
  nama_latin: string;
  nama_arab: string;
  jumlah_ayat: number;
  juz_awal: number;
}

export interface KelasOption {
  id: string;
  nama: string;
  program: ProgramKelas;
  level_juz: string | null;
  ruang: string | null;
  guru_id?: string | null;
}

export interface GuruOption {
  id: string;
  nama: string;
}

export interface SiswaListItem {
  id: string;
  nis: string;
  nama: string;
  tgl_lahir: string | null;
  jenis_kelamin: JenisKelamin | null;
  alamat: string | null;
  nama_wali: string | null;
  wa_wali: string | null;
  level_fkq: number;
  juz_aktif: number;
  status: StatusSiswa;
  kelas_ids: string[];
  kelas_names: string[];
  kehadiran_persen: number | null;
}

export interface JadwalListItem {
  id: string;
  kelas_id: string;
  hari: HariType;
  jam_mulai: string;
  jam_selesai: string;
  ruang: string | null;
  kelas_nama: string;
  program: ProgramKelas;
  level_juz: string | null;
  guru_id: string | null;
  guru_nama: string | null;
  jumlah_siswa: number;
}

export interface KelasDetail {
  id: string;
  nama: string;
  program: ProgramKelas;
  level_juz: string | null;
  ruang: string | null;
  tahun_ajaran_id: string;
  guru_nama: string | null;
}

export interface SiswaAbsensiItem {
  id: string;
  nis: string;
  nama: string;
  level_fkq: number;
  juz_aktif: number;
}

export interface KehadiranRecord {
  siswa_id: string;
  status: StatusKehadiran;
  keterangan: string | null;
}

export interface AgendaItemRecord {
  id?: string;
  kelas_id: string;
  tanggal: string;
  jenis: JenisAgenda;
  materi: string;
  surah_id: number | null;
  ayat_mulai: number | null;
  ayat_akhir: number | null;
  selesai: boolean;
  catatan: string | null;
}
