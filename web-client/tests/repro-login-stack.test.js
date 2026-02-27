import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('repro login/register stack overflow', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>'
    window.history.replaceState({}, '', '/')

    if (!window.matchMedia) {
      window.matchMedia = () => ({
        matches: false,
        media: '',
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      })
    }

    if (!window.ResizeObserver) {
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    }

    if (!window.IntersectionObserver) {
      window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    }

    if (!window.Notification) {
      window.Notification = class {
        static permission = 'denied'
        static requestPermission = vi.fn(async () => 'denied')
      }
    }
  })

  it('can open /login without stack overflow', async () => {
    window.history.replaceState({}, '', '/login')
    await import('../src/main.js')
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(document.querySelector('.login-container')).toBeTruthy()
  })
})
