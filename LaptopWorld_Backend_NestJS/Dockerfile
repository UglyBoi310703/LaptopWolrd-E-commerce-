# ========================
# STAGE 1: Dependencies
# ========================
FROM node:18-alpine AS deps
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# ========================
# STAGE 2: Builder
# ========================
FROM node:18-alpine AS builder
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build application
RUN npm run build

# ========================
# STAGE 3: Production
# ========================
FROM node:18-alpine AS production
WORKDIR /app

# Set NODE_ENV
ENV NODE_ENV=production

# Copy package files
COPY package*.json ./

# Copy production dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist

# Copy migrations (nếu cần chạy migration)
COPY --from=builder /app/src/migrations ./src/migrations

# Expose port (Railway sẽ tự động assign PORT)
EXPOSE 5000

# Start application
CMD ["node", "dist/main.js"]