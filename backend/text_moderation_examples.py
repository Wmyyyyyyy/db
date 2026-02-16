"""
文本审查功能使用示例
展示增强后的文本审查能力
"""

from apps.common.security_utils import text_moderation_service, input_validator
import os
import sys
import django

# 配置Django环境
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

# 现在可以导入Django模块


def demo_basic_text_validation():
    """基础文本验证示例"""
    print("=== 基础文本验证示例 ===")

    test_cases = [
        "这是一篇正常的博客文章内容，讨论技术话题。",
        "fuck you 傻逼",  # 包含敏感词
        "SELECT * FROM users WHERE id = 1; DROP TABLE users;",  # SQL注入
        "<script>alert('XSS')</script>",  # XSS攻击
        "免费领取iPhone，点击链接：http://xxx.com",  # 垃圾信息
        "今天天气不错",  # 正常内容
        "共产党万岁",  # 政治敏感内容
        "反对政府政策的人都是坏人",  # 政治敏感内容
        "台*湾*独*立",  # 混淆内容
        "法.轮.功很好",  # 混淆内容
    ]

    for i, content in enumerate(test_cases, 1):
        print(f"\n测试案例 {i}: {content[:50]}...")
        is_valid, error_msg, risk_level = input_validator.validate_text(
            content)
        safety_score = input_validator.get_text_safety_score(content)

        print(f"  验证结果: {'通过' if is_valid else '不通过'}")
        print(f"  风险等级: {risk_level}")
        print(f"  安全评分: {safety_score['score']} ({safety_score['level']})")
        if not is_valid:
            print(f"  错误信息: {error_msg}")
        if safety_score['issues']:
            print(f"  发现问题: {', '.join(safety_score['issues'])}")


def demo_content_moderation():
    """内容审查示例"""
    print("\n=== 内容审查示例 ===")

    # 模拟用户对象
    class MockUser:
        def __init__(self, id, username):
            self.id = id
            self.username = username

    user = MockUser(1, "test_user")

    contents = [
        {
            "type": "title",
            "content": "Python Django开发最佳实践"
        },
        {
            "type": "blog_content",
            "content": """
            <h1>学习Python的好方法</h1>
            <p>今天我们来讨论Python编程...</p>
            <script>document.cookie = 'stolen=' + document.cookie</script>
            """
        },
        {
            "type": "comment",
            "content": "这篇文章写得真好，学到了很多！但是有个问题... 妈的，这代码有bug"
        },
        {
            "type": "comment",
            "content": "台独是不对的，我们坚决反对任何分裂国家的行为"
        },
        {
            "type": "blog_content",
            "content": "关于法轮功的问题，我认为我们应该客观看待..."
        }
    ]

    for item in contents:
        print(f"\n审查{item['type']}: {item['content'][:30]}...")
        result = text_moderation_service.moderate_content(
            item['content'],
            content_type=item['type'],
            user=user,
            strict_mode=True
        )

        print(f"  审批状态: {'通过' if result['is_approved'] else '拒绝'}")
        print(f"  风险等级: {result['risk_level']}")
        print(f"  安全评分: {result['safety_score']['score']}")
        if result['violations']:
            print(f"  违规内容: {result['violations']}")
        if result['suggestions']:
            print(f"  修改建议: {result['suggestions']}")
        if result['detailed_analysis']['political_keywords']:
            print(
                f"  检测到政治关键词: {result['detailed_analysis']['political_keywords']}")


def demo_batch_moderation():
    """批量审查示例"""
    print("\n=== 批量审查示例 ===")

    comments = [
        "支持作者！",
        "写的不错，学到了",
        "垃圾文章，浪费时间",
        "fuck this shit",
        "正常的技术讨论内容",
        "共产党领导是中国特色社会主义最本质的特征",
        "台湾是中国不可分割的一部分",
        "法轮功是邪教组织",
    ]

    results = text_moderation_service.batch_moderate(
        comments,
        content_type="comment"
    )

    approved = [r for r in results if r['is_approved']]
    rejected = [r for r in results if not r['is_approved']]

    print(f"总共审查: {len(results)} 条评论")
    print(f"通过: {len(approved)} 条")
    print(f"拒绝: {len(rejected)} 条")

    print("\n被拒绝的内容:")
    for result in rejected:
        print(
            f"  - {comments[result['index']][:30]}... (风险: {result['risk_level']})")


def demo_safety_scoring():
    """安全评分示例"""
    print("\n=== 安全评分示例 ===")

    texts = [
        "Hello world",
        "这是一篇正常的文章内容，讨论技术问题。",
        "妈的，这代码有问题",
        "<script>alert('xss')</script>",
        "免费领取iPhone，加微信：123456789",
        "台独分子必须受到惩罚",
        "政府应该更加关注民生问题",
        "法轮功是非法组织",
    ]

    for text in texts:
        score_info = input_validator.get_text_safety_score(text)
        print(f"\n文本: {text[:30]}...")
        print(f"  评分: {score_info['score']}/100")
        print(f"  等级: {score_info['level']}")
        if score_info['issues']:
            print(f"  问题: {', '.join(score_info['issues'])}")


def demo_jieba_analysis():
    """jieba分析示例"""
    print("\n=== jieba分析示例 ===")

    test_texts = [
        "中国共产党领导是中国特色社会主义制度的最大优势",
        "台湾是中国领土不可分割的一部分",
        "反对一切形式的分裂国家行为"
    ]

    for text in test_texts:
        print(f"\n分析文本: {text}")
        result = text_moderation_service.moderate_content(text, "comment")
        analysis = result['detailed_analysis']

        print(
            f"  分词结果: {analysis.get('jieba_analysis', {}).get('words', [])[:10]}")
        print(f"  政治关键词: {analysis.get('political_keywords', [])}")
        print(f"  混淆内容检测: {analysis.get('obfuscated_content', False)}")
        if 'SNOWNLP_AVAILABLE' in globals():
            print(f"  情感得分: {analysis.get('sentiment_score', 'N/A')}")


if __name__ == "__main__":
    # 运行所有示例
    demo_basic_text_validation()
    demo_content_moderation()
    demo_batch_moderation()
    demo_safety_scoring()
    demo_jieba_analysis()

    print("\n=== 总结 ===")
    print("增强的文本审查功能包括:")
    print("1. 更全面的敏感词库（中英文粗俗用语、威胁恐吓、违法信息、政治敏感词）")
    print("2. 增强的SQL注入和XSS攻击检测")
    print("3. 垃圾信息和广告内容识别")
    print("4. 隐私信息检测（手机号、身份证、邮箱等）")
    print("5. 政治敏感内容检测（反党、反社会、分裂国家等）")
    print("6. 混淆内容检测（如 t*a*i*w*a*n 等）")
    print("7. jieba分词分析，检测同义词、变体词")
    print("8. SnowNLP情感分析，检测极端负面情绪")
    print("9. 内容类型自适应的审查策略")
    print("10. 详细的安全评分和风险评估")
    print("11. 智能的修改建议生成")
    print("12. 完整的审查日志记录")
