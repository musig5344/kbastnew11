import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Space, Spin, Empty } from 'antd';
import { 
  UserOutlined, 
  BankOutlined, 
  SwapOutlined, 
  DollarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { userService, accountService, transactionService } from '../services/api';
import { Transaction, Account, Profile } from '../types';

interface DashboardStats {
  totalUsers: number;
  totalAccounts: number;
  todayTransactions: number;
  todayAmount: number;
  totalBalance: number;
  systemStatus: 'online' | 'offline' | 'maintenance';
}

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalAccounts: 0,
    todayTransactions: 0,
    todayAmount: 0,
    totalBalance: 0,
    systemStatus: 'online'
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // 병렬로 데이터 로드
      const [usersResult, accountsResult, transactionsResult] = await Promise.all([
        userService.getUsers(),
        accountService.getAccounts(),
        transactionService.getTransactions()
      ]);

      // 통계 계산
      const users = usersResult.data || [];
      const accounts = accountsResult.data || [];
      const transactions = transactionsResult.data || [];

      // 오늘 날짜 거래 필터링
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.transaction_date);
        txDate.setHours(0, 0, 0, 0);
        return txDate.getTime() === today.getTime();
      });

      // 오늘 거래 금액 합계
      const todayAmount = todayTransactions.reduce((sum, tx) => sum + tx.amount, 0);

      // 총 잔액 계산
      const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

      setStats({
        totalUsers: users.length,
        totalAccounts: accounts.length,
        todayTransactions: todayTransactions.length,
        todayAmount,
        totalBalance,
        systemStatus: 'online'
      });

      // 최근 거래 5건
      setRecentTransactions(transactions.slice(0, 5));

    } catch (error) {
      console.error('Dashboard data loading error:', error);
      setStats(prev => ({ ...prev, systemStatus: 'offline' }));
    } finally {
      setLoading(false);
    }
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
      width: 150,
      render: (date: string) => new Date(date).toLocaleString('ko-KR', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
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
      width: 130,
      ellipsis: true
    },
    {
      title: '받는 계좌',
      dataIndex: 'to_account_number',
      key: 'to_account_number',
      width: 130,
      ellipsis: true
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
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => getStatusTag(status)
    }
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" tip="대시보드 로딩 중..." />
      </div>
    );
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* 시스템 상태 */}
      <Card size="small">
        <Space>
          <span>시스템 상태:</span>
          {stats.systemStatus === 'online' ? (
            <Tag color="success" icon={<CheckCircleOutlined />}>정상 운영중</Tag>
          ) : (
            <Tag color="error" icon={<CloseCircleOutlined />}>점검중</Tag>
          )}
          <span style={{ marginLeft: 20, color: '#999' }}>
            마지막 업데이트: {new Date().toLocaleTimeString('ko-KR')}
          </span>
        </Space>
      </Card>

      {/* 핵심 지표 */}
      <Row gutter={16}>
        <Col span={6}>
          <Card>
            <Statistic
              title="총 사용자"
              value={stats.totalUsers}
              prefix={<UserOutlined />}
              suffix="명"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="총 계좌"
              value={stats.totalAccounts}
              prefix={<BankOutlined />}
              suffix="개"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="오늘 거래"
              value={stats.todayTransactions}
              prefix={<SwapOutlined />}
              suffix="건"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="오늘 거래금액"
              value={stats.todayAmount}
              prefix={<DollarOutlined />}
              suffix="원"
              precision={0}
            />
          </Card>
        </Col>
      </Row>

      {/* 총 잔액 */}
      <Card>
        <Statistic
          title="시스템 총 잔액"
          value={stats.totalBalance}
          prefix="₩"
          suffix="원"
          precision={0}
          valueStyle={{ color: '#1890ff', fontSize: 32 }}
        />
      </Card>

      {/* 최근 거래 내역 */}
      <Card title="최근 거래 내역 (5건)">
        {recentTransactions.length > 0 ? (
          <Table
            columns={columns}
            dataSource={recentTransactions}
            rowKey="id"
            pagination={false}
            size="small"
          />
        ) : (
          <Empty description="거래 내역이 없습니다" />
        )}
      </Card>
    </Space>
  );
};

export default Dashboard;