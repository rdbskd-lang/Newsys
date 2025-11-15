# Java runtime image
FROM openjdk:17-alpine

# Install additional development tools
RUN apk add --no-cache \
    bash \
    curl \
    git \
    sudo \
    maven \
    gradle

# Create workspace directory
RUN mkdir -p /workspace/projects
WORKDIR /workspace/projects

# Set up environment variables
ENV PROJECT_ID=local
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk
ENV MAVEN_HOME=/usr/share/java/maven
ENV PORT=8080

# Create non-root user
RUN adduser -D -s /bin/bash javauser
RUN echo "javauser ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers

# Set ownership of workspace
RUN chown -R javauser:javauser /workspace/projects
USER javauser

# Expose development ports
EXPOSE 8080 5000 9090

# Default command
CMD ["tail", "-f", "/dev/null"]