# Backend: bygg med Maven, kör på en slank JRE. Fungerar för både amd64 och arm64 (Pi 5).
# Maven körs på byggmaskinens egen arkitektur (ingen QEMU-emulering i CI): jar-filen är densamma för alla processorer.
FROM --platform=$BUILDPLATFORM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

FROM eclipse-temurin:25-jre
WORKDIR /app
# Absoluta sökvägar även om compose-filen saknar dem. Mapparna ska ändå vara volymer, annars försvinner filerna vid uppdatering.
ENV IMAGES_DIR=/data/images CV_DIR=/data/cv
RUN useradd -r -u 1001 app && mkdir -p /data/images /data/cv && chown app /data/images /data/cv
COPY --from=build /app/app.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
