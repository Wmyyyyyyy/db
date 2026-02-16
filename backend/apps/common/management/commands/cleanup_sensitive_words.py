"""
清理无效敏感词

删除过短或明显无效的敏感词

使用方法：
    python manage.py cleanup_sensitive_words --min-length=2
    python manage.py cleanup_sensitive_words --min-length=2 --dry-run
    python manage.py cleanup_sensitive_words --remove-common-words
"""

from django.core.management.base import BaseCommand
from apps.admin_panel.models import SensitiveWord


class Command(BaseCommand):
    help = '清理无效敏感词'

    def add_arguments(self, parser):
        parser.add_argument(
            '--min-length',
            type=int,
            default=2,
            help='最小敏感词长度，小于此长度的将被删除'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='仅显示将被删除的词汇，不实际删除'
        )
        parser.add_argument(
            '--remove-common-words',
            action='store_true',
            help='删除常见普通词汇'
        )

    def handle(self, *args, **options):
        min_length = options['min_length']
        dry_run = options['dry_run']
        remove_common = options['remove_common_words']

        self.stdout.write(self.style.SUCCESS('=' * 60))
        self.stdout.write(self.style.SUCCESS('清理无效敏感词'))
        self.stdout.write(self.style.SUCCESS('=' * 60))

        common_words = [
            '出', '福', '温', '制作', '管理', '没有', '文化', '国家', '独', '把',
            '法', '自', '一个', '的', '是', '在', '了', '和', '有', '我',
            '他', '这', '为', '之', '以', '及', '其', '与', '也', '而',
            '或', '但', '如', '若', '则', '都', '又', '很', '更', '最',
            '已', '将', '可', '能', '要', '会', '说', '对', '就', '到',
            '从', '被', '让', '把', '给', '向', '于', '等', '还', '着',
            '过', '时', '地', '上', '下', '中', '里', '外', '前', '后',
            '大', '小', '多', '少', '高', '低', '长', '短', '好', '坏',
            '新', '旧', '老', '少', '男', '女', '人', '事', '物', '情',
            '日', '月', '年', '天', '时', '分', '秒', '号', '第', '各',
        ]

        if remove_common:
            self.stdout.write(f'\n检查常见普通词汇...')
            found_common = SensitiveWord.objects.filter(word__in=common_words)
            self.stdout.write(f'  找到 {found_common.count()} 个常见普通词汇')
            
            if dry_run:
                for w in found_common[:20]:
                    self.stdout.write(f"    将删除: '{w.word}'")
            else:
                deleted = found_common.delete()
                self.stdout.write(self.style.WARNING(f'  已删除 {deleted[0]} 个常见普通词汇'))

        self.stdout.write(f'\n检查过短敏感词 (长度 < {min_length})...')
        
        all_words = SensitiveWord.objects.all()
        short_words = [w for w in all_words if len(w.word) < min_length]
        
        self.stdout.write(f'  找到 {len(short_words)} 个过短敏感词')
        
        if short_words:
            if dry_run:
                for w in short_words[:30]:
                    self.stdout.write(f"    将删除: '{w.word}'")
                if len(short_words) > 30:
                    self.stdout.write(f"    ... 还有 {len(short_words) - 30} 个")
            else:
                for w in short_words:
                    w.delete()
                self.stdout.write(self.style.WARNING(f'  已删除 {len(short_words)} 个过短敏感词'))

        remaining = SensitiveWord.objects.count()
        self.stdout.write(f'\n清理后剩余敏感词数: {remaining}')

        if dry_run:
            self.stdout.write(self.style.WARNING('\n[DRY RUN] 以上为预览，未实际删除'))
        else:
            self.stdout.write(self.style.SUCCESS('\n清理完成！'))
            self.stdout.write('建议运行: python manage.py reload_sensitive_words')
