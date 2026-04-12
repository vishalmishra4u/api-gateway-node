# Use official Node image
FROM node:18-alpine

# Set working directory inside container
WORKDIR /app

# Copy package files first (layer caching — only reinstalls if package.json changes)
COPY package*.json ./
RUN npm install

# Copy rest of the source code
COPY . .

# Expose the port your gateway runs on
EXPOSE 3000

CMD ["node", "src/index.js"]