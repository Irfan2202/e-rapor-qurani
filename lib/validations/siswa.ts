import { z } from "zod";

export const siswaFormSchema = z.object({
  nis: z
    .string()
    .trim()
    .min(1, "NIS wajib diisi.")
    .max(30, "NIS maksimal 30 karakter."),
  nama: z
    .string()
    .trim()
    .min(2, "Nama siswa minimal 2 karakter.")
    .max(120, "Nama siswa maksimal 120 karakter."),
  tgl_lahir: z.string().trim().optional().nullable(),
  jenis_kelamin: z.enum(["L", "P"]).optional().nullable(),
  alamat: z.string().trim().max(300, "Alamat maksimal 300 karakter.").optional().nullable(),
  nama_wali: z.string().trim().max(120, "Nama wali maksimal 120 karakter.").optional().nullable(),
  wa_wali: z.string().trim().max(25, "Nomor WA wali maksimal 25 karakter.").optional().nullable(),
  level_fkq: z.coerce
    .number()
    .int("Level FKQ harus bilangan bulat.")
    .min(1, "Level FKQ minimal 1.")
    .max(6, "Level FKQ maksimal 6."),
  juz_aktif: z.coerce
    .number()
    .int("Juz aktif harus bilangan bulat.")
    .min(1, "Juz aktif minimal 1.")
    .max(30, "Juz aktif maksimal 30."),
  status: z.enum(["aktif", "nonaktif", "lulus"]),
  kelas_ids: z.array(z.string().uuid()).default([]),
});

export type SiswaFormInput = z.input<typeof siswaFormSchema>;
export type SiswaFormValues = z.output<typeof siswaFormSchema>;

export const siswaImportRowSchema = z.object({
  nis: z.string().trim().min(1, "NIS kosong"),
  nama: z.string().trim().min(1, "Nama kosong"),
  level_fkq: z.coerce.number().int().min(1).max(6).default(1),
  juz_aktif: z.coerce.number().int().min(1).max(30).default(30),
  status: z.enum(["aktif", "nonaktif", "lulus"]).default("aktif"),
});
