import { createClient } from '@supabase/supabase-js';
import { Profile, Account, Transaction, BulkTransaction, ApiResponse, CreateAccountRequest, CreateTransactionRequest } from '../types';

// Supabase 클라이언트 설정
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || 'https://ozvddbtjblhglpoejjhp.supabase.co';
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im96dmRkYnRqYmxoZ2xwb2VqamhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxODk3OTcsImV4cCI6MjA3MDc2NTc5N30.ycSb3EGZPVojKCHDhd-_vL_dh56Y-m1A9UupMX9OTOE';

export const supabase = createClient(supabaseUrl, supabaseKey);

// 인증 관리
export const authService = {
  // 회원가입
  async signUp(email: string, password: string, metadata: { name: string; phone?: string }): Promise<ApiResponse<any>> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata
        }
      });

      if (error) throw error;

      // profiles 테이블에 추가 정보 저장
      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            email: data.user.email,
            name: metadata.name,
            phone: metadata.phone
          });

        if (profileError) {
          console.error('Profile creation error:', profileError);
        }
      }

      return {
        data,
        success: true,
        message: '회원가입이 완료되었습니다. 이메일을 확인해주세요.'
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message || '회원가입 중 오류가 발생했습니다.'
      };
    }
  },

  // 로그인
  async signIn(email: string, password: string): Promise<ApiResponse<any>> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      return {
        data,
        success: true,
        message: '로그인되었습니다.'
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message || '로그인 중 오류가 발생했습니다.'
      };
    }
  },

  // 로그아웃
  async signOut(): Promise<ApiResponse<null>> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      return {
        data: null,
        success: true,
        message: '로그아웃되었습니다.'
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message || '로그아웃 중 오류가 발생했습니다.'
      };
    }
  },

  // 현재 세션 확인
  async getSession() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch (error) {
      console.error('Session error:', error);
      return null;
    }
  }
};

// 사용자 관리
export const userService = {
  // 사용자 목록 조회
  async getUsers(): Promise<ApiResponse<Profile[]>> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        data: data || [],
        success: true
      };
    } catch (error: any) {
      return {
        data: [],
        success: false,
        message: error.message
      };
    }
  },

  // 사용자 생성 (Auth를 통한 회원가입으로 대체)
  async createUser(userData: Omit<Profile, 'id' | 'created_at' | 'updated_at'> & { password: string }): Promise<ApiResponse<Profile>> {
    try {
      const { email, password, name, phone } = userData;
      const authResult = await authService.signUp(email, password, { name, phone });
      
      if (!authResult.success) {
        throw new Error(authResult.message);
      }

      return {
        data: {} as Profile,
        success: true,
        message: authResult.message || '사용자가 생성되었습니다.'
      };
    } catch (error: any) {
      return {
        data: {} as Profile,
        success: false,
        message: error.message
      };
    }
  },

  // 사용자별 계좌 조회
  async getUserAccounts(userId: string): Promise<ApiResponse<Account[]>> {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        data: data || [],
        success: true
      };
    } catch (error: any) {
      return {
        data: [],
        success: false,
        message: error.message
      };
    }
  }
};

// 계좌 관리
export const accountService = {
  // 계좌 목록 조회
  async getAccounts(): Promise<ApiResponse<Account[]>> {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        data: data || [],
        success: true
      };
    } catch (error: any) {
      return {
        data: [],
        success: false,
        message: error.message
      };
    }
  },

  // 계좌 생성
  async createAccount(accountData: CreateAccountRequest): Promise<ApiResponse<Account>> {
    try {
      // 계좌번호 자동 생성
      const { data: accountNumber, error: genError } = await supabase
        .rpc('generate_account_number');

      if (genError) throw genError;

      const newAccount = {
        user_id: accountData.user_id,
        account_number: accountNumber,
        account_name: accountData.account_name,
        bank_name: 'KB국민은행',
        bank_code: 'KB',
        account_type: accountData.account_type,
        balance: accountData.initial_balance || 0,
        is_active: true
      };

      const { data, error } = await supabase
        .from('accounts')
        .insert([newAccount])
        .select()
        .single();

      if (error) throw error;

      return {
        data,
        success: true,
        message: '계좌가 생성되었습니다.'
      };
    } catch (error: any) {
      return {
        data: {} as Account,
        success: false,
        message: error.message
      };
    }
  },

  // 계좌 잔액 조회
  async getAccountBalance(accountNumber: string): Promise<ApiResponse<number>> {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('balance')
        .eq('account_number', accountNumber)
        .single();

      if (error) throw error;

      return {
        data: data.balance,
        success: true
      };
    } catch (error: any) {
      return {
        data: 0,
        success: false,
        message: error.message
      };
    }
  }
};

// 거래 관리
export const transactionService = {
  // 거래 목록 조회
  async getTransactions(): Promise<ApiResponse<Transaction[]>> {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('transaction_date', { ascending: false })
        .limit(100);

      if (error) throw error;

      return {
        data: data || [],
        success: true
      };
    } catch (error: any) {
      return {
        data: [],
        success: false,
        message: error.message
      };
    }
  },

  // 계좌별 거래 조회
  async getAccountTransactions(accountNumber: string): Promise<ApiResponse<Transaction[]>> {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .or(`from_account_number.eq.${accountNumber},to_account_number.eq.${accountNumber}`)
        .order('transaction_date', { ascending: false });

      if (error) throw error;

      return {
        data: data || [],
        success: true
      };
    } catch (error: any) {
      return {
        data: [],
        success: false,
        message: error.message
      };
    }
  },

  // 단일 거래 생성 (이체)
  async createTransaction(transactionData: CreateTransactionRequest): Promise<ApiResponse<any>> {
    try {
      // RPC 함수를 통한 안전한 이체 처리
      const { data, error } = await supabase
        .rpc('admin_process_transfer', {
          p_from_account_number: transactionData.from_account_number,
          p_to_account_number: transactionData.to_account_number,
          p_amount: transactionData.amount,
          p_description: transactionData.sender_memo || ''
        });

      if (error) throw error;

      const result = data as any;
      if (!result.success) {
        throw new Error(result.message);
      }

      return {
        data: result,
        success: true,
        message: result.message || '거래가 완료되었습니다.'
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message || '거래 처리 중 오류가 발생했습니다.'
      };
    }
  },

  // 입금 거래 생성
  async createDeposit(accountNumber: string, amount: number, memo?: string): Promise<ApiResponse<Transaction>> {
    try {
      // 계좌 조회
      const { data: account, error: accountError } = await supabase
        .from('accounts')
        .select('*')
        .eq('account_number', accountNumber)
        .single();

      if (accountError) throw accountError;

      // 거래 생성
      const { data: transaction, error: txError } = await supabase
        .from('transactions')
        .insert([{
          to_account_id: account.id,
          from_account_number: 'SYSTEM',
          to_account_number: accountNumber,
          from_bank_name: 'SYSTEM',
          to_bank_name: 'KB국민은행',
          amount: amount,
          fee: 0,
          sender_memo: memo || '입금',
          transaction_type: 'DEPOSIT',
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (txError) throw txError;

      // 잔액 업데이트
      const { error: updateError } = await supabase
        .from('accounts')
        .update({ balance: account.balance + amount })
        .eq('id', account.id);

      if (updateError) throw updateError;

      return {
        data: transaction,
        success: true,
        message: '입금이 완료되었습니다.'
      };
    } catch (error: any) {
      return {
        data: {} as Transaction,
        success: false,
        message: error.message
      };
    }
  },

  // 출금 거래 생성
  async createWithdraw(accountNumber: string, amount: number, memo?: string): Promise<ApiResponse<Transaction>> {
    try {
      // 계좌 조회
      const { data: account, error: accountError } = await supabase
        .from('accounts')
        .select('*')
        .eq('account_number', accountNumber)
        .single();

      if (accountError) throw accountError;

      // 잔액 확인
      if (account.balance < amount) {
        throw new Error('잔액이 부족합니다.');
      }

      // 거래 생성
      const { data: transaction, error: txError } = await supabase
        .from('transactions')
        .insert([{
          from_account_id: account.id,
          from_account_number: accountNumber,
          to_account_number: 'SYSTEM',
          from_bank_name: 'KB국민은행',
          to_bank_name: 'SYSTEM',
          amount: amount,
          fee: 0,
          sender_memo: memo || '출금',
          transaction_type: 'WITHDRAW',
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (txError) throw txError;

      // 잔액 업데이트
      const { error: updateError } = await supabase
        .from('accounts')
        .update({ balance: account.balance - amount })
        .eq('id', account.id);

      if (updateError) throw updateError;

      return {
        data: transaction,
        success: true,
        message: '출금이 완료되었습니다.'
      };
    } catch (error: any) {
      return {
        data: {} as Transaction,
        success: false,
        message: error.message
      };
    }
  },

  // 거래 검증
  async validateTransaction(transaction: CreateTransactionRequest): Promise<ApiResponse<any>> {
    try {
      // 보내는 계좌 확인
      const { data: fromAccount, error: fromError } = await supabase
        .from('accounts')
        .select('*')
        .eq('account_number', transaction.from_account_number)
        .single();

      if (fromError || !fromAccount) {
        return {
          data: null,
          success: false,
          message: `보내는 계좌 ${transaction.from_account_number}를 찾을 수 없습니다.`
        };
      }

      // 잔액 확인
      if (fromAccount.balance < transaction.amount) {
        return {
          data: null,
          success: false,
          message: `잔액 부족: 현재 ${fromAccount.balance.toLocaleString()}원, 필요 ${transaction.amount.toLocaleString()}원`
        };
      }

      // 받는 계좌 확인 (같은 은행인 경우만)
      if (transaction.to_bank_name === 'KB국민은행') {
        const { data: toAccount, error: toError } = await supabase
          .from('accounts')
          .select('*')
          .eq('account_number', transaction.to_account_number)
          .single();

        if (toError || !toAccount) {
          return {
            data: null,
            success: false,
            message: `받는 계좌 ${transaction.to_account_number}를 KB국민은행에서 찾을 수 없습니다.`
          };
        }
      }

      return {
        data: { valid: true, fromAccount },
        success: true,
        message: '검증 통과'
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message || '검증 중 오류가 발생했습니다.'
      };
    }
  },

  // 대량 거래 생성
  async createBulkTransactions(transactions: BulkTransaction[]): Promise<ApiResponse<any>> {
    try {
      const results = [];
      const errors = [];

      // 먼저 모든 거래 검증
      const validations = [];
      for (const tx of transactions) {
        const validation = await this.validateTransaction({
          from_account_number: tx.from_account_number,
          to_account_number: tx.to_account_number,
          to_bank_name: tx.to_bank_name,
          amount: tx.amount,
          sender_memo: tx.sender_memo
        });
        validations.push({ transaction: tx, validation });
      }

      // 검증 실패한 거래 분리
      const validTransactions = validations.filter(v => v.validation.success);
      const invalidTransactions = validations.filter(v => !v.validation.success);

      // 유효한 거래만 실행
      for (const { transaction } of validTransactions) {
        const result = await this.createTransaction({
          from_account_number: transaction.from_account_number,
          to_account_number: transaction.to_account_number,
          to_bank_name: transaction.to_bank_name,
          amount: transaction.amount,
          sender_memo: transaction.sender_memo
        });

        if (result.success) {
          results.push(result.data);
        } else {
          errors.push({
            transaction,
            error: result.message,
            type: 'execution_failed'
          });
        }
      }

      // 검증 실패 거래도 errors에 추가
      for (const { transaction, validation } of invalidTransactions) {
        errors.push({
          transaction,
          error: validation.message,
          type: 'validation_failed'
        });
      }

      return {
        data: { results, errors },
        success: errors.length === 0,
        message: `${results.length}개 성공, ${errors.length}개 실패`
      };
    } catch (error: any) {
      return {
        data: null,
        success: false,
        message: error.message
      };
    }
  }
};