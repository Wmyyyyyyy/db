"""
安全工具模块

提供常用的安全功能，包括输入验证、权限检查、安全日志等
"""

import re
import logging
from datetime import datetime, timedelta
from django.core.cache import cache
from django.http import JsonResponse


logger = logging.getLogger('security')

try:
    import jieba
    import jieba.posseg as pseg
    JIEBA_AVAILABLE = True
except ImportError:
    JIEBA_AVAILABLE = False
    logger.warning(
        "jieba library not available, some advanced text analysis features will be disabled")

try:
    from snownlp import SnowNLP
    SNOWNLP_AVAILABLE = True
except ImportError:
    SNOWNLP_AVAILABLE = False
    logger.warning(
        "snownlp library not available, sentiment analysis will be disabled")


class InputValidator:
    """输入验证器"""

    # 敏感词汇列表 - 扩展版，包含政治敏感词汇
    SENSITIVE_WORDS = [
        # 粗俗用语
        'fuck', 'shit', 'damn', 'crap', 'ass', 'bitch', 'bastard',
        'dick', 'piss', 'cock', 'cunt', 'slut', 'whore', 'fag', 'nigger',
        # 中文粗俗用语
        '操', '妈的', '傻逼', 'sb', '尼玛', '卧槽', '草泥马', '狗日的',
        '去你妈', '操你妈', '日你妈', '操你祖宗', 'tmd', 'tm的', '他吗的',
        'cnm', '靠', '屎', '屌', '鸡巴', '淫', '色情', 'porn', 'xxx',
        # 威胁恐吓
        '死', '杀了', '干掉', '弄死', '整死', '报复', '报仇', '威胁',
        # 违法信息
        '毒品', '赌博', '诈骗', '非法', '违法', '犯罪', '枪支', '弹药',
        '炸药', '恐怖', '极端', '分裂', '颠覆', '叛乱',
        # 政治敏感词汇
        '反共', '反党', '反华', '反政府', '颠覆国家政权', '分裂国家', '台独', '港独', '藏独', '疆独',
        '法轮功', 'FLG', 'falungong', '东突', '基地组织', 'ISIS', 'ISIL', '塔利班',
        '六四', '天安门', '八九学潮', '维权', '群体性事件', '打砸抢烧', '颜色革命',
        '习大大', '主席', '总书记', '领导人', '当权者', '执政党', 'ZF', '政府',
        '人权', '民主', '自由', '独立', '主权', '专制', '独裁', '腐败', '贪污',
        '抗议', '示威', '游行', '罢工', '静坐', '维权', '异议人士', '地下教会',
        '邪教', '反动', '敌对势力', '境外势力', '反华势力', '分裂势力'
    ]

    # SQL注入检测模式 - 增强版
    SQL_INJECTION_PATTERNS = [
        r"(?i)(union\s+select)",
        r"(?i)(drop\s+\w+)",
        r"(?i)(delete\s+from)",
        r"(?i)(insert\s+into)",
        r"(?i)(update\s+\w+\s+set)",
        r"(?i)(exec\s*\()",
        r"(?i)(select\s+.*\s+from)",
        r"(?i)(;|--|/\*|\*/)",
        r"(?i)(\b(declare|cast|convert|exec|execute)\b)",
        r"(?i)(\b(char|varchar|nvarchar|text)\b)",
        r"(?i)(\b(where|having|group\s+by|order\s+by)\b.*=)",
        r"(?i)(\b(or|and)\s+1=1\b)",
        r"(?i)(\b(or|and)\s+1=2\b)",
        r"(?i)(\b(or|and)\s+'\w+'='\w+\b)"
    ]

    # XSS攻击检测模式 - 增强版
    XSS_PATTERNS = [
        r"<script[^>]*>.*?</script>",
        r"javascript:",
        r"on\w+\s*=",
        r"<iframe[^>]*>.*?</iframe>",
        r"<object[^>]*>.*?</object>",
        r"<embed[^>]*>.*?</embed>",
        r"<svg[^>]*>.*?</svg>",
        r"<img[^>]*\s+on\w+[^>]*>",
        r"<a[^>]*\s+href\s*=\s*['\"]javascript:",
        r"eval\s*\(",
        r"document\.cookie",
        r"document\.write",
        r"window\.location",
        r"location\.href",
        r"fromCharCode",
        r"String\.fromCharCode"
    ]

    # 广告和垃圾信息检测
    SPAM_PATTERNS = [
        r"(?i)\b(免费|gratis|free)\b.*\b(领取|获取|获得)\b",
        r"(?i)\b(点击|click)\b.*\b(链接|link|网址|url)\b",
        r"(?i)\b(加微信|加QQ|联系方式|联系我)\b",
        r"(?i)\b(代购|代发|代理|分销)\b",
        r"(?i)\b(优惠|折扣|打折|促销)\b.*\b(限时|限量)\b",
        r"(?i)\b(赚钱|赚米|兼职|副业)\b",
        r"(?i)\b(投资|理财|股票|基金)\b.*\b(收益|回报|利润)\b"
    ]

    # 隐私信息检测
    PRIVACY_PATTERNS = [
        r"\b\d{11}\b",  # 手机号码
        r"\b\d{17}[\dXx]\b",  # 身份证号
        r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b",  # 邮箱
        r"\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b",  # 银行卡号
    ]

    # 政治敏感模式（正则表达式）
    POLITICAL_PATTERNS = [
        r"(?i)(反共|反党|反政府|颠覆国家政权|分裂国家|台独|港独|藏独|疆独)",
        r"(?i)(法轮功|falungong|flg|东突|基地组织|isis|isil|塔利班)",
        r"(?i)(六四|天安门|八九学潮|维权|群体性事件|打砸抢烧|颜色革命)",
        r"(?i)(颠覆|分裂|分裂主义|反华|敌对势力|境外势力|反华势力)",
        r"(?i)(抗议|示威|游行|罢工|静坐|异议人士|地下教会|邪教|反动)"
    ]

    @classmethod
    def validate_text(cls, text, max_length=1000, allow_html=False, strict_mode=False):
        """
        验证文本输入

        Args:
            text: 待验证文本
            max_length: 最大长度
            allow_html: 是否允许HTML标签
            strict_mode: 严格模式，启用更严格的检查

        Returns:
            tuple: (是否有效, 错误消息, 风险等级)
        """
        if not text:
            return True, "", "LOW"

        risk_level = "LOW"
        violations = []

        # 长度检查
        if len(text) > max_length:
            violations.append(f"文本长度不能超过{max_length}字符")
            risk_level = "HIGH"

        # 敏感词检查
        sensitive_words_found = []
        text_lower = text.lower()
        for word in cls.SENSITIVE_WORDS:
            if word.lower() in text_lower:
                sensitive_words_found.append(word)

        if sensitive_words_found:
            violations.append(
                f"包含敏感词汇: {', '.join(sensitive_words_found[:3])}")
            risk_level = "HIGH"

        # SQL注入检测
        sql_injection_found = []
        for pattern in cls.SQL_INJECTION_PATTERNS:
            if re.search(pattern, text):
                sql_injection_found.append(pattern)

        if sql_injection_found:
            violations.append("检测到SQL注入风险")
            risk_level = "CRITICAL"

        # XSS检测
        if not allow_html:
            xss_found = []
            for pattern in cls.XSS_PATTERNS:
                if re.search(pattern, text, re.IGNORECASE | re.DOTALL):
                    xss_found.append(pattern)

            if xss_found:
                violations.append("检测到XSS攻击风险")
                risk_level = "CRITICAL"

        # 垃圾信息检测（严格模式下）
        if strict_mode:
            spam_found = []
            for pattern in cls.SPAM_PATTERNS:
                if re.search(pattern, text):
                    spam_found.append(pattern)

            if spam_found:
                violations.append("检测到垃圾信息或广告内容")
                if risk_level != "CRITICAL":
                    risk_level = "MEDIUM"

        # 隐私信息检测（严格模式下）
        if strict_mode:
            privacy_found = []
            for pattern in cls.PRIVACY_PATTERNS:
                matches = re.findall(pattern, text)
                if matches:
                    privacy_found.extend(matches)

            if privacy_found:
                violations.append("检测到可能的隐私信息")
                if risk_level == "LOW":
                    risk_level = "MEDIUM"

        # 政治敏感内容检测
        political_found = []
        for pattern in cls.POLITICAL_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE):
                political_found.append(pattern)

        if political_found:
            violations.append("检测到政治敏感内容")
            risk_level = "CRITICAL"

        # 使用jieba进行高级文本分析（如果可用）
        if JIEBA_AVAILABLE:
            jieba_analysis_result = cls._analyze_with_jieba(text)
            if jieba_analysis_result:
                violations.append(jieba_analysis_result)
                risk_level = "HIGH"

        # 使用SnowNLP进行情感分析（如果可用）
        if SNOWNLP_AVAILABLE:
            sentiment_result = cls._analyze_sentiment_with_snownlp(text)
            if sentiment_result:
                violations.append(sentiment_result)
                if risk_level != "CRITICAL":
                    risk_level = "MEDIUM"

        if violations:
            return False, "; ".join(violations), risk_level
        else:
            return True, "", risk_level

    @classmethod
    def _analyze_with_jieba(cls, text):
        """使用jieba进行高级文本分析"""
        if not JIEBA_AVAILABLE or not text:
            return None

        try:
            # 分词
            words = jieba.lcut(text)

            # 检查是否有敏感词的变体
            for word in words:
                # 跳过单字符词和标点符号，避免误报
                if len(word) <= 1 or cls._is_punctuation_or_space(word):
                    continue

                for sensitive_word in cls.SENSITIVE_WORDS:
                    # 跳过单字符敏感词
                    if len(sensitive_word) <= 1:
                        continue

                    # 只检查长度相近的词
                    if abs(len(word) - len(sensitive_word)) > 2:
                        continue

                    if cls._is_similar_word(word, sensitive_word):
                        # 进一步验证是否真的相似
                        similarity_ratio = cls._calculate_similarity(
                            word, sensitive_word)
                        if similarity_ratio > 0.7:  # 相似度阈值
                            return f"检测到敏感词变体: {word}"

            # 检查敏感词的组合形式
            text_without_spaces = text.replace(
                ' ', '').replace('\t', '').replace('\n', '')
            for sensitive_word in cls.SENSITIVE_WORDS:
                if cls._check_obfuscated_text(text_without_spaces, sensitive_word):
                    return f"检测到混淆的敏感内容: {sensitive_word}"

            return None
        except Exception as e:
            logger.warning(f"Jieba analysis failed: {str(e)}")
            return None

    @classmethod
    def _is_punctuation_or_space(cls, char):
        """检查是否为标点符号或空格"""
        import string
        return char in string.punctuation or char.isspace() or char in '，。！？；：""''（）【】《》、'

    @classmethod
    def _calculate_similarity(cls, str1, str2):
        """计算两个字符串的相似度"""
        if not str1 or not str2:
            return 0

        # 计算编辑距离
        def levenshtein_distance(s1, s2):
            if len(s1) < len(s2):
                return levenshtein_distance(s2, s1)

            if len(s2) == 0:
                return len(s1)

            previous_row = list(range(len(s2) + 1))
            for i, c1 in enumerate(s1):
                current_row = [i + 1]
                for j, c2 in enumerate(s2):
                    insertions = previous_row[j + 1] + 1
                    deletions = current_row[j] + 1
                    substitutions = previous_row[j] + (c1 != c2)
                    current_row.append(
                        min(insertions, deletions, substitutions))
                previous_row = current_row

            return previous_row[-1]

        distance = levenshtein_distance(str1.lower(), str2.lower())
        max_len = max(len(str1), len(str2))
        return 1 - (distance / max_len) if max_len > 0 else 0

    @classmethod
    def _is_similar_word(cls, word1, word2):
        """检查两个词是否相似（包括拼音、谐音等）"""
        if word1 == word2:
            return True

        # 简单的字符替换检测（例如：和谐 -> 和蟹）
        if len(word1) == len(word2):
            diff_count = sum(c1 != c2 for c1, c2 in zip(word1, word2))
            return diff_count <= 1  # 允许一个字符的差异

        return False

    @classmethod
    def _check_obfuscated_text(cls, text, pattern):
        """检查混淆文本（如 h*a*r*m*o*n*y）"""
        # 移除常见分隔符
        clean_pattern = pattern.replace(
            '*', '').replace(' ', '').replace('|', '').replace('.', '')
        clean_text = text.replace(
            '*', '').replace(' ', '').replace('|', '').replace('.', '')

        return clean_pattern in clean_text

    @classmethod
    def _analyze_sentiment_with_snownlp(cls, text):
        """使用SnowNLP进行情感分析"""
        if not SNOWNLP_AVAILABLE or not text:
            return None

        try:
            s = SnowNLP(text)
            sentiment_score = s.sentiments

            # 如果情感极性非常负面（接近0），可能是不当内容
            if sentiment_score < 0.1:  # 非常负面的情感
                return "检测到极负面情感内容"

            return None
        except Exception as e:
            logger.warning(f"SnowNLP analysis failed: {str(e)}")
            return None

    @classmethod
    def sanitize_html(cls, html_content):
        """
        净化HTML内容，移除危险标签和属性

        Args:
            html_content: HTML内容

        Returns:
            净化后的HTML内容
        """
        if not html_content:
            return html_content

        # 移除危险标签
        dangerous_tags = [
            'script', 'iframe', 'object', 'embed', 'form', 'input',
            'button', 'textarea', 'select', 'option', 'link', 'style',
            'meta', 'base', 'applet', 'frame', 'frameset'
        ]

        for tag in dangerous_tags:
            # 移除开始标签
            html_content = re.sub(
                r'<\s*' + tag + r'\b[^>]*>', '', html_content, flags=re.IGNORECASE)
            # 移除结束标签
            html_content = re.sub(
                r'<\s*/\s*' + tag + r'\s*>', '', html_content, flags=re.IGNORECASE)

        # 移除危险属性
        dangerous_attrs = [
            r'on\w+\s*=',
            r'href\s*=\s*["\'][^"\']*javascript:',
            r'src\s*=\s*["\'][^"\']*javascript:',
            r'data\s*=\s*["\'][^"\']*javascript:',
            r'action\s*=\s*["\'][^"\']*javascript:',
            r'formaction\s*=\s*["\'][^"\']*javascript:'
        ]

        for attr_pattern in dangerous_attrs:
            html_content = re.sub(
                attr_pattern, '', html_content, flags=re.IGNORECASE)

        return html_content

    @classmethod
    def get_text_safety_score(cls, text):
        """
        获取文本安全评分

        Args:
            text: 待评分文本

        Returns:
            dict: 安全评分详情
        """
        score = 100  # 满分100分
        issues = []

        if not text:
            return {"score": 100, "issues": [], "level": "SAFE"}

        # 检查各种风险因素
        for word in cls.SENSITIVE_WORDS:
            if word.lower() in text.lower():
                score -= 10
                issues.append(f"敏感词: {word}")

        for pattern in cls.SQL_INJECTION_PATTERNS:
            if re.search(pattern, text):
                score -= 20
                issues.append("SQL注入风险")
                break

        for pattern in cls.XSS_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE | re.DOTALL):
                score -= 20
                issues.append("XSS风险")
                break

        for pattern in cls.SPAM_PATTERNS:
            if re.search(pattern, text):
                score -= 5
                issues.append("垃圾信息")
                break

        for pattern in cls.POLITICAL_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE):
                score -= 25
                issues.append("政治敏感内容")
                break

        # 使用jieba和snownlp进行额外检查
        if JIEBA_AVAILABLE:
            jieba_result = cls._analyze_with_jieba(text)
            if jieba_result:
                score -= 15
                issues.append("混淆内容")

        if SNOWNLP_AVAILABLE:
            sentiment_result = cls._analyze_sentiment_with_snownlp(text)
            if sentiment_result:
                score -= 10
                issues.append("负面情感")

        # 根据评分确定安全等级
        if score >= 80:
            level = "SAFE"
        elif score >= 60:
            level = "WARNING"
        elif score >= 40:
            level = "RISK"
        else:
            level = "DANGER"

        return {
            "score": max(0, score),
            "issues": issues[:5],  # 最多显示5个问题
            "level": level
        }


class RateLimiter:
    """频率限制器"""

    def __init__(self, max_requests=100, window_size=3600):
        """
        初始化频率限制器

        Args:
            max_requests: 窗口期内最大请求数
            window_size: 时间窗口大小（秒）
        """
        self.max_requests = max_requests
        self.window_size = window_size

    def is_allowed(self, identifier):
        """
        检查请求是否被允许

        Args:
            identifier: 请求标识符（如IP地址或用户ID）

        Returns:
            bool: 是否允许请求
        """
        cache_key = f"rate_limit:{identifier}"
        current_time = datetime.now().timestamp()

        # 获取当前请求记录
        requests = cache.get(cache_key, [])

        # 清除过期记录
        cutoff_time = current_time - self.window_size
        requests = [req_time for req_time in requests if req_time > cutoff_time]

        # 检查是否超过限制
        if len(requests) >= self.max_requests:
            logger.warning(f"Rate limit exceeded for {identifier}")
            return False

        # 添加当前请求记录
        requests.append(current_time)
        cache.set(cache_key, requests, timeout=self.window_size)

        return True


class PermissionChecker:
    """权限检查器"""

    @staticmethod
    def check_resource_permission(user, resource, permission_type='read'):
        """
        检查用户对资源的权限

        Args:
            user: 用户对象
            resource: 资源对象
            permission_type: 权限类型（read, write, delete等）

        Returns:
            bool: 是否有权限
        """
        if not user or not resource:
            return False

        # 超级用户拥有所有权限
        if user.is_superuser:
            return True

        # 检查资源所有者权限
        if hasattr(resource, 'author') and resource.author == user:
            return True
        if hasattr(resource, 'user') and resource.user == user:
            return True
        if hasattr(resource, 'owner') and resource.owner == user:
            return True

        # 根据权限类型检查其他权限
        if permission_type == 'read':
            # 读取权限通常对公开内容开放
            if hasattr(resource, 'status') and resource.status == 'published':
                return True
            if hasattr(resource, 'visibility') and resource.visibility == 'public':
                return True
        elif permission_type == 'write':
            # 写入权限通常只对所有者或管理员开放
            if hasattr(resource, 'author') and resource.author == user:
                return True
            if user.role == 'admin':
                return True
        elif permission_type == 'delete':
            # 删除权限通常只对所有者或管理员开放
            if hasattr(resource, 'author') and resource.author == user:
                return True
            if user.role == 'admin':
                return True

        return False


class SecurityLogger:
    """安全日志记录器"""

    @staticmethod
    def log_security_event(event_type, user=None, ip_address=None, details=None, severity='INFO'):
        """
        记录安全事件

        Args:
            event_type: 事件类型
            user: 用户对象
            ip_address: IP地址
            details: 详细信息
            severity: 严重程度
        """
        log_data = {
            'event_type': event_type,
            'timestamp': datetime.now().isoformat(),
            'user_id': user.id if user else None,
            'username': user.username if user else None,
            'ip_address': ip_address,
            'details': details
        }

        if severity == 'ERROR':
            logger.error(f"Security Event: {event_type}", extra=log_data)
        elif severity == 'WARNING':
            logger.warning(f"Security Event: {event_type}", extra=log_data)
        else:
            logger.info(f"Security Event: {event_type}", extra=log_data)


class CSRFProtection:
    """CSRF保护"""

    @staticmethod
    def generate_csrf_token(user_session_id):
        """
        生成CSRF令牌

        Args:
            user_session_id: 用户会话ID

        Returns:
            CSRF令牌
        """
        import hashlib
        import time

        token_input = f"{user_session_id}_{time.time()}_{settings.SECRET_KEY}"
        return hashlib.sha256(token_input.encode()).hexdigest()

    @staticmethod
    def validate_csrf_token(token, user_session_id):
        """
        验证CSRF令牌（简化版本）

        Args:
            token: CSRF令牌
            user_session_id: 用户会话ID

        Returns:
            bool: 令牌是否有效
        """
        # 在实际应用中，应该存储令牌并验证
        # 这里只是示例实现
        return len(token) == 64  # SHA256哈希长度


class SessionSecurity:
    """会话安全"""

    @staticmethod
    def is_session_valid(session_key, user_agent=None, ip_address=None):
        """
        检查会话是否有效

        Args:
            session_key: 会话键
            user_agent: 用户代理
            ip_address: IP地址

        Returns:
            bool: 会话是否有效
        """
        # 获取会话信息
        session_info = cache.get(f"session_security:{session_key}")

        if not session_info:
            return False

        # 检查IP地址变化（如果启用了严格模式）
        if settings.SESSION_CHECK_IP and ip_address and session_info.get('ip') != ip_address:
            SecurityLogger.log_security_event(
                'SESSION_HIJACK_ATTEMPT',
                ip_address=ip_address,
                details={'original_ip': session_info.get(
                    'ip'), 'session_key': session_key}
            )
            return False

        # 检查用户代理变化
        if settings.SESSION_CHECK_USER_AGENT and user_agent and session_info.get('user_agent') != user_agent:
            logger.warning(f"User agent changed for session {session_key}")

        return True

    @staticmethod
    def update_session_security(session_key, user_agent=None, ip_address=None):
        """
        更新会话安全信息

        Args:
            session_key: 会话键
            user_agent: 用户代理
            ip_address: IP地址
        """
        session_info = {
            'user_agent': user_agent,
            'ip': ip_address,
            'updated_at': datetime.now().isoformat()
        }

        # 设置会话安全信息的有效期与会话相同
        cache.set(f"session_security:{session_key}",
                  session_info, timeout=settings.SESSION_COOKIE_AGE)


class TextModerationService:
    """文本审查服务"""

    def __init__(self):
        self.validator = InputValidator()
        self.logger = logging.getLogger('text_moderation')
        self._sensitive_word_service = None
    
    @property
    def sensitive_word_service(self):
        """延迟加载敏感词服务"""
        if self._sensitive_word_service is None:
            try:
                from apps.common.sensitive_word_service import sensitive_word_service
                self._sensitive_word_service = sensitive_word_service
            except ImportError:
                self.logger.warning("Sensitive word service not available")
        return self._sensitive_word_service

    def moderate_content(self, content, content_type="text", user=None, strict_mode=False, ip_address=None, content_id=None):
        """
        审查内容

        Args:
            content: 待审查内容
            content_type: 内容类型 (text, title, comment, blog_content等)
            user: 用户对象
            strict_mode: 是否启用严格模式
            ip_address: 用户IP地址
            content_id: 内容ID（可选）

        Returns:
            dict: 审查结果
        """
        result = {
            'is_approved': True,
            'risk_level': 'LOW',
            'violations': [],
            'suggestions': [],
            'moderation_time': datetime.now().isoformat(),
            'detailed_analysis': {},
            'detected_sensitive_words': []
        }

        if not content:
            return result

        max_length = self._get_max_length_for_type(content_type)
        allow_html = self._should_allow_html(content_type)

        is_valid, error_msg, risk_level = self.validator.validate_text(
            content, max_length, allow_html, strict_mode
        )

        result['risk_level'] = risk_level

        if not is_valid:
            result['is_approved'] = False
            result['violations'].append(error_msg)
            suggestions = self._generate_suggestions(content, error_msg)
            result['suggestions'].extend(suggestions)

        sensitive_result = self._check_sensitive_words(content)
        if sensitive_result:
            result['detected_sensitive_words'] = sensitive_result['words']
            if sensitive_result['max_level']:
                level_priority = {'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'CRITICAL': 4}
                if level_priority.get(sensitive_result['max_level'], 0) > level_priority.get(result['risk_level'], 0):
                    result['risk_level'] = sensitive_result['max_level']
            
            if sensitive_result['has_block_word']:
                result['is_approved'] = False
                result['violations'].append(f"包含禁止词汇: {', '.join(sensitive_result['words'][:3])}")
            
            result['sensitive_word_details'] = sensitive_result.get('details', [])

        safety_score = self.validator.get_text_safety_score(content)
        if sensitive_result and sensitive_result['words']:
            score_penalty = min(len(sensitive_result['words']) * 5, 30)
            safety_score['score'] = max(0, safety_score['score'] - score_penalty)
            safety_score['issues'].extend([f"敏感词: {w}" for w in sensitive_result['words'][:3]])
        result['safety_score'] = safety_score

        detailed_analysis = self._detailed_analysis(content)
        result['detailed_analysis'] = detailed_analysis

        self._log_moderation(content_type, user, result, ip_address, content, content_id)

        return result

    def _check_sensitive_words(self, content):
        """使用DFA敏感词服务检测"""
        if not self.sensitive_word_service:
            return None
        
        try:
            detected = self.sensitive_word_service.find_all(content)
            if not detected:
                return None
            
            words = [d['word'] for d in detected]
            levels = [d['level'] for d in detected]
            
            level_priority = {'low': 1, 'medium': 2, 'high': 3, 'critical': 4}
            max_level = max(levels, key=lambda x: level_priority.get(x, 0))
            max_level_upper = max_level.upper()
            
            has_block = any(d['action'] == 'block' for d in detected)
            
            return {
                'words': words,
                'max_level': max_level_upper,
                'has_block_word': has_block,
                'details': detected
            }
        except Exception as e:
            self.logger.warning(f"Sensitive word check failed: {str(e)}")
            return None

    def _detailed_analysis(self, content):
        """详细分析内容"""
        analysis = {
            'jieba_analysis': None,
            'sentiment_score': None,
            'political_keywords': [],
            'obfuscated_content': False
        }

        if not content:
            return analysis

        # 使用jieba进行分词分析
        if JIEBA_AVAILABLE:
            try:
                words = jieba.lcut(content)
                analysis['jieba_analysis'] = {
                    'word_count': len(words),
                    'words': words[:20]  # 只返回前20个词
                }

                # 检查政治敏感词
                political_keywords = []
                for word in words:
                    for political_word in InputValidator.SENSITIVE_WORDS:
                        if political_word in word or self.validator._is_similar_word(word, political_word):
                            if political_word not in political_keywords:
                                political_keywords.append(political_word)
                analysis['political_keywords'] = political_keywords

                # 检查混淆内容
                text_without_spaces = content.replace(
                    ' ', '').replace('\t', '').replace('\n', '')
                for sensitive_word in InputValidator.SENSITIVE_WORDS:
                    if self.validator._check_obfuscated_text(text_without_spaces, sensitive_word):
                        analysis['obfuscated_content'] = True
                        break
            except Exception as e:
                logger.warning(f"Jieba detailed analysis failed: {str(e)}")

        # 使用SnowNLP进行情感分析
        if SNOWNLP_AVAILABLE:
            try:
                s = SnowNLP(content)
                analysis['sentiment_score'] = s.sentiments
            except Exception as e:
                logger.warning(f"SnowNLP sentiment analysis failed: {str(e)}")

        return analysis

    def _get_max_length_for_type(self, content_type):
        """根据内容类型获取最大长度"""
        length_map = {
            'title': 200,
            'summary': 500,
            'comment': 1000,
            'text': 1000,
            'blog_content': 50000,  # 博客内容可以更长
            'question': 1000,
            'answer': 10000
        }
        return length_map.get(content_type, 1000)

    def _should_allow_html(self, content_type):
        """根据内容类型判断是否允许HTML"""
        html_allowed = ['blog_content', 'answer']
        return content_type in html_allowed

    def _generate_suggestions(self, content, error_msg):
        """生成修改建议"""
        suggestions = []

        if "敏感词汇" in error_msg:
            suggestions.append("请移除或替换敏感词汇")
            suggestions.append("使用更温和的表达方式")

        if "SQL注入" in error_msg:
            suggestions.append("检测到潜在的安全风险，请检查输入内容")
            suggestions.append("避免使用SQL相关关键词")

        if "XSS攻击" in error_msg:
            suggestions.append("检测到脚本风险，请检查HTML内容")
            suggestions.append("移除JavaScript相关代码")

        if "政治敏感内容" in error_msg:
            suggestions.append("请注意遵守相关法律法规")
            suggestions.append("避免涉及政治敏感话题")

        if "长度" in error_msg:
            suggestions.append(f"请将内容控制在合理长度内")

        if "垃圾信息" in error_msg:
            suggestions.append("请移除广告或推广内容")
            suggestions.append("专注于提供有价值的信息")

        if "混淆内容" in error_msg:
            suggestions.append("请使用标准表述，避免使用变体或替代字符")

        if "极负面情感内容" in error_msg:
            suggestions.append("请保持积极正面的交流氛围")
            suggestions.append("避免使用过激或攻击性语言")

        return suggestions[:3]  # 最多返回3个建议

    def _log_moderation(self, content_type, user, result, ip_address=None, content_preview=None, content_id=None):
        """记录审查日志"""
        log_data = {
            'content_type': content_type,
            'user_id': user.id if user else None,
            'username': user.username if user else None,
            'is_approved': result['is_approved'],
            'risk_level': result['risk_level'],
            'violations': result['violations'],
            'safety_score': result.get('safety_score', {}).get('score', 0),
            'political_keywords': result.get('detailed_analysis', {}).get('political_keywords', []),
            'detected_sensitive_words': result.get('detected_sensitive_words', []),
            'ip_address': ip_address
        }

        if result['is_approved']:
            self.logger.info("Content moderation approved", extra=log_data)
        else:
            self.logger.warning("Content moderation rejected", extra=log_data)
        
        self._save_moderation_log(content_type, user, result, ip_address, content_preview, content_id)
        
        only_notify_high_risk_or_blocked = self._should_notify_admin(result)
        if only_notify_high_risk_or_blocked:
            self._notify_admins(content_type, user, result, content_preview, content_id)
    
    def _save_moderation_log(self, content_type, user, result, ip_address=None, content_preview=None, content_id=None):
        """保存审查日志到数据库"""
        try:
            from apps.admin_panel.models import TextModerationLog
            
            TextModerationLog.objects.create(
                content_type=content_type,
                content_id=content_id,
                content_preview=content_preview[:200] if content_preview else None,
                user=user,
                ip_address=ip_address or '',
                result='approved' if result['is_approved'] else 'rejected',
                risk_level=result['risk_level'],
                safety_score=result.get('safety_score', {}).get('score', 100),
                detected_words=result.get('detected_sensitive_words', []),
                violations=result.get('violations', [])
            )
        except Exception as e:
            self.logger.warning(f"Failed to save moderation log: {str(e)}")

    def _should_notify_admin(self, result):
        """
        判断是否应该通知管理员
        
        只在以下情况通知管理员：
        1. 内容被拦截（is_approved = False）
        2. 风险等级为 HIGH 或 CRITICAL
        3. 包含需要人工审核的敏感词（action = review 或 block）
        
        Args:
            result: 审查结果字典
        
        Returns:
            bool: 是否应该通知管理员
        """
        if not result['is_approved']:
            return True
        
        risk_level = result.get('risk_level', 'LOW')
        if risk_level in ['HIGH', 'CRITICAL']:
            return True
        
        sensitive_details = result.get('sensitive_word_details', [])
        for detail in sensitive_details:
            if detail.get('action') in ['review', 'block']:
                return True
        
        return False

    def _notify_admins(self, content_type, user, result, content_preview=None, content_id=None):
        """通知管理员审核事件"""
        try:
            from apps.realtime.services import RealtimeService
            from apps.users.models import User
            
            admin_users = User.objects.filter(role='admin', status='active').values_list('id', flat=True)
            
            if not admin_users:
                return
            
            action = 'block' if not result['is_approved'] else 'warn'
            sensitive_details = result.get('sensitive_word_details', [])
            if sensitive_details:
                for detail in sensitive_details:
                    if detail.get('action') == 'block':
                        action = 'block'
                        break
                    elif detail.get('action') == 'review':
                        action = 'review'
            
            moderation_data = {
                'content_type': content_type,
                'content_id': content_id,
                'content_preview': content_preview[:100] if content_preview else '',
                'user_id': user.id if user else None,
                'username': user.username if user else '匿名用户',
                'risk_level': result['risk_level'],
                'detected_words': result.get('detected_sensitive_words', [])[:5],
                'violations': result.get('violations', [])[:3],
                'action': action,
                'created_at': datetime.now().isoformat()
            }
            
            RealtimeService.send_moderation_alert(list(admin_users), moderation_data)
            
            self.logger.info(f"Moderation alert sent to {len(admin_users)} admins")
        except Exception as e:
            self.logger.warning(f"Failed to notify admins: {str(e)}")

    def batch_moderate(self, contents, content_type="text", user=None):
        """
        批量审查内容

        Args:
            contents: 内容列表
            content_type: 内容类型
            user: 用户对象

        Returns:
            list: 审查结果列表
        """
        results = []
        for i, content in enumerate(contents):
            result = self.moderate_content(content, content_type, user)
            result['index'] = i
            results.append(result)

        return results

    def get_moderation_stats(self, hours=24):
        """
        获取审查统计信息

        Args:
            hours: 统计时间范围（小时）

        Returns:
            dict: 统计信息
        """
        # 这里可以实现基于日志的统计功能
        # 实际应用中可能需要查询数据库或日志文件
        return {
            'total_moderated': 0,
            'approved_count': 0,
            'rejected_count': 0,
            'high_risk_count': 0,
            'average_safety_score': 0,
            'political_content_count': 0
        }


# 为了兼容现有的导入方式，我们使用工厂函数
def _get_settings():
    """安全地获取Django设置"""
    try:
        from django.conf import settings
        return settings
    except:
        # 如果Django未配置，返回默认值
        class DefaultSettings:
            RATE_LIMIT_MAX_REQUESTS = 100
            RATE_LIMIT_WINDOW_SIZE = 3600
            SESSION_CHECK_IP = False
            SESSION_CHECK_USER_AGENT = False
            SESSION_COOKIE_AGE = 1209600  # 2 weeks
            SECRET_KEY = 'fallback-secret-key-for-testing'
        return DefaultSettings()


def initialize_security_components():
    """初始化安全组件"""
    settings = _get_settings()

    input_validator = InputValidator()
    rate_limiter = RateLimiter(max_requests=getattr(settings, 'RATE_LIMIT_MAX_REQUESTS', 100),
                               window_size=getattr(settings, 'RATE_LIMIT_WINDOW_SIZE', 3600))
    permission_checker = PermissionChecker()
    security_logger = SecurityLogger()
    csrf_protection = CSRFProtection()
    session_security = SessionSecurity()
    text_moderation_service = TextModerationService()

    return {
        'input_validator': input_validator,
        'rate_limiter': rate_limiter,
        'permission_checker': permission_checker,
        'security_logger': security_logger,
        'csrf_protection': csrf_protection,
        'session_security': session_security,
        'text_moderation_service': text_moderation_service
    }


# 使用延迟初始化来避免Django设置问题
class LazySecurityComponents:
    def __init__(self):
        self._components = None

    def _ensure_initialized(self):
        if self._components is None:
            self._components = initialize_security_components()

    def __getattr__(self, name):
        self._ensure_initialized()
        return self._components[name]


# 创建延迟初始化的实例
_lazy_components = LazySecurityComponents()

# 保持原有接口兼容性


def input_validator(): return _lazy_components.input_validator
def rate_limiter(): return _lazy_components.rate_limiter
def permission_checker(): return _lazy_components.permission_checker
def security_logger(): return _lazy_components.security_logger
def csrf_protection(): return _lazy_components.csrf_protection
def session_security(): return _lazy_components.session_security
def text_moderation_service(): return _lazy_components.text_moderation_service

# 为了直接访问，我们也提供属性


class SecurityComponents:
    @property
    def input_validator(self):
        return _lazy_components.input_validator

    @property
    def rate_limiter(self):
        return _lazy_components.rate_limiter

    @property
    def permission_checker(self):
        return _lazy_components.permission_checker

    @property
    def security_logger(self):
        return _lazy_components.security_logger

    @property
    def csrf_protection(self):
        return _lazy_components.csrf_protection

    @property
    def session_security(self):
        return _lazy_components.session_security

    @property
    def text_moderation_service(self):
        return _lazy_components.text_moderation_service


# 创建实例
security_components = SecurityComponents()

# 直接提供实例以便兼容旧代码
input_validator_instance = _lazy_components.input_validator
rate_limiter_instance = _lazy_components.rate_limiter
permission_checker_instance = _lazy_components.permission_checker
security_logger_instance = _lazy_components.security_logger
csrf_protection_instance = _lazy_components.csrf_protection
session_security_instance = _lazy_components.session_security
text_moderation_service_instance = _lazy_components.text_moderation_service
