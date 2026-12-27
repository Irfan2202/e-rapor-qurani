import { z } from "zod";

export const jadwalFormSchema = z
  .object({
    kelas_mode: z.enum(["existing", "new"]),
    kelas_id: z.string().trim().optional(),
    kelas_nama_baru: z.string().trim().optional(),
    level_juz: z.string().trim().max(80, "Maksimal 80 karakter.").optional(),
    program: z.enum(["FKQ", "Tahsin", "Tahfiz"]),
    hari: z.enum(["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]),
    jam_mulai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format jam mulai tidak valid."),
    jam_selesai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format jam selesai tidak valid."),
    guru_id: z.string().trim().optional(),
    ruang: z
      .string()
      .trim()
      .min(1, "Ruang wajib diisi.")
      .max(60, "Nama ruang maksimal 60 karakter."),
  })
  .superRefine((data, ctx) => {
    if (data.kelas_mode === "existing") {
      if (!data.kelas_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["kelas_id"],
          message: "Pilih kelas terlebih dahulu.",
        });
      }
    } else {
      if (!data.kelas_nama_baru || data.kelas_nama_baru.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["kelas_nama_baru"],
          message: "Nama kelas baru minimal 2 karakter.",
        });
      }
    }

    const start = data.jam_mulai.slice(0, 5);
    const end = data.jam_selesai.slice(0, 5);
    if (end <= start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["jam_selesai"],
        message: "Jam selesai harus lebih akhir dari jam mulai.",
      });
    }
  });

export type JadwalFormValues = z.output<typeof jadwalFormSchema>;
