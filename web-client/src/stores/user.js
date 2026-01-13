import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const profile = ref(null)
  const stats = ref({
    post_count: 0,
    follower_count: 0,
    following_count: 0,
  })

  function setProfile(data) {
    profile.value = data
  }

  function setStats(data) {
    stats.value = data
  }

  function clearProfile() {
    profile.value = null
    stats.value = {
      post_count: 0,
      follower_count: 0,
      following_count: 0,
    }
  }

  return {
    profile,
    stats,
    setProfile,
    setStats,
    clearProfile,
  }
})
