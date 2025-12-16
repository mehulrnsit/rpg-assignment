import { defineStore } from 'pinia'
import { ref } from 'vue'
import { apolloClient } from '../apollo'
import gql from 'graphql-tag'

export interface Blog {
  id: string
  title: string
  content: string
  createdAt: string
  author: {
    id: string
    username: string
  }
}

// Helper function to deep clone objects (unfreezes them)
function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T
  if (obj instanceof Array) return obj.map((item) => deepClone(item)) as unknown as T
  if (obj instanceof Object) {
    const clonedObj: any = {}
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        clonedObj[key] = deepClone((obj as any)[key])
      }
    }
    return clonedObj
  }
  return obj
}

export const useBlogStore = defineStore('blog', () => {
  const blogs = ref<Blog[]>([])
  const loading = ref(false)

  async function fetchBlogs() {
    loading.value = true
    try {
      const { data } = await apolloClient.query({
        query: gql`
          query GetBlogs {
            blogs {
              id
              title
              content
              createdAt
              author {
                id
                username
              }
            }
          }
        `,
        fetchPolicy: 'network-only'
      })

      if (data?.blogs) {
        // Deep clone to unfreeze Apollo's cached objects
        blogs.value = data.blogs.map((blog: any) => deepClone(blog))
      }
    } catch (error) {
      console.error('❌ Error fetching blogs:', error)
    } finally {
      loading.value = false
    }
  }

  async function createBlog(title: string, content: string) {
    try {
      const { data } = await apolloClient.mutate({
        mutation: gql`
          mutation CreateBlog($input: CreateBlogDto!) {
            createBlog(input: $input) {
              id
              title
              content
              createdAt
              author {
                id
                username
              }
            }
          }
        `,
        variables: {
          input: { title, content }
        }
      })

      if (data?.createBlog) {
        // Deep clone to unfreeze the object before storing
        const clonedBlog = deepClone(data.createBlog)
        blogs.value.unshift(clonedBlog)
      }

      return data?.createBlog
    } catch (error) {
      console.error('❌ Error creating blog:', error)
      throw error
    }
  }

  function addBlog(blog: Blog) {
    // Check if blog already exists
    const exists = blogs.value.some(b => b.id === blog.id)
    if (!exists) {
      // Deep clone to unfreeze the object before storing
      const clonedBlog = deepClone(blog)
      blogs.value.unshift(clonedBlog)
    }
  }

  return {
    blogs,
    loading,
    fetchBlogs,
    createBlog,
    addBlog
  }
})
