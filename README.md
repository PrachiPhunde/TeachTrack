# TeachTrack

TeachTrack is a Spring Boot web application for faculty teaching activity tracking. It provides a lightweight frontend for managing subjects, topics, assessments, and activity logs, backed by a local H2 database.

## Features

- Authentication pages for login and registration
- Subject, topic, and assessment management
- Activity logging support
- H2 database persistence
- Static frontend served by Spring Boot

## Tech Stack

- Java 17+
- Spring Boot 3.5.7
- Spring Security
- Spring Data JPA
- H2 Database
- Maven Wrapper

## Project Structure

- `src/main/java` – Spring Boot application and backend classes
- `src/main/resources` – application configuration and static assets
- `src/main/resources/static` – HTML, CSS, and JavaScript frontend files
- `data/` – local H2 database files

## Prerequisites

- Java 17 or higher
- Maven Wrapper will download dependencies automatically

## Run Locally

From the project root:

```powershell
cd d:\teach_track
./mvnw.cmd clean package
java -jar target\teach_track-0.0.1-SNAPSHOT.jar --server.port=8081
```

Then open the app in your browser:

- http://localhost:8081/login.html

## Notes

- The application uses an H2 file-based database stored in `data/teachtrackdb`
- The H2 console is enabled at:
  - http://localhost:8081/h2-console
- The app may fail to start on port `8080` if that port is already in use. The verified working port for this project is `8081`.

## API and Frontend Notes

- The frontend assets are served from `src/main/resources/static`
- Security is currently configured to allow public access to the frontend and API endpoints for local development

## GitHub

This repository is configured to push to:

- https://github.com/PrachiPhunde/TeachTrack.git

## Verification

The current local setup has been verified by starting the packaged app and confirming the login page responds with HTTP 200 on `http://localhost:8081/login.html`.
