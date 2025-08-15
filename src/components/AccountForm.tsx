import React, { useState, useEffect } from 'react';
import { Form, Input, Button, message, Card, Select, InputNumber } from 'antd';
import { BankOutlined } from '@ant-design/icons';
import { accountService, userService } from '../services/api';
import { Profile, CreateAccountRequest } from '../types';

const AccountForm: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // 사용자 목록 로드
  useEffect(() => {
    const loadUsers = async () => {
      setLoadingUsers(true);
      try {
        const result = await userService.getUsers();
        if (result.success) {
          setUsers(result.data);
        }
      } catch (error) {
        message.error('사용자 목록을 불러올 수 없습니다.');
      } finally {
        setLoadingUsers(false);
      }
    };

    loadUsers();
  }, []);

  const onFinish = async (values: CreateAccountRequest) => {
    setLoading(true);
    try {
      const result = await accountService.createAccount(values);
      
      if (result.success) {
        message.success(result.message || '계좌가 성공적으로 개설되었습니다.');
        form.resetFields();
      } else {
        message.error(result.message || '계좌 개설에 실패했습니다.');
      }
    } catch (error) {
      message.error('계좌 개설 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="계좌 개설" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        autoComplete="off"
        initialValues={{
          account_type: '자유입출금',
          initial_balance: 0
        }}
      >
        <Form.Item
          label="계좌 소유자"
          name="user_id"
          rules={[{ required: true, message: '계좌 소유자를 선택해주세요!' }]}
        >
          <Select
            placeholder="계좌 소유자 선택"
            size="large"
            loading={loadingUsers}
            showSearch
            optionFilterProp="children"
          >
            {users.map(user => (
              <Select.Option key={user.id} value={user.id}>
                {user.name} ({user.email})
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          label="계좌명"
          name="account_name"
          rules={[{ required: true, message: '계좌명을 입력해주세요!' }]}
        >
          <Input 
            placeholder="예: 급여통장, 생활비 계좌" 
            size="large"
          />
        </Form.Item>

        <Form.Item
          label="계좌 유형"
          name="account_type"
          rules={[{ required: true, message: '계좌 유형을 선택해주세요!' }]}
        >
          <Select size="large">
            <Select.Option value="자유입출금">자유입출금</Select.Option>
            <Select.Option value="적금">적금</Select.Option>
            <Select.Option value="정기예금">정기예금</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          label="초기 잔액"
          name="initial_balance"
          rules={[
            { required: true, message: '초기 잔액을 입력해주세요!' },
            { type: 'number', min: 0, message: '0원 이상 입력해주세요!' }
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
            icon={<BankOutlined />}
            style={{ width: '100%' }}
          >
            계좌 개설
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default AccountForm;