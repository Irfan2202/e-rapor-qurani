-- =============================================================================
-- E-Rapor Qur'ani — PKBM Sekolah Imam Malik Bandung
-- Migration: 001_initial_schema.sql
-- Deskripsi: Skema relasional lengkap (PRD v1.1 Bab 6), validasi integritas
--            (tanpa tipe FLOAT), trigger validasi ayat, dan kebijakan RLS.
-- =============================================================================

-- Ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- 1. ENUM TYPES
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('admin', 'guru', 'operator');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'semester_type') THEN
    CREATE TYPE public.semester_type AS ENUM ('Ganjil', 'Genap');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'jenis_kelamin_type') THEN
    CREATE TYPE public.jenis_kelamin_type AS ENUM ('L', 'P');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_siswa_type') THEN
    CREATE TYPE public.status_siswa_type AS ENUM ('aktif', 'nonaktif', 'lulus');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'program_kelas_type') THEN
    CREATE TYPE public.program_kelas_type AS ENUM ('FKQ', 'Tahsin', 'Tahfiz');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'hari_type') THEN
    CREATE TYPE public.hari_type AS ENUM ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_kehadiran_type') THEN
    CREATE TYPE public.status_kehadiran_type AS ENUM ('H', 'I', 'S', 'A');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'jenis_agenda_type') THEN
    CREATE TYPE public.jenis_agenda_type AS ENUM ('FKQ', 'Tahsin', 'Tahfiz', 'Amaliyah');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'predikat_type') THEN
    CREATE TYPE public.predikat_type AS ENUM ('Mumtaz', 'Jayyid Jiddan', 'Jayyid', 'Maqbul');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_level_type') THEN
    CREATE TYPE public.status_level_type AS ENUM ('Lulus', 'Dalam Proses', 'Belum');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'jenis_setoran_type') THEN
    CREATE TYPE public.jenis_setoran_type AS ENUM ('ziyadah', 'murojaah', 'ujian');
  END IF;
END $$;

-- =============================================================================
-- 2. TABLES
-- =============================================================================

-- 2.1 Tahun Ajaran & Semester
CREATE TABLE IF NOT EXISTS public.tahun_ajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  semester public.semester_type NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tahun_ajaran_nama_semester UNIQUE (nama, semester)
);

-- Pastikan hanya 1 periode yang aktif pada satu waktu
CREATE UNIQUE INDEX IF NOT EXISTS uq_tahun_ajaran_single_active
  ON public.tahun_ajaran (is_active)
  WHERE is_active = TRUE;

-- 2.2 Master Data 114 Surah Al-Qur'an
CREATE TABLE IF NOT EXISTS public.surah_master (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 114),
  nama_latin TEXT NOT NULL,
  nama_arab TEXT NOT NULL,
  jumlah_ayat SMALLINT NOT NULL CHECK (jumlah_ayat > 0),
  juz_awal SMALLINT NOT NULL CHECK (juz_awal BETWEEN 1 AND 30)
);

-- 2.3 Profil Pengguna (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT,
  jabatan TEXT,
  role public.user_role NOT NULL DEFAULT 'guru',
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.4 Data Siswa
CREATE TABLE IF NOT EXISTS public.siswa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nis TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  tgl_lahir DATE,
  jenis_kelamin public.jenis_kelamin_type,
  alamat TEXT,
  nama_wali TEXT,
  wa_wali TEXT,
  level_fkq SMALLINT NOT NULL DEFAULT 1 CHECK (level_fkq BETWEEN 1 AND 6),
  juz_aktif SMALLINT NOT NULL DEFAULT 30 CHECK (juz_aktif BETWEEN 1 AND 30),
  status public.status_siswa_type NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.5 Kelas
CREATE TABLE IF NOT EXISTS public.kelas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  nama TEXT NOT NULL,
  program public.program_kelas_type NOT NULL,
  level_juz TEXT,
  guru_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  ruang TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.6 Relasi Many-to-Many Kelas & Siswa
CREATE TABLE IF NOT EXISTS public.kelas_siswa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kelas_id UUID NOT NULL REFERENCES public.kelas (id) ON DELETE CASCADE,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_kelas_siswa UNIQUE (kelas_id, siswa_id)
);

-- 2.7 Jadwal Mengajar
CREATE TABLE IF NOT EXISTS public.jadwal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kelas_id UUID NOT NULL REFERENCES public.kelas (id) ON DELETE CASCADE,
  hari public.hari_type NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  ruang TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_jadwal_waktu CHECK (jam_selesai > jam_mulai)
);

-- 2.8 Kehadiran Siswa
CREATE TABLE IF NOT EXISTS public.kehadiran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  kelas_id UUID NOT NULL REFERENCES public.kelas (id) ON DELETE CASCADE,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status public.status_kehadiran_type NOT NULL DEFAULT 'H',
  keterangan TEXT,
  pencatat_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_kehadiran_harian UNIQUE (kelas_id, siswa_id, tanggal)
);

-- 2.9 Agenda Item per Pertemuan
CREATE TABLE IF NOT EXISTS public.agenda_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kelas_id UUID NOT NULL REFERENCES public.kelas (id) ON DELETE CASCADE,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  jenis public.jenis_agenda_type NOT NULL,
  materi TEXT NOT NULL,
  surah_id SMALLINT REFERENCES public.surah_master (id) ON DELETE RESTRICT,
  ayat_mulai SMALLINT CHECK (ayat_mulai IS NULL OR ayat_mulai >= 1),
  ayat_akhir SMALLINT CHECK (ayat_akhir IS NULL OR ayat_akhir >= 1),
  selesai BOOLEAN NOT NULL DEFAULT FALSE,
  catatan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_agenda_ayat_range CHECK (
    (ayat_mulai IS NULL AND ayat_akhir IS NULL)
    OR (surah_id IS NOT NULL AND ayat_mulai IS NOT NULL AND ayat_akhir IS NOT NULL AND ayat_akhir >= ayat_mulai)
  )
);

-- 2.10 Penilaian FKQ (6 Level) — TANPA FLOAT, gunakan INTEGER / NUMERIC(5,2)
CREATE TABLE IF NOT EXISTS public.nilai_fkq (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  kelas_id UUID REFERENCES public.kelas (id) ON DELETE SET NULL,
  level SMALLINT NOT NULL CHECK (level BETWEEN 1 AND 6),
  nilai_komponen JSONB NOT NULL DEFAULT '{}'::JSONB,
  nilai_akhir NUMERIC(5,2) NOT NULL CHECK (nilai_akhir >= 25 AND nilai_akhir <= 100),
  predikat public.predikat_type NOT NULL,
  status_level public.status_level_type NOT NULL DEFAULT 'Dalam Proses',
  catatan TEXT,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  pencatat_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.11 Penilaian Tahsin Qur'an (Surat & Ayat) — umpan_balik NOT NULL
CREATE TABLE IF NOT EXISTS public.nilai_tahsin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  kelas_id UUID REFERENCES public.kelas (id) ON DELETE SET NULL,
  surah_id SMALLINT NOT NULL REFERENCES public.surah_master (id) ON DELETE RESTRICT,
  ayat_mulai SMALLINT NOT NULL CHECK (ayat_mulai >= 1),
  ayat_akhir SMALLINT NOT NULL CHECK (ayat_akhir >= 1),
  juz SMALLINT CHECK (juz IS NULL OR juz BETWEEN 1 AND 30),
  nilai_rubrik JSONB NOT NULL DEFAULT '{}'::JSONB,
  nilai_akhir NUMERIC(5,2) NOT NULL CHECK (nilai_akhir >= 25 AND nilai_akhir <= 100),
  predikat public.predikat_type,
  umpan_balik TEXT NOT NULL CHECK (LENGTH(TRIM(umpan_balik)) > 0),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  pencatat_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_tahsin_ayat_range CHECK (ayat_akhir >= ayat_mulai)
);

-- 2.12 Penilaian / Setoran Tahfidzul Qur'an — catatan NOT NULL
CREATE TABLE IF NOT EXISTS public.setoran_tahfiz (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  kelas_id UUID REFERENCES public.kelas (id) ON DELETE SET NULL,
  jenis public.jenis_setoran_type NOT NULL,
  surah_id SMALLINT NOT NULL REFERENCES public.surah_master (id) ON DELETE RESTRICT,
  ayat_mulai SMALLINT NOT NULL CHECK (ayat_mulai >= 1),
  ayat_akhir SMALLINT NOT NULL CHECK (ayat_akhir >= 1),
  juz_halaman TEXT,
  nilai_kualitas INTEGER NOT NULL CHECK (nilai_kualitas BETWEEN 1 AND 4),
  predikat public.predikat_type NOT NULL,
  catatan TEXT NOT NULL CHECK (LENGTH(TRIM(catatan)) > 0),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  pencatat_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_tahfiz_ayat_range CHECK (ayat_akhir >= ayat_mulai)
);

-- 2.13 Buku Laporan Prestasi (Rapor Qur'ani)
CREATE TABLE IF NOT EXISTS public.rapor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran (id) ON DELETE RESTRICT,
  siswa_id UUID NOT NULL REFERENCES public.siswa (id) ON DELETE CASCADE,
  ringkasan_data JSONB NOT NULL DEFAULT '{}'::JSONB,
  catatan_guru TEXT,
  ttd_wali_url TEXT,
  ttd_kepala_url TEXT,
  tanggal_terbit DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_rapor_siswa_periode UNIQUE (tahun_ajaran_id, siswa_id)
);

-- =============================================================================
-- 3. INDEXES
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_kelas_tahun_ajaran ON public.kelas (tahun_ajaran_id);
CREATE INDEX IF NOT EXISTS idx_kelas_guru ON public.kelas (guru_id);
CREATE INDEX IF NOT EXISTS idx_kelas_siswa_kelas ON public.kelas_siswa (kelas_id);
CREATE INDEX IF NOT EXISTS idx_kelas_siswa_siswa ON public.kelas_siswa (siswa_id);
CREATE INDEX IF NOT EXISTS idx_jadwal_kelas_hari ON public.jadwal (kelas_id, hari);
CREATE INDEX IF NOT EXISTS idx_kehadiran_kelas_tanggal ON public.kehadiran (kelas_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_kehadiran_siswa_ta ON public.kehadiran (siswa_id, tahun_ajaran_id);
CREATE INDEX IF NOT EXISTS idx_agenda_kelas_tanggal ON public.agenda_item (kelas_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_nilai_fkq_siswa_ta ON public.nilai_fkq (siswa_id, tahun_ajaran_id);
CREATE INDEX IF NOT EXISTS idx_nilai_tahsin_siswa_ta ON public.nilai_tahsin (siswa_id, tahun_ajaran_id);
CREATE INDEX IF NOT EXISTS idx_setoran_tahfiz_siswa_ta ON public.setoran_tahfiz (siswa_id, tahun_ajaran_id);
CREATE INDEX IF NOT EXISTS idx_rapor_siswa ON public.rapor (siswa_id);

-- =============================================================================
-- 4. FUNCTIONS & TRIGGERS
-- =============================================================================

-- 4.1 Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'tahun_ajaran', 'profiles', 'siswa', 'kelas', 'jadwal',
    'kehadiran', 'agenda_item', 'nilai_fkq', 'nilai_tahsin',
    'setoran_tahfiz', 'rapor'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 4.2 Validasi rentang ayat terhadap surah_master.jumlah_ayat
CREATE OR REPLACE FUNCTION public.validate_ayat_against_surah()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_jumlah_ayat SMALLINT;
  v_nama_latin TEXT;
BEGIN
  IF NEW.surah_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT jumlah_ayat, nama_latin
    INTO v_jumlah_ayat, v_nama_latin
    FROM public.surah_master
   WHERE id = NEW.surah_id;

  IF v_jumlah_ayat IS NULL THEN
    RAISE EXCEPTION 'Surah ID % tidak ditemukan di surah_master.', NEW.surah_id;
  END IF;

  IF NEW.ayat_mulai IS NOT NULL AND NEW.ayat_mulai > v_jumlah_ayat THEN
    RAISE EXCEPTION 'Ayat mulai (%) melebihi jumlah ayat QS. % (% ayat).',
      NEW.ayat_mulai, v_nama_latin, v_jumlah_ayat;
  END IF;

  IF NEW.ayat_akhir IS NOT NULL AND NEW.ayat_akhir > v_jumlah_ayat THEN
    RAISE EXCEPTION 'Ayat akhir (%) melebihi jumlah ayat QS. % (% ayat).',
      NEW.ayat_akhir, v_nama_latin, v_jumlah_ayat;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_agenda_item_validate_ayat ON public.agenda_item;
CREATE TRIGGER trg_agenda_item_validate_ayat
  BEFORE INSERT OR UPDATE ON public.agenda_item
  FOR EACH ROW EXECUTE FUNCTION public.validate_ayat_against_surah();

DROP TRIGGER IF EXISTS trg_nilai_tahsin_validate_ayat ON public.nilai_tahsin;
CREATE TRIGGER trg_nilai_tahsin_validate_ayat
  BEFORE INSERT OR UPDATE ON public.nilai_tahsin
  FOR EACH ROW EXECUTE FUNCTION public.validate_ayat_against_surah();

DROP TRIGGER IF EXISTS trg_setoran_tahfiz_validate_ayat ON public.setoran_tahfiz;
CREATE TRIGGER trg_setoran_tahfiz_validate_ayat
  BEFORE INSERT OR UPDATE ON public.setoran_tahfiz
  FOR EACH ROW EXECUTE FUNCTION public.validate_ayat_against_surah();

-- 4.3 Auto-create profil saat user baru dibuat di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, email, role, aktif)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'nama', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email,
    'guru',
    TRUE
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 5. RLS HELPER FUNCTIONS (SECURITY DEFINER untuk mencegah rekursi policy)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles
   WHERE id = auth.uid() AND aktif = TRUE
   LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_guru()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'guru', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_operator()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'operator', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.guru_teaches_kelas(p_kelas_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.kelas
     WHERE id = p_kelas_id
       AND guru_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.guru_teaches_siswa(p_siswa_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.kelas_siswa ks
      JOIN public.kelas k ON k.id = ks.kelas_id
     WHERE ks.siswa_id = p_siswa_id
       AND k.guru_id = auth.uid()
  );
$$;

-- =============================================================================
-- 6. ROW-LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

ALTER TABLE public.tahun_ajaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surah_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas_siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jadwal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kehadiran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nilai_fkq ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nilai_tahsin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.setoran_tahfiz ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rapor ENABLE ROW LEVEL SECURITY;

-- 6.1 tahun_ajaran: semua user terautentikasi bisa baca, admin akses penuh
CREATE POLICY tahun_ajaran_select ON public.tahun_ajaran
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY tahun_ajaran_admin_all ON public.tahun_ajaran
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6.2 surah_master: semua user terautentikasi bisa baca, admin akses penuh
CREATE POLICY surah_master_select ON public.surah_master
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY surah_master_admin_all ON public.surah_master
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6.3 profiles: lihat profil sendiri, admin kelola semua, operator/guru lihat daftar aktif seperlunya
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin() OR public.is_operator());
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = public.current_user_role());
CREATE POLICY profiles_admin_all ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6.4 siswa: admin akses penuh, operator baca semua, guru baca siswa di kelas yang diampu
CREATE POLICY siswa_admin_all ON public.siswa
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY siswa_operator_select ON public.siswa
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY siswa_guru_select ON public.siswa
  FOR SELECT TO authenticated
  USING (public.is_guru() AND public.guru_teaches_siswa(id));

-- 6.5 kelas: admin akses penuh, operator baca semua, guru akses kelas yang diampu
CREATE POLICY kelas_admin_all ON public.kelas
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY kelas_operator_select ON public.kelas
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY kelas_guru_select ON public.kelas
  FOR SELECT TO authenticated
  USING (public.is_guru() AND guru_id = auth.uid());

-- 6.6 kelas_siswa: admin akses penuh, operator baca semua, guru baca relasi kelas yang diampu
CREATE POLICY kelas_siswa_admin_all ON public.kelas_siswa
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY kelas_siswa_operator_select ON public.kelas_siswa
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY kelas_siswa_guru_select ON public.kelas_siswa
  FOR SELECT TO authenticated
  USING (public.is_guru() AND public.guru_teaches_kelas(kelas_id));

-- 6.7 jadwal: admin akses penuh, operator baca semua, guru baca jadwal kelas yang diampu
CREATE POLICY jadwal_admin_all ON public.jadwal
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY jadwal_operator_select ON public.jadwal
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY jadwal_guru_select ON public.jadwal
  FOR SELECT TO authenticated
  USING (public.is_guru() AND public.guru_teaches_kelas(kelas_id));

-- 6.8 kehadiran: admin akses penuh, operator baca semua, guru kelola kehadiran kelas yang diampu
CREATE POLICY kehadiran_admin_all ON public.kehadiran
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY kehadiran_operator_select ON public.kehadiran
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY kehadiran_guru_all ON public.kehadiran
  FOR ALL TO authenticated
  USING (public.is_guru() AND public.guru_teaches_kelas(kelas_id))
  WITH CHECK (public.is_guru() AND public.guru_teaches_kelas(kelas_id));

-- 6.9 agenda_item: admin akses penuh, operator baca semua, guru kelola agenda kelas yang diampu
CREATE POLICY agenda_item_admin_all ON public.agenda_item
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY agenda_item_operator_select ON public.agenda_item
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY agenda_item_guru_all ON public.agenda_item
  FOR ALL TO authenticated
  USING (public.is_guru() AND public.guru_teaches_kelas(kelas_id))
  WITH CHECK (public.is_guru() AND public.guru_teaches_kelas(kelas_id));

-- 6.10 nilai_fkq: admin akses penuh, operator read-only, guru kelola nilai siswa/kelas yang diampu
CREATE POLICY nilai_fkq_admin_all ON public.nilai_fkq
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY nilai_fkq_operator_select ON public.nilai_fkq
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY nilai_fkq_guru_all ON public.nilai_fkq
  FOR ALL TO authenticated
  USING (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  )
  WITH CHECK (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  );

-- 6.11 nilai_tahsin: admin akses penuh, operator read-only, guru kelola nilai siswa/kelas yang diampu
CREATE POLICY nilai_tahsin_admin_all ON public.nilai_tahsin
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY nilai_tahsin_operator_select ON public.nilai_tahsin
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY nilai_tahsin_guru_all ON public.nilai_tahsin
  FOR ALL TO authenticated
  USING (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  )
  WITH CHECK (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  );

-- 6.12 setoran_tahfiz: admin akses penuh, operator read-only, guru kelola setoran siswa/kelas yang diampu
CREATE POLICY setoran_tahfiz_admin_all ON public.setoran_tahfiz
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY setoran_tahfiz_operator_select ON public.setoran_tahfiz
  FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY setoran_tahfiz_guru_all ON public.setoran_tahfiz
  FOR ALL TO authenticated
  USING (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  )
  WITH CHECK (
    public.is_guru() AND (
      (kelas_id IS NOT NULL AND public.guru_teaches_kelas(kelas_id))
      OR public.guru_teaches_siswa(siswa_id)
    )
  );

-- 6.13 rapor: admin & operator akses penuh, guru baca rapor siswa yang diampu
CREATE POLICY rapor_admin_all ON public.rapor
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY rapor_operator_all ON public.rapor
  FOR ALL TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY rapor_guru_select ON public.rapor
  FOR SELECT TO authenticated
  USING (public.is_guru() AND public.guru_teaches_siswa(siswa_id));
