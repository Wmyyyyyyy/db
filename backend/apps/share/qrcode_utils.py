"""二维码生成工具"""
import qrcode
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont
import os
from django.conf import settings


def generate_qrcode(url, logo_path=None, size=300):
    """
    生成二维码
    
    Args:
        url: 要编码的URL
        logo_path: Logo图片路径（可选）
        size: 二维码大小（像素）
    
    Returns:
        BytesIO对象，包含二维码图片数据
    """
    # 创建二维码对象
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # 高容错率
        box_size=10,
        border=2,
    )
    
    # 添加数据
    qr.add_data(url)
    qr.make(fit=True)
    
    # 生成图片
    img = qr.make_image(fill_color="black", back_color="white")
    img = img.convert('RGB')
    
    # 调整大小
    img = img.resize((size, size), Image.LANCZOS)
    
    # 如果有Logo，添加到中心
    if logo_path and os.path.exists(logo_path):
        try:
            logo = Image.open(logo_path)
            # Logo大小为二维码的1/5
            logo_size = size // 5
            logo = logo.resize((logo_size, logo_size), Image.LANCZOS)
            
            # 计算Logo位置（居中）
            logo_pos = ((size - logo_size) // 2, (size - logo_size) // 2)
            
            # 粘贴Logo
            img.paste(logo, logo_pos)
        except Exception as e:
            print(f'添加Logo失败: {e}')
    
    # 保存到BytesIO
    buffer = BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    return buffer


def generate_share_qrcode(url, title, description='', logo_path=None):
    """
    生成带标题和描述的分享二维码
    
    Args:
        url: 要编码的URL
        title: 标题
        description: 描述（可选）
        logo_path: Logo图片路径（可选）
    
    Returns:
        BytesIO对象，包含二维码图片数据
    """
    # 生成基础二维码
    qr_size = 300
    qr_buffer = generate_qrcode(url, logo_path, qr_size)
    qr_img = Image.open(qr_buffer)
    
    # 创建画布（二维码 + 文字区域）
    text_height = 100
    canvas_width = qr_size + 40  # 左右各留20px边距
    canvas_height = qr_size + text_height + 60  # 上下各留20px边距，文字区域100px
    
    canvas = Image.new('RGB', (canvas_width, canvas_height), 'white')
    
    # 粘贴二维码
    canvas.paste(qr_img, (20, 20))
    
    # 添加文字
    draw = ImageDraw.Draw(canvas)
    
    try:
        # 尝试使用系统字体
        title_font = ImageFont.truetype("arial.ttf", 18)
        desc_font = ImageFont.truetype("arial.ttf", 14)
    except:
        # 如果没有找到字体，使用默认字体
        title_font = ImageFont.load_default()
        desc_font = ImageFont.load_default()
    
    # 绘制标题
    title_y = qr_size + 30
    if len(title) > 20:
        title = title[:20] + '...'
    
    # 计算文字位置（居中）
    title_bbox = draw.textbbox((0, 0), title, font=title_font)
    title_width = title_bbox[2] - title_bbox[0]
    title_x = (canvas_width - title_width) // 2
    
    draw.text((title_x, title_y), title, fill='black', font=title_font)
    
    # 绘制描述
    if description:
        desc_y = title_y + 30
        if len(description) > 30:
            description = description[:30] + '...'
        
        desc_bbox = draw.textbbox((0, 0), description, font=desc_font)
        desc_width = desc_bbox[2] - desc_bbox[0]
        desc_x = (canvas_width - desc_width) // 2
        
        draw.text((desc_x, desc_y), description, fill='gray', font=desc_font)
    
    # 添加提示文字
    tip_text = "扫码查看详情"
    tip_y = canvas_height - 25
    tip_bbox = draw.textbbox((0, 0), tip_text, font=desc_font)
    tip_width = tip_bbox[2] - tip_bbox[0]
    tip_x = (canvas_width - tip_width) // 2
    draw.text((tip_x, tip_y), tip_text, fill='gray', font=desc_font)
    
    # 保存到BytesIO
    buffer = BytesIO()
    canvas.save(buffer, format='PNG')
    buffer.seek(0)
    
    return buffer


def generate_mini_program_qrcode(page_path, scene='', width=280):
    """
    生成微信小程序码（需要调用微信API）
    
    Args:
        page_path: 小程序页面路径
        scene: 场景值
        width: 二维码宽度
    
    Returns:
        BytesIO对象或None
    """
    # 这里需要调用微信小程序API
    # 由于需要access_token，这里只提供接口框架
    # 实际使用时需要配置微信小程序的AppID和AppSecret
    
    try:
        import requests
        
        # 获取access_token（需要缓存）
        # access_token = get_wechat_access_token()
        
        # 调用微信API生成小程序码
        # url = f'https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token={access_token}'
        # data = {
        #     'scene': scene,
        #     'page': page_path,
        #     'width': width,
        #     'auto_color': False,
        #     'line_color': {'r': 0, 'g': 0, 'b': 0}
        # }
        # response = requests.post(url, json=data)
        # 
        # if response.status_code == 200:
        #     buffer = BytesIO(response.content)
        #     return buffer
        
        return None
    except Exception as e:
        print(f'生成小程序码失败: {e}')
        return None
