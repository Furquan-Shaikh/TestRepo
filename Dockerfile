FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY target/*.jar app.jar
ENTRYPOINT ["java", "-Xmx256m", "-XX:TieredStopAtLevel=1", "-jar", "app.jar"]
