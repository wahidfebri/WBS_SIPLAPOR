import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldAlert,
  EyeOff,
  Eye,
  Search,
  Filter,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  FileText,
  PlusCircle,
  RefreshCw,
  Briefcase,
  MapPin,
  Calendar,
  User,
  Lock,
  FileUp,
  Database,
  Inbox,
  AlertCircle,
  Users,
  Building,
  HelpCircle,
  ShieldCheck,
  Send,
  Sparkles,
  ExternalLink,
  Download,
  Trash2,
  FileSpreadsheet,
  Activity,
  UserCheck,
  History,
  BarChart3
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { Report, ActiveTab, ReportComment } from './types';
import sipLogo from './assets/images/sip_logo_1783949102828.jpg';
import sitamaWatermark from './assets/images/sitama_watermark_1783949702804.jpg';

const CustomXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const value = payload.value;
  
  let lines: string[] = [];
  if (value === 'Pelanggaran K3 & Lingkungan') {
    lines = ['Pelanggaran K3', '& Lingkungan'];
  } else if (value === 'Konflik Kepentingan') {
    lines = ['Konflik', 'Kepentingan'];
  } else {
    // If it's a single word but has spaces we could split too, but let's stick to the user's requested specific categories
    lines = [value];
  }

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fill="#64748b" className="font-mono text-[9px] font-bold">
        {lines.map((line, idx) => (
          <tspan key={idx} x={0} dy={idx === 0 ? 0 : 11}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('public');
  const [publicSubView, setPublicSubView] = useState<'home' | 'lapor' | 'cek'>('home');
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [dbStatus, setDbStatus] = useState<'connected' | 'error'>('connected');

  // Comments State
  const [comments, setComments] = useState<ReportComment[]>([]);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [commentsLoading, setCommentsLoading] = useState<boolean>(false);

  // Form State
  const [reporterType, setReporterType] = useState<'Anonim' | 'Identitas Diketahui'>('Anonim');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterEmail, setReporterEmail] = useState<string>('');
  const [reporterPhone, setReporterPhone] = useState<string>('');
  const [reporterRelation, setReporterRelation] = useState<string>('');
  const [accusedName, setAccusedName] = useState<string>('');
  const [accusedPosition, setAccusedPosition] = useState<string>('');
  const [accusedDepartment, setAccusedDepartment] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [incidentDate, setIncidentDate] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [chronology, setChronology] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>('');
  const [agreement, setAgreement] = useState<boolean>(false);

  // Success Submission State
  const [submittedTicket, setSubmittedTicket] = useState<Report | null>(null);

  // Status Checker State
  const [checkTicketId, setCheckTicketId] = useState<string>('');
  const [checkVerificationCode, setCheckVerificationCode] = useState<string>('');
  const [checkedReport, setCheckedReport] = useState<Report | null>(null);
  const [checkError, setCheckError] = useState<string>('');
  const [checkLoading, setCheckLoading] = useState<boolean>(false);

  // Admin Controls State
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [updateStatus, setUpdateStatus] = useState<'Diterima' | 'Investigasi' | 'Selesai'>('Diterima');
  const [updateNotes, setUpdateNotes] = useState<string>('');
  const [isAdminActionLoading, setIsAdminActionLoading] = useState<boolean>(false);

  // Delete Confirmation Dialog State
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string>('');

  // Admin Login State
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem('adminToken'));
  const [adminUsername, setAdminUsername] = useState<string>(localStorage.getItem('adminUsername') || '');
  const [adminRole, setAdminRole] = useState<'Editor' | 'Viewer' | ''>((localStorage.getItem('adminRole') as any) || '');
  const [loginUsername, setLoginUsername] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');
  const [loginLoading, setLoginLoading] = useState<boolean>(false);

  // Admin Sub-tab & Activity Log States
  const [activeAdminSubTab, setActiveAdminSubTab] = useState<'laporan' | 'logs'>('laporan');
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [activityLogsLoading, setActivityLogsLoading] = useState<boolean>(false);
  const [logSearchQuery, setLogSearchQuery] = useState<string>('');
  const [logFilterRole, setLogFilterRole] = useState<string>('ALL');

  // FAQ Expanded State
  const [faqExpanded, setFaqExpanded] = useState<number | null>(null);

  // Fetch all reports for investigator panel
  const fetchReports = async () => {
    if (!adminToken) return;
    setIsLoading(true);
    try {
      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'X-User-Role': adminRole,
          'X-User-Name': adminUsername
        }
      });
      if (response.status === 401) {
        handleAdminLogout();
        return;
      }
      if (!response.ok) throw new Error('Gagal mengambil data dari SQL Database');
      const data = await response.json();
      setReports(data);
      setDbStatus('connected');
    } catch (error) {
      console.error(error);
      setDbStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch activity logs
  const fetchActivityLogs = async () => {
    if (!adminToken) return;
    setActivityLogsLoading(true);
    try {
      const response = await fetch('/api/admin/activity-logs', {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'X-User-Role': adminRole,
          'X-User-Name': adminUsername
        }
      });
      if (!response.ok) throw new Error('Gagal mengambil data log aktivitas');
      const data = await response.json();
      setActivityLogs(data);
    } catch (error) {
      console.error(error);
    } finally {
      setActivityLogsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'investigator' && adminToken) {
      fetchReports();
      if (activeAdminSubTab === 'logs') {
        fetchActivityLogs();
      }
    }
  }, [activeTab, adminToken, activeAdminSubTab]);

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminUsername('');
    setAdminRole('');
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    localStorage.removeItem('adminRole');
    setLoginUsername('');
    setLoginPassword('');
    setLoginError('');
    setReports([]);
    setActivityLogs([]);
    setActiveAdminSubTab('laporan');
  };

  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Login gagal');
      }
      const data = await response.json();
      setAdminToken(data.token);
      setAdminUsername(data.username);
      setAdminRole(data.role);
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminUsername', data.username);
      localStorage.setItem('adminRole', data.role);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  // File upload handler (Base64)
  const handleFileUpload = async (filesInput: FileList | File[] | File) => {
    let filesArray: File[] = [];
    if (filesInput instanceof File) {
      filesArray = [filesInput];
    } else if (filesInput instanceof FileList) {
      filesArray = Array.from(filesInput);
    } else if (Array.isArray(filesInput)) {
      filesArray = filesInput;
    }

    const MAX_SINGLE_SIZE = 50 * 1024 * 1024; // 50MB limit
    
    // Check if any file exceeds 50MB
    for (const file of filesArray) {
      if (file.size > MAX_SINGLE_SIZE) {
        setUploadError(`Ukuran berkas "${file.name}" terlalu besar. Maksimal adalah 50MB.`);
        return;
      }
    }

    setUploading(true);
    setUploadError('');

    try {
      const uploadedNames: string[] = [];
      
      for (const file of filesArray) {
        const fileUploadedName = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = async () => {
            const fileData = reader.result as string;
            try {
              const response = await fetch('/api/upload', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  fileName: file.name,
                  fileData: fileData
                })
              });

              if (!response.ok) {
                const errData = await response.json();
                reject(new Error(errData.error || `Gagal mengunggah berkas ${file.name}.`));
                return;
              }

              const data = await response.json();
              resolve(data.fileName);
            } catch (err: any) {
              reject(err);
            }
          };

          reader.onerror = () => {
            reject(new Error(`Gagal membaca berkas ${file.name}.`));
          };

          reader.readAsDataURL(file);
        });
        
        uploadedNames.push(fileUploadedName);
      }

      // Append new files to the list
      setAttachmentName((prev) => {
        const existing = prev ? prev.split(',').map(f => f.trim()).filter(Boolean) : [];
        const combined = [...existing, ...uploadedNames];
        return combined.join(',');
      });
    } catch (err: any) {
      setUploadError(err.message || 'Terjadi kesalahan saat mengunggah berkas.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileUpload(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  // Handle Form Submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chronology.length < 100) {
      alert('Kronologi kejadian harus minimal 100 karakter.');
      return;
    }

    const randomSec = Math.floor(1000 + Math.random() * 9000);
    const verification_code = `SEC-${randomSec}`;

    const payload = {
      reporter_type: reporterType,
      reporter_name: reporterType === 'Identitas Diketahui' ? reporterName : undefined,
      reporter_email: reporterType === 'Identitas Diketahui' ? reporterEmail : undefined,
      reporter_phone: reporterType === 'Identitas Diketahui' ? reporterPhone : undefined,
      reporter_relation: reporterType === 'Identitas Diketahui' ? reporterRelation : undefined,
      accused_name: accusedName,
      accused_position: accusedPosition || undefined,
      accused_department: accusedDepartment || undefined,
      category,
      incident_date: incidentDate,
      location,
      chronology,
      attachment_name: attachmentName || undefined,
      verification_code
    };

    setIsLoading(true);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Terjadi kesalahan saat menyimpan laporan');
      }

      const savedReport = await response.json();
      // Include the generated code for display purposes
      savedReport.verification_code = verification_code;
      setSubmittedTicket(savedReport);

      // Clear form states
      setAccusedName('');
      setAccusedPosition('');
      setAccusedDepartment('');
      setCategory('');
      setIncidentDate('');
      setLocation('');
      setChronology('');
      setAttachmentName('');
      setReporterName('');
      setReporterEmail('');
      setReporterPhone('');
      setReporterRelation('');
      setAgreement(false);

      // Scroll to result
      setTimeout(() => {
        document.getElementById('submission-result')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

      // Refresh admin data
      fetchReports();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Download Ticket Registration Number as Image (PNG)
  const handleDownloadTicket = () => {
    if (!submittedTicket) return;
    
    // Create canvas
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Helper to wrap text nicely on canvas
    const wrapText = (
      context: CanvasRenderingContext2D,
      text: string,
      x: number,
      y: number,
      maxWidth: number,
      lineHeight: number
    ): number => {
      const words = text.split(' ');
      let line = '';
      let currentY = y;
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = context.measureText(testLine);
        const testWidth = metrics.width;
        if (testWidth > maxWidth && n > 0) {
          context.fillText(line, x, currentY);
          line = words[n] + ' ';
          currentY += lineHeight;
        } else {
          line = testLine;
        }
      }
      context.fillText(line, x, currentY);
      return currentY + lineHeight;
    };

    // 1. Draw solid dark-slate/blue background container
    ctx.fillStyle = "#f8fafc"; // slate-50
    ctx.fillRect(0, 0, 800, 540);

    // 2. Draw card container with border & light shadow
    const x = 30;
    const y = 30;
    const w = 740;
    const h = 480;
    const r = 16; // border radius
    
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#e2e8f0"; // slate-200
    ctx.stroke();

    // 3. Draw Header Title and Company Name
    ctx.textAlign = "center";
    ctx.fillStyle = "#0f766e"; // emerald-700
    ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
    ctx.fillText("WBS PORTAL - SIP LAPOR!", 400, 75);

    ctx.fillStyle = "#64748b"; // slate-500
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("PT. SOLUSI INTEGRASI PRATAMA", 400, 100);

    // 4. Draw Header Divider Line
    ctx.beginPath();
    ctx.moveTo(60, 125);
    ctx.lineTo(740, 125);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#e2e8f0";
    ctx.stroke();

    // 5. Draw Registration label
    ctx.fillStyle = "#94a3b8"; // slate-400
    ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
    ctx.fillText("NOMOR REGISTRASI LAPORAN", 400, 160);

    // 6. Draw Registration Code Pill/Card
    const pillX = 250;
    const pillY = 180;
    const pillW = 300;
    const pillH = 72;
    const pillR = 12;

    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY);
    ctx.lineTo(pillX + pillW - pillR, pillY);
    ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR);
    ctx.lineTo(pillX + pillW, pillY + pillH - pillR);
    ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - pillR, pillY + pillH);
    ctx.lineTo(pillX + pillR, pillY + pillH);
    ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - pillR);
    ctx.lineTo(pillX, pillY + pillR);
    ctx.quadraticCurveTo(pillX, pillY, pillX + pillR, pillY);
    ctx.closePath();
    ctx.fillStyle = "#f0fdf4"; // emerald-50
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#bbf7d0"; // emerald-200
    ctx.stroke();

    // Draw Code inside the Pill
    ctx.fillStyle = "#047857"; // emerald-700
    ctx.font = "bold 32px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(submittedTicket.id, 400, pillY + (pillH / 2));
    ctx.textBaseline = "alphabetic"; // reset baseline

    // 7. Draw Red Warning Card / Container
    const warnX = 60;
    const warnY = 280;
    const warnW = 680;
    const warnH = 200;
    const warnR = 12;

    ctx.beginPath();
    ctx.moveTo(warnX + warnR, warnY);
    ctx.lineTo(warnX + warnW - warnR, warnY);
    ctx.quadraticCurveTo(warnX + warnW, warnY, warnX + warnW, warnY + warnR);
    ctx.lineTo(warnX + warnW, warnY + warnH - warnR);
    ctx.quadraticCurveTo(warnX + warnW, warnY + warnH, warnX + warnW - warnR, warnY + warnH);
    ctx.lineTo(warnX + warnR, warnY + warnH);
    ctx.quadraticCurveTo(warnX, warnY + warnH, warnX, warnY + warnH - warnR);
    ctx.lineTo(warnX, warnY + warnR);
    ctx.quadraticCurveTo(warnX, warnY, warnX + warnR, warnY);
    ctx.closePath();
    ctx.fillStyle = "#fff1f2"; // rose-50
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fecdd3"; // rose-200
    ctx.stroke();

    // Draw warning text inside
    ctx.textAlign = "left";
    ctx.fillStyle = "#be123c"; // rose-700
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    
    const warnText1 = "PENTING : CATAT DAN SIMPAN NOMOR REGISTRASI. ANDA MEMBUTUHKANNYA UNTUK MEMANTAU STATUS PERKEMBANGAN KASUS ANDA.";
    const nextY = wrapText(ctx, warnText1, 90, 320, 620, 22);

    // Inner divider line in warning box
    ctx.beginPath();
    ctx.moveTo(90, nextY + 8);
    ctx.lineTo(710, nextY + 8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#fda4af"; // rose-300
    ctx.stroke();

    // Disclaimer text
    ctx.fillStyle = "#e11d48"; // rose-600
    ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
    const warnText2 = "#DISCLAIMER : UNTUK MENJAGA KERAHASIAAN PENUH, KODE INI TIDAK DIKIRIM KE EMAIL ATAU NOMOR TELEPON MANAPUN.";
    wrapText(ctx, warnText2, 90, nextY + 34, 620, 20);

    // 8. Download image trigger
    const imageUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `WBS-REGISTRASI-${submittedTicket.id}.png`;
    link.href = imageUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Status Check
  const handleStatusCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckError('');
    setCheckedReport(null);
    setCheckLoading(true);

    try {
      const response = await fetch('/api/reports/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: checkTicketId.trim(),
          verification_code: checkVerificationCode.trim()
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Gagal memverifikasi No Registrasi atau Kode');
      }

      const report = await response.json();
      setCheckedReport(report);
      // Fetch comments for this report
      await fetchComments(report.id, checkVerificationCode.trim());
    } catch (error: any) {
      setCheckError(error.message);
    } finally {
      setCheckLoading(false);
    }
  };

  // Fetch comments for checked report or active admin report
  const fetchComments = async (reportId: string, verificationCode?: string) => {
    setCommentsLoading(true);
    try {
      const url = verificationCode 
        ? `/api/reports/${reportId}/comments?code=${encodeURIComponent(verificationCode)}`
        : `/api/reports/${reportId}/comments`;

      const headers: HeadersInit = {};
      if (adminToken) {
        headers['Authorization'] = `Bearer ${adminToken}`;
        headers['X-User-Role'] = adminRole;
        headers['X-User-Name'] = adminUsername;
      }

      const response = await fetch(url, { headers });
      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  // Add a new comment to report
  const handleAddComment = async (reportId: string, isFromAdmin: boolean, code?: string) => {
    if (!newCommentText.trim()) return;
    if (isFromAdmin && adminRole === 'Viewer') {
      alert('Tindakan Ditolak: Peran Anda (Viewer) hanya diizinkan untuk membaca data (Read-Only).');
      return;
    }
    try {
      const url = `/api/reports/${reportId}/comments`;
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (adminToken) {
        headers['Authorization'] = `Bearer ${adminToken}`;
        headers['X-User-Role'] = adminRole;
        headers['X-User-Name'] = adminUsername;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          comment: newCommentText.trim(),
          code: isFromAdmin ? undefined : code
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Gagal mengirim tanggapan/komentar.');
      }

      setNewCommentText('');
      await fetchComments(reportId, isFromAdmin ? undefined : code);
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Handle Report status updates by admin
  const handleSaveReportUpdates = async () => {
    if (!selectedReport) return;
    if (adminRole === 'Viewer') {
      alert('Tindakan Ditolak: Peran Anda (Viewer) hanya diizinkan untuk membaca data (Read-Only) dan tidak dapat mengubah status.');
      return;
    }
    setIsAdminActionLoading(true);

    try {
      const response = await fetch(`/api/reports/${selectedReport.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
          'X-User-Role': adminRole,
          'X-User-Name': adminUsername
        },
        body: JSON.stringify({
          status: updateStatus,
          investigator_notes: updateNotes
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Gagal menyimpan perubahan');
      }

      // Update local state
      await fetchReports();
      setSelectedReport(null);
      alert(`Berkas ${selectedReport.id} berhasil diperbarui.`);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsAdminActionLoading(false);
    }
  };

  // Trigger Custom React Delete Confirmation Modal
  const handleDeleteReport = (reportId: string) => {
    if (adminRole === 'Viewer') {
      alert('Tindakan Ditolak: Peran Anda (Viewer) hanya diizinkan untuk membaca data (Read-Only) dan tidak dapat menghapus berkas.');
      return;
    }
    setDeleteSuccessMessage('');
    setReportToDelete(reportId);
  };

  // Execute deletion via API
  const executeDeleteReport = async (reportId: string) => {
    if (adminRole === 'Viewer') {
      alert('Tindakan Ditolak: Peran Anda (Viewer) hanya diizinkan untuk membaca data (Read-Only) dan tidak dapat menghapus berkas.');
      return;
    }
    setIsAdminActionLoading(true);
    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${adminToken}`,
          'X-User-Role': adminRole,
          'X-User-Name': adminUsername
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Gagal menghapus laporan');
      }

      await fetchReports();
      setSelectedReport(null);
      setDeleteSuccessMessage(`Laporan ${reportId} berhasil dihapus.`);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsAdminActionLoading(false);
    }
  };

  // Filter reports
  const filteredReports = reports.filter((report) => {
    const matchesStatus = filterStatus === 'ALL' || report.status === filterStatus;
    const matchesCategory = filterCategory === 'ALL' || report.category === filterCategory;
    const matchesSearch =
      searchQuery === '' ||
      report.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.accused_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (report.reporter_name && report.reporter_name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesCategory && matchesSearch;
  });

  // Export filtered reports to CSV
  const handleExportToCSV = () => {
    if (filteredReports.length === 0) return;

    // Define CSV Headers
    const headers = [
      'No. Registrasi',
      'Tanggal Masuk',
      'Tipe Pelapor',
      'Nama Pelapor',
      'Email Pelapor',
      'No. Telepon/WhatsApp',
      'Hubungan dengan Perusahaan',
      'Nama Terlapor',
      'Jabatan Terlapor',
      'Departemen Terlapor',
      'Kategori Pelanggaran',
      'Tanggal Kejadian',
      'Lokasi Kejadian',
      'Kronologi Kejadian',
      'Dokumen Bukti',
      'Status Kasus',
      'Kode Verifikasi',
      'Catatan Penyelidik'
    ];

    // Helper to safely format a field for CSV
    const escapeCSVField = (val: any) => {
      if (val === null || val === undefined) return '""';
      let str = String(val);
      // Escape double quotes by doubling them
      str = str.replace(/"/g, '""');
      // Wrap in double quotes
      return `"${str}"`;
    };

    // Construct rows
    const rows = filteredReports.map((report) => {
      const isAnon = report.reporter_type === 'Anonim';
      const reporterName = isAnon ? 'Anonim' : (report.reporter_name || '-');
      const reporterEmail = isAnon ? 'Anonim' : (report.reporter_email || '-');
      const reporterPhone = isAnon ? 'Anonim' : (report.reporter_phone || '-');
      const reporterRelation = isAnon ? 'Anonim' : (report.reporter_relation || '-');

      return [
        report.id,
        report.created_at,
        report.reporter_type,
        reporterName,
        reporterEmail,
        reporterPhone,
        reporterRelation,
        report.accused_name,
        report.accused_position || '-',
        report.accused_department || '-',
        report.category,
        report.incident_date,
        report.location,
        report.chronology,
        report.attachment_name || '-',
        report.status,
        report.verification_code,
        report.investigator_notes || '-'
      ].map(escapeCSVField).join(',');
    });

    // Combine headers and rows with CRLF and add BOM for proper Excel UTF-8 display
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

    // Create Blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    link.href = url;
    link.setAttribute('download', `wbs_laporan_export_${dateStr}_${timeStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Calculate statistics
  const statTotal = reports.length;
  const statDiterima = reports.filter(r => r.status === 'Diterima').length;
  const statInvestigasi = reports.filter(r => r.status === 'Investigasi').length;
  const statSelesai = reports.filter(r => r.status === 'Selesai').length;

  // Calculate category statistics for visual statistics chart
  const categoryCounts = reports.reduce((acc: any, report: any) => {
    let cat = report.category || 'Lainnya';
    if (cat === 'Pelanggaran K3') {
      cat = 'Pelanggaran K3 & Lingkungan';
    }
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const categoriesList = [
    'Fraud',
    'Korupsi',
    'Pelecehan',
    'Konflik Kepentingan',
    'Pelanggaran K3 & Lingkungan',
    'Lainnya'
  ];

  const chartData = categoriesList.map(cat => ({
    name: cat,
    jumlah: categoryCounts[cat] || 0
  }));

  // Filter logs
  const filteredLogs = activityLogs.filter(log => {
    const matchesSearch = !logSearchQuery || 
      log.username.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(logSearchQuery.toLowerCase())) ||
      (log.target_id && log.target_id.toLowerCase().includes(logSearchQuery.toLowerCase()));
    
    const matchesRole = logFilterRole === 'ALL' || log.role === logFilterRole;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-600 flex flex-col antialiased selection:bg-blue-500/20 selection:text-blue-900 pb-24 relative">
      {/* Watermark Logo Background */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden opacity-[0.03] select-none">
        <img 
          src={sitamaWatermark} 
          alt="Watermark SITAMA" 
          className="w-full max-w-4xl object-contain"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Top Professional Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-4">
              <img 
                src={sipLogo} 
                alt="SIP Logo" 
                style={{ width: '125px', height: '80px' }}
                className="object-contain py-1"
                referrerPolicy="no-referrer"
              />
              <div className="h-10 w-px bg-slate-200 hidden sm:block" />
              <div>
                <h1 
                  style={{ width: '340px', height: '46.2656px', fontSize: '21px', color: '#3176e4' }}
                  className="font-bold tracking-tight uppercase font-display flex items-center gap-2"
                >
                  WBS PORTAL - SIP LAPOR! <span className="text-blue-700 font-sans font-bold text-[10px] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">INTEGRITAS</span>
                </h1>
                <p 
                  style={{ width: '240.547px', height: '20px', fontSize: '13px', color: '#0a0909' }}
                  className="font-sans uppercase tracking-wider font-bold"
                >
                  PT. SOLUSI INTEGRASI PRATAMA
                </p>
              </div>
            </div>

            {/* Premium Compliance Badge */}
            <div className="hidden md:flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs">
                Sistem Pengaduan Mandiri (WBS) Active
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          {activeTab === 'public' ? (
            <motion.div
              key="public-portal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
            >
              <AnimatePresence mode="wait">
                {publicSubView === 'home' && (
                  <motion.div
                    key="view-home"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Hero Banner Section */}
                    <div className="bg-white border border-blue-100 rounded-2xl relative overflow-hidden p-8 sm:p-12 shadow-sm text-center mb-8">
                      <div className="absolute inset-0 bg-grid-dots opacity-30 pointer-events-none" />
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs text-blue-700 mb-6 uppercase tracking-widest font-display font-semibold">
                        <Sparkles className="h-3 w-3 text-blue-600 animate-pulse" /> Integrity First
                      </span>
                      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight font-display">
                        Membangun Budaya Integritas Melalui Pelaporan Aman & Terpercaya
                      </h2>
                      <p className="mt-4 text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
                        Laporkan setiap dugaan pelanggaran hukum, etika bisnis, maupun peraturan di lingkungan PT. Solusi Integrasi Pratama secara rahasia.
                      </p>
                      <div className="mt-8 flex justify-center gap-4 flex-wrap">
                        <button
                          onClick={() => { setPublicSubView('lapor'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-display font-bold uppercase tracking-wider px-6 py-3.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer flex items-center gap-2"
                        >
                          <PlusCircle className="h-4 w-4" /> Buat Laporan Baru
                        </button>
                        <button
                          onClick={() => { setPublicSubView('cek'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-display font-bold uppercase tracking-wider px-6 py-3.5 rounded-lg border border-slate-200 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex items-center gap-2"
                        >
                          <Clock className="h-4 w-4 text-slate-500" /> Cek Status Laporan
                        </button>
                      </div>
                    </div>

              {/* Core Values Ribbon */}
              <div className="bg-blue-50 border border-blue-100/60 rounded-xl py-4 px-6 shadow-sm mb-10 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                <div className="relative z-10 flex flex-wrap justify-center gap-8 text-xs font-semibold tracking-widest uppercase text-slate-700 font-display">
                  <span className="flex items-center gap-2 text-blue-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span> Rahasia
                  </span>
                  <span className="flex items-center gap-2 text-blue-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span> Aman
                  </span>
                  <span className="flex items-center gap-2 text-blue-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span> Transparan
                  </span>
                  <span className="flex items-center gap-2 text-blue-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span> Independen
                  </span>
                  <span className="flex items-center gap-2 text-blue-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.4)]"></span> Terpercaya
                  </span>
                </div>
              </div>

              {/* About & Categories Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                <div className="lg:col-span-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="absolute inset-0 bg-grid-dots opacity-20 pointer-events-none" />
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-4 pb-2 border-b border-slate-100 font-display">
                    <Building className="h-4 w-4 text-blue-600" /> Tentang WBS
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Whistleblower System (WBS) adalah sarana pelaporan yang disediakan bagi karyawan, vendor, mitra, dan publik untuk melaporkan dugaan pelanggaran etika dan hukum secara bertanggung jawab.
                  </p>
                  <h4 className="font-bold text-xs text-slate-800 mt-6 mb-3 uppercase tracking-wider font-display">Tujuan Utama WBS:</h4>
                  <ul className="text-xs text-slate-600 space-y-2.5">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">✓</span> Mencegah kecurangan (Fraud).
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">✓</span> Menegakkan Good Corporate Governance.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">✓</span> Melindungi pelapor dari tindakan balasan.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">✓</span> Menjaga standar profesionalitas kerja.
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-8">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 pb-2 border-b border-slate-100 flex justify-between items-center font-display">
                      <span>Kategori Pelanggaran yang Dapat Dilaporkan</span>
                      <span className="text-[10px] font-sans text-slate-400 font-normal">KATEGORI_LAPORAN</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all duration-300 group">
                        <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2 mb-1.5 group-hover:text-blue-700 transition-colors font-display">
                          <span className="h-2 w-2 bg-red-500 rounded-full" /> Fraud & Korupsi
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Penggelapan aset, mark-up harga, gratifikasi, penyalahgunaan anggaran keuangan perusahaan.</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all duration-300 group">
                        <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2 mb-1.5 group-hover:text-blue-700 transition-colors font-display">
                          <span className="h-2 w-2 bg-amber-500 rounded-full" /> Konflik Kepentingan
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Penyalahgunaan jabatan untuk memenangkan keluarga/mitra pribadi dalam proses komite tender.</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all duration-300 group">
                        <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2 mb-1.5 group-hover:text-blue-700 transition-colors font-display">
                          <span className="h-2 w-2 bg-indigo-500 rounded-full" /> Pelecehan & Bullying
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Intimidasi, diskriminasi SARA, pelecehan seksual, serta perundungan di lingkungan kerja.</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all duration-300 group">
                        <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2 mb-1.5 group-hover:text-blue-700 transition-colors font-display">
                          <span className="h-2 w-2 bg-emerald-500 rounded-full" /> Pelanggaran K3 & Lingkungan
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Pengabaian aturan keselamatan kerja, perusakan lingkungan, pemalsuan dokumen atau data perusahaan.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

            {publicSubView === 'lapor' && (
              <motion.div
                key="view-lapor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                {/* Back Button */}
                <button
                  onClick={() => { setPublicSubView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="inline-flex items-center gap-2 mb-6 px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-wider text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-slate-200/80 rounded-lg border border-slate-200 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                >
                  <ArrowLeft className="h-4 w-4 text-blue-600" /> Kembali ke Beranda
                </button>

                {/* Submission Form Section */}
                <div id="form-laporan-section" className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-12 overflow-hidden relative">
                <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                <div className="bg-slate-50 text-slate-800 px-6 py-4 flex items-center justify-between border-b border-slate-200 relative z-10">
                  <div className="flex items-center gap-2">
                    <PlusCircle className="h-4 w-4 text-blue-600" />
                    <h3 className="font-bold font-display text-xs uppercase tracking-widest">Sampaikan Pengaduan Baru</h3>
                  </div>
                  <span className="text-[10px] font-display text-blue-600 uppercase tracking-widest font-semibold">Sistem database terintegrasi</span>
                </div>

                <form onSubmit={handleFormSubmit} className="p-6 sm:p-8 space-y-8 relative z-10">
                  {/* Reporter Privacy Option */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 mb-4 pb-1 border-b border-slate-200 uppercase tracking-widest font-display flex items-center gap-2">
                      <span className="text-blue-600 font-mono">01.</span> Kerahasiaan Identitas Pelapor
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-300 ${
                        reporterType === 'Anonim'
                          ? 'border-blue-500 bg-blue-50/50 shadow-sm text-slate-900'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:text-slate-800 text-slate-500'
                      }`}>
                        <input
                           type="radio"
                           name="reporter_type"
                           value="Anonim"
                           checked={reporterType === 'Anonim'}
                           onChange={() => setReporterType('Anonim')}
                           className="mt-1.5 accent-blue-600 text-blue-600 focus:ring-blue-500/50 bg-white border-slate-300"
                        />
                        <div>
                          <span className="block text-xs font-bold font-display uppercase tracking-wider flex items-center gap-1.5">
                            <EyeOff className="h-3.5 w-3.5 text-blue-600" /> Lapor secara Anonim
                          </span>
                          <span className="block text-[11px] text-slate-500 mt-1 leading-relaxed">
                            Sistem menyembunyikan identitas Anda secara mutlak. IP address tidak direkam.
                          </span>
                        </div>
                      </label>

                      <label className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-300 ${
                        reporterType === 'Identitas Diketahui'
                          ? 'border-blue-500 bg-blue-50/50 shadow-sm text-slate-900'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:text-slate-800 text-slate-500'
                      }`}>
                        <input
                           type="radio"
                           name="reporter_type"
                           value="Identitas Diketahui"
                           checked={reporterType === 'Identitas Diketahui'}
                           onChange={() => setReporterType('Identitas Diketahui')}
                           className="mt-1.5 accent-blue-600 text-blue-600 focus:ring-blue-500/50 bg-white border-slate-300"
                        />
                        <div>
                          <span className="block text-xs font-bold font-display uppercase tracking-wider flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-blue-600" /> Bagikan Identitas Saya
                          </span>
                          <span className="block text-[11px] text-slate-500 mt-1 leading-relaxed">
                            Mempermudah investigator utama berkomunikasi dengan Anda untuk tindak lanjut bukti.
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Reporter Identity Fields */}
                    {reporterType === 'Identitas Diketahui' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 p-5 bg-slate-50 rounded-xl border border-slate-200"
                      >
                        <div>
                          <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nama Lengkap</label>
                          <input
                            type="text"
                            required
                            value={reporterName}
                            onChange={(e) => setReporterName(e.target.value)}
                            placeholder="Nama sesuai KTP/ID"
                            className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Alamat Email</label>
                          <input
                            type="email"
                            required
                            value={reporterEmail}
                            onChange={(e) => setReporterEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">No. WhatsApp / Telepon</label>
                          <input
                            type="text"
                            required
                            value={reporterPhone}
                            onChange={(e) => setReporterPhone(e.target.value)}
                            placeholder="08123456xxxx"
                            className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Hubungan dengan Perusahaan</label>
                          <select
                            required
                            value={reporterRelation}
                            onChange={(e) => setReporterRelation(e.target.value)}
                            className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                          >
                            <option value="">-- Pilih Hubungan --</option>
                            <option value="Karyawan">Karyawan Internal</option>
                            <option value="Vendor">Vendor / Kontraktor</option>
                            <option value="Mitra">Mitra Kerja</option>
                            <option value="Pelanggan">Pelanggan</option>
                            <option value="Masyarakat">Masyarakat Umum</option>
                          </select>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Accused Section */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 mb-4 pb-1 border-b border-slate-200 uppercase tracking-widest font-display flex items-center gap-2">
                      <span className="text-blue-600 font-mono">02.</span> Identitas Terlapor
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nama Orang yang Dilaporkan *</label>
                        <input
                          type="text"
                          required
                          value={accusedName}
                          onChange={(e) => setAccusedName(e.target.value)}
                          placeholder="Tulis nama lengkap terlapor"
                          className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Jabatan / Posisi</label>
                        <input
                          type="text"
                          value={accusedPosition}
                          onChange={(e) => setAccusedPosition(e.target.value)}
                          placeholder="Tulis jabatannya (jika Anda tahu)"
                          className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Incident Details Section */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 mb-4 pb-1 border-b border-slate-200 uppercase tracking-widest font-display flex items-center gap-2">
                      <span className="text-blue-600 font-mono">03.</span> Kronologi & Detail Kejadian
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kategori Pelanggaran *</label>
                        <select
                          required
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        >
                          <option value="">-- Pilih Kategori --</option>
                          <option value="Fraud">Fraud (Kecurangan)</option>
                          <option value="Korupsi">Korupsi / Suap</option>
                          <option value="Gratifikasi">Gratifikasi / Hadiah Ilegal</option>
                          <option value="Pelecehan">Pelecehan Seksual / Bullying</option>
                          <option value="Konflik Kepentingan">Konflik Kepentingan</option>
                          <option value="Pelanggaran K3">Pelanggaran K3 & Lingkungan</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Tanggal Kejadian *</label>
                        <input
                          type="date"
                          required
                          value={incidentDate}
                          onChange={(e) => setIncidentDate(e.target.value)}
                          className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2 px-3 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 font-sans"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Lokasi Kejadian *</label>
                        <input
                          type="text"
                          required
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="Tempat terjadinya pelanggaran"
                          className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest">Kronologi Kejadian * (Minimal 100 Karakter)</label>
                        <span className={`text-xs font-mono font-bold ${
                          chronology.length < 100 ? 'text-rose-600' : 'text-emerald-600'
                        }`}>
                          {chronology.length} / 100 karakter
                        </span>
                      </div>
                      <textarea
                        required
                        rows={6}
                        value={chronology}
                        onChange={(e) => setChronology(e.target.value)}
                        placeholder="Deskripsikan dengan detail: Apa tindakannya, siapa saja yang terlibat, bagaimana modus operasinya, dan apakah ada dokumen atau bukti fisik tertentu yang tersimpan..."
                        className="w-full text-xs bg-white border border-slate-300 rounded-xl py-3 px-4 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 leading-relaxed"
                      />
                      {chronology.length > 0 && chronology.length < 100 && (
                        <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-sans uppercase tracking-wider">
                          <AlertCircle className="h-3 w-3" /> Kurang {100 - chronology.length} karakter lagi untuk memenuhi kriteria verifikasi utama.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Unggah Dokumen Bukti (Opsional)</label>
                        
                        <div
                          id="drag-drop-zone"
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={`border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer relative ${
                            isDragOver
                              ? 'border-blue-500 bg-blue-50/50'
                              : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/30'
                          }`}
                        >
                          <input
                            type="file"
                            id="file-input"
                            multiple
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          
                          {uploading ? (
                            <div className="flex flex-col items-center justify-center py-2">
                              <RefreshCw className="h-6 w-6 text-blue-500 animate-spin mb-1.5" />
                              <span className="text-[11px] font-sans font-semibold text-blue-600 uppercase tracking-wider">Mengunggah Dokumen...</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center py-2">
                              <FileUp className="h-6 w-6 text-slate-400 mb-1.5" />
                              <p className="text-[11px] font-sans text-slate-600 font-semibold uppercase tracking-wider">Tarik & Lepas Berkas atau <span className="text-blue-600 underline">Klik untuk Pilih</span></p>
                              <p className="text-[9px] font-sans text-slate-400 mt-1 uppercase tracking-widest font-medium">PDF, JPG, XLSX, MP3, PNG (Maks 50MB per file, bisa multiple)</p>
                            </div>
                          )}
                        </div>

                        {/* List of uploaded files */}
                        {attachmentName && (
                          <div className="mt-3 space-y-1.5 max-h-40 overflow-y-auto">
                            <span className="block text-[9px] font-sans font-bold text-slate-400 uppercase tracking-widest mb-1">Dokumen Terunggah ({attachmentName.split(',').length})</span>
                            {attachmentName.split(',').map((file, idx) => {
                              const trimmedFile = file.trim();
                              if (!trimmedFile) return null;
                              const isUploaded = trimmedFile.includes('-') && !isNaN(Number(trimmedFile.split('-')[0]));
                              const displayName = isUploaded ? trimmedFile.split('-').slice(1).join('-') : trimmedFile;
                              return (
                                <div key={idx} className="flex items-center justify-between gap-2 bg-emerald-50/40 border border-emerald-100 p-2 rounded-lg text-xs text-slate-700">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span className="truncate max-w-[180px] font-medium">{displayName}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const updatedList = attachmentName.split(',')
                                        .map(f => f.trim())
                                        .filter(f => f !== trimmedFile);
                                      setAttachmentName(updatedList.join(','));
                                    }}
                                    className="text-[9px] font-sans text-rose-600 hover:text-rose-800 uppercase tracking-widest font-bold border border-rose-200 hover:border-rose-300 px-1.5 py-0.5 rounded bg-white cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {uploadError && (
                          <p className="text-[10px] text-rose-600 mt-1.5 font-sans uppercase tracking-wider font-bold flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> {uploadError}
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-2">
                          <span className="block text-[9px] text-slate-400 font-sans uppercase tracking-wider">
                            Berkas tersimpan aman di server penyidik sebagai bukti fisik otentik.
                          </span>
                          <button
                            type="button"
                            onClick={() => handleFileUpload(new File(["demo content"], "bukti_invoice_transaksi.pdf", { type: "application/pdf" }))}
                            className="text-[9px] font-display text-blue-600 hover:text-blue-800 uppercase tracking-widest font-bold cursor-pointer"
                          >
                            Gunakan Contoh File
                          </button>
                        </div>
                      </div>

                      <div className="flex items-end pb-1">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            required
                            checked={agreement}
                            onChange={(e) => setAgreement(e.target.checked)}
                            className="mt-1 h-4 w-4 accent-blue-600 bg-white border-slate-300 rounded focus:ring-blue-500/50"
                          />
                          <span className="text-[11px] text-slate-500 leading-normal font-sans uppercase tracking-wider">
                            Saya menyatakan bahwa informasi yang disampaikan adalah benar sesuai pengetahuan saya dan dikirim dengan itikad baik demi kebaikan perusahaan.
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Submission Action */}
                  <div className="pt-4 border-t border-slate-200 flex justify-end">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold font-mono text-xs uppercase tracking-widest px-8 py-3.5 rounded shadow-sm cursor-pointer transition-all flex items-center gap-2"
                    >
                      {isLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" /> Menyimpan ke SQL...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" /> Kirim Laporan Pengaduan
                        </>
                      )}
                    </button>
                  </div>
                </form>
                 {/* Submission Success Result Banner */}
                {submittedTicket && (
                  <motion.div
                    id="submission-result"
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="m-6 p-6 sm:p-8 bg-emerald-50 border border-emerald-200 rounded-xl text-slate-700 shadow-sm relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                    <div className="flex items-start gap-4 relative z-10">
                      <div className="bg-emerald-100 border border-emerald-200 p-2.5 rounded text-emerald-600">
                        <CheckCircle className="h-5 w-5" />
                      </div>
                      <div className="flex-grow">
                        <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-2 font-mono uppercase tracking-widest">
                          Laporan Berhasil Disimpan ke SQL Database!
                        </h4>
                        <p className="text-[11px] text-slate-600 mt-2 leading-relaxed font-mono">
                          Terima kasih atas kepedulian Anda. Laporan Anda telah berhasil masuk ke antrean investigasi PT. Solusi Integrasi Pratama. Identitas Anda terenkripsi dengan aman.
                        </p>

                        <div className="mt-6 p-5 bg-white rounded-xl border border-emerald-100 flex flex-col items-center justify-center text-center">
                          <span className="block text-xs font-mono text-slate-500 uppercase tracking-widest mb-1.5">Nomor Registrasi Laporan</span>
                          <span className="block text-3xl font-mono font-black text-emerald-700 select-all tracking-wider mb-4">{submittedTicket.id}</span>
                          <button
                            type="button"
                            onClick={handleDownloadTicket}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-all duration-150 cursor-pointer"
                          >
                            <Download className="h-4 w-4" /> Download Nomor Registrasi
                          </button>
                        </div>

                        <div className="mt-5 space-y-3 bg-rose-50 border border-rose-200/60 p-4 rounded-xl text-rose-700 font-mono font-bold tracking-wide uppercase text-xs">
                          <p className="leading-relaxed">
                            PENTING : CATAT DAN SIMPAN NOMOR REGISTRASI. 
                            ANDA MEMBUTUHKANNYA UNTUK MEMANTAU STATUS PERKEMBANGAN KASUS ANDA.
                          </p>
                          <p className="leading-relaxed text-rose-600 border-t border-rose-200/50 pt-2 text-[11px] font-medium">
                            #DISCLAIMER : UNTUK MENJAGA KERAHASIAAN PENUH, KODE INI TIDAK DIKIRIM KE EMAIL ATAU NOMOR TELEPON MANAPUN.
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {publicSubView === 'cek' && (
            <motion.div
              key="view-cek"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              {/* Back Button */}
              <button
                onClick={() => { setPublicSubView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="inline-flex items-center gap-2 mb-6 px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-wider text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-slate-200/80 rounded-lg border border-slate-200 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
              >
                <ArrowLeft className="h-4 w-4 text-blue-600" /> Kembali ke Beranda
              </button>

              {/* Status Checker Section */}
              <div id="cek-laporan-section" className="bg-white rounded-xl border border-slate-200 shadow-sm mb-12 overflow-hidden relative">
                <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                <div className="bg-slate-50 text-slate-800 px-6 py-4 flex items-center justify-between border-b border-slate-200 relative z-10">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <h3 className="font-bold font-display text-xs uppercase tracking-widest">Cek Status Laporan Pengaduan</h3>
                  </div>
                  <span className="text-[10px] font-sans text-blue-600 uppercase tracking-wider font-bold">Verifikasi Real-time</span>
                </div>

                <div className="p-6 sm:p-8 relative z-10">
                  <form onSubmit={handleStatusCheck} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-9">
                      <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nomor Registrasi Laporan *</label>
                      <input
                        type="text"
                        required
                        value={checkTicketId}
                        onChange={(e) => {
                          setCheckTicketId(e.target.value);
                          setCheckVerificationCode(e.target.value);
                        }}
                        placeholder="Contoh: WBS-2563"
                        className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <button
                        type="submit"
                        disabled={checkLoading}
                        className="w-full bg-blue-600 hover:bg-blue-700 border border-blue-500 disabled:bg-blue-400 text-white font-display font-bold text-[10px] uppercase tracking-widest py-3 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1.5"
                      >
                        {checkLoading ? (
                          <>
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Verifikasi...
                          </>
                        ) : (
                          <>
                            <Search className="h-3.5 w-3.5" /> Cari Laporan
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Checker Error */}
                  {checkError && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-sans flex items-start gap-2.5"
                    >
                      <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-bold uppercase tracking-wider block">Verifikasi Gagal:</span>
                        <p className="mt-1 text-slate-600 font-sans">{checkError}</p>
                        <p className="text-[10px] text-rose-600 mt-1 uppercase tracking-wider font-bold">Harap periksa kembali Nomor Registrasi Anda (Contoh: WBS-2563). Kasus bersifat case-sensitive.</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Checker Success Display Result */}
                  {checkedReport && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-8 p-6 bg-slate-50 border border-slate-200 rounded-xl relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-grid-dots opacity-5 pointer-events-none" />
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest italic mb-4 pb-2 border-b border-slate-200 flex items-center gap-2 relative z-10">
                        <FileText className="h-4 w-4 text-blue-600" /> Resume & Log Kasus Terkini
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                        <div>
                          <table className="min-w-full text-xs text-slate-700 space-y-2 font-mono">
                            <tbody>
                              <tr className="border-b border-slate-200 py-2 block flex justify-between">
                                <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Nomor Registrasi:</td>
                                <td className="font-bold text-blue-600">{checkedReport.id}</td>
                              </tr>
                              <tr className="border-b border-slate-200 py-2 block flex justify-between">
                                <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Kategori Kasus:</td>
                                <td className="text-slate-800">{checkedReport.category === 'Pelanggaran K3' ? 'Pelanggaran K3 & Lingkungan' : checkedReport.category}</td>
                              </tr>
                              <tr className="border-b border-slate-200 py-2 block flex justify-between">
                                <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Pihak Terlapor:</td>
                                <td className="text-slate-800">{checkedReport.accused_name}</td>
                              </tr>
                              <tr className="border-b border-slate-200 py-2 block flex justify-between">
                                <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Tanggal Kirim:</td>
                                <td className="text-slate-800">{checkedReport.created_at}</td>
                              </tr>
                              <tr className="border-b border-slate-200 py-2 block flex justify-between items-center">
                                <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Kerahasiaan:</td>
                                <td>
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-widest border ${
                                    checkedReport.reporter_type === 'Anonim' 
                                      ? 'bg-slate-200 text-slate-700 border-slate-300' 
                                      : 'bg-blue-100 text-blue-700 border-blue-200'
                                  }`}>
                                    {checkedReport.reporter_type}
                                  </span>
                                </td>
                              </tr>
                              {checkedReport.attachment_name && (
                                <tr className="border-b border-slate-200 py-2 block">
                                  <td className="font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1 block">Dokumen Bukti ({checkedReport.attachment_name.split(',').length}):</td>
                                  <td className="flex flex-col gap-1.5 mt-1">
                                    {checkedReport.attachment_name.split(',').map((att, idx) => {
                                      const trimmedAtt = att.trim();
                                      if (!trimmedAtt) return null;
                                      const isUploaded = trimmedAtt.includes('-') && !isNaN(Number(trimmedAtt.split('-')[0]));
                                      const displayName = isUploaded ? trimmedAtt.split('-').slice(1).join('-') : trimmedAtt;
                                      return (
                                        <a
                                          key={idx}
                                          href={isUploaded ? `/uploads/${trimmedAtt}` : '#/demo-download'}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          download={trimmedAtt}
                                          onClick={(e) => {
                                            if (!isUploaded) {
                                              e.preventDefault();
                                              const demoContent = `Demo Content for: ${trimmedAtt}\nLaporan ID: ${checkedReport.id}\nTanggal Kejadian: ${checkedReport.incident_date}\nKronologi: ${checkedReport.chronology}`;
                                              const blob = new Blob([demoContent], { type: 'text/plain' });
                                              const url = URL.createObjectURL(blob);
                                              const link = document.createElement('a');
                                              link.href = url;
                                              link.download = trimmedAtt;
                                              link.click();
                                              URL.revokeObjectURL(url);
                                            }
                                          }}
                                          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline"
                                        >
                                          <FileText className="h-3.5 w-3.5 text-blue-500" />
                                          <span className="truncate max-w-[180px]">{displayName}</span>
                                        </a>
                                      );
                                    })}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Status Timeline */}
                        <div className="bg-white p-4 rounded border border-slate-200">
                          <span className="block text-[10px] font-mono font-bold text-slate-500 mb-4 uppercase tracking-widest">Tahapan Penyidikan Kasus</span>
                          <div className="space-y-4">
                            <div className="flex items-center gap-3">
                              <span className="h-5 w-5 rounded bg-blue-100 border border-blue-200 text-blue-600 flex items-center justify-center text-[10px] font-bold font-mono">✓</span>
                              <div className="text-xs font-mono">
                                <span className="font-bold block text-slate-800 uppercase tracking-wide text-[11px]">Diterima</span>
                                <span className="text-slate-500 block text-[10px] mt-0.5">Laporan aman disimpan di SQL server</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className={`h-5 w-5 rounded flex items-center justify-center text-[10px] font-bold font-mono border ${
                                checkedReport.status === 'Investigasi' || checkedReport.status === 'Selesai'
                                  ? 'bg-blue-100 border-blue-200 text-blue-600'
                                  : 'bg-slate-100 border-slate-200 text-slate-400'
                              }`}>
                                {checkedReport.status === 'Investigasi' || checkedReport.status === 'Selesai' ? '✓' : '02'}
                              </span>
                              <div className="text-xs font-mono">
                                <span className={`font-bold block uppercase tracking-wide text-[11px] ${
                                  checkedReport.status === 'Investigasi' || checkedReport.status === 'Selesai' ? 'text-slate-800' : 'text-slate-400'
                                }`}>
                                  Verifikasi & Analisis Awal
                                </span>
                                <span className="text-slate-500 block text-[10px] mt-0.5">Penyaringan administratif berkas dokumen</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className={`h-5 w-5 rounded flex items-center justify-center text-[10px] font-bold font-mono border ${
                                checkedReport.status === 'Selesai'
                                  ? 'bg-blue-100 border-blue-200 text-blue-600'
                                  : checkedReport.status === 'Investigasi'
                                  ? 'bg-amber-100 border-amber-200 text-amber-700 animate-pulse'
                                  : 'bg-slate-100 border-slate-200 text-slate-400'
                              }`}>
                                {checkedReport.status === 'Selesai' ? '✓' : '03'}
                              </span>
                              <div className="text-xs font-mono">
                                <span className={`font-bold block uppercase tracking-wide text-[11px] ${
                                  checkedReport.status === 'Investigasi'
                                    ? 'text-amber-700'
                                    : checkedReport.status === 'Selesai'
                                    ? 'text-slate-800'
                                    : 'text-slate-400'
                                }`}>
                                  Investigasi Lapangan & Pembuktian
                                </span>
                                <span className="text-slate-500 block text-[10px] mt-0.5">Kasus ditangani Investigator Kepatuhan Internal</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className={`h-5 w-5 rounded flex items-center justify-center text-[10px] font-bold font-mono border ${
                                checkedReport.status === 'Selesai'
                                  ? 'bg-blue-100 border-blue-200 text-blue-600'
                                  : 'bg-slate-100 border-slate-200 text-slate-400'
                              }`}>
                                {checkedReport.status === 'Selesai' ? '✓' : '04'}
                              </span>
                              <div className="text-xs font-mono">
                                <span className={`font-bold block uppercase tracking-wide text-[11px] ${
                                  checkedReport.status === 'Selesai' ? 'text-slate-800 font-bold' : 'text-slate-400'
                                }`}>
                                  Kasus Selesai & Tindak Lanjut
                                </span>
                                <span className="text-slate-500 block text-[10px] mt-0.5">Pengenaan sanksi administratif atau rekomendasi final</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Investigator Feedback Notes */}
                      <div className="mt-6 p-4 bg-white border border-slate-200 rounded">
                        <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-blue-600" /> Catatan Resmi Investigator Utama
                        </span>
                        <p className="text-xs text-slate-700 italic font-mono leading-relaxed">
                          "{checkedReport.investigator_notes || 'Belum ada catatan penyidikan tambahan. Berkas sedang dalam tinjauan administratif awal.'}"
                        </p>
                      </div>

                      {/* Interactive Comments Thread for Reporter */}
                      <div className="mt-6 border-t border-slate-200 pt-6">
                        <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                          <Send className="h-4 w-4 text-blue-600" /> Komunikasi & Tanggapan Dua Arah
                        </span>
                        
                        <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider mb-4 leading-relaxed">
                          Anda dapat berkomunikasi secara langsung dan aman dengan Tim Investigator melalui forum di bawah ini. Kerahasiaan identitas Anda tetap terjamin sepenuhnya.
                        </p>

                        {/* Comment Bubbles */}
                        <div className="space-y-3 max-h-[300px] overflow-y-auto mb-4 p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                          {commentsLoading ? (
                            <div className="flex items-center justify-center py-6 text-xs text-slate-400 font-mono uppercase tracking-wider gap-2">
                              <RefreshCw className="h-4 w-4 animate-spin text-blue-500" /> Memuat diskusi...
                            </div>
                          ) : comments.length === 0 ? (
                            <div className="text-center py-8 text-xs text-slate-400 font-mono uppercase tracking-wider">
                              Belum ada riwayat tanggapan dua arah. Silakan kirim pesan pertama Anda di bawah ini jika diperlukan.
                            </div>
                          ) : (
                            comments.map((comment) => (
                              <div
                                key={comment.id}
                                className={`flex flex-col max-w-[85%] ${
                                  comment.sender === 'Reporter' ? 'ml-auto items-end' : 'mr-auto items-start'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 mb-1">
                                  {comment.sender === 'Investigator' ? (
                                    <>
                                      <ShieldCheck className="h-3 w-3 text-blue-600" />
                                      <span className="text-[9px] font-mono font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded">Investigator</span>
                                    </>
                                  ) : (
                                    <>
                                      <User className="h-3 w-3 text-slate-500" />
                                      <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider bg-slate-200 border border-slate-300 px-1.5 py-0.5 rounded">Anda (Pelapor)</span>
                                    </>
                                  )}
                                  <span className="text-[8px] text-slate-400 font-mono">{comment.created_at}</span>
                                </div>
                                <div
                                  className={`p-3 rounded-lg text-xs font-mono leading-relaxed shadow-xs ${
                                    comment.sender === 'Reporter'
                                      ? 'bg-blue-600 text-white rounded-tr-none'
                                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                                  }`}
                                >
                                  {comment.comment}
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Send New Comment Input */}
                        <div className="flex gap-2">
                          <textarea
                            rows={2}
                            value={newCommentText}
                            onChange={(e) => setNewCommentText(e.target.value)}
                            placeholder="Ketik tanggapan atau informasi tambahan untuk investigator di sini..."
                            className="flex-grow text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded-lg p-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 resize-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment(checkedReport.id, false, checkVerificationCode.trim())}
                            disabled={!newCommentText.trim()}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-mono font-bold text-xs uppercase tracking-widest px-4 rounded-lg cursor-pointer transition-colors flex flex-col items-center justify-center gap-1.5"
                          >
                            <Send className="h-4 w-4" />
                            <span>Kirim</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {publicSubView === 'home' && (
          /* FAQ Accordion Section */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 relative overflow-hidden mt-8">
                <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6 pb-2 border-b border-slate-100 flex items-center gap-2 relative z-10 font-display">
                  <HelpCircle className="h-4 w-4 text-blue-600" /> Frequently Asked Questions (FAQ)
                </h3>

                <div className="space-y-4 relative z-10">
                  {[
                    {
                      q: 'Apakah saya bisa melapor secara anonim tanpa mencantumkan identitas asli?',
                      a: 'Ya, tentu saja. Anda dapat memilih opsi pelaporan "Anonim" pada formulir. Sistem kami tidak akan merekam alamat IP komputer maupun detail pribadi Anda, sehingga kerahasiaan pelapor terjamin seutuhnya.'
                    },
                    {
                      q: 'Apakah identitas saya akan tetap dirahasiakan jika saya mengisi data diri asli?',
                      a: 'Ya, jaminan kerahasiaan tetap berlaku mutlak. Pengisian nama asli memberikan kemudahan bagi Tim Kepatuhan / Investigasi internal untuk menghubungi Anda kembali guna klarifikasi berkas perkara jika dibutuhkan masukan informasi tambahan.'
                    },
                    {
                      q: 'Apakah semua laporan yang masuk otomatis langsung diproses ke tahap investigasi?',
                      a: 'Tidak semua laporan langsung masuk ke tim pemeriksa. Setiap pengaduan harus melewati fase screening / verifikasi awal terlebih dahulu untuk menilai apakah laporan memenuhi kriteria pelanggaran formal (seperti fraud, korupsi) dan didukung dengan pemaparan kronologi serta bukti awal yang logis dan memadai.'
                    },
                    {
                      q: 'Berapa lama proses penanganan kasus dan investigasi berlangsung?',
                      a: 'Secara umum, proses penanganan membutuhkan waktu antara 1 sampai dengan 7 hari kerja. Durasi ini sangat bergantung pada tingkat kompleksitas perkara, ketersediaan bukti konkret di lapangan, serta cakupan departemen atau unit kerja terlapor yang terlibat.'
                    }
                  ].map((faq, idx) => (
                    <div key={idx} className="border-b border-slate-100 pb-4">
                      <button
                        onClick={() => setFaqExpanded(faqExpanded === idx ? null : idx)}
                        className="w-full text-left font-display font-bold text-slate-700 hover:text-blue-600 transition-colors flex justify-between items-center py-2 cursor-pointer uppercase text-xs tracking-wider"
                      >
                        <span className="text-xs sm:text-sm">{faq.q}</span>
                        {faqExpanded === idx ? <ChevronUp className="h-4 w-4 text-blue-600 flex-shrink-0" /> : <ChevronDown className="h-4 w-4 text-blue-600 flex-shrink-0" />}
                      </button>
                      <AnimatePresence>
                        {faqExpanded === idx && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="text-xs text-slate-600 mt-2 pl-3 border-l-2 border-blue-600 bg-blue-50/30 py-2.5 font-sans leading-relaxed rounded-r-lg"
                          >
                            {faq.a}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
            </div>
            )}
            </motion.div>
          ) : !adminToken ? (
            // ADMIN LOGIN PANEL
            <motion.div
              key="admin-login-portal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-md mx-auto px-4 py-16 relative z-10"
            >
              <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                
                <div className="flex flex-col items-center text-center mb-6">
                  <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-full flex items-center justify-center shadow-sm mb-3">
                    <Lock className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="font-bold font-display text-sm uppercase tracking-widest text-slate-800">Autentikasi Investigator</h3>
                  <p className="text-[11px] font-sans text-slate-500 mt-1 uppercase font-semibold">Silakan masuk untuk mengakses data kasus</p>
                </div>

                <form onSubmit={handleAdminLoginSubmit} className="space-y-4 relative z-10">
                  {loginError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-sans flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Username</label>
                    <input
                      type="text"
                      required
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Masukkan username"
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kata Sandi (Password)</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg py-2.5 px-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold font-display text-xs uppercase tracking-widest py-3 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1.5"
                  >
                    {loginLoading ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" /> memverifikasi...
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Masuk ke Panel
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-100 text-left">
                  <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-widest mb-2 text-center">Akun Investigator (Demo)</span>
                  <div className="space-y-2 text-[11px] font-sans">
                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100/50 transition-colors cursor-pointer" onClick={() => { setLoginUsername('admin'); setLoginPassword('admin123'); }}>
                      <div className="flex justify-between items-center mb-0.5">
                        <strong className="text-slate-700">Senior Penyelidik (admin)</strong>
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-600 text-[9px] font-bold rounded">Editor</span>
                      </div>
                      <div className="text-slate-500 font-mono text-[10px]">Pass: admin123 (Klik untuk isi otomatis)</div>
                    </div>
                    
                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100/50 transition-colors cursor-pointer" onClick={() => { setLoginUsername('editor'); setLoginPassword('editor123'); }}>
                      <div className="flex justify-between items-center mb-0.5">
                        <strong className="text-slate-700">Penyelidik Kasus (editor)</strong>
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-600 text-[9px] font-bold rounded">Editor</span>
                      </div>
                      <div className="text-slate-500 font-mono text-[10px]">Pass: editor123 (Klik untuk isi otomatis)</div>
                    </div>

                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100/50 transition-colors cursor-pointer" onClick={() => { setLoginUsername('viewer'); setLoginPassword('viewer123'); }}>
                      <div className="flex justify-between items-center mb-0.5">
                        <strong className="text-slate-700">Manajemen / Audit (viewer)</strong>
                        <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[9px] font-bold rounded">Viewer</span>
                      </div>
                      <div className="text-slate-500 font-mono text-[10px]">Pass: viewer123 (Klik untuk isi otomatis)</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            // INVESTIGATOR PANEL (ADMIN)
            <motion.div
              key="investigator-portal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10"
            >
              {/* Header Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-sm font-bold tracking-widest text-slate-800 font-display uppercase">Panel Manajemen & Penyelidikan Kasus</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs font-sans text-slate-500 uppercase tracking-wider font-semibold">Gunakan panel ini untuk mengelola status penanganan kasus dan koordinasi berkas penyidikan.</span>
                    <span className="px-2 py-0.5 bg-blue-50 border border-blue-100 text-blue-700 text-[10px] uppercase font-bold rounded-full flex items-center gap-1">
                      <UserCheck className="h-3 w-3" /> {adminUsername} ({adminRole})
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={activeAdminSubTab === 'laporan' ? fetchReports : fetchActivityLogs}
                    disabled={isLoading || activityLogsLoading}
                    className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-display font-bold px-4 py-2.5 rounded-lg text-[10px] uppercase tracking-widest flex items-center gap-2 cursor-pointer transition-colors shadow-sm self-start sm:self-center"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${(isLoading || activityLogsLoading) ? 'animate-spin' : ''}`} /> Sinkronkan Data
                  </button>
                  <button
                    onClick={handleAdminLogout}
                    className="bg-red-50 border border-red-200 hover:bg-red-100/80 text-red-700 font-display font-bold px-4 py-2.5 rounded-lg text-[10px] uppercase tracking-widest flex items-center gap-2 cursor-pointer transition-colors shadow-sm self-start sm:self-center"
                  >
                    <EyeOff className="h-3.5 w-3.5" /> Keluar (Logout)
                  </button>
                </div>
              </div>

              {/* Sub Navigation Tabs */}
              <div className="flex border-b border-slate-200 mb-6 gap-2">
                <button
                  onClick={() => setActiveAdminSubTab('laporan')}
                  className={`px-4 py-2.5 font-display font-bold text-xs uppercase tracking-widest flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                    activeAdminSubTab === 'laporan'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <FileText className="h-4 w-4" /> Daftar Laporan & Statistik
                </button>
                <button
                  onClick={() => setActiveAdminSubTab('logs')}
                  className={`px-4 py-2.5 font-display font-bold text-xs uppercase tracking-widest flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                    activeAdminSubTab === 'logs'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <History className="h-4 w-4" /> Log Aktivitas Pengguna
                </button>
              </div>

              {activeAdminSubTab === 'logs' ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 relative overflow-hidden">
                  <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                  
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
                    <div>
                      <h3 className="font-bold font-display text-sm uppercase tracking-widest text-slate-800 flex items-center gap-2">
                        <History className="h-4 w-4 text-blue-600" /> Log Aktivitas Penyelidikan & Audit
                      </h3>
                      <p className="text-[11px] font-sans text-slate-500 mt-1 uppercase font-semibold">Daftar riwayat aksi pengaksesan berkas dan otorisasi tim investigator</p>
                    </div>
                    <button
                      onClick={fetchActivityLogs}
                      disabled={activityLogsLoading}
                      className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-display font-bold px-3 py-2 rounded text-[9px] uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm self-start animate-none"
                    >
                      <RefreshCw className={`h-3 w-3 ${activityLogsLoading ? 'animate-spin' : ''}`} /> Segarkan Log
                    </button>
                  </div>

                  {/* Log Filter & Search */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 relative z-10">
                    <div>
                      <label className="block text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1">Cari Log (Username, Detail)</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={logSearchQuery}
                          onChange={(e) => setLogSearchQuery(e.target.value)}
                          placeholder="Masukkan kata kunci..."
                          className="w-full text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded py-2 pl-8 pr-3 focus:outline-none focus:border-blue-500/80"
                        />
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1">Filter Peran (Role)</label>
                      <select
                        value={logFilterRole}
                        onChange={(e) => setLogFilterRole(e.target.value)}
                        className="w-full text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded py-2 px-3 focus:outline-none focus:border-blue-500/80"
                      >
                        <option value="ALL">-- Semua Peran --</option>
                        <option value="Editor">Editor</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    </div>
                  </div>

                  {/* Logs Table / List */}
                  <div className="relative z-10 overflow-x-auto border border-slate-100 rounded-lg">
                    {activityLogsLoading ? (
                      <div className="py-12 text-center text-slate-400 text-xs font-mono uppercase">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-blue-500" /> Mengunduh data audit log...
                      </div>
                    ) : filteredLogs.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs font-mono uppercase">
                        Tidak ada catatan log aktivitas yang cocok.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse font-sans text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-mono uppercase text-slate-500 tracking-wider">
                            <th className="py-3 px-4">Waktu</th>
                            <th className="py-3 px-4">Pengguna (Username)</th>
                            <th className="py-3 px-4">Peran (Role)</th>
                            <th className="py-3 px-4">Aksi / Tindakan</th>
                            <th className="py-3 px-4">Target ID</th>
                            <th className="py-3 px-4">Keterangan / Detail</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                          {filteredLogs.map((log: any) => (
                            <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                {new Date(log.created_at).toLocaleString('id-ID', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit'
                                })}
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-800">{log.username}</td>
                              <td className="py-3 px-4 font-sans">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  log.role === 'Editor'
                                    ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                    : 'bg-amber-50 text-amber-700 border border-amber-100'
                                }`}>
                                  {log.role}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-semibold text-slate-800 font-sans">{log.action}</td>
                              <td className="py-3 px-4 text-blue-600 font-bold">{log.target_id || '-'}</td>
                              <td className="py-3 px-4 text-slate-600 max-w-xs truncate font-sans" title={log.details}>{log.details || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Statistics Panel */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white p-6 rounded border border-slate-200 border-t-2 border-t-slate-500 shadow-sm relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                      <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest relative z-10">Total Kasus</span>
                      <span className="block text-2xl font-mono font-bold text-slate-800 mt-2 relative z-10">{statTotal}</span>
                    </div>
                    <div className="bg-white p-6 rounded border border-slate-200 border-t-2 border-t-blue-500 shadow-sm relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                      <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest relative z-10">Diterima / Baru</span>
                      <span className="block text-2xl font-mono font-bold text-blue-600 mt-2 relative z-10">{statDiterima}</span>
                    </div>
                    <div className="bg-white p-6 rounded border border-slate-200 border-t-2 border-t-amber-500 shadow-sm relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                      <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest relative z-10">Investigasi</span>
                      <span className="block text-2xl font-mono font-bold text-amber-600 mt-2 relative z-10">{statInvestigasi}</span>
                    </div>
                    <div className="bg-white p-6 rounded border border-slate-200 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                      <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest relative z-10">Selesai Ditangani</span>
                      <span className="block text-2xl font-mono font-bold text-emerald-600 mt-2 relative z-10">{statSelesai}</span>
                    </div>
                  </div>

                  {/* Visual Statistics Panel */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    {/* Bar Chart */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="h-4 w-4 text-blue-600" />
                        <h4 className="text-[11px] font-sans font-bold text-slate-700 uppercase tracking-widest">Peta Kategori Pelanggaran (Frekuensi)</h4>
                      </div>
                      <div className="h-[260px] w-full text-[10px] font-mono">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" tick={<CustomXAxisTick />} height={45} axisLine={false} tickLine={false} />
                            <YAxis allowDecimals={false} tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <RechartsTooltip 
                              contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '6px', color: '#fff' }}
                              labelStyle={{ fontWeight: 'bold', fontSize: '11px', color: '#38bdf8' }}
                            />
                            <Bar dataKey="jumlah" radius={[4, 4, 0, 0]}>
                              {chartData.map((entry, index) => {
                                const colors = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#64748b'];
                                return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                              })}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Pie Chart */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-4">
                        <Activity className="h-4 w-4 text-blue-600" />
                        <h4 className="text-[11px] font-sans font-bold text-slate-700 uppercase tracking-widest">Proporsi Pelanggaran (%)</h4>
                      </div>
                      <div className="h-[260px] w-full text-[10px] font-mono flex flex-col justify-between">
                        <div className="h-[180px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={chartData.filter(d => d.jumlah > 0)}
                                cx="50%"
                                cy="50%"
                                innerRadius={45}
                                outerRadius={70}
                                paddingAngle={3}
                                dataKey="jumlah"
                              >
                                {chartData.filter(d => d.jumlah > 0).map((entry, index) => {
                                  const colors = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#64748b'];
                                  return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                                })}
                              </Pie>
                              <RechartsTooltip 
                                contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '6px', color: '#fff' }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        {/* Compact Custom Legend */}
                        <div className="grid grid-cols-2 gap-1 px-2 text-[9px] font-sans text-slate-600">
                          {chartData.map((d, i) => {
                            const colors = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#64748b'];
                            return (
                              <div key={i} className="flex items-center gap-1.5 truncate">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colors[i] }} />
                                <span className="truncate">{d.name} ({d.jumlah})</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Filters Panel Controls */}
                  <div className="bg-white p-5 rounded border border-slate-200 shadow-sm mb-6 flex flex-wrap gap-4 items-end justify-between relative overflow-hidden">
                    <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                    <div className="flex flex-wrap gap-4 items-center relative z-10">
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1">Filter Status</label>
                        <select
                          value={filterStatus}
                          onChange={(e) => setFilterStatus(e.target.value)}
                          className="text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded py-2 px-3 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/30"
                        >
                          <option value="ALL">-- Semua Status --</option>
                          <option value="Diterima">Diterima</option>
                          <option value="Investigasi">Investigasi</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1">Filter Kategori</label>
                        <select
                          value={filterCategory}
                          onChange={(e) => setFilterCategory(e.target.value)}
                          className="text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded py-2 px-3 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/30"
                        >
                          <option value="ALL">-- Semua Kategori --</option>
                          <option value="Fraud">Fraud</option>
                          <option value="Korupsi">Korupsi</option>
                          <option value="Pelecehan">Pelecehan</option>
                          <option value="Konflik Kepentingan">Konflik Kepentingan</option>
                          <option value="Pelanggaran K3">Pelanggaran K3 & Lingkungan</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>

                      <div className="relative">
                        <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1">Cari Registrasi / Terlapor</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Ketik kata kunci..."
                            className="text-xs bg-white border border-slate-300 text-slate-800 font-mono rounded py-2 pl-8 pr-3 w-48 sm:w-64 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/30"
                          />
                          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 items-center relative z-10">
                      <div className="text-[10px] text-slate-500 font-bold font-mono bg-slate-50 py-2 px-3 rounded border border-slate-200 uppercase tracking-widest">
                        SQLite Data Count: <span className="text-blue-600 font-mono font-bold">{filteredReports.length}</span>
                      </div>
                      <button
                        onClick={handleExportToCSV}
                        disabled={filteredReports.length === 0}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 border border-emerald-500 disabled:border-slate-200 text-white font-display font-bold px-3 py-2 rounded-lg text-[10px] uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                        title="Ekspor daftar laporan tersaring saat ini ke format CSV"
                      >
                        <Download className="h-3.5 w-3.5" /> Ekspor CSV
                      </button>
                    </div>
                  </div>

                  {/* Data Table */}
                  <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden relative">
                    <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
                    <div className="overflow-x-auto relative z-10">
                      <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-mono text-[10px] uppercase tracking-widest">
                          <tr>
                            <th className="px-6 py-4 text-left">No. Registrasi</th>
                            <th className="px-6 py-4 text-left">Tgl Masuk</th>
                            <th className="px-6 py-4 text-left">Pelapor</th>
                            <th className="px-6 py-4 text-left">Terlapor</th>
                            <th className="px-6 py-4 text-left">Kategori</th>
                            <th className="px-6 py-4 text-left">Status</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs text-slate-700 font-mono">
                          {filteredReports.length > 0 ? (
                            filteredReports.map((report) => (
                              <tr key={report.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4 font-mono font-bold text-blue-600 select-all">{report.id}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-slate-400">{report.created_at}</td>
                                <td className="px-6 py-4 text-slate-700 font-sans">
                                  {report.reporter_type === 'Anonim' ? (
                                    <span className="text-slate-400 italic">Anonim</span>
                                  ) : (
                                    <span>{report.reporter_name}</span>
                                  )}
                                </td>
                                <td className="px-6 py-4 font-sans">
                                  <div className="font-bold text-slate-800">{report.accused_name}</div>
                                  {report.accused_position && <div className="text-[10px] text-slate-400 uppercase tracking-wider">{report.accused_position}</div>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-bold text-slate-500 font-sans">
                                    {report.category === 'Pelanggaran K3' ? 'Pelanggaran K3 & Lingkungan' : report.category}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap font-sans">
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest border ${
                                    report.status === 'Diterima'
                                      ? 'bg-slate-100 border-slate-300 text-slate-600'
                                      : report.status === 'Investigasi'
                                      ? 'bg-amber-100 border-amber-300 text-amber-700'
                                      : 'bg-blue-100 border-blue-300 text-blue-700'
                                  }`}>
                                    {report.status}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                  <button
                                    onClick={() => {
                                      setSelectedReport(report);
                                      setUpdateStatus(report.status);
                                      setUpdateNotes(report.investigator_notes || '');
                                      fetchComments(report.id);
                                    }}
                                    className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-mono font-bold px-3 py-1.5 rounded cursor-pointer transition-colors text-[10px] uppercase tracking-widest shadow-sm"
                                  >
                                    Kelola
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="text-center py-10">
                                <div className="flex flex-col items-center justify-center text-slate-400">
                                  <Inbox className="h-10 w-10 mb-2 stroke-[1.5]" />
                                  <span className="text-xs uppercase tracking-wider font-mono">Tidak ada berkas laporan yang cocok dengan filter Anda.</span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Investigator Case Side Modal/Drawer */}
      <AnimatePresence>
        {selectedReport && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedReport(null)}
              className="fixed inset-0 bg-black/50 z-50 pointer-events-auto backdrop-blur-xs"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="fixed inset-y-0 right-0 max-w-xl md:max-w-4xl lg:max-w-5xl w-full bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col relative"
            >
              <div className="absolute inset-0 bg-grid-dots opacity-10 pointer-events-none" />
              <div className="bg-slate-50 text-slate-800 px-6 py-5 flex items-center justify-between border-b border-slate-200 relative z-10">
                <div>
                  <h3 className="font-bold text-sm uppercase tracking-wider">Detail & Kontrol Penanganan Berkas</h3>
                  <p className="text-xs text-blue-600 font-mono mt-0.5 uppercase tracking-wider font-semibold">ID: {selectedReport.id}</p>
                </div>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="text-slate-400 hover:text-slate-800 text-3xl font-bold cursor-pointer font-sans leading-none"
                >
                  &times;
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-6 md:p-8 relative z-10 text-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Left Column: Detail Laporan (Col span 7) */}
                  <div className="lg:col-span-7 space-y-6">
                    {/* Reporter Data */}
                    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-2xs">
                      <span className="block text-[11px] font-mono font-bold text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                        <User className="h-4 w-4 text-blue-600" /> Informasi Pelapor
                      </span>
                      {selectedReport.reporter_type === 'Anonim' ? (
                        <p className="text-slate-400 italic text-sm font-sans uppercase tracking-wider">Pelapor bersifat Anonim (Kerahasiaan Terjaga)</p>
                      ) : (
                        <table className="min-w-full text-sm text-slate-700">
                          <tbody>
                            <tr className="border-b border-slate-200/50 py-2 flex justify-between items-center">
                              <td className="font-bold text-slate-500 uppercase tracking-wider text-[11px] font-mono">Nama Pelapor:</td>
                              <td className="text-slate-800 font-bold">{selectedReport.reporter_name}</td>
                            </tr>
                            <tr className="border-b border-slate-200/50 py-2 flex justify-between items-center">
                              <td className="font-bold text-slate-500 uppercase tracking-wider text-[11px] font-mono">Email:</td>
                              <td className="text-slate-800">{selectedReport.reporter_email}</td>
                            </tr>
                            <tr className="border-b border-slate-200/50 py-2 flex justify-between items-center">
                              <td className="font-bold text-slate-500 uppercase tracking-wider text-[11px] font-mono">No. HP:</td>
                              <td className="text-slate-800">{selectedReport.reporter_phone}</td>
                            </tr>
                            <tr className="py-2 flex justify-between items-center">
                              <td className="font-bold text-slate-500 uppercase tracking-wider text-[11px] font-mono">Hubungan:</td>
                              <td className="text-slate-800">{selectedReport.reporter_relation}</td>
                            </tr>
                          </tbody>
                        </table>
                      )}
                    </div>

                    {/* Accused Data */}
                    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-2xs">
                      <span className="block text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-3">
                        Pihak Terlapor
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200/60">
                          <span className="block text-slate-400 text-[10px] font-mono uppercase tracking-wider">Nama Pelaku</span>
                          <span className="font-bold text-slate-800 block mt-1">{selectedReport.accused_name}</span>
                        </div>
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200/60">
                          <span className="block text-slate-400 text-[10px] font-mono uppercase tracking-wider">Jabatan & Unit</span>
                          <span className="font-bold text-slate-800 block mt-1">
                            {selectedReport.accused_position || '-'} {selectedReport.accused_department ? `(${selectedReport.accused_department})` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Case Meta */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-2xs">
                      <div>
                        <span className="block text-slate-500 uppercase tracking-widest text-[11px] font-mono font-bold">Kategori & Tanggal</span>
                        <span className="block text-slate-800 font-bold mt-1 text-sm">
                          {selectedReport.category === 'Pelanggaran K3' ? 'Pelanggaran K3 & Lingkungan' : selectedReport.category}
                        </span>
                        <span className="block text-slate-400 mt-1 font-mono text-xs">{selectedReport.incident_date}</span>
                      </div>
                      <div>
                        <span className="block text-slate-500 uppercase tracking-widest text-[11px] font-mono font-bold">Lokasi Kejadian</span>
                        <span className="block text-slate-800 font-bold mt-1 text-sm">{selectedReport.location}</span>
                      </div>
                    </div>

                    {/* Chronology Detail */}
                    <div>
                      <span className="block text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-2">
                        Isi Kronologi Pelaporan
                      </span>
                      <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 text-slate-700 leading-relaxed font-sans whitespace-pre-wrap max-h-60 overflow-y-auto shadow-2xs">
                        {selectedReport.chronology}
                      </div>
                    </div>

                    {/* Attachment */}
                    {selectedReport.attachment_name && (
                      <div>
                        <span className="block text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-2">
                          Dokumen Lampiran ({selectedReport.attachment_name.split(',').length})
                        </span>
                        <div className="grid grid-cols-1 gap-2">
                          {selectedReport.attachment_name.split(',').map((att, idx) => {
                            const trimmedAtt = att.trim();
                            if (!trimmedAtt) return null;
                            const isUploaded = trimmedAtt.includes('-') && !isNaN(Number(trimmedAtt.split('-')[0]));
                            const displayName = isUploaded ? trimmedAtt.split('-').slice(1).join('-') : trimmedAtt;
                            return (
                              <a
                                key={idx}
                                href={isUploaded ? `/uploads/${trimmedAtt}` : '#/demo-download'}
                                target="_blank"
                                rel="noopener noreferrer"
                                download={trimmedAtt}
                                onClick={(e) => {
                                  if (!isUploaded) {
                                    e.preventDefault();
                                    const demoContent = `Demo Content for: ${trimmedAtt}\nLaporan ID: ${selectedReport.id}\nTanggal Kejadian: ${selectedReport.incident_date}\nKronologi: ${selectedReport.chronology}`;
                                    const blob = new Blob([demoContent], { type: 'text/plain' });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = trimmedAtt;
                                    link.click();
                                    URL.revokeObjectURL(url);
                                  }
                                }}
                                className="flex items-center justify-between gap-3 text-xs text-blue-600 hover:text-blue-800 bg-blue-50/50 hover:bg-blue-50 p-3 rounded-xl border border-blue-200 cursor-pointer transition-all shadow-2xs"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                                  <span className="truncate max-w-[200px] font-bold">
                                    {displayName}
                                  </span>
                                </div>
                                <span className="text-[9px] font-display font-bold uppercase tracking-widest text-blue-600 border border-blue-300 rounded-lg px-2 py-0.5 bg-white shadow-2xs shrink-0">Unduh</span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Kontrol & Diskusi (Col span 5) */}
                  <div className="lg:col-span-5 space-y-6">
                    {/* Admin Update Actions Panel */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                      <span className="block text-[11px] font-mono font-bold text-blue-600 uppercase tracking-widest border-b border-slate-100 pb-2 font-semibold">
                        Aksi & Perkembangan Kasus
                      </span>

                      <div>
                        <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Ubah Status Berkas</label>
                        <select
                          value={updateStatus}
                          onChange={(e) => setUpdateStatus(e.target.value as any)}
                          className="w-full text-sm bg-white border border-slate-300 text-slate-800 rounded-lg py-2.5 px-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        >
                          <option value="Diterima">Diterima (Baru)</option>
                          <option value="Investigasi">Investigasi Lapangan</option>
                          <option value="Selesai">Selesai Ditangani</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Catatan Tambahan Investigator Utama</label>
                        <textarea
                          rows={3}
                          value={updateNotes}
                          onChange={(e) => setUpdateNotes(e.target.value)}
                          placeholder="Tulis tanggapan atau instruksi penyidikan berikutnya..."
                          className="w-full text-sm bg-white border border-slate-300 text-slate-800 rounded-lg p-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        />
                      </div>

                      <button
                        onClick={handleSaveReportUpdates}
                        disabled={isAdminActionLoading}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm uppercase tracking-wider py-3 rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                      >
                        {isAdminActionLoading ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin" /> Menyimpan...
                          </>
                        ) : (
                          'Simpan Update Berkas'
                        )}
                      </button>

                      <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
                        <span className="block text-[10px] font-mono font-bold text-rose-500 uppercase tracking-widest">Kelola Laporan Spam</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteReport(selectedReport.id)}
                          disabled={isAdminActionLoading}
                          className="w-full bg-rose-50 hover:bg-rose-100 disabled:bg-slate-100 text-rose-700 disabled:text-slate-400 border border-rose-200 disabled:border-slate-200 font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Trash2 className="h-4 w-4" /> Hapus Laporan (Spam / Tidak Jelas)
                        </button>
                      </div>
                    </div>

                    {/* Comments Thread for Investigator inside Detail Panel */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                      <span className="block text-[11px] font-mono font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1.5 font-semibold">
                        <Send className="h-4 w-4 text-blue-600" /> Komunikasi Dua Arah
                      </span>
                      
                      <p className="text-[11px] text-slate-400 font-sans leading-normal uppercase tracking-wider">
                        Kirim tanggapan langsung kepada pelapor secara anonim & aman. Pesan akan terlihat secara real-time saat pelapor melakukan cek status.
                      </p>

                      {/* Comment list for Investigator */}
                      <div className="space-y-3 max-h-[300px] overflow-y-auto p-4 bg-slate-50 border border-slate-200 rounded-xl">
                        {commentsLoading ? (
                          <div className="flex items-center justify-center py-8 text-sm text-slate-400 font-mono uppercase tracking-wider gap-2">
                            <RefreshCw className="h-4 w-4 animate-spin text-blue-500" /> Memuat diskusi...
                          </div>
                        ) : comments.length === 0 ? (
                          <div className="text-center py-10 text-sm text-slate-400 font-sans uppercase tracking-wider">
                            Belum ada riwayat tanggapan dua arah dengan pelapor.
                          </div>
                        ) : (
                          comments.map((comment) => (
                            <div
                              key={comment.id}
                              className={`flex flex-col max-w-[85%] ${
                                comment.sender === 'Investigator' ? 'ml-auto items-end' : 'mr-auto items-start'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 mb-1">
                                {comment.sender === 'Investigator' ? (
                                  <>
                                    <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                                    <span className="text-[10px] font-mono font-bold text-blue-600 uppercase tracking-wider bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded">Investigator</span>
                                  </>
                                ) : (
                                  <>
                                    <User className="h-3.5 w-3.5 text-slate-500" />
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider bg-slate-200 border border-slate-300 px-1.5 py-0.5 rounded">Pelapor</span>
                                  </>
                                )}
                                <span className="text-[9px] text-slate-400 font-mono">{comment.created_at}</span>
                              </div>
                              <div
                                className={`p-3 rounded-xl text-sm leading-relaxed shadow-xs ${
                                  comment.sender === 'Investigator'
                                    ? 'bg-blue-600 text-white rounded-tr-none'
                                    : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                                }`}
                              >
                                {comment.comment}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Comment Input for Investigator */}
                      <div className="flex gap-2">
                        <textarea
                          rows={2}
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          placeholder="Tulis pesan resmi..."
                          className="flex-grow text-sm bg-white border border-slate-300 text-slate-800 rounded-xl p-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 resize-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddComment(selectedReport.id, true)}
                          disabled={!newCommentText.trim()}
                          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs uppercase tracking-wider px-4 rounded-xl cursor-pointer transition-colors flex flex-col items-center justify-center gap-1.5 shrink-0"
                        >
                          <Send className="h-4 w-4" />
                          <span>Kirim</span>
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {reportToDelete && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] px-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isAdminActionLoading && !deleteSuccessMessage) {
                  setReportToDelete(null);
                }
              }}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs cursor-pointer"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden border border-slate-200 z-10 p-6 flex flex-col"
            >
              {!deleteSuccessMessage ? (
                <>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-600 mb-4 mx-auto border border-rose-100">
                    <Trash2 className="h-6 w-6" />
                  </div>

                  <h3 className="text-base font-bold text-slate-800 text-center font-display uppercase tracking-wider">
                    Konfirmasi Hapus Laporan
                  </h3>
                  
                  <p className="text-xs text-slate-600 text-center mt-3 leading-relaxed">
                    Apakah Anda yakin ingin menghapus laporan dengan nomor registrasi <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">{reportToDelete}</span>?
                  </p>
                  
                  <p className="text-[11px] text-rose-600 font-medium bg-rose-50/50 rounded-xl p-3 border border-rose-100/50 mt-4 leading-relaxed font-sans text-center uppercase tracking-wider">
                    Tindakan ini bersifat PERMANEN dan laporan yang terindikasi SPAM atau tidak jelas akan dihapus sepenuhnya beserta seluruh lampiran dan komentar diskusi.
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isAdminActionLoading}
                      onClick={() => setReportToDelete(null)}
                      className="w-full bg-slate-100 hover:bg-slate-200 disabled:bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isAdminActionLoading}
                      onClick={() => executeDeleteReport(reportToDelete)}
                      className="w-full bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      {isAdminActionLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" /> Menghapus...
                        </>
                      ) : (
                        'Ya, Hapus'
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 mb-4 mx-auto border border-emerald-100">
                    <CheckCircle className="h-6 w-6" />
                  </div>

                  <h3 className="text-base font-bold text-slate-800 text-center font-display uppercase tracking-wider">
                    Laporan Berhasil Dihapus
                  </h3>
                  
                  <p className="text-xs text-slate-600 text-center mt-3 leading-relaxed">
                    Laporan <span className="font-mono font-bold text-slate-700">{reportToDelete}</span> telah berhasil dihapus sepenuhnya dari database.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setReportToDelete(null);
                      setDeleteSuccessMessage('');
                    }}
                    className="mt-6 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer shadow-sm animate-pulse"
                  >
                    Selesai
                  </button>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-slate-50 text-slate-600 py-12 border-t border-slate-200">
        {/* Static Integrated Navigation Switcher inside Footer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 flex flex-col items-center justify-center border-b border-slate-200/50 pb-8 relative z-10">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">Navigasi Portal Utama</span>
          <div className="bg-white border border-slate-200 shadow-sm px-2 py-2 rounded-xl flex items-center gap-2 max-w-sm w-full sm:w-auto">
            <button
              id="tab-public-portal-bottom"
              onClick={() => {
                setActiveTab('public');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex-1 sm:flex-initial px-5 py-2.5 text-[10px] font-mono uppercase tracking-widest rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 font-bold ${
                activeTab === 'public'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Portal Pengaduan</span>
            </button>
            <button
              id="tab-investigator-portal-bottom"
              onClick={() => {
                setActiveTab('investigator');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex-1 sm:flex-initial px-5 py-2.5 text-[10px] font-mono uppercase tracking-widest rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 font-bold ${
                activeTab === 'investigator'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Panel Investigator</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
          <div>
            <div className="flex items-center gap-3 border-b border-slate-200 pb-2 mb-4">
              <img 
                src={sipLogo} 
                alt="SIP Logo" 
                style={{ width: '100px', height: '72px' }}
                className="object-contain bg-white p-1 rounded border border-slate-100 shadow-2xs"
                referrerPolicy="no-referrer"
              />
              <span className="font-bold text-xs font-mono text-slate-800 uppercase tracking-widest">
                PT. Solusi Integrasi Pratama
              </span>
            </div>
            <p className="text-xs font-mono leading-relaxed text-slate-500">
              Berkomitmen untuk menyelenggarakan proses bisnis yang sehat, beretika, profesional, dan menentang keras segala bentuk pelanggaran atau fraud.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-xs font-mono text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4">Pintasan Navigasi</h4>
            <ul className="text-xs text-slate-600 space-y-2 font-mono">
              <li>
                <button onClick={() => { setActiveTab('public'); setPublicSubView('lapor'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-blue-600 cursor-pointer text-left uppercase text-[10px] tracking-wider transition-colors">
                  Sampaikan Pengaduan Baru
                </button>
              </li>
              <li>
                <button onClick={() => { setActiveTab('public'); setPublicSubView('cek'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-blue-600 cursor-pointer text-left uppercase text-[10px] tracking-wider transition-colors">
                  Cek Status Pengaduan
                </button>
              </li>
              <li>
                <button onClick={() => { setActiveTab('investigator'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-blue-600 cursor-pointer text-left uppercase text-[10px] tracking-wider transition-colors">
                  Portal Investigator Utama
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-xs font-mono text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4">Manajemen Kepatuhan Internal</h4>
            <p className="text-xs font-mono leading-relaxed text-slate-500">
              Gedung Graha Solusi Pratama (GSP)<br />
              Email Kepatuhan: compliance@sitama.co.id<br />
              Jakarta - Indonesia
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-[10px] text-slate-400 mt-8 pt-6 border-t border-slate-200/50 font-mono uppercase tracking-wider">
          &copy; 2026 PT. Solusi Integrasi Pratama. Whistleblower System Application Concept. SQLite Full-Stack Connection Active.
        </div>
      </footer>
    </div>
  );
}
