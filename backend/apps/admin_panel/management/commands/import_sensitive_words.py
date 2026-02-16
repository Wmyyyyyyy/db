"""
导入敏感词库的管理命令

使用方法:
    python manage.py import_sensitive_words [--source default|local|url|dir] [--path PATH] [--url URL]

示例:
    # 使用内置词库
    python manage.py import_sensitive_words

    # 从本地文件导入
    python manage.py import_sensitive_words --source local --path ./words.txt

    # 从 URL 下载并导入
    python manage.py import_sensitive_words --source url --url https://raw.githubusercontent.com/konsheng/Sensitive-lexicon/main/%E6%94%BF%E6%B2%BB%E7%B1%BB.txt

    # 从目录导入所有词库文件
    python manage.py import_sensitive_words --source dir --path ./data/sensitive_words

    # 清空并重新导入
    python manage.py import_sensitive_words --source dir --path ./data/sensitive_words --clear
"""

import os
import logging
import requests
from django.core.management.base import BaseCommand
from django.db import transaction
from apps.admin_panel.models import SensitiveWord, SensitiveWordCategory

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = '导入敏感词库数据'
    
    DEFAULT_WORDS = {
        'politics': [
            '反共', '反党', '反华', '反政府', '颠覆国家政权', '分裂国家',
            '台独', '港独', '藏独', '疆独', '法轮功', 'FLG', 'falungong',
            '东突', '基地组织', 'ISIS', 'ISIL', '塔利班', '六四', '天安门',
            '八九学潮', '维权', '群体性事件', '打砸抢烧', '颜色革命',
            '颠覆', '分裂', '分裂主义', '敌对势力', '境外势力', '反华势力',
            '抗议', '示威', '游行', '罢工', '静坐', '异议人士', '地下教会',
            '邪教', '反动', '敌对势力',
        ],
        'pornography': [
            '色情', '淫秽', '裸体', '性爱', '做爱', '强奸', '乱伦',
            '嫖娼', '卖淫', '召妓', '约炮', '一夜情', '成人影片',
            'AV', 'av', '黄片', '毛片', '三级片', 'porn', 'xxx',
            'fuck', 'sex', 'nude', 'naked', 'adult',
        ],
        'violence': [
            '暴力', '恐怖', '杀人', '谋杀', '暗杀', '刺杀', '枪杀',
            '爆炸', '炸弹', '恐怖袭击', '恐怖主义', '极端主义',
            '斩首', '处决', '屠杀', '种族灭绝', '血腥',
        ],
        'gambling': [
            '赌博', '赌钱', '赌场', '博彩', '六合彩', '彩票', '赌球',
            '赌马', '老虎机', '百家乐', '21点', '扑克牌', '德州扑克',
            '网赌', '线上赌场', '赌博会',
        ],
        'drugs': [
            '毒品', '大麻', '海洛因', '冰毒', '摇头丸', 'K粉', '可卡因',
            '吗啡', '鸦片', '罂粟', '贩毒', '吸毒', '制毒', '运毒',
            '麻醉剂', '精神药品',
        ],
        'advertising': [
            '代开发票', '办证', '刻章', '贷款', '信用卡套现', '提现',
            '代刷', '刷单', '刷钻', '刷信誉', '刷好评', '水军',
            '代写论文', '代考', '代做作业', '论文代写',
            '免费领取', '点击领取', '扫码领红包', '加微信',
            '加QQ', '联系我', '私聊', '详谈',
        ],
        'insult': [
            '傻逼', 'sb', 'SB', '操', '操你妈', '草泥马', '妈的',
            'tmd', 'TMD', '他妈的', '他妈', '尼玛', '卧槽',
            '狗日的', '王八蛋', '混蛋', '畜生', '畜牲', '贱人',
            '婊子', 'bitch', 'Bitch', 'BITCH', '骚货', '荡妇',
            '去死', '滚蛋', '滚粗', '滚开', '闭嘴', '屁眼',
            'cnm', 'CNM', '操你', '日你', '干你', '靠',
        ],
    }
    
    CATEGORY_FILE_MAPPING = {
        'politics': ['politics', '政治', '政治类', '政治敏感'],
        'pornography': ['pornography', '色情', '色情类', '色情低俗'],
        'violence': ['violence', '暴力', '暴力类', '暴力恐怖'],
        'gambling': ['gambling', '赌博', '赌博类', '赌博诈骗'],
        'drugs': ['drugs', '毒品', '毒品类', '毒品相关'],
        'advertising': ['advertising', '广告', '广告类', '广告营销'],
        'insult': ['insult', '侮辱', '侮辱类', '侮辱谩骂', '脏话'],
    }
    
    LEVEL_MAPPING = {
        'politics': 'critical',
        'pornography': 'high',
        'violence': 'critical',
        'gambling': 'high',
        'drugs': 'critical',
        'advertising': 'medium',
        'insult': 'medium',
    }
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--source',
            type=str,
            default='default',
            help='词库来源: default(内置), local(本地文件), url(URL下载), dir(目录)'
        )
        parser.add_argument(
            '--path',
            type=str,
            help='本地词库文件或目录路径'
        )
        parser.add_argument(
            '--url',
            type=str,
            help='词库文件 URL'
        )
        parser.add_argument(
            '--category',
            type=str,
            help='指定分类代码导入'
        )
        parser.add_argument(
            '--level',
            type=str,
            default='medium',
            help='默认风险等级: low, medium, high, critical'
        )
        parser.add_argument(
            '--clear',
            action='store_true',
            help='导入前清空现有词库'
        )
        parser.add_argument(
            '--timeout',
            type=int,
            default=30,
            help='URL 下载超时时间(秒)'
        )
    
    def handle(self, *args, **options):
        source = options['source']
        path = options.get('path')
        url = options.get('url')
        category_filter = options.get('category')
        level = options.get('level', 'medium')
        clear = options.get('clear', False)
        timeout = options.get('timeout', 30)
        
        self.stdout.write(self.style.WARNING('开始导入敏感词库...'))
        self.stdout.write(f'来源: {source}')
        
        if clear:
            self.stdout.write(self.style.WARNING('清空现有词库...'))
            SensitiveWord.objects.all().delete()
            SensitiveWordCategory.objects.all().delete()
        
        self._create_categories()
        
        total_created = 0
        total_skipped = 0
        
        if source == 'default':
            total_created, total_skipped = self._import_default_words(category_filter, level)
        elif source == 'local' and path:
            total_created, total_skipped = self._import_from_file(path, category_filter, level)
        elif source == 'url' and url:
            total_created, total_skipped = self._import_from_url(url, category_filter, level, timeout)
        elif source == 'dir' and path:
            total_created, total_skipped = self._import_from_directory(path, level)
        else:
            self.stdout.write(self.style.ERROR(f'无效的参数组合: source={source}, path={path}, url={url}'))
            self._print_help()
            return
        
        self._print_stats()
        
        self.stdout.write(self.style.SUCCESS(f'\n敏感词库导入完成! 导入 {total_created} 个，跳过 {total_skipped} 个'))
    
    def _create_categories(self):
        """创建默认分类"""
        categories_data = [
            ('politics', '政治敏感', 'politics', 100),
            ('pornography', '色情低俗', 'pornography', 90),
            ('violence', '暴力恐怖', 'violence', 85),
            ('gambling', '赌博诈骗', 'gambling', 80),
            ('drugs', '毒品相关', 'drugs', 75),
            ('advertising', '广告营销', 'advertising', 50),
            ('insult', '侮辱谩骂', 'insult', 60),
            ('privacy', '隐私信息', 'privacy', 70),
            ('other', '其他类型', 'other', 10),
        ]
        
        created_count = 0
        for code, name, cat_type, priority in categories_data:
            _, created = SensitiveWordCategory.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'type': cat_type,
                    'priority': priority,
                    'is_active': True
                }
            )
            if created:
                created_count += 1
        
        if created_count > 0:
            self.stdout.write(f'创建了 {created_count} 个新分类')
    
    def _import_default_words(self, category_filter, level):
        """导入内置默认词库"""
        total_created = 0
        total_skipped = 0
        
        for category_code, words in self.DEFAULT_WORDS.items():
            if category_filter and category_code != category_filter:
                continue
            
            try:
                category = SensitiveWordCategory.objects.get(code=category_code)
            except SensitiveWordCategory.DoesNotExist:
                self.stdout.write(self.style.WARNING(f'分类 {category_code} 不存在，跳过'))
                continue
            
            word_level = self.LEVEL_MAPPING.get(category_code, level)
            created, skipped = self._import_words(words, category, word_level, source='内置词库')
            total_created += created
            total_skipped += skipped
            
            self.stdout.write(f'  {category.name}: 导入 {created} 个，跳过 {skipped} 个')
        
        return total_created, total_skipped
    
    def _import_from_file(self, path, category_filter, level, source_name=None):
        """从本地文件导入"""
        if not os.path.exists(path):
            self.stdout.write(self.style.ERROR(f'文件不存在: {path}'))
            return 0, 0
        
        try:
            category = None
            if category_filter:
                try:
                    category = SensitiveWordCategory.objects.get(code=category_filter)
                except SensitiveWordCategory.DoesNotExist:
                    self.stdout.write(self.style.WARNING(f'分类 {category_filter} 不存在，使用默认分类'))
            
            if category is None:
                category = self._detect_category_from_filename(path)
            
            words = self._read_words_from_file(path)
            if not words:
                self.stdout.write(self.style.WARNING(f'文件 {path} 中没有有效的词汇'))
                return 0, 0
            
            word_level = self.LEVEL_MAPPING.get(category.code if category else None, level)
            source = source_name or f'文件: {os.path.basename(path)}'
            created, skipped = self._import_words(words, category, word_level, source=source)
            self.stdout.write(f'  {os.path.basename(path)}: 导入 {created} 个，跳过 {skipped} 个')
            
            return created, skipped
            
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'读取文件失败: {str(e)}'))
            return 0, 0
    
    def _import_from_url(self, url, category_filter, level, timeout=30):
        """从 URL 下载并导入"""
        self.stdout.write(f'正在从 URL 下载: {url}')
        
        try:
            response = requests.get(url, timeout=timeout)
            response.raise_for_status()
            
            content = response.text
            words = []
            for line in content.split('\n'):
                word = line.strip()
                if word and not word.startswith('#'):
                    words.append(word)
            
            if not words:
                self.stdout.write(self.style.WARNING('下载的内容中没有有效的词汇'))
                return 0, 0
            
            category = None
            if category_filter:
                try:
                    category = SensitiveWordCategory.objects.get(code=category_filter)
                except SensitiveWordCategory.DoesNotExist:
                    pass
            
            if category is None:
                category = self._detect_category_from_url(url)
            
            word_level = self.LEVEL_MAPPING.get(category.code if category else None, level)
            source = f'URL: {url}'
            created, skipped = self._import_words(words, category, word_level, source=source)
            self.stdout.write(f'  从 URL 导入: 导入 {created} 个，跳过 {skipped} 个')
            
            return created, skipped
            
        except requests.exceptions.Timeout:
            self.stdout.write(self.style.ERROR(f'下载超时 ({timeout}秒)'))
            return 0, 0
        except requests.exceptions.RequestException as e:
            self.stdout.write(self.style.ERROR(f'下载失败: {str(e)}'))
            return 0, 0
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'处理失败: {str(e)}'))
            return 0, 0
    
    def _import_from_directory(self, dir_path, level):
        """从目录导入所有词库文件"""
        if not os.path.exists(dir_path):
            self.stdout.write(self.style.ERROR(f'目录不存在: {dir_path}'))
            return 0, 0
        
        if not os.path.isdir(dir_path):
            self.stdout.write(self.style.ERROR(f'路径不是目录: {dir_path}'))
            return 0, 0
        
        total_created = 0
        total_skipped = 0
        file_count = 0
        
        for filename in os.listdir(dir_path):
            if filename.startswith('.') or filename == 'README.md':
                continue
            
            filepath = os.path.join(dir_path, filename)
            if not os.path.isfile(filepath):
                continue
            
            if not filename.endswith('.txt'):
                continue
            
            file_count += 1
            created, skipped = self._import_from_file(filepath, None, level)
            total_created += created
            total_skipped += skipped
        
        self.stdout.write(f'\n共处理 {file_count} 个文件')
        return total_created, total_skipped
    
    def _read_words_from_file(self, path):
        """从文件读取词汇列表"""
        words = []
        encodings = ['utf-8', 'gbk', 'gb2312', 'utf-16']
        
        for encoding in encodings:
            try:
                with open(path, 'r', encoding=encoding) as f:
                    for line in f:
                        word = line.strip()
                        if word and not word.startswith('#'):
                            words.append(word)
                break
            except UnicodeDecodeError:
                continue
            except Exception as e:
                self.stdout.write(self.style.WARNING(f'读取文件时出错: {str(e)}'))
                break
        
        return words
    
    def _detect_category_from_filename(self, path):
        """根据文件名检测分类"""
        filename = os.path.basename(path).lower()
        filename_without_ext = os.path.splitext(filename)[0]
        
        for category_code, keywords in self.CATEGORY_FILE_MAPPING.items():
            for keyword in keywords:
                if keyword.lower() in filename_without_ext:
                    try:
                        return SensitiveWordCategory.objects.get(code=category_code)
                    except SensitiveWordCategory.DoesNotExist:
                        pass
        
        return None
    
    def _detect_category_from_url(self, url):
        """根据 URL 检测分类"""
        url_lower = url.lower()
        
        for category_code, keywords in self.CATEGORY_FILE_MAPPING.items():
            for keyword in keywords:
                if keyword.lower() in url_lower:
                    try:
                        return SensitiveWordCategory.objects.get(code=category_code)
                    except SensitiveWordCategory.DoesNotExist:
                        pass
        
        return None
    
    def _import_words(self, words, category, level, source='未知来源'):
        """导入词汇列表"""
        created = 0
        skipped = 0
        
        for word in words:
            word = word.strip()
            if not word:
                continue
            
            if len(word) > 100:
                skipped += 1
                continue
            
            _, is_created = SensitiveWord.objects.get_or_create(
                word=word,
                defaults={
                    'category': category,
                    'level': level,
                    'status': 'active',
                    'action': 'replace',
                    'source': source[:200] if source else '未知来源'
                }
            )
            
            if is_created:
                created += 1
            else:
                skipped += 1
        
        return created, skipped
    
    def _print_stats(self):
        """打印统计信息"""
        total_words = SensitiveWord.objects.filter(status='active').count()
        total_categories = SensitiveWordCategory.objects.filter(is_active=True).count()
        
        self.stdout.write('\n' + '=' * 50)
        self.stdout.write('敏感词库统计:')
        self.stdout.write(f'  总词汇数: {total_words}')
        self.stdout.write(f'  分类数: {total_categories}')
        
        self.stdout.write('\n各分类词汇数:')
        categories = SensitiveWordCategory.objects.filter(is_active=True).order_by('-priority')
        for cat in categories:
            count = SensitiveWord.objects.filter(category=cat, status='active').count()
            if count > 0:
                self.stdout.write(f'  {cat.name}: {count}')
        
        self.stdout.write('=' * 50)
    
    def _print_help(self):
        """打印帮助信息"""
        self.stdout.write('\n使用方法:')
        self.stdout.write('  python manage.py import_sensitive_words                              # 使用内置词库')
        self.stdout.write('  python manage.py import_sensitive_words --source local --path FILE  # 从文件导入')
        self.stdout.write('  python manage.py import_sensitive_words --source url --url URL       # 从 URL 导入')
        self.stdout.write('  python manage.py import_sensitive_words --source dir --path DIR      # 从目录导入')
        self.stdout.write('\n可选参数:')
        self.stdout.write('  --category CODE   指定分类代码')
        self.stdout.write('  --level LEVEL     默认风险等级 (low/medium/high/critical)')
        self.stdout.write('  --clear           导入前清空现有词库')
        self.stdout.write('  --timeout SECONDS URL 下载超时时间')
