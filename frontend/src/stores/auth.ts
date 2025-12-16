import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apolloClient } from '../apollo'
import gql from 'graphql-tag'

interface User {
  id: string
  email: string
  username: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))

  const isAuthenticated = computed(() => !!token.value)

  async function register(email: string, username: string, password: string) {
    const { data } = await apolloClient.mutate({
      mutation: gql`
        mutation Register($input: RegisterDto!) {
          register(input: $input) {
            accessToken
            user {
              id
              email
              username
            }
          }
        }
      `,
      variables: {
        input: { email, username, password }
      }
    })

    if (data?.register) {
      token.value = data.register.accessToken
      user.value = data.register.user
      localStorage.setItem('token', data.register.accessToken)
      localStorage.setItem('user', JSON.stringify(data.register.user))
    }

    return data?.register
  }

  async function login(username: string, password: string) {
    const { data } = await apolloClient.mutate({
      mutation: gql`
        mutation Login($input: LoginDto!) {
          login(input: $input) {
            accessToken
            user {
              id
              email
              username
            }
          }
        }
      `,
      variables: {
        input: { username, password }
      }
    })

    if (data?.login) {
      token.value = data.login.accessToken
      user.value = data.login.user
      localStorage.setItem('token', data.login.accessToken)
      localStorage.setItem('user', JSON.stringify(data.login.user))
    }

    return data?.login
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  function loadFromStorage() {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      user.value = JSON.parse(savedUser)
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    register,
    login,
    logout,
    loadFromStorage
  }
})
