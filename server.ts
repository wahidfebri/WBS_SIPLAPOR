import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import fs from 'fs';
import {
  getAllReports,
  getReportById,
  createReport,
  updateReportStatus,
  checkReportStatus,
  getCommentsByReportId,
  addComment,
  deleteReport,
  saveAttachment,
  getAttachment,
  restorePhysicalFiles,
  addActivityLog,
  getActivityLogs
} from './server-db.js';

dotenv.config();

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const AUTH_TOKEN = 'sitama-token-2026';

// Middleware to verify Admin Authorization Token
const checkAdminAuth = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (authHeader === `Bearer ${AUTH_TOKEN}`) {
    req.username = req.headers['x-user-name'] || 'admin';
    req.role = req.headers['x-user-role'] || 'Editor';
    next();
  } else {
    res.status(401).json({ error: 'Sesi masuk kedaluwarsa atau akses ditolak. Silakan login kembali.' });
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set payload size limits for file uploads (via base64)
  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ limit: '60mb', extended: true }));

  // Ensure uploads directory exists
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Auto-restore any missing physical uploads from the database on boot
  restorePhysicalFiles();

  // Custom route to serve uploaded files statically with a perfect database backup fallback
  app.get('/uploads/:filename', (req, res) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(uploadsDir, filename);

      // 1. If physical file exists, serve it immediately (super fast)
      if (fs.existsSync(filePath)) {
        return res.sendFile(filePath);
      }

      // 2. If missing physically (e.g. after a container refresh), pull from database!
      const attachment = getAttachment(filename);
      if (attachment) {
        const fileBuffer = Buffer.from(attachment.file_data, 'base64');
        res.setHeader('Content-Type', attachment.mime_type || 'application/octet-stream');
        
        // Also self-heal: save it back to disk so future requests are instantaneous
        fs.writeFileSync(filePath, fileBuffer);
        return res.send(fileBuffer);
      }

      res.status(404).send('Berkas tidak ditemukan.');
    } catch (err: any) {
      res.status(500).send(err.message);
    }
  });

  // API Route: File Upload (Base64)
  app.post('/api/upload', (req, res) => {
    try {
      const { fileName, fileData } = req.body;
      if (!fileName || !fileData) {
        return res.status(400).json({ error: 'Nama berkas dan data berkas wajib disertakan.' });
      }

      // Check if fileData is a valid base64 URI
      const matches = fileData.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ error: 'Format berkas tidak valid.' });
      }

      const mimeType = matches[1];
      const rawBase64 = matches[2];
      const fileBuffer = Buffer.from(rawBase64, 'base64');
      
      // Sanitise and generate unique filename
      const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueName = `${Date.now()}-${sanitizedName}`;
      const filePath = path.join(uploadsDir, uniqueName);

      // Save physical file
      fs.writeFileSync(filePath, fileBuffer);

      // Save to database as persistent backup
      saveAttachment(uniqueName, rawBase64, mimeType);

      res.status(200).json({
        message: 'Berkas berhasil diunggah',
        fileName: uniqueName,
        originalName: fileName
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Admin Login
  app.post('/api/admin/login', (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'Username dan Password wajib diisi' });
      }

      let role: 'Editor' | 'Viewer' | null = null;
      let authenticated = false;

      // Lowercase to avoid case mismatch
      const normalizedUsername = username.toLowerCase();

      if ((normalizedUsername === ADMIN_USERNAME.toLowerCase() && password === ADMIN_PASSWORD) || (normalizedUsername === 'editor' && password === 'editor123')) {
        role = 'Editor';
        authenticated = true;
      } else if (normalizedUsername === 'viewer' && password === 'viewer123') {
        role = 'Viewer';
        authenticated = true;
      }

      if (authenticated && role) {
        // Log login success
        addActivityLog(username, role, 'Login', undefined, 'Berhasil masuk ke panel investigator');
        res.json({ token: AUTH_TOKEN, username, role });
      } else {
        res.status(401).json({ error: 'Username atau Password yang Anda masukkan salah' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get all reports (Admin)
  app.get('/api/reports', checkAdminAuth, (req: any, res) => {
    try {
      const reports = getAllReports();
      // Log read activity
      addActivityLog(req.username, req.role, 'Membuka daftar laporan pengaduan', undefined, `Membuka total ${reports.length} laporan`);
      res.json(reports);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get single report
  app.get('/api/reports/:id', checkAdminAuth, (req: any, res) => {
    try {
      const report = getReportById(req.params.id);
      if (!report) {
        return res.status(404).json({ error: 'Laporan tidak ditemukan' });
      }
      // Log read single report
      addActivityLog(req.username, req.role, 'Melihat detail laporan', req.params.id, `Melihat detail laporan kasus ${req.params.id}`);
      res.json(report);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Submit new report
  app.post('/api/reports', (req, res) => {
    try {
      const {
        reporter_type,
        reporter_name,
        reporter_email,
        reporter_phone,
        reporter_relation,
        accused_name,
        accused_position,
        accused_department,
        category,
        incident_date,
        location,
        chronology,
        attachment_name,
        verification_code
      } = req.body;

      if (!accused_name || !category || !incident_date || !location || !chronology) {
        return res.status(400).json({ error: 'Field wajib tidak boleh kosong' });
      }

      if (chronology.length < 100) {
        return res.status(400).json({ error: 'Kronologi minimal 100 karakter' });
      }

      const newReport = createReport({
        reporter_type,
        reporter_name,
        reporter_email,
        reporter_phone,
        reporter_relation,
        accused_name,
        accused_position,
        accused_department,
        category,
        incident_date,
        location,
        chronology,
        attachment_name,
        verification_code: verification_code || ""
      });

      res.status(201).json(newReport);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Check report status using registration number
  app.post('/api/reports/check', (req, res) => {
    try {
      const { id, verification_code } = req.body;
      if (!id) {
        return res.status(400).json({ error: 'No Registrasi wajib diisi' });
      }

      // Check using provided code, if none then use id itself as code
      const report = checkReportStatus(id, verification_code || id);
      if (!report) {
        return res.status(401).json({ error: 'No Registrasi atau Kode Verifikasi salah' });
      }

      res.json(report);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Update report status (Admin)
  app.put('/api/reports/:id', checkAdminAuth, (req: any, res) => {
    try {
      if (req.role !== 'Editor') {
        return res.status(403).json({ error: 'Akses ditolak. Peran Anda (Viewer) hanya diizinkan untuk melihat data.' });
      }

      const { status, investigator_notes } = req.body;
      if (!status) {
        return res.status(400).json({ error: 'Status wajib diisi' });
      }

      if (status !== 'Diterima' && status !== 'Investigasi' && status !== 'Selesai') {
        return res.status(400).json({ error: 'Status tidak valid' });
      }

      const success = updateReportStatus(req.params.id, status, investigator_notes);
      if (!success) {
        return res.status(404).json({ error: 'Laporan tidak ditemukan' });
      }

      // Log activity
      addActivityLog(req.username, req.role, 'Memperbarui status laporan', req.params.id, `Memperbarui status menjadi '${status}'`);

      res.json({ message: 'Laporan berhasil diperbarui', id: req.params.id, status, investigator_notes });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Delete report (Admin)
  app.delete('/api/reports/:id', checkAdminAuth, (req: any, res) => {
    try {
      if (req.role !== 'Editor') {
        return res.status(403).json({ error: 'Akses ditolak. Peran Anda (Viewer) hanya diizinkan untuk melihat data.' });
      }

      const success = deleteReport(req.params.id);
      if (!success) {
        return res.status(404).json({ error: 'Laporan tidak ditemukan' });
      }

      // Log activity
      addActivityLog(req.username, req.role, 'Menghapus laporan', req.params.id, `Menghapus laporan kasus ${req.params.id}`);

      res.json({ message: 'Laporan berhasil dihapus', id: req.params.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get comments for a specific report
  app.get('/api/reports/:id/comments', (req, res) => {
    try {
      const reportId = req.params.id;
      const code = req.query.code as string;
      const authHeader = req.headers.authorization;
      const isAdmin = authHeader === `Bearer ${AUTH_TOKEN}`;

      // If not admin, must provide the correct verification code
      if (!isAdmin) {
        if (!code) {
          return res.status(401).json({ error: 'Akses ditolak. Token admin atau Kode Verifikasi diperlukan.' });
        }
        const report = checkReportStatus(reportId, code);
        if (!report) {
          return res.status(401).json({ error: 'Kode Verifikasi tidak valid.' });
        }
      }

      const comments = getCommentsByReportId(reportId);
      res.json(comments);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Add comment to a specific report
  app.post('/api/reports/:id/comments', (req: any, res) => {
    try {
      const reportId = req.params.id;
      const { comment, code } = req.body;
      const authHeader = req.headers.authorization;
      const isAdmin = authHeader === `Bearer ${AUTH_TOKEN}`;

      if (!comment || comment.trim() === '') {
        return res.status(400).json({ error: 'Komentar tidak boleh kosong.' });
      }

      let sender: 'Investigator' | 'Reporter';
      let username = 'Reporter';
      let role = 'Reporter';

      if (isAdmin) {
        sender = 'Investigator';
        username = req.headers['x-user-name'] || 'admin';
        role = req.headers['x-user-role'] || 'Editor';

        if (role !== 'Editor') {
          return res.status(403).json({ error: 'Akses ditolak. Peran Anda (Viewer) hanya diizinkan untuk melakukan tindakan ini.' });
        }
      } else {
        if (!code) {
          return res.status(401).json({ error: 'Akses ditolak. Token admin atau Kode Verifikasi diperlukan.' });
        }
        const report = checkReportStatus(reportId, code);
        if (!report) {
          return res.status(401).json({ error: 'Kode Verifikasi tidak valid.' });
        }
        sender = 'Reporter';
      }

      const newComment = addComment(reportId, sender, comment);

      // Log comment addition by investigator
      if (isAdmin) {
        addActivityLog(username, role, 'Menambahkan komentar', reportId, 'Menambahkan komentar penyelidik');
      }

      res.status(201).json(newComment);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get all activity logs (Admin)
  app.get('/api/admin/activity-logs', checkAdminAuth, (req: any, res) => {
    try {
      const logs = getActivityLogs();
      res.json(logs);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Integrate Vite for development, serve static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[WBS System] Server running on http://localhost:${PORT}`);
  });
}

startServer();
