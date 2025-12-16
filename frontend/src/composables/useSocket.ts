import { ref } from 'vue'
import { io, Socket } from 'socket.io-client'

// 🔹 Singleton reactive state (shared across app)
const socket = ref<Socket | null>(null)
const connected = ref(false)

// 🔹 Initialize socket only once
function initSocket() {
  if (socket.value) {
    return
  }

  console.log('Initializing WebSocket connection...')

  const s = io('http://localhost:3200', {
    transports: ['polling', 'websocket'],
    path: '/socket.io',
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    autoConnect: true,
  })

  s.on('connect', () => {
    connected.value = true
    console.log('WebSocket connected. Client ID:', s.id)
  })

  s.on('disconnect', (reason) => {
    connected.value = false
    console.log('WebSocket disconnected:', reason)
  })

  s.on('connect_error', (error) => {
    console.error('WebSocket connection error:', error)
  })

  s.on('error', (error) => {
    console.error('WebSocket error:', error)
  })

  socket.value = s
}

function disconnectSocket() {
  if (socket.value) {
    socket.value.disconnect()
    socket.value = null
    connected.value = false
    console.log('🔌 WebSocket manually disconnected')
  }
}

function emit(event: string, payload?: unknown) {
  socket.value?.emit(event, payload)
}

// 🔹 Composable API
export function useSocket() {
  initSocket()

  return {
    socket,
    connected,
    emit,
    disconnectSocket,
  }
}
