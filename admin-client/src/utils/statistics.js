/**
 * 统计信息工具函数
 */

/**
 * 格式化用户统计信息
 * 将后端返回的扁平统计字段转换为嵌套的 stats 对象
 *
 * @param {Object} user - 用户对象
 * @returns {Object} 包含 stats 对象的用户数据
 */
export function formatUserStats(user) {
  if (!user) return null;

  // 如果已经有 stats 对象，直接返回
  if (user.stats) {
    return user;
  }

  // 将扁平的统计字段转换为 stats 对象
  return {
    ...user,
    stats: {
      post_count: user.post_count || 0,
      question_count: user.question_count || 0,
      answer_count: user.answer_count || 0,
      comment_count: user.comment_count || 0,
      follower_count: user.follower_count || 0,
      following_count: user.following_count || 0,
    },
  };
}

/**
 * 批量格式化用户统计信息
 *
 * @param {Array} users - 用户数组
 * @returns {Array} 格式化后的用户数组
 */
export function formatUsersStats(users) {
  if (!Array.isArray(users)) return [];
  return users.map(formatUserStats);
}

/**
 * 获取统计信息摘要
 *
 * @param {Object} stats - 统计对象
 * @returns {Object} 统计摘要
 */
export function getStatsSummary(stats) {
  if (!stats) {
    return {
      total: 0,
      posts: 0,
      questions: 0,
      answers: 0,
      comments: 0,
      followers: 0,
      following: 0,
    };
  }

  const posts = stats.post_count || 0;
  const questions = stats.question_count || 0;
  const answers = stats.answer_count || 0;
  const comments = stats.comment_count || 0;
  const followers = stats.follower_count || 0;
  const following = stats.following_count || 0;

  return {
    total: posts + questions + answers + comments,
    posts,
    questions,
    answers,
    comments,
    followers,
    following,
  };
}

/**
 * 格式化数字显示
 * 将大数字转换为 K、M 等单位
 *
 * @param {number} num - 数字
 * @returns {string} 格式化后的字符串
 */
export function formatNumber(num) {
  if (num === null || num === undefined) return "0";

  const n = Number(num);

  if (isNaN(n)) return "0";

  if (n >= 1000000) {
    return (n / 1000000).toFixed(1) + "M";
  }

  if (n >= 1000) {
    return (n / 1000).toFixed(1) + "K";
  }

  return n.toString();
}

/**
 * 计算活跃度分数
 * 根据用户的各项统计数据计算活跃度
 *
 * @param {Object} stats - 统计对象
 * @returns {number} 活跃度分数 (0-100)
 */
export function calculateActivityScore(stats) {
  if (!stats) return 0;

  const weights = {
    post_count: 5,
    question_count: 3,
    answer_count: 2,
    comment_count: 1,
    follower_count: 2,
    following_count: 1,
  };

  let score = 0;

  score += (stats.post_count || 0) * weights.post_count;
  score += (stats.question_count || 0) * weights.question_count;
  score += (stats.answer_count || 0) * weights.answer_count;
  score += (stats.comment_count || 0) * weights.comment_count;
  score += (stats.follower_count || 0) * weights.follower_count;
  score += (stats.following_count || 0) * weights.following_count;

  // 归一化到 0-100
  return Math.min(100, Math.round(score / 10));
}

/**
 * 获取活跃度等级
 *
 * @param {number} score - 活跃度分数
 * @returns {Object} 等级信息
 */
export function getActivityLevel(score) {
  if (score >= 80) {
    return { level: "非常活跃", color: "#10b981", icon: "🔥" };
  }
  if (score >= 60) {
    return { level: "活跃", color: "#3b82f6", icon: "⭐" };
  }
  if (score >= 40) {
    return { level: "一般", color: "#f59e0b", icon: "👍" };
  }
  if (score >= 20) {
    return { level: "较少", color: "#94a3b8", icon: "💤" };
  }
  return { level: "新用户", color: "#cbd5e1", icon: "🌱" };
}
