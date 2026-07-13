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

export type ActiveTab = 'public' | 'investigator';

export interface ReportComment {
  id?: number;
  report_id: string;
  sender: 'Investigator' | 'Reporter';
  comment: string;
  created_at: string;
}
