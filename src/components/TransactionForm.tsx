import React, { useState, useEffect } from 'react';
import { Form, Input, Button, message, Card, Select, InputNumber, Radio } from 'antd';
import { TransactionOutlined, SwapOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { transactionService, accountService } from '../services/api';
import { Account } from '../types';

const TransactionForm: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [transactionMode, setTransactionMode] = useState<'transfer' | 'deposit' | 'withdraw'>('transfer');

  // 계좌 목록 로드
  useEffect(() => {
    const loadAccounts = async () => {
      setLoadingAccounts(true);
      try {
        const result = await accountService.getAccounts();
        if (result.success) {
          setAccounts(result.data);
        }
      } catch (error) {
        message.error('계좌 목록을 불러올 수 없습니다.');
      } finally {
        setLoadingAccounts(false);
      }
    };

    loadAccounts();
  }, []);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      let result;

      if (transactionMode === 'transfer') {
        // 이체
        result = await transactionService.createTransaction({
          from_account_number: values.from_account_number,
          to_account_number: values.to_account_number,
          to_bank_name: values.to_bank_name || 'KB국민은행',
          amount: values.amount,
          sender_memo: values.sender_memo
        });
      } else if (transactionMode === 'deposit') {
        // 입금
        result = await transactionService.createDeposit(
          values.account_number,
          values.amount,
          values.memo
        );
      } else {
        // 출금
        result = await transactionService.createWithdraw(
          values.account_number,
          values.amount,
          values.memo
        );
      }
      
      if (result.success) {
        message.success(result.message || '거래가 성공적으로 등록되었습니다.');
        form.resetFields();
        // 계좌 목록 다시 로드 (잔액 업데이트 반영)
        const accountsResult = await accountService.getAccounts();
        if (accountsResult.success) {
          setAccounts(accountsResult.data);
        }
      } else {
        message.error(result.message || '거래 등록에 실패했습니다.');
      }
    } catch (error) {
      message.error('거래 등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const getSelectedAccount = (accountNumber: string) => {
    return accounts.find(acc => acc.account_number === accountNumber);
  };

  return (
    <Card title="수동 거래 등록" style={{ maxWidth: 700, margin: '0 auto' }}>
      <Radio.Group 
        value={transactionMode} 
        onChange={(e) => {
          setTransactionMode(e.target.value);
          form.resetFields();
        }}
        style={{ marginBottom: 24 }}
        buttonStyle="solid"
        size="large"
      >
        <Radio.Button value="transfer">
          <SwapOutlined /> 이체
        </Radio.Button>
        <Radio.Button value="deposit">
          <DownloadOutlined /> 입금
        </Radio.Button>
        <Radio.Button value="withdraw">
          <UploadOutlined /> 출금
        </Radio.Button>
      </Radio.Group>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        autoComplete="off"
      >
        {transactionMode === 'transfer' && (
          <>
            <Form.Item
              label="보내는 계좌"
              name="from_account_number"
              rules={[{ required: true, message: '보내는 계좌를 선택해주세요!' }]}
            >
              <Select
                placeholder="보내는 계좌 선택"
                size="large"
                loading={loadingAccounts}
                showSearch
                optionFilterProp="children"
                onChange={(value) => {
                  const account = getSelectedAccount(value);
                  if (account) {
                    form.setFieldsValue({ from_balance: account.balance });
                  }
                }}
              >
                {accounts.map(account => (
                  <Select.Option key={account.id} value={account.account_number}>
                    {account.account_name} ({account.account_number}) - 잔액: {account.balance.toLocaleString()}원
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            {form.getFieldValue('from_account_number') && (
              <Card size="small" style={{ marginBottom: 16, backgroundColor: '#f0f8ff' }}>
                <p><strong>출금 가능 잔액:</strong> {getSelectedAccount(form.getFieldValue('from_account_number'))?.balance.toLocaleString()}원</p>
              </Card>
            )}

            <Form.Item
              label="받는 계좌번호"
              name="to_account_number"
              rules={[
                { required: true, message: '받는 계좌번호를 입력해주세요!' },
                { pattern: /^\d{3}-\d{3}-\d{6}$/, message: '계좌번호 형식: 000-000-000000' }
              ]}
            >
              <Input 
                placeholder="000-000-000000" 
                size="large"
              />
            </Form.Item>

            <Form.Item
              label="받는 은행"
              name="to_bank_name"
              initialValue="KB국민은행"
              rules={[{ required: true, message: '받는 은행을 선택해주세요!' }]}
            >
              <Select size="large">
                <Select.Option value="KB국민은행">KB국민은행</Select.Option>
                <Select.Option value="신한은행">신한은행</Select.Option>
                <Select.Option value="우리은행">우리은행</Select.Option>
                <Select.Option value="하나은행">하나은행</Select.Option>
                <Select.Option value="농협은행">농협은행</Select.Option>
                <Select.Option value="카카오뱅크">카카오뱅크</Select.Option>
                <Select.Option value="토스뱅크">토스뱅크</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="이체 메모"
              name="sender_memo"
            >
              <Input 
                placeholder="이체 메모 (선택사항)" 
                size="large"
                maxLength={20}
              />
            </Form.Item>
          </>
        )}

        {(transactionMode === 'deposit' || transactionMode === 'withdraw') && (
          <>
            <Form.Item
              label={transactionMode === 'deposit' ? '입금 계좌' : '출금 계좌'}
              name="account_number"
              rules={[{ required: true, message: '계좌를 선택해주세요!' }]}
            >
              <Select
                placeholder="계좌 선택"
                size="large"
                loading={loadingAccounts}
                showSearch
                optionFilterProp="children"
              >
                {accounts.map(account => (
                  <Select.Option key={account.id} value={account.account_number}>
                    {account.account_name} ({account.account_number}) - 잔액: {account.balance.toLocaleString()}원
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            {form.getFieldValue('account_number') && (
              <Card size="small" style={{ marginBottom: 16, backgroundColor: transactionMode === 'deposit' ? '#f0fff0' : '#fff0f0' }}>
                <p><strong>현재 잔액:</strong> {getSelectedAccount(form.getFieldValue('account_number'))?.balance.toLocaleString()}원</p>
              </Card>
            )}

            <Form.Item
              label="거래 메모"
              name="memo"
            >
              <Input 
                placeholder={transactionMode === 'deposit' ? '입금 메모' : '출금 메모'} 
                size="large"
              />
            </Form.Item>
          </>
        )}

        <Form.Item
          label="거래 금액"
          name="amount"
          rules={[
            { required: true, message: '거래 금액을 입력해주세요!' },
            { type: 'number', min: 1, message: '1원 이상 입력해주세요!' }
          ]}
        >
          <InputNumber 
            style={{ width: '100%' }}
            size="large"
            formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={value => value!.replace(/\$\s?|(,*)/g, '')}
            addonAfter="원"
            placeholder="0"
          />
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={loading}
            size="large"
            icon={<TransactionOutlined />}
            style={{ width: '100%' }}
          >
            {transactionMode === 'transfer' ? '이체하기' : 
             transactionMode === 'deposit' ? '입금하기' : '출금하기'}
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default TransactionForm;