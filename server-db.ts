import Database from 'better-sqlite3';

export interface Report {
  id: string;
  created_at: string;
  reporter_type: 'Anonim' | 'Identitas Diketahui';
  reporter_name?: string;
  reporter_email?: string;
  reporter_phone?: string;
  reporter_relation?: string;
  accused_name: string;
  accused_position?: string;
  accused_department?: string;
  category: string;
  incident_date: string;
  location: string;
  chronology: string;
  attachment_name?: string;
  status: 'Diterima' | 'Investigasi' | 'Selesai';
  verification_code: string;
  investigator_notes?: string;
}

export interface ReportComment {
  id?: number;
  report_id: string;
  sender: 'Investigator' | 'Reporter';
  comment: string;
  created_at: string;
}

const db = new Database('wbs.sqlite');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    reporter_type TEXT NOT NULL,
    reporter_name TEXT,
    reporter_email TEXT,
    reporter_phone TEXT,
    reporter_relation TEXT,
    accused_name TEXT NOT NULL,
    accused_position TEXT,
    accused_department TEXT,
    category TEXT NOT NULL,
    incident_date TEXT NOT NULL,
    location TEXT NOT NULL,
    chronology TEXT NOT NULL,
    attachment_name TEXT,
    status TEXT NOT NULL DEFAULT 'Diterima',
    verification_code TEXT NOT NULL,
    investigator_notes TEXT
  );

  CREATE TABLE IF NOT EXISTS report_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
  );
`);

// Seed initial reports if empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM reports');
const row = countStmt.get() as { count: number };

if (row.count === 0) {
  const insertStmt = db.prepare(`
    INSERT INTO reports (
      id, created_at, reporter_type, reporter_name, reporter_email, reporter_phone, reporter_relation,
      accused_name, accused_position, accused_department, category, incident_date, location, chronology,
      attachment_name, status, verification_code, investigator_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const mockReports: Report[] = [
    {
      id: 'WBS-2026-0001',
      created_at: '2026-03-02',
      reporter_type: 'Anonim',
      accused_name: 'I gede Oka',
      accused_position: 'Branch Manager',
      accused_department: 'Logistik',
      category: 'Korupsi',
      incident_date: '2026-02-15',
      location: 'Pool Armada Utama',
      chronology: 'Terjadi praktik penggelembungan dana (mark-up) pada biaya sewa armada truk kontainer eksternal yang berlangsung selama 3 bulan terakhir.',
      attachment_name: 'invoice_markup_kontainer.xlsx',
      status: 'Investigasi',
      verification_code: 'SEC-1111',
      investigator_notes: 'Pemeriksaan berkas sewa truk kontainer sedang dikoordinasikan dengan tim audit eksternal.'
    },
    {
      id: 'WBS-2026-0002',
      created_at: '2026-06-08',
      reporter_type: 'Anonim',
      accused_name: 'Hijri Prakarsa',
      accused_position: 'Area Branch Head',
      accused_department: 'Administrasi',
      category: 'Fraud',
      incident_date: '2026-06-01',
      location: 'Kantor Administrasi Pusat',
      chronology: 'Ditemukan pencatatan ganda pada pengeluaran kas kecil operasional bulanan kantor menggunakan kuitansi palsu.',
      attachment_name: 'scan_kuitansi_fiktif.jpg',
      status: 'Diterima',
      verification_code: 'SEC-2222',
      investigator_notes: 'Menunggu penugasan tim investigator lapangan.'
    },
    {
      id: 'WBS-2026-0003',
      created_at: '2026-01-14',
      reporter_type: 'Identitas Diketahui',
      reporter_name: 'Wahid Febri',
      reporter_email: 'wahid@sitama.co.id',
      reporter_phone: '081234567890',
      reporter_relation: 'Karyawan',
      accused_name: 'Deffa Kanegian',
      accused_position: 'Branch Operasional Head',
      accused_department: 'Operasional Lapangan',
      category: 'Pelecehan',
      incident_date: '2026-01-10',
      location: 'Area Proyek Infrastruktur',
      chronology: 'Terlapor melakukan intimidasi verbal berulang kali serta tindakan pemerasan pengkondisian lapangan terhadap sub-kontraktor.',
      attachment_name: 'rekaman_suara_intimidasi.mp3',
      status: 'Selesai',
      verification_code: 'SEC-3333',
      investigator_notes: 'Investigasi selesai. Tindakan disiplin tingkat berat berupa mutasi non-job telah dijatuhkan kepada terlapor.'
    },
    {
      id: 'WBS-2026-0004',
      created_at: '2026-02-19',
      reporter_type: 'Anonim',
      accused_name: 'Christian Pahlevi',
      accused_position: 'Head Audit & Quality Control',
      accused_department: 'Internal Audit',
      category: 'Konflik Kepentingan',
      incident_date: '2026-02-10',
      location: 'Ruang Komite Tender',
      chronology: 'Terlapor memenangkan perusahaan tender PT. Solusi Kelola Pratama di mana pemilik saham terbesar dari perusahaan tersebut adalah Ayah kandung sendiri.',
      attachment_name: 'akta_perusahaan_pt_Solusi_Kelola_Pratama.pdf',
      status: 'Investigasi',
      verification_code: 'SEC-4444',
      investigator_notes: 'Berkas kepemilikan saham PT. Solusi Kelola Pratama sedang diverifikasi di Kemenkumham.'
    }
  ];

  for (const rep of mockReports) {
    insertStmt.run(
      rep.id,
      rep.created_at,
      rep.reporter_type,
      rep.reporter_name || null,
      rep.reporter_email || null,
      rep.reporter_phone || null,
      rep.reporter_relation || null,
      rep.accused_name,
      rep.accused_position || null,
      rep.accused_department || null,
      rep.category,
      rep.incident_date,
      rep.location,
      rep.chronology,
      rep.attachment_name || null,
      rep.status,
      rep.verification_code,
      rep.investigator_notes || null
    );
  }
}

// Seed initial comments if empty
const commentCountStmt = db.prepare('SELECT COUNT(*) as count FROM report_comments');
const commentRow = commentCountStmt.get() as { count: number };
if (commentRow.count === 0) {
  const insertComment = db.prepare(`
    INSERT INTO report_comments (report_id, sender, comment, created_at)
    VALUES (?, ?, ?, ?)
  `);
  
  insertComment.run(
    'WBS-2026-0001',
    'Investigator',
    'Terima kasih atas laporan Anda. Mohon unggah bukti fisik tambahan pendukung (jika ada) untuk mempermudah proses investigasi.',
    '2026-03-02 10:15:00'
  );
  insertComment.run(
    'WBS-2026-0001',
    'Reporter',
    'Baik Pak, dokumen kuitansi penggelembungan dana kontainer sudah saya unggah pada lampiran.',
    '2026-03-02 14:22:15'
  );
  insertComment.run(
    'WBS-2026-0001',
    'Investigator',
    'Kuitansi telah kami terima dan saat ini sedang dikoordinasikan dengan tim audit internal.',
    '2026-03-03 09:30:00'
  );
  
  insertComment.run(
    'WBS-2026-0002',
    'Investigator',
    'Laporan Anda sudah masuk ke sistem kami. Tim investigator sedang ditugaskan ke cabang bersangkutan.',
    '2026-06-09 08:00:00'
  );
}

// Database query helpers
export function getAllReports(): Report[] {
  const stmt = db.prepare('SELECT * FROM reports ORDER BY created_at DESC');
  return stmt.all() as Report[];
}

export function getReportById(id: string): Report | undefined {
  const stmt = db.prepare('SELECT * FROM reports WHERE id = ?');
  return stmt.get(id) as Report | undefined;
}

export function createReport(report: Omit<Report, 'id' | 'created_at' | 'status'>): Report {
  const randomId = Math.floor(100000 + Math.random() * 900000);
  const id = `WBS-2026-${randomId}`;
  const created_at = new Date().toISOString().split('T')[0];
  const status = 'Diterima';

  const stmt = db.prepare(`
    INSERT INTO reports (
      id, created_at, reporter_type, reporter_name, reporter_email, reporter_phone, reporter_relation,
      accused_name, accused_position, accused_department, category, incident_date, location, chronology,
      attachment_name, status, verification_code, investigator_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    created_at,
    report.reporter_type,
    report.reporter_name || null,
    report.reporter_email || null,
    report.reporter_phone || null,
    report.reporter_relation || null,
    report.accused_name,
    report.accused_position || null,
    report.accused_department || null,
    report.category,
    report.incident_date,
    report.location,
    report.chronology,
    report.attachment_name || null,
    status,
    report.verification_code,
    null
  );

  return {
    ...report,
    id,
    created_at,
    status,
    investigator_notes: undefined
  };
}

export function updateReportStatus(id: string, status: 'Diterima' | 'Investigasi' | 'Selesai', notes?: string): boolean {
  const stmt = db.prepare('UPDATE reports SET status = ?, investigator_notes = ? WHERE id = ?');
  const result = stmt.run(status, notes || null, id);
  return result.changes > 0;
}

export function checkReportStatus(id: string, code: string): Report | undefined {
  const stmt = db.prepare('SELECT * FROM reports WHERE id = ? AND verification_code = ?');
  return stmt.get(id, code) as Report | undefined;
}

export function getCommentsByReportId(reportId: string): ReportComment[] {
  const stmt = db.prepare('SELECT * FROM report_comments WHERE report_id = ? ORDER BY created_at ASC');
  return stmt.all(reportId) as ReportComment[];
}

export function addComment(reportId: string, sender: 'Investigator' | 'Reporter', comment: string): ReportComment {
  const created_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const stmt = db.prepare('INSERT INTO report_comments (report_id, sender, comment, created_at) VALUES (?, ?, ?, ?)');
  const result = stmt.run(reportId, sender, comment, created_at);
  return {
    id: result.lastInsertRowid as number,
    report_id: reportId,
    sender,
    comment,
    created_at
  };
}
