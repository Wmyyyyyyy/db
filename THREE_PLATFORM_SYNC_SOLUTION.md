# 三端数据同步方案

## 概述

实现Web客户端、管理后台、微信小程序三端的用户数据同步，确保用户在任意端登录、注册、修改信息后，其他端能够实时或准实时同步。

## 核心架构

### 1. 统一后端API

**已实现**：
- 所有三端共用同一套Django后端API
- 统一的JWT认证机制
- 统一的用户数据模型

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Web Client  │     │Admin Client │     │Mini Program │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │    HTTP/HTTPS + JWT Token            │
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Django    │
                    │   Backend   │
                    │   (统一API)  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  PostgreSQL │
                    │  (统一数据库) │
                    └─────────────┘
```

## 方案详解

### 方案一：基于JWT Token的实时同步（当前方案）

#### 工作原理

1. **统一认证**
   - 用户在任意端登录后获得JWT Token
   - Token包含用户ID、用户名、角色等信息
   - Token在所有端通用

2. **数据存储**
   - 后端：PostgreSQL统一存储
   - 前端：localStorage/sessionStorage存储Token和基本用户信息
   - 小程序：wx.storage存储Token和基本用户信息

3. **同步机制**
   - 用户操作 → 调用后端API → 更新数据库
   - 其他端下次请求时自动获取最新数据

#### 优点
✅ 实现简单，已有基础
✅ 数据一致性强（单一数据源）
✅ 无需额外服务
✅ 适合中小规模应用

#### 缺点
❌ 非实时同步（需要刷新或重新请求）
❌ 跨端登录状态不互踢

### 方案二：增强型同步（推荐实施）

在方案一基础上增加以下功能：

#### 2.1 Token刷新机制

```python
# backend/apps/users/jwt_utils.py

class JWTUtils:
    @staticmethod
    def generate_token_pair(user_id, username, role):
        """生成访问令牌和刷新令牌"""
        # 访问令牌（短期，1小时）
        access_token = jwt.encode({
            'user_id': user_id,
            'username': username,
            'role': role,
            'type': 'access',
            'exp': datetime.utcnow() + timedelta(hours=1),
            'iat': datetime.utcnow(),
            'jti': str(uuid.uuid4())
        }, settings.JWT_SECRET_KEY, algorithm='HS256')
        
        # 刷新令牌（长期，7天）
        refresh_token = jwt.encode({
            'user_id': user_id,
            'type': 'refresh',
            'exp': datetime.utcnow() + timedelta(days=7),
            'iat': datetime.utcnow(),
            'jti': str(uuid.uuid4())
        }, settings.JWT_SECRET_KEY, algorithm='HS256')
        
        return {
            'access_token': access_token,
            'refresh_token': refresh_token,
            'expires_in': 3600  # 1小时
        }
```

#### 2.2 登录设备管理

```python
# backend/apps/users/models.py

class UserSession(models.Model):
    """用户会话管理"""
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    device_type = models.CharField(max_length=20)  # web, admin, miniprogram
    device_id = models.CharField(max_length=100)
    token_jti = models.CharField(max_length=100, unique=True)
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField()
    last_active = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'user_sessions'
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['token_jti']),
        ]
```

#### 2.3 跨端登录策略

**策略A：允许多端同时登录（推荐）**
```python
# 用户可以在Web、小程序、管理后台同时登录
# 每个端维护独立的session
# 适合大多数场景
```

**策略B：单端登录（安全性高）**
```python
def login(request, device_type):
    # 登录时踢出其他设备
    UserSession.objects.filter(
        user=user,
        device_type=device_type,
        is_active=True
    ).update(is_active=False)
    
    # 创建新session
    session = UserSession.objects.create(
        user=user,
        device_type=device_type,
        token_jti=jti,
        is_active=True
    )
```

**策略C：限制设备数量**
```python
def login(request, device_type):
    # 每个端最多3个设备同时登录
    active_sessions = UserSession.objects.filter(
        user=user,
        device_type=device_type,
        is_active=True
    ).order_by('-last_active')
    
    if active_sessions.count() >= 3:
        # 踢出最早的设备
        active_sessions.last().update(is_active=False)
```

#### 2.4 用户信息同步API

```python
# backend/apps/users/views.py

class UserSyncView(APIView):
    """用户信息同步接口"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """获取最新用户信息"""
        user = request.user
        serializer = UserDetailSerializer(user)
        
        # 返回完整用户信息和同步时间戳
        return Response({
            'code': 200,
            'message': 'success',
            'data': {
                'user': serializer.data,
                'sync_time': timezone.now().isoformat(),
                'version': user.updated_at.timestamp()  # 版本号
            }
        })
    
    def post(self, request):
        """检查是否需要同步"""
        client_version = request.data.get('version', 0)
        user = request.user
        
        server_version = user.updated_at.timestamp()
        
        if server_version > client_version:
            # 需要同步
            serializer = UserDetailSerializer(user)
            return Response({
                'code': 200,
                'message': 'sync_required',
                'data': {
                    'user': serializer.data,
                    'version': server_version
                }
            })
        else:
            # 无需同步
            return Response({
                'code': 200,
                'message': 'up_to_date',
                'data': {
                    'version': server_version
                }
            })
```

### 方案三：WebSocket实时推送（高级方案）

适用于需要实时同步的场景。

#### 3.1 架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Web Client  │     │Admin Client │     │Mini Program │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │         WebSocket Connection          │
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Django    │
                    │  Channels   │
                    │  (WebSocket)│
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │    Redis    │
                    │  (消息队列)  │
                    └─────────────┘
```

#### 3.2 实现要点

```python
# backend/apps/users/consumers.py

from channels.generic.websocket import AsyncJsonWebsocketConsumer

class UserSyncConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['user'].id
        self.room_group_name = f'user_{self.user_id}'
        
        # 加入用户专属频道
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
    
    async def user_update(self, event):
        """接收用户更新事件"""
        await self.send_json({
            'type': 'user_update',
            'data': event['data']
        })
```

```javascript
// web-client/src/utils/sync.js

class UserSyncService {
  constructor() {
    this.ws = null
    this.reconnectAttempts = 0
  }
  
  connect(token) {
    this.ws = new WebSocket(`wss://api.yourdomain.com/ws/user/?token=${token}`)
    
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'user_update') {
        // 更新本地用户信息
        this.updateLocalUser(data.data)
      }
    }
  }
  
  updateLocalUser(userData) {
    // 更新localStorage
    localStorage.setItem('user', JSON.stringify(userData))
    // 触发全局事件
    window.dispatchEvent(new CustomEvent('user-updated', { detail: userData }))
  }
}
```

## 推荐实施方案

### 阶段一：完善当前方案（立即实施）

1. **添加Token刷新机制**
   - 实现refresh token
   - 前端自动刷新过期token

2. **添加版本控制**
   - 用户信息增加version字段
   - 客户端缓存version，请求时对比

3. **优化缓存策略**
   - 设置合理的缓存时间
   - 关键操作后主动刷新

### 阶段二：增加会话管理（中期）

1. **实现UserSession模型**
2. **添加设备管理页面**
3. **实现登录设备查看和踢出功能**

### 阶段三：实时推送（长期）

1. **引入Django Channels**
2. **实现WebSocket推送**
3. **小程序使用长轮询替代**

## 具体实现代码

### 1. 前端自动同步

```javascript
// web-client/src/utils/user-sync.js

class UserSyncManager {
  constructor() {
    this.syncInterval = null
    this.localVersion = 0
  }
  
  // 启动自动同步
  startAutoSync() {
    // 每5分钟检查一次
    this.syncInterval = setInterval(() => {
      this.checkAndSync()
    }, 5 * 60 * 1000)
  }
  
  // 检查并同步
  async checkAndSync() {
    try {
      const response = await axios.post('/api/v1/users/sync/', {
        version: this.localVersion
      })
      
      if (response.data.message === 'sync_required') {
        // 需要同步
        const userData = response.data.data.user
        this.updateLocalUser(userData)
        this.localVersion = response.data.data.version
      }
    } catch (error) {
      console.error('同步失败:', error)
    }
  }
  
  // 更新本地用户信息
  updateLocalUser(userData) {
    localStorage.setItem('user', JSON.stringify(userData))
    // 更新Pinia store
    const authStore = useAuthStore()
    authStore.setUser(userData)
  }
  
  // 停止自动同步
  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }
  }
}

export const userSyncManager = new UserSyncManager()
```

### 2. 小程序自动同步

```javascript
// mini-program/utils/sync.js

class UserSyncManager {
  constructor() {
    this.syncTimer = null
    this.localVersion = 0
  }
  
  // 启动自动同步
  startAutoSync() {
    // 小程序进入前台时同步
    wx.onAppShow(() => {
      this.checkAndSync()
    })
    
    // 定时同步（10分钟）
    this.syncTimer = setInterval(() => {
      this.checkAndSync()
    }, 10 * 60 * 1000)
  }
  
  // 检查并同步
  async checkAndSync() {
    try {
      const app = getApp()
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/users/sync/`,
        method: 'POST',
        data: {
          version: this.localVersion
        },
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('token')}`
        }
      })
      
      const data = response.data
      
      if (data.message === 'sync_required') {
        // 需要同步
        const userData = data.data.user
        wx.setStorageSync('user', userData)
        this.localVersion = data.data.version
        
        // 触发全局更新事件
        app.globalData.userInfo = userData
      }
    } catch (error) {
      console.error('同步失败:', error)
    }
  }
}

module.exports = {
  userSyncManager: new UserSyncManager()
}
```

### 3. 后端同步接口

```python
# backend/apps/users/urls.py

urlpatterns = [
    # ... 其他路由
    path('sync/', UserSyncView.as_view(), name='user_sync'),
    path('sessions/', UserSessionListView.as_view(), name='user_sessions'),
    path('sessions/<int:session_id>/revoke/', RevokeSessionView.as_view(), name='revoke_session'),
]
```

```python
# backend/apps/users/views_sync.py

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from apps.common.response_utils import APIResponse

class UserSyncView(APIView):
    """用户信息同步"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        client_version = float(request.data.get('version', 0))
        user = request.user
        server_version = user.updated_at.timestamp()
        
        if server_version > client_version:
            serializer = UserDetailSerializer(user)
            return APIResponse.success(
                message='sync_required',
                data={
                    'user': serializer.data,
                    'version': server_version
                }
            )
        
        return APIResponse.success(
            message='up_to_date',
            data={'version': server_version}
        )

class UserSessionListView(APIView):
    """用户会话列表"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        sessions = UserSession.objects.filter(
            user=request.user,
            is_active=True
        ).order_by('-last_active')
        
        session_list = []
        for session in sessions:
            session_list.append({
                'id': session.id,
                'device_type': session.device_type,
                'ip_address': session.ip_address,
                'last_active': session.last_active,
                'is_current': session.token_jti == request.auth.get('jti')
            })
        
        return APIResponse.success(data={'sessions': session_list})

class RevokeSessionView(APIView):
    """撤销会话"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, session_id):
        try:
            session = UserSession.objects.get(
                id=session_id,
                user=request.user
            )
            session.is_active = False
            session.save()
            
            # 将token加入黑名单
            JWTUtils.blacklist_token(session.token_jti)
            
            return APIResponse.success(message='会话已撤销')
        except UserSession.DoesNotExist:
            return APIResponse.not_found(message='会话不存在')
```

## 测试方案

### 测试场景

1. **跨端登录测试**
   - Web端登录 → 小程序查看是否同步
   - 小程序修改资料 → Web端刷新查看

2. **Token过期测试**
   - 等待token过期 → 自动刷新
   - 刷新失败 → 跳转登录页

3. **并发修改测试**
   - 两端同时修改 → 后提交的覆盖
   - 版本冲突处理

4. **网络异常测试**
   - 断网后修改 → 恢复网络后同步
   - 同步失败重试机制

## 总结

**当前最佳方案**：
1. ✅ 统一后端API（已实现）
2. ✅ JWT Token认证（已实现）
3. 🔄 添加Token刷新机制（需实现）
4. 🔄 添加版本控制同步（需实现）
5. 🔄 添加会话管理（可选）
6. ⏳ WebSocket实时推送（未来）

**优先级**：
- P0: Token刷新机制
- P1: 版本控制同步
- P2: 会话管理
- P3: 实时推送

这个方案可以满足99%的同步需求，实现成本低，维护简单。
