"""
生成默认图片命令
"""
from django.core.management.base import BaseCommand
from django.conf import settings
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import random


class Command(BaseCommand):
    help = '生成默认头像和专栏封面图'

    def handle(self, *args, **options):
        # 创建目录
        avatars_dir = Path(settings.MEDIA_ROOT) / 'defaults' / 'avatars'
        columns_dir = Path(settings.MEDIA_ROOT) / 'defaults' / 'columns'
        
        avatars_dir.mkdir(parents=True, exist_ok=True)
        columns_dir.mkdir(parents=True, exist_ok=True)
        
        self.stdout.write('开始生成默认图片...')
        
        # 生成10个默认头像
        self.generate_avatars(avatars_dir, 10)
        
        # 生成8个默认专栏封面
        self.generate_column_covers(columns_dir, 8)
        
        self.stdout.write(self.style.SUCCESS('默认图片生成完成！'))

    def generate_avatars(self, output_dir, count):
        """生成默认头像"""
        colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
            '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52B788'
        ]
        
        for i in range(1, count + 1):
            # 创建200x200的图片
            img = Image.new('RGB', (200, 200), colors[i-1])
            draw = ImageDraw.Draw(img)
            
            # 绘制圆形背景
            draw.ellipse([10, 10, 190, 190], fill=colors[i-1])
            
            # 绘制文字（用户编号）
            try:
                # 尝试使用系统字体
                font = ImageFont.truetype("arial.ttf", 80)
            except:
                # 如果没有字体，使用默认字体
                font = ImageFont.load_default()
            
            text = str(i)
            # 计算文字位置（居中）
            bbox = draw.textbbox((0, 0), text, font=font)
            text_width = bbox[2] - bbox[0]
            text_height = bbox[3] - bbox[1]
            position = ((200 - text_width) // 2, (200 - text_height) // 2 - 10)
            
            # 绘制白色文字
            draw.text(position, text, fill='white', font=font)
            
            # 保存图片
            output_path = output_dir / f'avatar_default_{i}.png'
            img.save(output_path, 'PNG')
            self.stdout.write(f'  生成头像: {output_path.name}')

    def generate_column_covers(self, output_dir, count):
        """生成默认专栏封面"""
        # 渐变色方案
        gradients = [
            ('#667eea', '#764ba2'),  # 紫色渐变
            ('#f093fb', '#f5576c'),  # 粉红渐变
            ('#4facfe', '#00f2fe'),  # 蓝色渐变
            ('#43e97b', '#38f9d7'),  # 绿色渐变
            ('#fa709a', '#fee140'),  # 橙粉渐变
            ('#30cfd0', '#330867'),  # 青紫渐变
            ('#a8edea', '#fed6e3'),  # 浅色渐变
            ('#ff9a9e', '#fecfef'),  # 粉色渐变
        ]
        
        for i in range(1, count + 1):
            # 创建1200x400的图片
            img = Image.new('RGB', (1200, 400), gradients[i-1][0])
            draw = ImageDraw.Draw(img)
            
            # 绘制简单的渐变效果（从左到右）
            start_color = self.hex_to_rgb(gradients[i-1][0])
            end_color = self.hex_to_rgb(gradients[i-1][1])
            
            for x in range(1200):
                # 计算当前位置的颜色
                ratio = x / 1200
                r = int(start_color[0] + (end_color[0] - start_color[0]) * ratio)
                g = int(start_color[1] + (end_color[1] - start_color[1]) * ratio)
                b = int(start_color[2] + (end_color[2] - start_color[2]) * ratio)
                
                draw.line([(x, 0), (x, 400)], fill=(r, g, b))
            
            # 添加装饰性圆圈
            for _ in range(5):
                x = random.randint(0, 1200)
                y = random.randint(0, 400)
                radius = random.randint(30, 100)
                draw.ellipse(
                    [x-radius, y-radius, x+radius, y+radius],
                    fill=None,
                    outline='white',
                    width=3
                )
            
            # 保存图片
            output_path = output_dir / f'column_default_{i}.jpg'
            img.save(output_path, 'JPEG', quality=90)
            self.stdout.write(f'  生成专栏封面: {output_path.name}')

    def hex_to_rgb(self, hex_color):
        """将十六进制颜色转换为RGB"""
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))
