# Stage 1: Build the application
FROM node:18-slim as builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./

# Remove package-lock.json to avoid npm optional deps bug
RUN rm -f package-lock.json

# Install dependencies (use npm install instead of npm ci)
RUN npm install

# Copy project files
COPY . .

# Build the application
ARG VITE_API_BASE_URL
ARG VITE_SITE_DOMAIN
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_SITE_DOMAIN=$VITE_SITE_DOMAIN
RUN npm run build

# Stage 2: Serve the application with Nginx
FROM nginx:alpine

# Copy built files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
