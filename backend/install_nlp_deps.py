"""
安装文本审查所需的NLP依赖库
"""

import subprocess
import sys


def install_packages():
    """安装jieba和snownlp库"""
    packages = [
        "jieba",
        "snownlp"
    ]

    for package in packages:
        try:
            print(f"正在安装 {package}...")
            subprocess.check_call(
                [sys.executable, "-m", "pip", "install", package])
            print(f"{package} 安装成功!")
        except subprocess.CalledProcessError as e:
            print(f"安装 {package} 失败: {e}")
        except Exception as e:
            print(f"安装 {package} 时发生未知错误: {e}")


if __name__ == "__main__":
    print("开始安装文本审查所需的NLP依赖库...")
    install_packages()
    print("安装完成!")
