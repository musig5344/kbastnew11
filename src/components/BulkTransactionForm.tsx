import React, { useState } from 'react';
import { Form, Button, message, Card, Input, Upload, Table, Space, Typography, Select, Tag, Alert, Modal } from 'antd';
import { 
  UploadOutlined, 
  DeleteOutlined, 
  SaveOutlined, 
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  SafetyOutlined
} from '@ant-design/icons';
import { transactionService, accountService } from '../services/api';
import { BulkTransaction } from '../types';

const { Text } = Typography;

interface ValidatedTransaction extends BulkTransaction {
  validation_status?: 'pending' | 'valid' | 'invalid';
  validation_message?: string;
  execution_status?: 'pending' | 'success' | 'failed';
  execution_message?: string;
}

const BulkTransactionForm: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [transactions, setTransactions] = useState<ValidatedTransaction[]>([]);
  const [executionResults, setExecutionResults] = useState<any[]>([]);

  // CSV 파일 파싱
  const parseCSV = (text: string): ValidatedTransaction[] => {
    const lines = text.split('\n').filter(line => line.trim());
    const result: ValidatedTransaction[] = [];

    const hasHeader = lines[0].includes('보내는계좌') || lines[0].includes('받는계좌');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    for (const line of dataLines) {
      const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
      
      if (columns.length >= 5) {
        try {
          const transaction: ValidatedTransaction = {
            from_account_number: columns[0],
            to_account_number: columns[1],
            to_bank_name: columns[2] || 'KB국민은행',
            amount: parseInt(columns[3].replace(/[^\d]/g, '')),
            sender_memo: columns[4],
            transaction_date: columns[5] || new Date().toISOString(),
            validation_status: 'pending'
          };

          if (transaction.amount > 0 && 
              transaction.from_account_number && 
              transaction.to_account_number) {
            result.push(transaction);
          }
        } catch (error) {
          console.warn('Invalid row:', line);
        }
      }
    }

    return result;
  };

  // 파일 업로드 처리
  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsedTransactions = parseCSV(text);
        
        if (parsedTransactions.length > 0) {
          setTransactions(parsedTransactions);
          message.success(`${parsedTransactions.length}개의 거래가 파싱되었습니다.`);
        } else {
          message.warning('유효한 거래 데이터를 찾을 수 없습니다.');
        }
      } catch (error) {
        message.error('파일을 읽는 중 오류가 발생했습니다.');
      }
    };
    reader.readAsText(file, 'UTF-8');
    return false;
  };

  // 거래 삭제
  const removeTransaction = (index: number) => {
    const newTransactions = transactions.filter((_, i) => i !== index);
    setTransactions(newTransactions);
  };

  // 수동 거래 추가
  const handleManualAdd = () => {
    form.validateFields().then(values => {
      const newTransaction: ValidatedTransaction = {
        from_account_number: values.from_account_number,
        to_account_number: values.to_account_number,
        to_bank_name: values.to_bank_name || 'KB국민은행',
        amount: values.amount,
        sender_memo: values.sender_memo || '',
        transaction_date: new Date().toISOString(),
        validation_status: 'pending'
      };
      setTransactions([...transactions, newTransaction]);
      form.resetFields();
      message.success('거래가 추가되었습니다.');
    });
  };

  // 거래 검증
  const handleValidate = async () => {
    if (transactions.length === 0) {
      message.warning('검증할 거래가 없습니다.');
      return;
    }

    setValidating(true);
    const validatedTransactions = [...transactions];
    let validCount = 0;
    let invalidCount = 0;

    // 계좌 목록 먼저 조회
    const accountsResult = await accountService.getAccounts();
    const accounts = accountsResult.data || [];
    const accountMap = new Map(accounts.map(acc => [acc.account_number, acc]));

    for (let i = 0; i < validatedTransactions.length; i++) {
      const tx = validatedTransactions[i];
      
      // 보내는 계좌 확인
      const fromAccount = accountMap.get(tx.from_account_number);
      if (!fromAccount) {
        validatedTransactions[i].validation_status = 'invalid';
        validatedTransactions[i].validation_message = '보내는 계좌를 찾을 수 없습니다';
        invalidCount++;
        continue;
      }

      // 잔액 확인
      if (fromAccount.balance < tx.amount) {
        validatedTransactions[i].validation_status = 'invalid';
        validatedTransactions[i].validation_message = `잔액 부족 (현재: ${fromAccount.balance.toLocaleString()}원)`;
        invalidCount++;
        continue;
      }

      // KB국민은행인 경우 받는 계좌 확인
      if (tx.to_bank_name === 'KB국민은행') {
        const toAccount = accountMap.get(tx.to_account_number);
        if (!toAccount) {
          validatedTransactions[i].validation_status = 'invalid';
          validatedTransactions[i].validation_message = 'KB국민은행 내 받는 계좌를 찾을 수 없습니다';
          invalidCount++;
          continue;
        }
      }

      validatedTransactions[i].validation_status = 'valid';
      validatedTransactions[i].validation_message = '검증 통과';
      validCount++;
    }

    setTransactions(validatedTransactions);
    setValidating(false);

    if (validCount === transactions.length) {
      message.success(`모든 거래가 검증을 통과했습니다. (${validCount}건)`);
    } else {
      message.warning(`검증 완료: 통과 ${validCount}건, 실패 ${invalidCount}건`);
    }
  };

  // 대량 거래 실행
  const handleExecute = async () => {
    const validTransactions = transactions.filter(tx => tx.validation_status === 'valid');
    
    if (validTransactions.length === 0) {
      message.error('실행할 수 있는 유효한 거래가 없습니다. 먼저 검증을 실행하세요.');
      return;
    }

    Modal.confirm({
      title: '거래 실행 확인',
      content: `${validTransactions.length}건의 거래를 실행하시겠습니까?`,
      okText: '실행',
      cancelText: '취소',
      onOk: async () => {
        setLoading(true);
        try {
          const result = await transactionService.createBulkTransactions(validTransactions);
          
          if (result.success || result.data) {
            const { results, errors } = result.data;
            
            // 실행 결과를 거래 목록에 반영
            const updatedTransactions = [...transactions];
            updatedTransactions.forEach(tx => {
              if (tx.validation_status === 'valid') {
                const hasError = errors?.find((e: any) => 
                  e.transaction.from_account_number === tx.from_account_number &&
                  e.transaction.to_account_number === tx.to_account_number
                );
                
                if (hasError) {
                  tx.execution_status = 'failed';
                  tx.execution_message = hasError.error;
                } else {
                  tx.execution_status = 'success';
                  tx.execution_message = '거래 완료';
                }
              }
            });
            
            setTransactions(updatedTransactions);
            setExecutionResults(result.data);
            
            if (errors && errors.length > 0) {
              message.warning(`실행 완료: 성공 ${results.length}건, 실패 ${errors.length}건`);
            } else {
              message.success(`${results.length}개의 거래가 성공적으로 실행되었습니다.`);
            }
          } else {
            message.error(result.message || '거래 실행에 실패했습니다.');
          }
        } catch (error) {
          message.error('거래 실행 중 오류가 발생했습니다.');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  // 실패 거래 재시도
  const handleRetryFailed = () => {
    const failedTransactions = transactions.filter(
      tx => tx.execution_status === 'failed' || tx.validation_status === 'invalid'
    );
    
    if (failedTransactions.length === 0) {
      message.info('재시도할 실패 거래가 없습니다.');
      return;
    }

    const resetTransactions = transactions.map(tx => {
      if (tx.execution_status === 'failed' || tx.validation_status === 'invalid') {
        return {
          ...tx,
          validation_status: 'pending' as const,
          validation_message: undefined,
          execution_status: undefined,
          execution_message: undefined
        };
      }
      return tx;
    });

    setTransactions(resetTransactions);
    message.info(`${failedTransactions.length}건의 거래를 재시도할 준비가 되었습니다.`);
  };

  const getStatusTag = (tx: ValidatedTransaction) => {
    if (tx.execution_status === 'success') {
      return <Tag color="success" icon={<CheckCircleOutlined />}>실행 완료</Tag>;
    }
    if (tx.execution_status === 'failed') {
      return <Tag color="error" icon={<CloseCircleOutlined />}>실행 실패</Tag>;
    }
    if (tx.validation_status === 'valid') {
      return <Tag color="blue" icon={<CheckCircleOutlined />}>검증 통과</Tag>;
    }
    if (tx.validation_status === 'invalid') {
      return <Tag color="warning" icon={<ExclamationCircleOutlined />}>검증 실패</Tag>;
    }
    return <Tag>대기중</Tag>;
  };

  const columns = [
    {
      title: '상태',
      key: 'status',
      width: 100,
      render: (_: any, record: ValidatedTransaction) => getStatusTag(record)
    },
    {
      title: '보내는 계좌',
      dataIndex: 'from_account_number',
      key: 'from_account_number',
      width: 140,
    },
    {
      title: '받는 계좌',
      dataIndex: 'to_account_number',
      key: 'to_account_number',
      width: 140,
    },
    {
      title: '받는 은행',
      dataIndex: 'to_bank_name',
      key: 'to_bank_name',
      width: 100,
    },
    {
      title: '금액',
      dataIndex: 'amount',
      key: 'amount',
      width: 100,
      align: 'right' as const,
      render: (amount: number) => `${amount.toLocaleString()}원`
    },
    {
      title: '메모',
      dataIndex: 'sender_memo',
      key: 'sender_memo',
      width: 120,
      ellipsis: true,
    },
    {
      title: '검증/실행 메시지',
      key: 'message',
      width: 200,
      render: (_: any, record: ValidatedTransaction) => (
        <Text type={record.validation_status === 'invalid' || record.execution_status === 'failed' ? 'danger' : undefined}>
          {record.execution_message || record.validation_message || '-'}
        </Text>
      )
    },
    {
      title: '작업',
      key: 'action',
      width: 80,
      render: (_: any, __: any, index: number) => (
        <Button 
          type="text" 
          danger 
          icon={<DeleteOutlined />} 
          onClick={() => removeTransaction(index)}
          size="small"
        >
          삭제
        </Button>
      ),
    },
  ];

  const validCount = transactions.filter(tx => tx.validation_status === 'valid').length;
  const invalidCount = transactions.filter(tx => tx.validation_status === 'invalid').length;
  const successCount = transactions.filter(tx => tx.execution_status === 'success').length;
  const failedCount = transactions.filter(tx => tx.execution_status === 'failed').length;

  return (
    <Card title="대량 거래 등록 (고도화)" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        
        {/* 상태 요약 */}
        {transactions.length > 0 && (
          <Alert
            message="거래 상태 요약"
            description={
              <Space>
                <Text>총 {transactions.length}건</Text>
                {validCount > 0 && <Tag color="blue">검증통과 {validCount}</Tag>}
                {invalidCount > 0 && <Tag color="warning">검증실패 {invalidCount}</Tag>}
                {successCount > 0 && <Tag color="success">실행완료 {successCount}</Tag>}
                {failedCount > 0 && <Tag color="error">실행실패 {failedCount}</Tag>}
              </Space>
            }
            type="info"
            showIcon
          />
        )}

        {/* 수동 입력 폼 */}
        <Card size="small" title="수동 거래 추가">
          <Form form={form} layout="vertical">
            <Space direction="horizontal" wrap style={{ width: '100%' }}>
              <Form.Item
                label="보내는 계좌"
                name="from_account_number"
                rules={[{ required: true, message: '필수' }]}
                style={{ margin: 0 }}
              >
                <Input placeholder="000-000-000000" style={{ width: 140 }} />
              </Form.Item>
              
              <Form.Item
                label="받는 계좌"
                name="to_account_number"
                rules={[{ required: true, message: '필수' }]}
                style={{ margin: 0 }}
              >
                <Input placeholder="000-000-000000" style={{ width: 140 }} />
              </Form.Item>
              
              <Form.Item
                label="받는 은행"
                name="to_bank_name"
                initialValue="KB국민은행"
                style={{ margin: 0 }}
              >
                <Select style={{ width: 110 }}>
                  <Select.Option value="KB국민은행">KB국민은행</Select.Option>
                  <Select.Option value="신한은행">신한은행</Select.Option>
                  <Select.Option value="우리은행">우리은행</Select.Option>
                  <Select.Option value="하나은행">하나은행</Select.Option>
                </Select>
              </Form.Item>
              
              <Form.Item
                label="금액"
                name="amount"
                rules={[{ required: true, message: '필수' }]}
                style={{ margin: 0 }}
              >
                <Input type="number" placeholder="0" style={{ width: 100 }} />
              </Form.Item>
              
              <Form.Item
                label="메모"
                name="sender_memo"
                style={{ margin: 0 }}
              >
                <Input placeholder="메모" style={{ width: 120 }} />
              </Form.Item>
              
              <Form.Item label=" " style={{ margin: 0 }}>
                <Button type="primary" onClick={handleManualAdd}>
                  추가
                </Button>
              </Form.Item>
            </Space>
          </Form>
        </Card>

        {/* CSV 업로드 */}
        <Card size="small" title="CSV 파일 업로드">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Text type="secondary">
              CSV 형식: 보내는계좌, 받는계좌, 받는은행, 금액, 메모
            </Text>
            <Upload
              beforeUpload={handleFileUpload}
              accept=".csv"
              maxCount={1}
              showUploadList={false}
            >
              <Button icon={<UploadOutlined />} size="large">
                CSV 파일 업로드
              </Button>
            </Upload>
          </Space>
        </Card>

        {/* 거래 목록 */}
        {transactions.length > 0 && (
          <Card size="small" title={`거래 목록 (${transactions.length}건)`}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space>
                <Button 
                  type="primary"
                  icon={<SafetyOutlined />}
                  onClick={handleValidate}
                  loading={validating}
                >
                  거래 검증
                </Button>
                <Button 
                  type="primary"
                  danger
                  icon={<SaveOutlined />}
                  onClick={handleExecute}
                  loading={loading}
                  disabled={validCount === 0}
                >
                  거래 실행 ({validCount}건)
                </Button>
                <Button 
                  icon={<ReloadOutlined />}
                  onClick={handleRetryFailed}
                  disabled={failedCount === 0 && invalidCount === 0}
                >
                  실패 거래 재시도 ({failedCount + invalidCount}건)
                </Button>
                <Button 
                  onClick={() => {
                    setTransactions([]);
                    setExecutionResults([]);
                  }}
                >
                  전체 삭제
                </Button>
              </Space>

              <Table
                columns={columns}
                dataSource={transactions.map((t, index) => ({ ...t, key: index }))}
                pagination={{ pageSize: 10 }}
                size="small"
                scroll={{ x: 1000 }}
                rowClassName={(record) => {
                  if (record.execution_status === 'failed' || record.validation_status === 'invalid') {
                    return 'error-row';
                  }
                  if (record.execution_status === 'success') {
                    return 'success-row';
                  }
                  return '';
                }}
              />
            </Space>
          </Card>
        )}

        {/* 샘플 CSV 다운로드 */}
        <Card size="small" title="샘플 CSV 파일">
          <Button 
            type="link" 
            onClick={() => {
              const sampleData = `보내는계좌,받는계좌,받는은행,금액,메모
123-456-789012,987-654-321098,KB국민은행,100000,급여이체
123-456-789012,555-666-777888,신한은행,50000,송금
123-456-789012,111-222-333444,우리은행,200000,대출상환`;
              
              const blob = new Blob([sampleData], { type: 'text/csv;charset=utf-8;' });
              const link = document.createElement('a');
              link.href = URL.createObjectURL(blob);
              link.download = 'sample_bulk_transactions.csv';
              link.click();
            }}
          >
            샘플 CSV 다운로드
          </Button>
        </Card>
      </Space>

      <style>{`
        .error-row {
          background-color: #fff2f0;
        }
        .success-row {
          background-color: #f6ffed;
        }
      `}</style>
    </Card>
  );
};

export default BulkTransactionForm;