---
name: "frontend-design"
description: "Provides frontend development and design patterns guidance. Invoke when user needs frontend architecture, component design, or development best practices."
---

# Frontend Design

This skill provides comprehensive frontend development guidance:

## Tech Stack Support

### Vue.js / Nuxt.js
- Component architecture patterns
- State management (Pinia/Vuex)
- Routing best practices
- API integration

### React / Next.js
- Hooks patterns
- Context API
- Server components
- Performance optimization

### CSS Frameworks
- Tailwind CSS utility classes
- CSS Modules
- Styled Components
- SCSS/Less preprocessing

## Component Design Patterns

### Atomic Design
- **Atoms**: Basic elements (buttons, inputs)
- **Molecules**: Simple components (search bar, card)
- **Organisms**: Complex components (header, sidebar)
- **Templates**: Page layouts
- **Pages**: Complete pages

### Container/Presentational Pattern
```javascript
// Container Component (logic)
const BlogListContainer = () => {
  const [blogs, setBlogs] = useState([])
  
  useEffect(() => {
    fetchBlogs().then(setBlogs)
  }, [])
  
  return <BlogList blogs={blogs} />
}

// Presentational Component (UI)
const BlogList = ({ blogs }) => (
  <div className="blog-list">
    {blogs.map(blog => <BlogCard key={blog.id} {...blog} />)}
  </div>
)
```

## Responsive Design

### Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

### Mobile-First Approach
```css
/* Default: Mobile */
.container { padding: 1rem; }

/* Tablet */
@media (min-width: 640px) {
  .container { padding: 1.5rem; }
}

/* Desktop */
@media (min-width: 1024px) {
  .container { padding: 2rem; }
}
```

## Performance Optimization

### Code Splitting
```javascript
// Route-based splitting
const BlogDetail = lazy(() => import('./BlogDetail.vue'))

// Component-based splitting
const HeavyChart = lazy(() => import('./HeavyChart.vue'))
```

### Image Optimization
- Use WebP format
- Lazy loading
- Responsive images
- CDN delivery

### Caching Strategies
- Service Workers
- HTTP caching headers
- Local storage for static data

## State Management

### Pinia (Vue 3)
```javascript
// Store definition
export const useBlogStore = defineStore('blog', () => {
  const blogs = ref([])
  const loading = ref(false)
  
  const fetchBlogs = async () => {
    loading.value = true
    blogs.value = await api.getBlogs()
    loading.value = false
  }
  
  return { blogs, loading, fetchBlogs }
})
```

### Context API (React)
```javascript
const BlogContext = createContext()

const BlogProvider = ({ children }) => {
  const [blogs, setBlogs] = useState([])
  
  return (
    <BlogContext.Provider value={{ blogs, setBlogs }}>
      {children}
    </BlogContext.Provider>
  )
}
```

## API Integration

### Axios Setup
```javascript
import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor
api.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response?.status === 401) {
      // Handle unauthorized
    }
    return Promise.reject(error)
  }
)
```

## Testing

### Unit Testing (Vitest)
```javascript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BlogCard from './BlogCard.vue'

describe('BlogCard', () => {
  it('renders blog title', () => {
    const wrapper = mount(BlogCard, {
      props: { blog: { title: 'Test' } }
    })
    expect(wrapper.text()).toContain('Test')
  })
})
```

### E2E Testing (Playwright)
```javascript
import { test, expect } from '@playwright/test'

test('blog page loads', async ({ page }) => {
  await page.goto('/blogs')
  await expect(page.locator('h1')).toHaveText('Blogs')
})
```

## Best Practices

1. **Component Reusability**: Make components generic and configurable
2. **Performance**: Lazy load heavy components
3. **Accessibility**: Use semantic HTML and ARIA labels
4. **Error Handling**: Graceful degradation
5. **Loading States**: Show skeletons or spinners
6. **Empty States**: Helpful messages when no data

## When to Use

- Designing new components
- Refactoring existing code
- Setting up project architecture
- Performance issues
- API integration problems
- Testing strategies
