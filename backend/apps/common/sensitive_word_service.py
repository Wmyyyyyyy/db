"""
敏感词检测服务

基于 DFA (Deterministic Finite Automaton) 算法实现的高性能敏感词检测服务。
支持：
- 敏感词检测、替换、查找
- 模糊匹配（繁简转换、全角半角、大小写）
- 白名单过滤
- 词库热加载
"""

import re
import logging
import threading
from typing import List, Dict, Set, Tuple, Optional
from django.core.cache import cache
from django.db import models

logger = logging.getLogger('sensitive_word')


class DFANode:
    """DFA 树节点"""
    
    def __init__(self):
        self.children: Dict[str, 'DFANode'] = {}
        self.is_end: bool = False
        self.word: Optional[str] = None
        self.level: str = 'medium'
        self.category_id: Optional[int] = None
        self.action: str = 'none'
        self.replace_word: Optional[str] = None


class DFATree:
    """DFA 树"""
    
    def __init__(self):
        self.root = DFANode()
        self._lock = threading.RLock()
    
    def add_word(self, word: str, level: str = 'medium', category_id: Optional[int] = None,
                 action: str = 'none', replace_word: Optional[str] = None):
        """添加敏感词到 DFA 树"""
        if not word:
            return
        
        with self._lock:
            node = self.root
            for char in word:
                if char not in node.children:
                    node.children[char] = DFANode()
                node = node.children[char]
            node.is_end = True
            node.word = word
            node.level = level
            node.category_id = category_id
            node.action = action
            node.replace_word = replace_word
    
    def remove_word(self, word: str):
        """从 DFA 树移除敏感词"""
        if not word:
            return
        
        with self._lock:
            nodes = []
            node = self.root
            
            for char in word:
                if char not in node.children:
                    return
                nodes.append((char, node))
                node = node.children[char]
            
            if not node.is_end:
                return
            
            node.is_end = False
            node.word = None
            
            for i in range(len(nodes) - 1, -1, -1):
                char, parent_node = nodes[i]
                current_node = parent_node.children[char]
                
                if current_node.children or current_node.is_end:
                    break
                
                del parent_node.children[char]
    
    def find(self, text: str, include_position: bool = False) -> List[Dict]:
        """
        在文本中查找敏感词
        
        Args:
            text: 待检测文本
            include_position: 是否包含位置信息
        
        Returns:
            敏感词列表
        """
        if not text:
            return []
        
        results = []
        text_len = len(text)
        
        i = 0
        while i < text_len:
            node = self.root
            j = i
            last_match = None
            
            while j < text_len:
                char = text[j]
                if char not in node.children:
                    break
                node = node.children[char]
                if node.is_end:
                    last_match = {
                        'word': node.word,
                        'level': node.level,
                        'category_id': node.category_id,
                        'action': node.action,
                        'replace_word': node.replace_word,
                        'start': i,
                        'end': j + 1
                    }
                j += 1
            
            if last_match:
                if include_position:
                    results.append(last_match)
                else:
                    results.append({
                        'word': last_match['word'],
                        'level': last_match['level'],
                        'category_id': last_match['category_id'],
                        'action': last_match['action'],
                        'replace_word': last_match['replace_word']
                    })
                i = j
            else:
                i += 1
        
        return results


class TextNormalizer:
    """文本标准化工具"""
    
    CHAR_MAP = {
        '繁简': {
            '臺': '台', '灣': '湾', '國': '国', '產': '产', '黨': '党',
            '習': '习', '進': '进', '書': '书', '經': '经', '學': '学',
            '說': '说', '見': '见', '長': '长', '門': '门', '開': '开',
            '關': '关', '問': '问', '時': '时', '來': '来', '過': '过',
            '個': '个', '為': '为', '會': '会', '對': '对', '與': '与',
            '這': '这', '那': '那', '裡': '里', '還': '还', '從': '从',
            '們': '们', '動': '动', '現': '现', '後': '后', '於': '于',
            '無': '无', '應': '应', '發': '发', '當': '当', '頭': '头',
            '體': '体', '東': '东', '西': '西', '南': '南', '北': '北',
            '區': '区', '縣': '县', '市': '市', '鎮': '镇', '鄉': '乡',
        },
        '全角半角': {},
        '大小写': {}
    }
    
    _initialized = False
    
    @classmethod
    def _init_maps(cls):
        """初始化字符映射表"""
        if cls._initialized:
            return
        
        for i in range(26):
            lower = chr(ord('a') + i)
            upper = chr(ord('A') + i)
            cls.CHAR_MAP['大小写'][upper] = lower
        
        for i in range(10):
            half = str(i)
            full = chr(ord('０') + i)
            cls.CHAR_MAP['全角半角'][full] = half
        
        for i in range(26):
            lower_half = chr(ord('a') + i)
            upper_half = chr(ord('A') + i)
            lower_full = chr(ord('ａ') + i)
            upper_full = chr(ord('Ａ') + i)
            cls.CHAR_MAP['全角半角'][lower_full] = lower_half
            cls.CHAR_MAP['全角半角'][upper_full] = upper_half
        
        cls.CHAR_MAP['全角半角']['　'] = ' '
        cls.CHAR_MAP['全角半角']['，'] = ','
        cls.CHAR_MAP['全角半角']['。'] = '.'
        cls.CHAR_MAP['全角半角']['！'] = '!'
        cls.CHAR_MAP['全角半角']['？'] = '?'
        cls.CHAR_MAP['全角半角']['：'] = ':'
        cls.CHAR_MAP['全角半角']['；'] = ';'
        cls.CHAR_MAP['全角半角']['"'] = '"'
        cls.CHAR_MAP['全角半角']['"'] = '"'
        cls.CHAR_MAP['全角半角']['''] = "'"
        cls.CHAR_MAP['全角半角']['''] = "'"
        cls.CHAR_MAP['全角半角']['（'] = '('
        cls.CHAR_MAP['全角半角']['）'] = ')'
        cls.CHAR_MAP['全角半角']['【'] = '['
        cls.CHAR_MAP['全角半角']['】'] = ']'
        
        cls._initialized = True
    
    @classmethod
    def normalize(cls, text: str, convert_case: bool = True, convert_width: bool = True,
                  convert_traditional: bool = True) -> str:
        """
        标准化文本
        
        Args:
            text: 原始文本
            convert_case: 是否转换大小写
            convert_width: 是否转换全角半角
            convert_traditional: 是否转换繁简
        
        Returns:
            标准化后的文本
        """
        cls._init_maps()
        
        result = text
        
        if convert_traditional:
            for trad, simp in cls.CHAR_MAP['繁简'].items():
                result = result.replace(trad, simp)
        
        if convert_width:
            for full, half in cls.CHAR_MAP['全角半角'].items():
                result = result.replace(full, half)
        
        if convert_case:
            result = result.lower()
        
        return result


class SensitiveWordService:
    """敏感词检测服务"""
    
    CACHE_KEY_DFA_TREE = 'sensitive_word:dfa_tree'
    CACHE_KEY_WHITELIST = 'sensitive_word:whitelist'
    CACHE_KEY_VERSION = 'sensitive_word:version'
    CACHE_TIMEOUT = 3600
    
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance
    
    def __init__(self):
        if self._initialized:
            return
        
        self._dfa_tree: Optional[DFATree] = None
        self._whitelist: Set[str] = set()
        self._version: int = 0
        self._tree_lock = threading.RLock()
        self._initialized = True
    
    def _get_model(self):
        """延迟导入模型，避免循环导入"""
        from apps.admin_panel.models import SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist
        return SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist
    
    def _build_dfa_tree(self) -> DFATree:
        """构建 DFA 树"""
        SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist = self._get_model()
        
        tree = DFATree()
        
        words = SensitiveWord.objects.filter(status='active').select_related('category')
        
        MIN_WORD_LENGTH = 2
        skipped_count = 0
        
        for word_obj in words:
            if len(word_obj.word) < MIN_WORD_LENGTH:
                skipped_count += 1
                continue
            
            tree.add_word(
                word=word_obj.word,
                level=word_obj.level,
                category_id=word_obj.category_id,
                action=word_obj.action,
                replace_word=word_obj.replace_word
            )
        
        if skipped_count > 0:
            logger.warning(f"Skipped {skipped_count} words shorter than {MIN_WORD_LENGTH} characters")
        
        return tree
    
    def _load_whitelist(self) -> Set[str]:
        """加载白名单"""
        SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist = self._get_model()
        
        whitelist_words = SensitiveWordWhitelist.objects.values_list('word', flat=True)
        return set(whitelist_words)
    
    def _get_current_version(self) -> int:
        """获取当前词库版本"""
        SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist = self._get_model()
        
        try:
            from django.db.models import Max
            result = SensitiveWord.objects.aggregate(
                max_updated=Max('updated_at')
            )
            if result['max_updated']:
                return int(result['max_updated'].timestamp())
        except Exception:
            pass
        return 0
    
    def reload(self, force: bool = False):
        """
        重新加载敏感词库
        
        Args:
            force: 是否强制重新加载
        """
        with self._tree_lock:
            current_version = self._get_current_version()
            
            if not force and self._version == current_version and self._dfa_tree is not None:
                return
            
            logger.info(f"Reloading sensitive word library, version: {current_version}")
            
            self._dfa_tree = self._build_dfa_tree()
            self._whitelist = self._load_whitelist()
            self._version = current_version
            
            cache.set(self.CACHE_KEY_VERSION, current_version, self.CACHE_TIMEOUT)
            
            logger.info(f"Sensitive word library reloaded, words count: {len(self._dfa_tree.root.children)}")
    
    def _ensure_loaded(self):
        """确保词库已加载"""
        if self._dfa_tree is None:
            self.reload()
    
    def contains(self, text: str) -> bool:
        """
        检查文本是否包含敏感词
        
        Args:
            text: 待检测文本
        
        Returns:
            是否包含敏感词
        """
        if not text:
            return False
        
        self._ensure_loaded()
        
        normalized_text = TextNormalizer.normalize(text)
        
        with self._tree_lock:
            results = self._dfa_tree.find(normalized_text)
        
        for result in results:
            if result['word'] not in self._whitelist:
                return True
        
        return False
    
    def find_all(self, text: str, include_position: bool = False) -> List[Dict]:
        """
        查找文本中的所有敏感词
        
        Args:
            text: 待检测文本
            include_position: 是否包含位置信息
        
        Returns:
            敏感词列表
        """
        if not text:
            return []
        
        self._ensure_loaded()
        
        normalized_text = TextNormalizer.normalize(text)
        
        with self._tree_lock:
            results = self._dfa_tree.find(normalized_text, include_position=True)
        
        filtered_results = []
        for result in results:
            if result['word'] not in self._whitelist:
                if not include_position:
                    filtered_results.append({
                        'word': result['word'],
                        'level': result['level'],
                        'category_id': result['category_id'],
                        'action': result['action'],
                        'replace_word': result['replace_word']
                    })
                else:
                    filtered_results.append(result)
        
        return filtered_results
    
    def find_first(self, text: str) -> Optional[Dict]:
        """
        查找文本中的第一个敏感词
        
        Args:
            text: 待检测文本
        
        Returns:
            第一个敏感词信息，如果没有则返回 None
        """
        results = self.find_all(text)
        return results[0] if results else None
    
    def replace(self, text: str, replace_char: str = '*') -> str:
        """
        替换文本中的敏感词
        
        Args:
            text: 原始文本
            replace_char: 替换字符
        
        Returns:
            替换后的文本
        """
        if not text:
            return text
        
        results = self.find_all(text, include_position=True)
        
        if not results:
            return text
        
        text_list = list(text)
        
        for result in results:
            start = result['start']
            end = result['end']
            
            if result['replace_word']:
                replacement = result['replace_word']
                text_list[start:end] = list(replacement)
            else:
                for i in range(start, end):
                    text_list[i] = replace_char
        
        return ''.join(text_list)

    def get_replacement_strategy(self, word_info: Dict) -> str:
        """
        获取敏感词替换策略

        Args:
            word_info: 敏感词信息字典

        Returns:
            str: 替换策略，可选值：
                - 'block': 直接拦截
                - 'auto_replace': 自动替换为****
                - 'custom_replace': 使用自定义替换词
                - 'warn': 警告用户
        """
        action = word_info.get('action', 'none')

        if action == 'block':
            return 'block'
        elif action == 'auto_replace':
            return 'auto_replace'
        elif action == 'replace' and word_info.get('replace_word'):
            return 'custom_replace'
        else:
            # 根据风险等级决定
            level = word_info.get('level', 'medium')
            if level in ['high', 'critical']:
                return 'block'
            else:
                return 'warn'

    def replace_with_strategy(self, text: str, strategy: str = 'auto') -> Tuple[str, List[Dict]]:
        """
        根据策略替换文本中的敏感词

        Args:
            text: 原始文本
            strategy: 替换策略
                - 'auto': 根据敏感词配置自动决定
                - 'force_replace': 强制替换所有敏感词为****
                - 'custom': 使用自定义替换词（如果配置了）

        Returns:
            tuple: (替换后的文本, 替换详情列表)
        """
        if not text:
            return text, []

        results = self.find_all(text, include_position=True)

        if not results:
            return text, []

        text_list = list(text)
        replacement_details = []

        for result in results:
            start = result['start']
            end = result['end']
            word_length = end - start

            # 根据策略决定替换方式
            if strategy == 'force_replace':
                # 强制替换为****
                replacement = '*' * word_length
                text_list[start:end] = list(replacement)
                replacement_details.append({
                    'original': result['word'],
                    'replaced': replacement,
                    'strategy': 'force_replace',
                    'position': [start, end],
                    'level': result['level'],
                    'action': result.get('action', 'none')
                })
            elif strategy == 'auto':
                # 根据配置自动决定
                word_strategy = self.get_replacement_strategy(result)

                if word_strategy == 'block':
                    # 对于block策略，不进行替换，由上层逻辑处理
                    continue
                elif word_strategy == 'auto_replace':
                    # 自动替换为****
                    replacement = '*' * word_length
                    text_list[start:end] = list(replacement)
                    replacement_details.append({
                        'original': result['word'],
                        'replaced': replacement,
                        'strategy': 'auto_replace',
                        'position': [start, end],
                        'level': result['level'],
                        'action': result.get('action', 'none')
                    })
                elif word_strategy == 'custom_replace' and result.get('replace_word'):
                    # 使用自定义替换词
                    replacement = result['replace_word']
                    text_list[start:end] = list(replacement)
                    replacement_details.append({
                        'original': result['word'],
                        'replaced': replacement,
                        'strategy': 'custom_replace',
                        'position': [start, end],
                        'level': result['level'],
                        'action': result.get('action', 'none')
                    })
                else:
                    # 其他情况（如warn），不进行替换
                    continue
            elif strategy == 'custom':
                # 使用配置的自定义替换词
                if result.get('replace_word'):
                    replacement = result['replace_word']
                    text_list[start:end] = list(replacement)
                    replacement_details.append({
                        'original': result['word'],
                        'replaced': replacement,
                        'strategy': 'custom',
                        'position': [start, end],
                        'level': result['level'],
                        'action': result.get('action', 'none')
                    })
                else:
                    # 没有自定义替换词，使用默认的*
                    replacement = '*' * word_length
                    text_list[start:end] = list(replacement)
                    replacement_details.append({
                        'original': result['word'],
                        'replaced': replacement,
                        'strategy': 'custom_default',
                        'position': [start, end],
                        'level': result['level'],
                        'action': result.get('action', 'none')
                    })
            else:
                # 未知策略，跳过
                continue

        return ''.join(text_list), replacement_details

    def validate(self, text: str) -> Tuple[bool, str, str, List[Dict]]:
        """
        验证文本
        
        Args:
            text: 待验证文本
        
        Returns:
            (是否通过, 错误消息, 风险等级, 检测到的敏感词列表)
        """
        if not text:
            return True, '', 'LOW', []
        
        results = self.find_all(text)
        
        if not results:
            return True, '', 'LOW', []
        
        level_priority = {'low': 1, 'medium': 2, 'high': 3, 'critical': 4}
        max_level = 'low'
        
        for result in results:
            if level_priority.get(result['level'], 0) > level_priority.get(max_level, 0):
                max_level = result['level']
        
        words = [r['word'] for r in results[:5]]
        error_msg = f"包含敏感词: {', '.join(words)}"
        if len(results) > 5:
            error_msg += f" 等{len(results)}个"
        
        return False, error_msg, max_level.upper(), results
    
    def get_stats(self) -> Dict:
        """
        获取敏感词库统计信息
        
        Returns:
            统计信息
        """
        SensitiveWord, SensitiveWordCategory, SensitiveWordWhitelist = self._get_model()
        
        total_count = SensitiveWord.objects.filter(status='active').count()
        category_count = SensitiveWordCategory.objects.filter(is_active=True).count()
        whitelist_count = SensitiveWordWhitelist.objects.count()
        
        level_stats = {}
        for level, _ in SensitiveWord.LEVEL_CHOICES:
            level_stats[level] = SensitiveWord.objects.filter(
                status='active', level=level
            ).count()
        
        category_stats = {}
        categories = SensitiveWordCategory.objects.filter(is_active=True)
        for cat in categories:
            category_stats[cat.name] = SensitiveWord.objects.filter(
                status='active', category=cat
            ).count()
        
        return {
            'total_count': total_count,
            'category_count': category_count,
            'whitelist_count': whitelist_count,
            'level_stats': level_stats,
            'category_stats': category_stats,
            'version': self._version
        }


sensitive_word_service = SensitiveWordService()
