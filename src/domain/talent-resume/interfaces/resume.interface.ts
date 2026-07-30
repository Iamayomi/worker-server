export interface ResumeProps {
  id?: string;
  talent_id: string;
  name: string;
  file_url: string;
  file_type?: string;
  is_primary: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ResumeData {
  id: string;
  talentId: string;
  name: string;
  fileUrl: string;
  fileType?: string;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}
