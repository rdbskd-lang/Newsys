# Go runtime image
FROM golang:1.21-alpine

# Install additional development tools
RUN apk add --no-cache \
    bash \
    curl \
    git \
    sudo

# Create workspace directory
RUN mkdir -p /workspace/projects
WORKDIR /workspace/projects

# Set up environment variables
ENV PROJECT_ID=local
ENV GOPATH=/go
ENV GOROOT=/usr/local/go
ENV PORT=8080

# Create non-root user
RUN adduser -D -s /bin/bash gouser
RUN echo "gouser ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers

# Install Go tools
RUN go install github.com/go-delve/delve/cmd/dlv@latest
RUN go install github.com/swaggo/swag/cmd/swag@latest
RUN go install github.com/cosmtrek/air@latest

# Set ownership of workspace
RUN chown -R gouser:gouser /workspace/projects
USER gouser

# Expose development ports
EXPOSE 8080 5000

# Default command
CMD ["tail", "-f", "/dev/null"]