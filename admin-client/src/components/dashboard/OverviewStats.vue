<template>
  <el-row :gutter="20" class="stats-row" role="region" aria-label="统计概览">
    <el-col :xs="24" :sm="12" :lg="8">
      <el-card
        class="stat-card"
        shadow="hover"
        role="article"
        :aria-label="`总用户数: ${usersTotal}`"
      >
        <div class="stat-content">
          <div class="stat-icon user-icon" aria-hidden="true">
            <el-icon><User /></el-icon>
          </div>
          <div class="stat-info">
            <p class="stat-label">总用户数</p>
            <h3 class="stat-value">
              <el-skeleton
                v-if="loading"
                :rows="0"
                animated
                style="width: 60px; height: 28px"
              />
              <template v-else>{{ usersTotal }}</template>
            </h3>
            <p class="stat-change">
              今日新增:
              <span class="increase">+{{ usersTodayNew }}</span>
            </p>
          </div>
        </div>
      </el-card>
    </el-col>

    <el-col :xs="24" :sm="12" :lg="8">
      <el-card
        class="stat-card"
        shadow="hover"
        role="article"
        :aria-label="`总文章数: ${blogsTotal}`"
      >
        <div class="stat-content">
          <div class="stat-icon blog-icon" aria-hidden="true">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-info">
            <p class="stat-label">总文章数</p>
            <h3 class="stat-value">
              <el-skeleton
                v-if="loading"
                :rows="0"
                animated
                style="width: 60px; height: 28px"
              />
              <template v-else>{{ blogsTotal }}</template>
            </h3>
            <p class="stat-change">
              今日新增:
              <span class="increase">+{{ blogsTodayNew }}</span>
            </p>
          </div>
        </div>
      </el-card>
    </el-col>

    <el-col :xs="24" :sm="12" :lg="8">
      <el-card
        class="stat-card"
        shadow="hover"
        role="article"
        :aria-label="`总评论数: ${commentsTotal}`"
      >
        <div class="stat-content">
          <div class="stat-icon comment-icon" aria-hidden="true">
            <el-icon><ChatDotRound /></el-icon>
          </div>
          <div class="stat-info">
            <p class="stat-label">总评论数</p>
            <h3 class="stat-value">
              <el-skeleton
                v-if="loading"
                :rows="0"
                animated
                style="width: 60px; height: 28px"
              />
              <template v-else>{{ commentsTotal }}</template>
            </h3>
            <p class="stat-change">
              今日新增:
              <span class="increase">+{{ commentsTodayNew }}</span>
            </p>
          </div>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
import { computed } from "vue";
import { User, Document, ChatDotRound } from "@element-plus/icons-vue";

const props = defineProps({
  overview: {
    type: Object,
    default: () => ({}),
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["retry"]);

const usersTotal = computed(() => props.overview?.users?.total ?? 0);
const usersTodayNew = computed(() => props.overview?.users?.today_new ?? 0);
const blogsTotal = computed(() => props.overview?.blogs?.total ?? 0);
const blogsTodayNew = computed(() => props.overview?.blogs?.today_new ?? 0);
const commentsTotal = computed(() => props.overview?.comments?.total ?? 0);
const commentsTodayNew = computed(
  () => props.overview?.comments?.today_new ?? 0,
);
</script>

<style scoped>
.stats-row {
  margin-bottom: 24px;
}

.stat-card {
  margin-bottom: 20px;
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
}

.user-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.blog-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.comment-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-info {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #64748b;
  margin: 0 0 4px 0;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 4px 0;
}

.stat-change {
  font-size: 12px;
  color: #64748b;
  margin: 0;
}

.stat-change .increase {
  color: #10b981;
  font-weight: 500;
}

@media (max-width: 768px) {
  .stat-value {
    font-size: 24px;
  }
}
</style>
