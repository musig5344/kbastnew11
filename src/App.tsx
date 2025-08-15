import React, { useState, useEffect } from 'react';
import { Layout, Tabs, Typography, Space, Button, message } from 'antd';
import { 
  DashboardOutlined,
  UserAddOutlined, 
  BankOutlined, 
  TransactionOutlined, 
  UploadOutlined,
  HistoryOutlined,
  LogoutOutlined,
  UserOutlined
} from '@ant-design/icons';
import 'antd/dist/reset.css';

import Dashboard from './components/Dashboard';
import UserForm from './components/UserForm';
import AccountForm from './components/AccountForm';
import TransactionForm from './components/TransactionForm';
import BulkTransactionForm from './components/BulkTransactionForm';
import TransactionHistory from './components/TransactionHistory';
import LoginForm from './components/LoginForm';
import { authService } from './services/api';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    setLoading(true);
    try {
      const session = await authService.getSession();
      if (session) {
        setIsLoggedIn(true);
        setUserEmail(session.user.email || null);
      } else {
        setIsLoggedIn(false);
        setUserEmail(null);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setIsLoggedIn(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const result = await authService.signOut();
    if (result.success) {
      setIsLoggedIn(false);
      setUserEmail(null);
      message.success('로그아웃되었습니다.');
    } else {
      message.error('로그아웃 중 오류가 발생했습니다.');
    }
  };

  const handleLoginSuccess = () => {
    checkAuth();
  };

  const tabItems = [
    {
      key: '1',
      label: (
        <Space>
          <DashboardOutlined />
          대시보드
        </Space>
      ),
      children: <Dashboard />
    },
    {
      key: '2',
      label: (
        <Space>
          <UserAddOutlined />
          회원등록
        </Space>
      ),
      children: <UserForm />
    },
    {
      key: '3', 
      label: (
        <Space>
          <BankOutlined />
          계좌개설
        </Space>
      ),
      children: <AccountForm />
    },
    {
      key: '4',
      label: (
        <Space>
          <TransactionOutlined />
          수동거래
        </Space>
      ),
      children: <TransactionForm />
    },
    {
      key: '5',
      label: (
        <Space>
          <UploadOutlined />
          대량거래
        </Space>
      ),
      children: <BulkTransactionForm />
    },
    {
      key: '6',
      label: (
        <Space>
          <HistoryOutlined />
          거래내역
        </Space>
      ),
      children: <TransactionHistory />
    }
  ];

  if (loading) {
    return (
      <Layout style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Title level={4}>로딩 중...</Title>
      </Layout>
    );
  }

  if (!isLoggedIn) {
    return (
      <Layout style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
        <LoginForm onLoginSuccess={handleLoginSuccess} />
      </Layout>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        backgroundColor: '#fff', 
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Title level={3} style={{ margin: 0, color: '#1890ff' }}>
          KB Star 관리자 대시보드
        </Title>
        <Space>
          {userEmail && (
            <Space>
              <UserOutlined />
              <Text>{userEmail}</Text>
            </Space>
          )}
          <Button 
            icon={<LogoutOutlined />}
            onClick={handleLogout}
          >
            로그아웃
          </Button>
        </Space>
      </Header>
      
      <Content style={{ 
        padding: '24px',
        backgroundColor: '#f5f5f5'
      }}>
        <div style={{ 
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '24px',
          minHeight: 'calc(100vh - 112px)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <Tabs 
            defaultActiveKey="1" 
            items={tabItems}
            size="large"
            tabPosition="top"
            style={{ height: '100%' }}
            tabBarStyle={{ marginBottom: '24px' }}
          />
        </div>
      </Content>
    </Layout>
  );
};

export default App;