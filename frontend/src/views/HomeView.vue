<template>
  <div class="home">
    <div class="header">
      <h1>Blog Platform</h1>
      <div class="user-info" v-if="authStore.isAuthenticated">
        <span>Welcome, {{ authStore.user?.username }}!</span>
        <button @click="logout" class="logout-btn">Logout</button>
      </div>
    </div>

    <div v-if="!authStore.isAuthenticated" class="welcome-message">
      <p>Please <router-link to="/login">login</router-link> to create and view blogs.</p>
    </div>

    <div v-else class="content">
      <div class="create-blog-section">
        <h2>Create New Blog</h2>
        <form @submit.prevent="handleCreateBlog">
          <div class="form-group">
            <input
              v-model="newBlog.title"
              type="text"
              placeholder="Blog Title"
              required
              minlength="3"
            />
          </div>
          <div class="form-group">
            <textarea
              v-model="newBlog.content"
              placeholder="Write your blog content..."
              required
              minlength="10"
              rows="4"
            ></textarea>
          </div>
          <button type="submit" :disabled="creating" class="submit-btn">
            {{ creating ? 'Creating...' : 'Publish Blog' }}
          </button>
        </form>
      </div>

      <div class="blogs-section">
        <h2>All Blogs</h2>
        <div v-if="blogStore.loading" class="loading">Loading blogs...</div>
        <div v-else-if="blogStore.blogs.length === 0" class="no-blogs">
          No blogs yet. Be the first to create one!
        </div>
        <div v-else class="blogs-list">
          <div v-for="blog in blogStore.blogs" :key="blog.id" class="blog-card">
            <h3>{{ blog.title }}</h3>
            <p class="blog-content">{{ blog.content }}</p>
            <div class="blog-meta">
              <span class="author">By {{ blog.author.username }}</span>
              <span class="date">{{ formatDate(blog.createdAt) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Notifications -->
    <div class="notifications">
      <div
        v-for="notification in notifications"
        :key="notification.id"
        :class="['notification', notification.type]"
      >
        <span>{{ notification.message }}</span>
        <button @click="removeNotification(notification.id)" class="close-btn">&times;</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useBlogStore } from '../stores/blog'
import { useSocket } from '../composables/useSocket'
import { useNotifications } from '../composables/useNotifications'

const router = useRouter()
const authStore = useAuthStore()
const blogStore = useBlogStore()
const { socket, connected } = useSocket()
const { notifications, addNotification, removeNotification } = useNotifications()

const creating = ref(false)
const newBlog = reactive({
  title: '',
  content: ''
})

// Store listener function for cleanup
const handleNewBlog = (blog: any) => {
  // Skip if current user is the author (they already have it from createBlog)
  if (blog.author.id === authStore.user?.id) {
    console.log('Skipping own blog from WebSocket')
    return
  }

  // Add notification
  addNotification(`New blog published: "${blog.title}" by ${blog.author.username}`, 'success')
  
  // Add blog to list if not already there
  blogStore.addBlog(blog)
}

onMounted(async () => {
  authStore.loadFromStorage()
  
  if (authStore.isAuthenticated) {
    await blogStore.fetchBlogs()

    // Set up socket listener with better timing
    const setupSocketListener = () => {
      if (!socket.value) {
        console.log('Socket not ready, retrying...')
        setTimeout(setupSocketListener, 200)
        return
      }

      if (socket.value && socket.value.connected) {
        console.log('Socket is connected, setting up listener')
        if (!socket.value.hasListeners('newBlog')) {
          socket.value.on('newBlog', handleNewBlog)
          console.log('Socket listener registered for newBlog')
        }
      } else if (socket.value) {
        console.log('Socket exists but not connected yet, waiting...')
        // Wait for connection
        socket.value.once('connect', () => {
          if (socket.value && !socket.value.hasListeners('newBlog')) {
            socket.value.on('newBlog', handleNewBlog)
            console.log('Socket listener registered after connect')
          }
        })
      }
    }

    setupSocketListener()
  }
})

// Cleanup listener on unmount
onUnmounted(() => {
  if (socket.value) {
    socket.value.off('newBlog', handleNewBlog)
  }
})

async function handleCreateBlog() {
  creating.value = true
  try {
    await blogStore.createBlog(newBlog.title, newBlog.content)
    newBlog.title = ''
    newBlog.content = ''
    addNotification('Blog published successfully!', 'success')
  } catch (error: any) {
    addNotification(error.message || 'Failed to create blog', 'error')
  } finally {
    creating.value = false
  }
}

function logout() {
  authStore.logout()
  router.push('/login')
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
}
</script>

<style scoped>
.home {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 2px solid #eee;
}

.header h1 {
  margin: 0;
  color: #2c3e50;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-info span {
  color: #666;
}

.logout-btn {
  padding: 8px 16px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.logout-btn:hover {
  background: #c0392b;
}

.welcome-message {
  text-align: center;
  padding: 40px;
  font-size: 18px;
  color: #666;
}

.welcome-message a {
  color: #42b983;
  text-decoration: none;
  font-weight: 600;
}

.content {
  display: grid;
  gap: 30px;
}

.create-blog-section {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.create-blog-section h2 {
  margin: 0 0 20px;
  color: #2c3e50;
}

.form-group {
  margin-bottom: 15px;
}

input,
textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  font-family: inherit;
  box-sizing: border-box;
}

input:focus,
textarea:focus {
  outline: none;
  border-color: #42b983;
}

.submit-btn {
  padding: 12px 24px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn:hover:not(:disabled) {
  background: #35a372;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.blogs-section {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.blogs-section h2 {
  margin: 0 0 20px;
  color: #2c3e50;
}

.loading,
.no-blogs {
  text-align: center;
  padding: 40px;
  color: #666;
}

.blogs-list {
  display: grid;
  gap: 20px;
}

.blog-card {
  padding: 20px;
  background: #f8f9fa;
  border-radius: 6px;
  border-left: 4px solid #42b983;
}

.blog-card h3 {
  margin: 0 0 10px;
  color: #2c3e50;
}

.blog-content {
  margin: 0 0 15px;
  color: #555;
  line-height: 1.6;
  white-space: pre-wrap;
}

.blog-meta {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #888;
}

.author {
  font-weight: 600;
  color: #42b983;
}

.notifications {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1000;
  max-width: 400px;
}

.notification {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  margin-bottom: 10px;
  border-radius: 6px;
  background: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    transform: translateX(400px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.notification.success {
  border-left: 4px solid #42b983;
}

.notification.error {
  border-left: 4px solid #e74c3c;
}

.notification.info {
  border-left: 4px solid #3498db;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  margin-left: 15px;
}

.close-btn:hover {
  color: #666;
}
</style>

