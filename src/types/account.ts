export interface UserDTO {
  name: string;
  email: string;
}

export interface AuditItemDTO {
  id: string;
  action: string;
  detail: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AuditPageDTO {
  page: number;
  pages: number;
  total: number;
  items: AuditItemDTO[];
}
