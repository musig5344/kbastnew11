import React, { useState } from 'react';
import { Form, Input, Button, message, Card } from 'antd';
import { UserAddOutlined } from '@ant-design/icons';
import { userService } from '../services/api';

interface UserFormData {
  email: string;
  password: string;
  passwordConfirm: string;
  name: string;
  phone?: string;
}

const UserForm: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: UserFormData) => {
    setLoading(true);
    try {
      const { passwordConfirm, ...userData } = values;
      const result = await userService.createUser(userData);
      
      if (result.success) {
        message.success(result.message || '사용자가 성공적으로 등록되었습니다.');
        form.resetFields();
      } else {
        message.error(result.message || '사용자 등록에 실패했습니다.');
      }
    } catch (error) {
      message.error('사용자 등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="회원 등록" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        autoComplete="off"
      >
        <Form.Item
          label="이메일"
          name="email"
          rules={[
            { required: true, message: '이메일을 입력해주세요!' },
            { type: 'email', message: '올바른 이메일 형식이 아닙니다!' }
          ]}
        >
          <Input 
            placeholder="example@email.com" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          label="이름"
          name="name"
          rules={[{ required: true, message: '이름을 입력해주세요!' }]}
        >
          <Input 
            placeholder="홍길동" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          label="비밀번호"
          name="password"
          rules={[
            { required: true, message: '비밀번호를 입력해주세요!' },
            { min: 6, message: '비밀번호는 최소 6자 이상이어야 합니다!' }
          ]}
        >
          <Input.Password 
            placeholder="비밀번호 (최소 6자)" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          label="비밀번호 확인"
          name="passwordConfirm"
          dependencies={['password']}
          rules={[
            { required: true, message: '비밀번호를 다시 입력해주세요!' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('비밀번호가 일치하지 않습니다!'));
              },
            }),
          ]}
        >
          <Input.Password 
            placeholder="비밀번호 확인" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          label="전화번호"
          name="phone"
          rules={[
            { pattern: /^010-\d{4}-\d{4}$/, message: '010-0000-0000 형식으로 입력해주세요!' }
          ]}
        >
          <Input 
            placeholder="010-1234-5678" 
            size="large"
          />
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={loading}
            size="large"
            icon={<UserAddOutlined />}
            style={{ width: '100%' }}
          >
            회원 등록
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default UserForm;