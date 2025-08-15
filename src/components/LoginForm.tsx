import React, { useState } from 'react';
import { Form, Input, Button, message, Card, Checkbox, Divider, Alert } from 'antd';
import { LoginOutlined, UserOutlined, LockOutlined, UserAddOutlined } from '@ant-design/icons';
import { authService } from '../services/api';
import TestAccountSetup from './TestAccountSetup';

interface LoginFormData {
  email: string;
  password: string;
  remember?: boolean;
}

interface LoginFormProps {
  onLoginSuccess?: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [showTestSetup, setShowTestSetup] = useState(false);

  const onFinish = async (values: LoginFormData) => {
    setLoading(true);
    try {
      const result = await authService.signIn(values.email, values.password);
      
      if (result.success) {
        message.success(result.message || '로그인되었습니다.');
        form.resetFields();
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      } else {
        message.error(result.message || '로그인에 실패했습니다.');
      }
    } catch (error) {
      message.error('로그인 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (showTestSetup) {
    return <TestAccountSetup />;
  }

  return (
    <Card title="로그인" style={{ maxWidth: 400, margin: '100px auto' }}>
      <Alert
        message="테스트 계정"
        description={
          <div>
            <strong>이메일:</strong> admin@kbstar.com<br />
            <strong>비밀번호:</strong> Admin123!
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: 20 }}
      />
      
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        autoComplete="off"
        initialValues={{ remember: true }}
      >
        <Form.Item
          name="email"
          rules={[
            { required: true, message: '이메일을 입력해주세요!' },
            { type: 'email', message: '올바른 이메일 형식이 아닙니다!' }
          ]}
        >
          <Input 
            prefix={<UserOutlined />}
            placeholder="이메일" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[
            { required: true, message: '비밀번호를 입력해주세요!' }
          ]}
        >
          <Input.Password 
            prefix={<LockOutlined />}
            placeholder="비밀번호" 
            size="large"
          />
        </Form.Item>

        <Form.Item>
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox>로그인 상태 유지</Checkbox>
          </Form.Item>
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={loading}
            size="large"
            icon={<LoginOutlined />}
            style={{ width: '100%' }}
          >
            로그인
          </Button>
        </Form.Item>

        <Divider>또는</Divider>

        <Form.Item>
          <Button 
            type="default" 
            onClick={() => setShowTestSetup(true)}
            size="large"
            icon={<UserAddOutlined />}
            style={{ width: '100%' }}
          >
            테스트 계정 생성하기
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default LoginForm;