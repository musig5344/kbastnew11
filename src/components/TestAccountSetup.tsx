import React, { useState } from 'react';
import { Card, Button, message, Alert, Space, Typography } from 'antd';
import { UserAddOutlined } from '@ant-design/icons';
import { authService, accountService } from '../services/api';

const { Paragraph } = Typography;

const TestAccountSetup: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);

  const createTestAccount = async () => {
    setLoading(true);
    try {
      // 테스트 계정 생성
      const testEmail = 'admin@kbstar.com';
      const testPassword = 'Admin123!';
      const testName = '관리자';
      const testPhone = '010-1234-5678';

      // 1. 회원가입
      const signUpResult = await authService.signUp(
        testEmail,
        testPassword,
        { name: testName, phone: testPhone }
      );

      if (signUpResult.success) {
        message.success('테스트 계정이 생성되었습니다!');
        
        // 2. 자동 로그인
        const signInResult = await authService.signIn(testEmail, testPassword);
        
        if (signInResult.success && signInResult.data?.user) {
          const userId = signInResult.data.user.id;
          
          // 3. 테스트 계좌 2개 생성
          const account1 = await accountService.createAccount({
            user_id: userId,
            account_name: '급여통장',
            account_type: '자유입출금',
            initial_balance: 5000000
          });

          const account2 = await accountService.createAccount({
            user_id: userId,
            account_name: '적금통장',
            account_type: '적금',
            initial_balance: 10000000
          });

          if (account1.success && account2.success) {
            message.success('테스트 계좌가 생성되었습니다!');
            setAccountCreated(true);
          }
        }
      } else {
        if (signUpResult.message?.includes('already registered')) {
          message.warning('이미 존재하는 계정입니다. 로그인 화면에서 로그인하세요.');
          setAccountCreated(true);
        } else {
          message.error(signUpResult.message || '계정 생성 실패');
        }
      }
    } catch (error: any) {
      console.error('Error:', error);
      message.error('테스트 계정 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card 
      title="테스트 계정 설정" 
      style={{ maxWidth: 600, margin: '50px auto' }}
    >
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert
          message="테스트 계정 정보"
          description={
            <div>
              <Paragraph>
                아래 버튼을 클릭하면 테스트용 관리자 계정이 자동으로 생성됩니다.
              </Paragraph>
              <Paragraph strong>
                이메일: admin@kbstar.com<br />
                비밀번호: Admin123!
              </Paragraph>
            </div>
          }
          type="info"
          showIcon
        />

        {!accountCreated ? (
          <Button
            type="primary"
            size="large"
            icon={<UserAddOutlined />}
            loading={loading}
            onClick={createTestAccount}
            style={{ width: '100%' }}
          >
            테스트 계정 생성하기
          </Button>
        ) : (
          <Alert
            message="계정 생성 완료"
            description={
              <div>
                <Paragraph>
                  테스트 계정이 준비되었습니다.
                </Paragraph>
                <Paragraph>
                  <strong>로그인 정보:</strong><br />
                  이메일: admin@kbstar.com<br />
                  비밀번호: Admin123!
                </Paragraph>
                <Button 
                  type="primary" 
                  onClick={() => window.location.reload()}
                  style={{ marginTop: 16 }}
                >
                  로그인 화면으로 이동
                </Button>
              </div>
            }
            type="success"
            showIcon
          />
        )}

        <Alert
          message="추가 테스트 계정이 필요한 경우"
          description={
            <div>
              <Paragraph>
                회원등록 탭에서 다음 정보로 추가 계정을 생성할 수 있습니다:
              </Paragraph>
              <ul>
                <li>test1@kbstar.com / Test1234!</li>
                <li>test2@kbstar.com / Test1234!</li>
                <li>user@kbstar.com / User1234!</li>
              </ul>
            </div>
          }
          type="warning"
        />
      </Space>
    </Card>
  );
};

export default TestAccountSetup;