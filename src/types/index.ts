// KB Star Admin Dashboard - Type Definitions

// 사용자 프로필
export interface Profile {
  id: string;
  email: string;
  name: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

// 계좌
export interface Account {
  id: string;
  user_id: string;
  account_number: string;
  account_name: string;
  bank_name: string;
  bank_code: string;
  balance: number;
  account_type: '자유입출금' | '적금' | '정기예금';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 거래
export interface Transaction {
  id: string;
  from_account_id?: string;
  to_account_id?: string;
  from_account_number: string;
  to_account_number: string;
  from_bank_name: string;
  to_bank_name: string;
  amount: number;
  fee: number;
  sender_memo?: string;
  recipient_memo?: string;
  transaction_type: 'TRANSFER' | 'DEPOSIT' | 'WITHDRAW';
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  transaction_date: string;
  created_at: string;
  updated_at: string;
}

// 대량 거래 (CSV 업로드용)
export interface BulkTransaction {
  from_account_number: string;
  to_account_number: string;
  to_bank_name: string;
  amount: number;
  sender_memo?: string;
  transaction_date: string;
}

// API 응답
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

// 계좌 생성 요청
export interface CreateAccountRequest {
  user_id: string;
  account_name: string;
  account_type: '자유입출금' | '적금' | '정기예금';
  initial_balance?: number;
}

// 거래 생성 요청
export interface CreateTransactionRequest {
  from_account_number: string;
  to_account_number: string;
  to_bank_name: string;
  amount: number;
  sender_memo?: string;
  recipient_memo?: string;
}