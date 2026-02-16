/**
 * k6 邮箱验证码压力测试
 */

const BASE_URL = "http://localhost:8000";

// 测试邮箱列表
const TEST_EMAILS = Array.from({ length: 100 }, (_, i) => `test${i}@example.com`);

// 验证码存储
const verificationCodes = new Map();

// 发送验证码
export function sendVerificationCode() {
    const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
    
    const res = http.post(`${BASE_URL}/api/v1/auth/send-verification-code/`, JSON.stringify({
        email: email
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '发送验证码' },
    });
    
    if (res.status === 200) {
        const code = res.json('code');
        if (code) {
            verificationCodes.set(email, code);
        }
    }
    
    check(res, {
        '发送验证码状态200或429': (r) => r.status === 200 || r.status === 429,
        '发送验证码响应时间<1000ms': (r) => r.timings.duration < 1000,
    });
}

// 使用验证码注册
export function registerWithCode() {
    const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
    const username = `testuser_${Math.floor(Math.random() * 100000)}`;
    const code = verificationCodes.get(email) || '123456';
    
    const res = http.post(`${BASE_URL}/api/v1/auth/register/`, JSON.stringify({
        username: username,
        email: email,
        password: 'Test123456',
        password_confirm: 'Test123456',
        verification_code: code
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '注册账号' },
    });
    
    check(res, {
        '注册状态201': (r) => r.status === 201,
        '注册响应时间<2000ms': (r) => r.timings.duration < 2000,
    });
}

// 验证验证码
export function verifyCode() {
    const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
    const code = verificationCodes.get(email) || '123456';
    
    const res = http.post(`${BASE_URL}/api/v1/auth/verify-code/`, JSON.stringify({
        email: email,
        code: code
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '验证验证码' },
    });
    
    check(res, {
        '验证状态200': (r) => r.status === 200,
        '验证响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 高并发发送验证码 - 测试频率限制
export function rapidSendCodes() {
    const email = `rapid${Math.floor(Math.random() * 1000)}@test.com`;
    
    const res = http.post(`${BASE_URL}/api/v1/auth/send-verification-code/`, JSON.stringify({
        email: email
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '快速发送验证码' },
    });
    
    check(res, {
        '快速发送状态': (r) => r.status === 200 || r.status === 429,
        '快速发送响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 默认测试场景
export default function() {
    const scenarios = [
        {
            executor: 'shared-iterations',
            vus: 50,
            iterations: 500,
            maxDuration: '10m',
            exec: 'normalFlow',
            name: '正常流程',
        },
        {
            executor: 'constant-arrival-rate',
            rate: 100,
            timeUnit: '1s',
            duration: '5m',
            preAllocatedVUs: 100,
            exec: 'highVolumeFlow',
            name: '高并发发送',
        },
    ];
    
    return scenarios;
}

// 正常流程
export function normalFlow() {
    group('正常注册流程', () => {
        sendVerificationCode();
        sleep(1);
        registerWithCode();
        sleep(2);
    });
}

// 高并发流程
export function highVolumeFlow() {
    group('高并发发送验证码', () => {
        rapidSendCodes();
        sleep(0.5);
    });
}

// 测试结束处理
export function handleSummary(data) {
    console.log('\n' + '='.repeat(60));
    console.log('邮箱验证码压力测试完成');
    console.log('='.repeat(60));
    
    console.log(`\n测试统计:`);
    console.log(`  总请求数: ${data.metrics.http_reqs.values.count}`);
    console.log(`  失败请求数: ${data.metrics.http_reqs.failed}`);
    console.log(`  错误率: ${(data.metrics.http_reqs.failed / data.metrics.http_reqs.values.count * 100).toFixed(2)}%`);
    console.log(`  平均响应时间: ${data.metrics.http_req_duration.avg.toFixed(2)}ms`);
    console.log(`  95%响应时间: ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms`);
    console.log(`  RPS: ${data.metrics.http_reqs.values.rate.toFixed(2)}`);
    
    console.log(`\n验证码统计:`);
    console.log(`  成功接收验证码: ${verificationCodes.size}`);
    
    console.log('='.repeat(60));
}
