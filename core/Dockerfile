# ---------- Stage 1: build ----------
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B clean package -DskipTests


# ---------- Stage 2: run ----------
FROM eclipse-temurin:25-jre
WORKDIR /app

RUN useradd --system --no-create-home appuser \
    && mkdir -p /app/uploads \
    && chown -R appuser:appuser /app/uploads
USER appuser

# CHANGE 1: rename the JAR to app.jar so the name doesn't matter
COPY --from=build /app/target/*.jar app.jar

EXPOSE 8761

# CHANGE 2: cap memory use so several containers fit on your PC,
# and allow extra flags through an environment variable
ENV JAVA_OPTS="-XX:MaxRAMPercentage=60"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]