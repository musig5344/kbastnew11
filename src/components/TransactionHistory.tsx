import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Space, Select, DatePicker, Button, Row, Col, message, Input } from 'antd';
import { 
  SearchOutlined, 
  DownloadOutlined, 
  ReloadOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { transactionService, accountService } from '../services/api';
import { Transaction, Account } from '../types';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

const TransactionHistory: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  
  // 필터 상태
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([
    dayjs().subtract(7, 'days'),
    dayjs()
  ]);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [transactions, dateRange, selectedAccount, selectedType, selectedStatus, searchText]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [transactionsResult, accountsResult] = await Promise.all([
        transactionService.getTransactions(),
        accountService.getAccounts()
      ]);

      if (transactionsResult.success) {
        setTransactions(transactionsResult.data);
      }
      if (accountsResult.success) {
        setAccounts(accountsResult.data);
      }
    } catch (error) {
      message.error('데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...transactions];

    // 날짜 범위 필터
    if (dateRange[0] && dateRange[1]) {
      const startDate = dateRange[0].startOf('day').toDate();
      const endDate = dateRange[1].endOf('day').toDate();
      
      filtered = filtered.filter(tx => {
        const txDate = new Date(tx.transaction_date);
        return txDate >= startDate && txDate <= endDate;
      });
    }

    // 계좌 필터
    if (selectedAccount !== 'all') {
      filtered = filtered.filter(tx => 
        tx.from_account_number === selectedAccount || 
        tx.to_account_number === selectedAccount
      );
    }

    // 거래 유형 필터
    if (selectedType !== 'all') {
      filtered = filtered.filter(tx => tx.transaction_type === selectedType);
    }

    // 상태 필터
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(tx => tx.status === selectedStatus);
    }

    // 검색어 필터
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(tx => 
        tx.from_account_number.toLowerCase().includes(searchLower) ||
        tx.to_account_number.toLowerCase().includes(searchLower) ||
        tx.sender_memo?.toLowerCase().includes(searchLower) ||
        tx.recipient_memo?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredTransactions(filtered);
  };

  const handleQuickDateRange = (type: string) => {
    const today = dayjs();
    switch (type) {
      case 'today':
        setDateRange([today, today]);
        break;
      case 'week':
        setDateRange([today.subtract(7, 'days'), today]);
        break;
      case 'month':
        setDateRange([today.subtract(30, 'days'), today]);
        break;
      case 'all':
        setDateRange([null, null]);
        break;
    }
  };

  const handleExcelDownload = () => {
    // CSV 형식으로 데이터 변환
    const headers = '거래일시,유형,보내는계좌,받는계좌,받는은행,금액,수수료,메모,상태\n';
    const rows = filteredTransactions.map(tx => 
      `${new Date(tx.transaction_date).toLocaleString('ko-KR')},${tx.transaction_type},${tx.from_account_number},${tx.to_account_number},${tx.to_bank_name},${tx.amount},${tx.fee},${tx.sender_memo || ''},${tx.status}`
    ).join('\n');
    
    const csvContent = headers + rows;
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `거래내역_${dayjs().format('YYYYMMDD_HHmmss')}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    message.success('엑셀 파일이 다운로드되었습니다.');
  };

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <Tag color="success" icon={<CheckCircleOutlined />}>완료</Tag>;
      case 'PENDING':
        return <Tag color="processing" icon={<ClockCircleOutlined />}>처리중</Tag>;
      case 'FAILED':
        return <Tag color="error" icon={<CloseCircleOutlined />}>실패</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const getTransactionTypeTag = (type: string) => {
    switch (type) {
      case 'TRANSFER':
        return <Tag color="blue">이체</Tag>;
      case 'DEPOSIT':
        return <Tag color="green">입금</Tag>;
      case 'WITHDRAW':
        return <Tag color="orange">출금</Tag>;
      default:
        return <Tag>{type}</Tag>;
    }
  };

  const columns = [
    {
      title: '거래일시',
      dataIndex: 'transaction_date',
      key: 'transaction_date',
      width: 160,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
      sorter: (a: Transaction, b: Transaction) => 
        new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime(),
      defaultSortOrder: 'descend' as const
    },
    {
      title: '유형',
      dataIndex: 'transaction_type',
      key: 'transaction_type',
      width: 80,
      render: (type: string) => getTransactionTypeTag(type)
    },
    {
      title: '보내는 계좌',
      dataIndex: 'from_account_number',
      key: 'from_account_number',
      width: 140,
      ellipsis: true
    },
    {
      title: '받는 계좌',
      dataIndex: 'to_account_number',
      key: 'to_account_number',
      width: 140,
      ellipsis: true
    },
    {
      title: '받는 은행',
      dataIndex: 'to_bank_name',
      key: 'to_bank_name',
      width: 100
    },
    {
      title: '금액',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      align: 'right' as const,
      render: (amount: number) => `${amount.toLocaleString()}원`,
      sorter: (a: Transaction, b: Transaction) => a.amount - b.amount
    },
    {
      title: '수수료',
      dataIndex: 'fee',
      key: 'fee',
      width: 80,
      align: 'right' as const,
      render: (fee: number) => `${fee.toLocaleString()}원`
    },
    {
      title: '메모',
      dataIndex: 'sender_memo',
      key: 'sender_memo',
      width: 150,
      ellipsis: true
    },
    {
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => getStatusTag(status)
    }
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* 필터 영역 */}
      <Card title="거래 내역 조회">
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {/* 빠른 날짜 선택 */}
          <Row gutter={16}>
            <Col span={24}>
              <Space>
                <Button onClick={() => handleQuickDateRange('today')}>오늘</Button>
                <Button onClick={() => handleQuickDateRange('week')}>일주일</Button>
                <Button onClick={() => handleQuickDateRange('month')}>한달</Button>
                <Button onClick={() => handleQuickDateRange('all')}>전체</Button>
                <RangePicker
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])}
                  format="YYYY-MM-DD"
                />
              </Space>
            </Col>
          </Row>

          {/* 필터 옵션 */}
          <Row gutter={16}>
            <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="계좌 선택"
                value={selectedAccount}
                onChange={setSelectedAccount}
              >
                <Option value="all">전체 계좌</Option>
                {accounts.map(account => (
                  <Option key={account.id} value={account.account_number}>
                    {account.account_name} ({account.account_number})
                  </Option>
                ))}
              </Select>
            </Col>
            <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="거래 유형"
                value={selectedType}
                onChange={setSelectedType}
              >
                <Option value="all">전체 유형</Option>
                <Option value="TRANSFER">이체</Option>
                <Option value="DEPOSIT">입금</Option>
                <Option value="WITHDRAW">출금</Option>
              </Select>
            </Col>
            <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="상태"
                value={selectedStatus}
                onChange={setSelectedStatus}
              >
                <Option value="all">전체 상태</Option>
                <Option value="COMPLETED">완료</Option>
                <Option value="PENDING">처리중</Option>
                <Option value="FAILED">실패</Option>
              </Select>
            </Col>
            <Col span={6}>
              <Input
                placeholder="계좌번호 또는 메모 검색"
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </Col>
          </Row>

          {/* 액션 버튼 */}
          <Row>
            <Col span={24}>
              <Space>
                <Button 
                  type="primary" 
                  icon={<ReloadOutlined />}
                  onClick={loadInitialData}
                  loading={loading}
                >
                  새로고침
                </Button>
                <Button 
                  icon={<DownloadOutlined />}
                  onClick={handleExcelDownload}
                  disabled={filteredTransactions.length === 0}
                >
                  엑셀 다운로드 ({filteredTransactions.length}건)
                </Button>
              </Space>
            </Col>
          </Row>
        </Space>
      </Card>

      {/* 거래 내역 테이블 */}
      <Card>
        <Table
          columns={columns}
          dataSource={filteredTransactions}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `총 ${total}건`,
            pageSizeOptions: ['20', '50', '100']
          }}
          scroll={{ x: 1200 }}
          summary={() => (
            <Table.Summary>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={5}>
                  <strong>합계</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">
                  <strong>
                    {filteredTransactions
                      .reduce((sum, tx) => sum + tx.amount, 0)
                      .toLocaleString()}원
                  </strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={6} align="right">
                  {filteredTransactions
                    .reduce((sum, tx) => sum + tx.fee, 0)
                    .toLocaleString()}원
                </Table.Summary.Cell>
                <Table.Summary.Cell index={7} colSpan={2} />
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      </Card>
    </Space>
  );
};

export default TransactionHistory;