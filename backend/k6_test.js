/**
 * k6 压力测试脚本
 */

const BASE_URL = "http://localhost:8000";
const TEST_USERNAME = "q5879968";
const TEST_PASSWORD = "q5879968";

// 测试数据
const BLOG_TITLES = [
    "技术分享：Django性能优化实践",
    "生活随笔：周末的阅读时光",
    "学习笔记：Vue3组合式API",
    "工作经验：团队协作的最佳实践",
    "项目总结：全栈开发心得"
];

const DYNAMIC_CONTENTS = [
    "今天天气真不错，适合出去走走",
    "刚刚完成了一个新功能，感觉很有成就感",
    "分享一篇好文章给大家",
    "周末计划：看书、写代码、休息",
    "工作中遇到的问题和解决方案"
];

const SEARCH_KEYWORDS = ["技术", "博客", "专栏", "动态", "学习", "分享"];

// 登录并获取Token
function login() {
    const res = http.post(`${BASE_URL}/api/v1/auth/login/`, JSON.stringify({
        username: TEST_USERNAME,
        password: TEST_PASSWORD
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    if (res.status === 200) {
        const data = res.json();
        return data.access;
    }
    return null;
}

// 测试场景1：健康检查
export function healthCheck() {
    const res = http.get(`${BASE_URL}/health/`, {
        tags: { name: '健康检查' },
    });
    check(res, {
        '健康检查状态200': (r) => r.status === 200,
        '健康检查响应时间<100ms': (r) => r.timings.duration < 100,
    });
}

// 测试场景2：浏览博客列表
export function viewBlogs() {
    const res = http.get(`${BASE_URL}/api/v1/blogs/`, {
        tags: { name: '浏览博客列表' },
    });
    check(res, {
        '博客列表状态200': (r) => r.status === 200,
        '博客列表响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 测试场景3：浏览博客详情
export function viewBlogDetail() {
    const listRes = http.get(`${BASE_URL}/api/v1/blogs/`, {
        tags: { name: '获取博客列表' },
    });
    
    if (listRes.status === 200) {
        const blogs = listRes.json().results || [];
        if (blogs.length > 0) {
            const blogId = blogs[Math.floor(Math.random() * blogs.length)].id;
            const res = http.get(`${BASE_URL}/api/v1/blogs/${blogId}/`, {
                tags: { name: '浏览博客详情' },
            });
            check(res, {
                '博客详情状态200': (r) => r.status === 200,
                '博客详情响应时间<500ms': (r) => r.timings.duration < 500,
            });
        }
    }
}

// 测试场景4：浏览专栏
export function viewColumns() {
    const res = http.get(`${BASE_URL}/api/v1/columns/`, {
        tags: { name: '浏览专栏' },
    });
    check(res, {
        '专栏列表状态200': (r) => r.status === 200,
        '专栏列表响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 测试场景5：浏览动态
export function viewDynamics() {
    const res = http.get(`${BASE_URL}/api/v1/dynamics/`, {
        tags: { name: '浏览动态' },
    });
    check(res, {
        '动态列表状态200': (r) => r.status === 200,
        '动态列表响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 测试场景6：搜索内容
export function searchContent() {
    const keyword = SEARCH_KEYWORDS[Math.floor(Math.random() * SEARCH_KEYWORDS.length)];
    const res = http.get(`${BASE_URL}/api/v1/blogs/?search=${keyword}`, {
        tags: { name: '搜索内容' },
    });
    check(res, {
        '搜索状态200': (r) => r.status === 200,
        '搜索响应时间<500ms': (r) => r.timings.duration < 500,
    });
}

// 测试场景7：浏览热门标签
export function viewHotTags() {
    const res = http.get(`${BASE_URL}/api/v1/tags/hot/`, {
        tags: { name: '浏览热门标签' },
    });
    check(res, {
        '热门标签状态200': (r) => r.status === 200,
        '热门标签响应时间<300ms': (r) => r.timings.duration < 300,
    });
}

// 测试场景8：浏览热门搜索
export function viewHotKeywords() {
    const res = http.get(`${BASE_URL}/api/v1/search/hot-keywords/`, {
        tags: { name: '浏览热门搜索' },
    });
    check(res, {
        '热门搜索状态200': (r) => r.status === 200,
        '热门搜索响应时间<300ms': (r) => r.timings.duration < 300,
    });
}

// 测试场景9：创建博客（需要登录）
export function createBlog() {
    const token = login();
    if (!token) return;
    
    const title = BLOG_TITLES[Math.floor(Math.random() * BLOG_TITLES.length)];
    const content = `# ${title}\n\n这是压力测试创建的博客内容。\n\n## 子标题\n\n这里是一些测试内容。`;
    
    const res = http.post(`${BASE_URL}/api/v1/blogs/`, JSON.stringify({
        title: `${title} - ${Math.floor(Math.random() * 10000)}`,
        content_markdown: content,
        status: "published"
    }), {
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        tags: { name: '创建博客' },
    });
    check(res, {
        '创建博客状态201': (r) => r.status === 201,
        '创建博客响应时间<1000ms': (r) => r.timings.duration < 1000,
    });
}

// 测试场景10：创建动态（需要登录）
export function createDynamic() {
    const token = login();
    if (!token) return;
    
    const content = DYNAMIC_CONTENTS[Math.floor(Math.random() * DYNAMIC_CONTENTS.length)];
    
    const res = http.post(`${BASE_URL}/api/v1/dynamics/`, JSON.stringify({
        content_type: "status",
        content: `${content} - ${Math.floor(Math.random() * 10000)}`
    }), {
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        tags: { name: '创建动态' },
    });
    check(res, {
        '创建动态状态201': (r) => r.status === 201,
        '创建动态响应时间<1000ms': (r) => r.timings.duration < 1000,
    });
}

// 测试场景11：点赞博客（需要登录）
export function likeBlog() {
    const token = login();
    if (!token) return;
    
    const listRes = http.get(`${BASE_URL}/api/v1/blogs/`, {
        tags: { name: '获取博客列表' },
    });
    
    if (listRes.status === 200) {
        const blogs = listRes.json().results || [];
        if (blogs.length > 0) {
            const blogId = blogs[Math.floor(Math.random() * blogs.length)].id;
            const res = http.post(`${BASE_URL}/api/v1/interactions/likes/`, JSON.stringify({
                blog: blogId
            }), {
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                tags: { name: '点赞博客' },
            });
            check(res, {
                '点赞状态201': (r) => r.status === 201,
                '点赞响应时间<500ms': (r) => r.timings.duration < 500,
            });
        }
    }
}

// 测试场景12：用户登录
export function userLogin() {
    const res = http.post(`${BASE_URL}/api/v1/auth/login/`, JSON.stringify({
        username: TEST_USERNAME,
        password: TEST_PASSWORD
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '用户登录' },
    });
    check(res, {
        '登录状态200': (r) => r.status === 200,
        '登录响应时间<500ms': (r) => r.timings.duration < 500,
        '登录返回Token': (r) => r.json().access !== undefined,
    });
}

// 测试场景13：用户注册
export function userRegister() {
    const randomNum = Math.floor(Math.random() * 1000000);
    const res = http.post(`${BASE_URL}/api/v1/auth/register/`, JSON.stringify({
        username: `loadtest_${randomNum}`,
        email: `loadtest_${randomNum}@test.com`,
        password: "test123456",
        password_confirm: "test123456"
    }), {
        headers: { 'Content-Type': 'application/json' },
        tags: { name: '用户注册' },
    });
    check(res, {
        '注册状态201': (r) => r.status === 201,
        '注册响应时间<1000ms': (r) => r.timings.duration < 1000,
    });
}

// 测试场景14：浏览评论
export function viewComments() {
    const listRes = http.get(`${BASE_URL}/api/v1/blogs/`, {
        tags: { name: '获取博客列表' },
    });
    
    if (listRes.status === 200) {
        const blogs = listRes.json().results || [];
        if (blogs.length > 0) {
            const blogId = blogs[Math.floor(Math.random() * blogs.length)].id;
            const res = http.get(`${BASE_URL}/api/v1/comments/?blog=${blogId}`, {
                tags: { name: '浏览评论' },
            });
            check(res, {
                '评论列表状态200': (r) => r.status === 200,
                '评论列表响应时间<500ms': (r) => r.timings.duration < 500,
            });
        }
    }
}

// 测试场景15：创建评论（需要登录）
export function createComment() {
    const token = login();
    if (!token) return;
    
    const listRes = http.get(`${BASE_URL}/api/v1/blogs/`, {
        tags: { name: '获取博客列表' },
    });
    
    if (listRes.status === 200) {
        const blogs = listRes.json().results || [];
        if (blogs.length > 0) {
            const blogId = blogs[Math.floor(Math.random() * blogs.length)].id;
            const res = http.post(`${BASE_URL}/api/v1/comments/`, JSON.stringify({
                blog: blogId,
                content: `这是压力测试的评论内容 - ${Math.floor(Math.random() * 10000)}`
            }), {
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                tags: { name: '创建评论' },
            });
            check(res, {
                '创建评论状态201': (r) => r.status === 201,
                '创建评论响应时间<1000ms': (r) => r.timings.duration < 1000,
            });
        }
    }
}

// 默认导出所有场景
export default function() {
    group('健康检查', () => {
        healthCheck();
    });
    
    group('浏览操作', () => {
        viewBlogs();
        viewColumns();
        viewDynamics();
        viewHotTags();
        viewHotKeywords();
    });
    
    group('搜索操作', () => {
        searchContent();
    });
    
    group('写操作', () => {
        createBlog();
        createDynamic();
        likeBlog();
        createComment();
    });
    
    group('认证操作', () => {
        userLogin();
        userRegister();
    });
}
