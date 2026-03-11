/**
 * WebSocket client with endpoint-isolated channels.
 * Each endpoint keeps its own socket, handlers and reconnect state.
 */

import { ElMessage } from 'element-plus'

class WebSocketClient {
  constructor() {
    this.channels = new Map()
    this.defaultEndpoint = 'notifications'
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.heartbeatInterval = 30000
  }

  getChannel(endpoint = this.defaultEndpoint) {
    if (!this.channels.has(endpoint)) {
      this.channels.set(endpoint, {
        endpoint,
        ws: null,
        token: null,
        isConnecting: false,
        isManualClose: false,
        reconnectAttempts: 0,
        reconnectTimer: null,
        heartbeatTimer: null,
        handlers: new Map(),
      })
    }
    return this.channels.get(endpoint)
  }

  buildWsUrl(token, endpoint) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const safeEndpoint = String(endpoint || this.defaultEndpoint).replace(/^\/+|\/+$/g, '')
    const encodedToken = encodeURIComponent(token)

    const configuredWsURL = String(import.meta.env.VITE_WS_URL || '').trim()
    if (configuredWsURL) {
      const baseURL = configuredWsURL.replace(/\/+$/, '')
      if (/\/ws$/.test(baseURL)) {
        return `${baseURL}/${safeEndpoint}/?token=${encodedToken}`
      }
      return `${baseURL}/ws/${safeEndpoint}/?token=${encodedToken}`
    }

    const configuredHost = String(import.meta.env.VITE_WS_HOST || '').trim()
    if (configuredHost) {
      const host = configuredHost.replace(/^wss?:\/\//i, '')
      return `${protocol}//${host}/ws/${safeEndpoint}/?token=${encodedToken}`
    }

    return `${protocol}//${window.location.host}/ws/${safeEndpoint}/?token=${encodedToken}`
  }

  connect(token, endpoint = this.defaultEndpoint) {
    if (!token) return

    const channel = this.getChannel(endpoint)

    if (
      channel.isConnecting ||
      (channel.ws &&
        (channel.ws.readyState === WebSocket.OPEN ||
          channel.ws.readyState === WebSocket.CONNECTING))
    ) {
      return
    }

    channel.isConnecting = true
    channel.isManualClose = false
    channel.token = token

    const wsUrl = this.buildWsUrl(token, endpoint)

    try {
      channel.ws = new WebSocket(wsUrl)

      channel.ws.onopen = () => {
        channel.isConnecting = false
        channel.reconnectAttempts = 0
        this.startHeartbeat(endpoint)
        this.trigger('connection.success', {}, endpoint)
      }

      channel.ws.onmessage = event => {
        try {
          const message = JSON.parse(event.data)
          this.handleMessage(message, endpoint)
        } catch (error) {
          console.error('Failed to parse websocket message:', error)
        }
      }

      channel.ws.onerror = error => {
        channel.isConnecting = false
        this.trigger('error', error, endpoint)
      }

      channel.ws.onclose = () => {
        channel.isConnecting = false
        channel.ws = null
        this.stopHeartbeat(endpoint)

        if (!channel.isManualClose) {
          this.reconnect(endpoint)
        }
      }
    } catch (error) {
      channel.isConnecting = false
      this.trigger('error', error, endpoint)
      this.reconnect(endpoint)
    }
  }

  reconnect(endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel || channel.isManualClose) return

    if (channel.reconnectAttempts >= this.maxReconnectAttempts) {
      ElMessage.warning(
        'Real-time notification connection failed. Some features may be unavailable.'
      )
      return
    }

    channel.reconnectAttempts += 1

    const delay = Math.min(this.reconnectDelay * 2 ** (channel.reconnectAttempts - 1), 30000)

    if (channel.reconnectTimer) {
      clearTimeout(channel.reconnectTimer)
      channel.reconnectTimer = null
    }

    channel.reconnectTimer = setTimeout(() => {
      channel.reconnectTimer = null
      if (channel.token && !channel.isManualClose) {
        this.connect(channel.token, endpoint)
      }
    }, delay)
  }

  startHeartbeat(endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel) return

    this.stopHeartbeat(endpoint)

    channel.heartbeatTimer = setInterval(() => {
      if (channel.ws && channel.ws.readyState === WebSocket.OPEN) {
        this.send(
          {
            type: 'ping',
            data: { timestamp: Date.now() },
          },
          endpoint
        )
      }
    }, this.heartbeatInterval)
  }

  stopHeartbeat(endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel || !channel.heartbeatTimer) return

    clearInterval(channel.heartbeatTimer)
    channel.heartbeatTimer = null
  }

  handleMessage(message, endpoint = this.defaultEndpoint) {
    const { type, data } = message || {}
    if (!type) return

    this.trigger(type, data, endpoint)
  }

  trigger(type, data, endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel) return

    const handlers = channel.handlers.get(type)
    if (!handlers || handlers.size === 0) return

    handlers.forEach(handler => {
      try {
        handler(data)
      } catch (error) {
        console.error(`Failed to process websocket event ${type}:`, error)
      }
    })
  }

  on(type, handler, endpoint = this.defaultEndpoint) {
    if (!type || typeof handler !== 'function') return

    const channel = this.getChannel(endpoint)
    if (!channel.handlers.has(type)) {
      channel.handlers.set(type, new Set())
    }
    channel.handlers.get(type).add(handler)
  }

  off(type, handler = null, endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel) return

    if (!type) {
      channel.handlers.clear()
      return
    }

    const handlers = channel.handlers.get(type)
    if (!handlers) return

    if (handler) {
      handlers.delete(handler)
      if (handlers.size === 0) {
        channel.handlers.delete(type)
      }
      return
    }

    channel.handlers.delete(type)
  }

  send(message, endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    if (!channel || !channel.ws || channel.ws.readyState !== WebSocket.OPEN) {
      return
    }

    try {
      channel.ws.send(JSON.stringify(message))
    } catch (error) {
      console.error('Failed to send websocket message:', error)
    }
  }

  cleanupChannel(endpoint, { clearHandlers = true } = {}) {
    const channel = this.channels.get(endpoint)
    if (!channel) return

    channel.isManualClose = true

    if (channel.reconnectTimer) {
      clearTimeout(channel.reconnectTimer)
      channel.reconnectTimer = null
    }

    this.stopHeartbeat(endpoint)

    if (channel.ws) {
      try {
        channel.ws.close()
      } catch (error) {
        console.warn('Failed to close websocket channel:', error)
      }
      channel.ws = null
    }

    if (clearHandlers) {
      channel.handlers.clear()
    }

    this.channels.delete(endpoint)
  }

  disconnect(endpoint = null) {
    if (endpoint) {
      this.cleanupChannel(endpoint, { clearHandlers: true })
      return
    }

    Array.from(this.channels.keys()).forEach(channelKey => {
      this.cleanupChannel(channelKey, { clearHandlers: true })
    })
  }

  isConnected(endpoint = this.defaultEndpoint) {
    const channel = this.channels.get(endpoint)
    return !!(channel && channel.ws && channel.ws.readyState === WebSocket.OPEN)
  }
}

export default new WebSocketClient()
