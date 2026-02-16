# 敏感词库数据目录
# Sensitive Words Data Directory

此目录用于存放敏感词库文件，支持项目上线后的词库管理。

## 目录结构

```
sensitive_words/
├── README.md           # 本说明文件
├── politics.txt        # 政治敏感词
├── pornography.txt     # 色情低俗词
├── violence.txt        # 暴力恐怖词
├── gambling.txt        # 赌博诈骗词
├── drugs.txt           # 毒品相关词
├── advertising.txt     # 广告营销词
├── insult.txt          # 侮辱谩骂词
└── custom.txt          # 自定义词库
```

## 词库文件格式

每行一个词汇，支持 `#` 开头的注释行：

```
# 这是注释
敏感词1
敏感词2
敏感词3
```

## 导入方式

### 1. 使用内置词库（默认）

```bash
python manage.py import_sensitive_words
```

### 2. 从本地文件导入

```bash
# 导入单个文件
python manage.py import_sensitive_words --source local --path ./data/sensitive_words/politics.txt

# 指定分类导入
python manage.py import_sensitive_words --source local --path ./words.txt --category politics

# 批量导入./data/sensitive_words 目录下所有文件
python manage.py import_sensitive_words --source dir --path ./data/sensitive_words
```

文本审核、通知、公告、更新系统版本的机制、

### 3. 从 URL 下载并导入

```bash
# 从 GitHub 下载词库
python manage.py import_sensitive_words --source url --url https://raw.githubusercontent.com/konsheng/Sensitive-lexicon/main/政治类.txt

# 指定分类和超时时间
python manage.py import_sensitive_words --source url --url https://example.com/words.txt --category insult --timeout 60
```

### 4. 从目录批量导入

```bash
# 导入目录下所有 .txt 文件（自动识别分类）
python manage.py import_sensitive_words --source dir --path ./data/sensitive_words

# 清空并重新导入
python manage.py import_sensitive_words --source dir --path ./data/sensitive_words --clear
```

### 5. 管理后台导入

登录管理后台，在「敏感词管理」页面使用批量导入功能。

## 文件命名规则

导入时会根据文件名自动识别分类：

| 文件名关键词 | 自动分类 |
|-------------|---------|
| politics, 政治, 政治类 | 政治敏感 |
| pornography, 色情, 色情类 | 色情低俗 |
| violence, 暴力, 暴力类 | 暴力恐怖 |
| gambling, 赌博, 赌博类 | 赌博诈骗 |
| drugs, 毒品, 毒品类 | 毒品相关 |
| advertising, 广告, 广告类 | 广告营销 |
| insult, 侮辱, 侮辱类, 脏话 | 侮辱谩骂 |

## 词库来源

推荐使用以下开源词库：

1. **Sensitive-lexicon**: https://github.com/konsheng/Sensitive-lexicon
2. **sensitive-word**: https://github.com/houbb/sensitive-word

下载后放入对应分类文件即可。

## 更新词库

1. 更新词库文件
2. 重新运行导入命令（使用 `--clear` 参数清空旧数据）
3. 或在管理后台手动添加/删除词汇

```bash
# 清空并重新导入
python manage.py import_sensitive_words --source dir --path ./data/sensitive_words --clear
```

## 项目上线部署

在部署脚本中添加：

```bash
# 方式1: 使用内置词库
python manage.py import_sensitive_words

# 方式2: 从项目目录导入
python manage.py import_sensitive_words --source dir --path ./data/sensitive_words

# 方式3: 从远程 URL 导入
python manage.py import_sensitive_words --source url --url https://your-cdn.com/sensitive_words.txt
```
