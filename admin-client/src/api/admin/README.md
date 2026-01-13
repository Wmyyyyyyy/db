# Admin API Modules

This directory contains all API modules for the admin panel.

## Module Structure

- **auth.js** - Admin authentication (login, logout, token refresh)
- **user.js** - User management (list, detail, disable, enable, delete, reset password)
- **content.js** - Content management (blogs, questions, comments)
- **column.js** - Column management (list, recommend, delete)
- **tag.js** - Tag management (CRUD, merge)
- **config.js** - System configuration management
- **log.js** - Operation log queries
- **announcement.js** - Announcement management (CRUD, publish)
- **report.js** - Report management (list, handle)
- **statistics.js** - Statistics data (overview, growth, rankings)

## Usage Example

```javascript
import { userAPI, contentAPI } from '@/api/admin'

// Get user list
const users = await userAPI.getUserList({ page: 1, page_size: 20 })

// Delete blog
await contentAPI.deleteBlog(blogId)
```

## API Response Format

All APIs return responses in the following format:

```javascript
{
  code: 200,
  message: 'success',
  data: {
    // Response data
  }
}
```

For paginated responses:

```javascript
{
  code: 200,
  message: 'success',
  data: {
    items: [],
    total: 100,
    page: 1,
    page_size: 20,
    total_pages: 5
  }
}
```

## Error Handling

Errors are handled by the request interceptor in `@/utils/request.js`:

- 401: Unauthorized - Redirects to login
- 403: Forbidden - Shows permission error
- 404: Not Found - Shows resource not found error
- 500: Server Error - Shows server error message

## Requirements Mapping

- Requirements 21.1-21.5: Admin authentication and authorization
- Requirements 22.1-22.7: User management
- Requirements 23.1-23.9: Content management
- Requirements 24.1-24.5: Column management
- Requirements 25.1-25.5: Statistics
- Requirements 26.1-26.5: Tag management
- Requirements 27.1-27.6: System configuration
- Requirements 28.1-28.5: Operation logs
- Requirements 29.1-29.6: Announcement management
- Requirements 30.1-30.6: Report management
