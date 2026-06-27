export interface ServiceAccess {
  sid: string;
  last_at: number;
  ranges: string[];
}

export interface NumberAllocation {
  full_number: string;
  national_number: string;
  no_plus_number: string;
  country: string;
  operator: string;
  allocated_at: number;
  last_otp: string | null;
  last_otp_time: number | null;
  status: 'active' | 'expired';
}

export interface OtpLog {
  otp_id: string;
  number: string;
  message: string;
  time: number;
}

export interface ConsoleHit {
  range: string;
  sid: string;
  message: string;
  time: number;
}

export interface ForwardingConfig {
  enabled: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  forwardEmail: string;
  webhookUrl: string;
}

export interface ForwardingLog {
  id: string;
  number: string;
  message: string;
  time: number;
  type: 'telegram' | 'email' | 'webhook';
  status: 'success' | 'failed';
  error?: string;
}
