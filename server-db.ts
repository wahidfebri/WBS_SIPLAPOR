import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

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

export interface Attachment {
  filename: string;
  file_data: string; // base64 text
  mime_type: string;
}

const db = new Database('wbs.sqlite');
const BACKUP_FILE = path.join(process.cwd(), 'wbs_backup.json');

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

  CREATE TABLE IF NOT EXISTS attachments (
    filename TEXT PRIMARY KEY,
    file_data TEXT NOT NULL,
    mime_type TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    target_id TEXT,
    details TEXT,
    created_at TEXT NOT NULL
  );
`);

// Function to generate and save a JSON backup of the entire system
export function saveBackup(): void {
  try {
    const reports = db.prepare('SELECT * FROM reports').all() as Report[];
    const comments = db.prepare('SELECT * FROM report_comments').all() as ReportComment[];
    const attachments = db.prepare('SELECT * FROM attachments').all() as Attachment[];
    const activityLogs = db.prepare('SELECT * FROM activity_logs').all() as any[];

    const backupData = {
      reports,
      comments,
      attachments,
      activityLogs
    };

    fs.writeFileSync(BACKUP_FILE, JSON.stringify(backupData, null, 2), 'utf-8');
    console.log('[System DB] Backup saved successfully to wbs_backup.json');
  } catch (err) {
    console.error('[System DB] Failed to save backup:', err);
  }
}

// Check database status and restore from backup if empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM reports');
const row = countStmt.get() as { count: number };

if (row.count === 0) {
  if (fs.existsSync(BACKUP_FILE)) {
    // 1. Restore from backup
    try {
      console.log('[System DB] SQLite empty, restoring from backup...');
      const backupRaw = fs.readFileSync(BACKUP_FILE, 'utf-8');
      const backupData = JSON.parse(backupRaw);

      if (backupData.reports && Array.isArray(backupData.reports)) {
        const insertReport = db.prepare(`
          INSERT INTO reports (
            id, created_at, reporter_type, reporter_name, reporter_email, reporter_phone, reporter_relation,
            accused_name, accused_position, accused_department, category, incident_date, location, chronology,
            attachment_name, status, verification_code, investigator_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const rep of backupData.reports) {
          insertReport.run(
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
        console.log(`[System DB] Restored ${backupData.reports.length} reports.`);
      }

      if (backupData.comments && Array.isArray(backupData.comments)) {
        const insertComment = db.prepare(`
          INSERT INTO report_comments (id, report_id, sender, comment, created_at)
          VALUES (?, ?, ?, ?, ?)
        `);
        for (const comm of backupData.comments) {
          insertComment.run(
            comm.id,
            comm.report_id,
            comm.sender,
            comm.comment,
            comm.created_at
          );
        }
        console.log(`[System DB] Restored ${backupData.comments.length} comments.`);
      }

      if (backupData.attachments && Array.isArray(backupData.attachments)) {
        const insertAttachment = db.prepare(`
          INSERT OR REPLACE INTO attachments (filename, file_data, mime_type)
          VALUES (?, ?, ?)
        `);
        for (const att of backupData.attachments) {
          insertAttachment.run(
            att.filename,
            att.file_data,
            att.mime_type
          );
        }
        console.log(`[System DB] Restored ${backupData.attachments.length} attachments.`);
      }

      if (backupData.activityLogs && Array.isArray(backupData.activityLogs)) {
        const insertLog = db.prepare(`
          INSERT INTO activity_logs (id, username, role, action, target_id, details, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const log of backupData.activityLogs) {
          insertLog.run(
            log.id,
            log.username,
            log.role,
            log.action,
            log.target_id || null,
            log.details || null,
            log.created_at
          );
        }
        console.log(`[System DB] Restored ${backupData.activityLogs.length} activity logs.`);
      }
    } catch (err) {
      console.error('[System DB] Failed to restore from backup:', err);
    }
  } else {
    // 2. Seed with initial mock data if backup file is not present
    console.log('[System DB] Seed database with default mock data...');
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

    // Seed comments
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

    saveBackup();
  }
}

// Function to rebuild/sync missing physical uploads from sqlite
export function restorePhysicalFiles(): void {
  try {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const stmt = db.prepare('SELECT * FROM attachments');
    const attachments = stmt.all() as Attachment[];
    let count = 0;
    for (const att of attachments) {
      const filePath = path.join(uploadsDir, att.filename);
      if (!fs.existsSync(filePath)) {
        const fileBuffer = Buffer.from(att.file_data, 'base64');
        fs.writeFileSync(filePath, fileBuffer);
        count++;
      }
    }
    if (count > 0) {
      console.log(`[System DB] Restored ${count} physical files in uploads directory.`);
    }
  } catch (err) {
    console.error('[System DB] Failed to restore physical files:', err);
  }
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
  const randomId = Math.floor(1000 + Math.random() * 9000);
  const id = `WBS-${randomId}`;
  const created_at = new Date().toISOString().split('T')[0];
  const status = 'Diterima';
  const verification_code = id;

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
    verification_code,
    null
  );

  const newReport: Report = {
    ...report,
    id,
    created_at,
    status,
    verification_code,
    investigator_notes: undefined
  };

  saveBackup();
  return newReport;
}

export function updateReportStatus(id: string, status: 'Diterima' | 'Investigasi' | 'Selesai', notes?: string): boolean {
  const stmt = db.prepare('UPDATE reports SET status = ?, investigator_notes = ? WHERE id = ?');
  const result = stmt.run(status, notes || null, id);
  if (result.changes > 0) {
    saveBackup();
    return true;
  }
  return false;
}

export function checkReportStatus(id: string, code: string): Report | undefined {
  const stmt = db.prepare('SELECT * FROM reports WHERE id = ? AND (verification_code = ? OR verification_code = id OR ? = id)');
  return stmt.get(id, code, code) as Report | undefined;
}

export function deleteReport(id: string): boolean {
  // Check if report has any attachment to delete
  const report = getReportById(id);
  if (report && report.attachment_name) {
    const files = report.attachment_name.split(',');
    for (const file of files) {
      const trimmedFile = file.trim();
      if (!trimmedFile) continue;
      const stmtDelAttach = db.prepare('DELETE FROM attachments WHERE filename = ?');
      stmtDelAttach.run(trimmedFile);
      // Delete local physical file if it exists
      const filePath = path.join(process.cwd(), 'uploads', trimmedFile);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.error('[System DB] Failed to delete physical attachment file:', e);
        }
      }
    }
  }

  const stmt = db.prepare('DELETE FROM reports WHERE id = ?');
  const result = stmt.run(id);
  if (result.changes > 0) {
    saveBackup();
    return true;
  }
  return false;
}

export function getCommentsByReportId(reportId: string): ReportComment[] {
  const stmt = db.prepare('SELECT * FROM report_comments WHERE report_id = ? ORDER BY created_at ASC');
  return stmt.all(reportId) as ReportComment[];
}

export function addComment(reportId: string, sender: 'Investigator' | 'Reporter', comment: string): ReportComment {
  const created_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const stmt = db.prepare('INSERT INTO report_comments (report_id, sender, comment, created_at) VALUES (?, ?, ?, ?)');
  const result = stmt.run(reportId, sender, comment, created_at);
  const newComment = {
    id: result.lastInsertRowid as number,
    report_id: reportId,
    sender,
    comment,
    created_at
  };
  saveBackup();
  return newComment;
}

// Helpers to save and load attachment database blobs
export function saveAttachment(filename: string, file_data: string, mime_type: string): void {
  const stmt = db.prepare('INSERT OR REPLACE INTO attachments (filename, file_data, mime_type) VALUES (?, ?, ?)');
  stmt.run(filename, file_data, mime_type);
  saveBackup();
}

export function getAttachment(filename: string): Attachment | undefined {
  const stmt = db.prepare('SELECT * FROM attachments WHERE filename = ?');
  return stmt.get(filename) as Attachment | undefined;
}

export interface ActivityLog {
  id?: number;
  username: string;
  role: string;
  action: string;
  target_id?: string;
  details?: string;
  created_at: string;
}

export function addActivityLog(username: string, role: string, action: string, target_id?: string, details?: string): ActivityLog {
  const created_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const stmt = db.prepare('INSERT INTO activity_logs (username, role, action, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const result = stmt.run(username, role, action, target_id || null, details || null, created_at);
  const newLog: ActivityLog = {
    id: result.lastInsertRowid as number,
    username,
    role,
    action,
    target_id: target_id || undefined,
    details: details || undefined,
    created_at
  };
  saveBackup();
  return newLog;
}

export function getActivityLogs(): ActivityLog[] {
  const stmt = db.prepare('SELECT * FROM activity_logs ORDER BY created_at DESC');
  return stmt.all() as ActivityLog[];
}

