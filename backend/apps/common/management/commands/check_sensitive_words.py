"""
检查敏感词库中的问题词汇
"""

from django.core.management.base import BaseCommand
from apps.admin_panel.models import SensitiveWord


class Command(BaseCommand):
    help = '检查敏感词库中的问题词汇'

    def handle(self, *args, **options):
        check_words = ['出', '福', '温', '制作', '管理', '没有', '文化', '国家', '独', '把', '法', '自', '一个']
        
        self.stdout.write('检查问题词汇:')
        for word in check_words:
            found = SensitiveWord.objects.filter(word=word).first()
            if found:
                self.stdout.write(f"  '{word}' - 存在, 风险等级: {found.level}, 分类: {found.category}")
            else:
                self.stdout.write(f"  '{word}' - 不存在")
        
        total = SensitiveWord.objects.count()
        single = SensitiveWord.objects.filter(word__length=1).count()
        double = SensitiveWord.objects.filter(word__length=2).count()
        
        self.stdout.write(f"\n统计:")
        self.stdout.write(f"  总敏感词数: {total}")
        self.stdout.write(f"  单字敏感词数: {single}")
        self.stdout.write(f"  双字敏感词数: {double}")
        
        self.stdout.write(f"\n单字敏感词列表:")
        single_words = SensitiveWord.objects.filter(word__length=1)[:20]
        for w in single_words:
            self.stdout.write(f"  '{w.word}' - {w.level}")
        
        self.stdout.write(f"\n双字敏感词列表 (前20个):")
        double_words = SensitiveWord.objects.filter(word__length=2)[:20]
        for w in double_words:
            self.stdout.write(f"  '{w.word}' - {w.level}")
