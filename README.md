# CineBook – Theatre Ticket Booking Management System

CineBook is a web-based theatre ticket booking application developed using **Spring Boot, MySQL, HTML5, CSS3, Bootstrap 5, and JavaScript**.

It allows users to explore movies, select show dates and showtimes, choose seats, confirm bookings, and manage their reservations through a simple and responsive interface.

Website Live : https://theaterbookingsystem-production.up.railway.app/

## Features

### Movie Management
- Display available movies with poster images.
- Search movies by name or genre.
- Random movie display on the home page.
- View movie showtimes based on the selected date.

### Ticket Booking
- Select a movie, date, and showtime.
- Interactive theatre seat selection.
- 120 seats arranged in 10 rows (A–J).
- Real-time seat availability.
- Temporary seat holding to prevent duplicate selection.
- Booking confirmation with customer details.

### Seat Pricing

| Seat Category | Rows | Price |
|---|---|---:|
| Gold | A, B, C | ₹250 |
| Silver | D–J | ₹150 |

### Booking Management
- View booking history.
- View actual booked seat numbers.
- Edit customer details.
- Cancel bookings.
- Release cancelled seats for future bookings.

### Reports
- Overall booking report.
- Movie-wise booking report.
- Date-wise booking report.
- Customer-wise booking report.
- Showtime-wise booking report.
- Booking count, total seats, and revenue statistics.

## Technologies Used

### Frontend
- HTML5
- CSS3
- Bootstrap 5
- Vanilla JavaScript
- Fetch API

### Backend
- Java 21
- Spring Boot 4.0.9
- Spring Web
- Spring Data JPA
- Hibernate
- REST API

### Database
- MySQL
- MySQL Workbench

### Development Tools
- Spring Tool Suite (STS)
- Visual Studio Code
- Git and GitHub

## Project Architecture

The application follows a four-layer backend architecture:

1. **Controller Layer** – Handles HTTP requests and responses.
2. **Service Layer** – Implements business logic and validation.
3. **Repository Layer** – Communicates with the database using Spring Data JPA.
4. **Entity Layer** – Represents database tables.

## Project Structure

```text
theatre-booking-system/
│
├── src/
│   └── main/
│       ├── java/com/example/theatre/
│       │   ├── controller/
│       │   ├── service/
│       │   ├── repository/
│       │   ├── entity/
│       │   ├── dto/
│       │   ├── exception/
│       │   └── scheduler/
│       │
│       └── resources/
│           ├── static/
│           │   ├── index.html
│           │   ├── css/
│           │   │   └── style.css
│           │   ├── js/
│           │   │   └── app.js
│           │   └── images/
│           │
│           └── application.properties
│
├── API_DOCUMENTATION.md
├── pom.xml
└── README.md
```

## Database Configuration

### 1. Create the Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE theatre_db;
```

### 2. Configure Database Credentials

Open:

`src/main/resources/application.properties`

Configure the database connection using environment variables:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/theatre_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata

spring.datasource.username=${DB_USERNAME:root}

spring.datasource.password=${DB_PASSWORD}

spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

spring.jpa.hibernate.ddl-auto=update

spring.jpa.show-sql=true

spring.jpa.properties.hibernate.format_sql=true

spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl
```

Set the following environment variables in your Spring Boot Run Configuration:

- `DB_USERNAME` – Your MySQL username.
- `DB_PASSWORD` – Your MySQL password.

**Note:** Never upload actual database passwords or other credentials to GitHub.

### 3. Initial Database Data

Before using the booking functionality, ensure that the required initial data is available:

- Active movie records in the `movies` table.
- 120 theatre seat records (A1–J12) in the `theatre_seats` table.
- Movie poster images inside `src/main/resources/static/images/`.

The application uses the movie and seat records to generate showtimes and seat availability information.

### 4. Automatic Showtime Generation

CineBook includes a daily showtime scheduler that:

- Checks and generates showtimes for the next 10 days.
- Generates up to three showtimes per movie per day.
- Avoids generating duplicate showtimes.
- Avoids generating past showtimes for the current day.
- Creates seat availability records for each generated showtime.

The scheduler runs when the application starts and automatically checks the schedule every day at midnight (Asia/Kolkata).

## How to Run the Project

### Prerequisites
- Java 21
- MySQL Server
- Spring Tool Suite (STS)
- Maven

### Steps
1. Clone or download the project.
2. Open the project in Spring Tool Suite.
3. Create the `theatre_db` database in MySQL.
4. Configure your database environment variables.
5. Ensure the initial movie and theatre seat records are available.
6. Wait for Maven dependencies to download.
7. Run the Spring Boot application.
8. Open your browser and visit:

   **http://localhost:8080/**

## REST API Documentation

**Base URL:**

`http://localhost:8080/api/v1/theatre-bookings`

### Theatre Booking APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a booking |
| GET | `/` | Get all bookings |
| GET | `/{id}` | Get booking by ID |
| PUT | `/{id}` | Update a booking |
| DELETE | `/{id}` | Cancel a booking |
| GET | `/reports/date?showDate=YYYY-MM-DD` | Date-wise report |
| GET | `/reports/movie?movieName=NAME` | Movie-wise report |
| GET | `/reports/customer?customerName=NAME` | Customer-wise report |

Additional APIs are available for:

- Retrieving movies and showtimes.
- Checking seat availability.
- Temporarily holding seats.
- Releasing held seats.
- Confirming bookings.
- Retrieving booked seat numbers.

For complete endpoint details, request formats, response examples, and error codes, refer to **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)**.

## Validation and Error Handling

- Customer name validation.
- Positive seat count validation.
- Show time format validation (`HH:mm`).
- Automatic booking amount calculation.
- Appropriate HTTP status codes.
- Centralized exception handling.

| HTTP Status | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource successfully created |
| 204 | Resource successfully deleted |
| 400 | Invalid request or validation failure |
| 404 | Requested resource not found |

## Future Enhancements

- Online payment integration.
- User authentication and authorization.
- Email booking confirmation.
- Admin dashboard.
- Cloud deployment.

## Developer

**Ashik**

Engineering Student

Alva's Institute of Engineering and Technology

---

## Theater_booking_system

### Booking Screenshots

Booking Home Screen: [Home.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Home.png)

Details Form: [Detailsform.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Detailsform.png)

Seat Selection: [Seatselection.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Seatselection.png)

Ticket Generation: [Ticketgenration.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Ticketgenration.png)

Booking History: [Bookinghistory.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Bookinghistory.png)

Booking Edit/Update: [Bookingedit.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Bookingedit.png)

Report Generation: [ReportGeneration.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/ReportGeneration.png)

### Database Tables

Bookings Table: [Bookingstable.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Bookingstable.png)

Movie Table: [Moviestable.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Moviestable.png)

Seat Show Table: [Seatshowtable.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Seatshowtable.png)

Show Time Table: [Showtimetable.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Showtimetable.png)

Theater Seat Table: [Theaterseatstable.png](https://github.com/ASHIK-k123/Theater_booking_system/blob/main/Theaterseatstable.png)

## Project Screenshots

### Booking Process

#### 1. Booking Home Screen

![Booking Home Screen](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Home.png)

#### 2. Details Form

![Details Form](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Detailsform.png)

#### 3. Seat Selection

![Seat Selection](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Seatselection.png)

#### 4. Ticket Generation

![Ticket Generation](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Ticketgenration.png)

#### 5. Booking History

![Booking History](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Bookinghistory.png)

#### 6. Booking Edit / Update

![Booking Edit](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Bookingedit.png)

#### 7. Report Generation

![Report Generation](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/ReportGeneration.png)

### Database Screenshots

#### 1. Bookings Table

![Bookings Table](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Bookingstable.png)

#### 2. Movie Table

![Movie Table](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Moviestable.png)

#### 3. Seat Show Table

![Seat Show Table](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Seatshowtable.png)

#### 4. Showtime Table

![Showtime Table](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Showtimetable.png)

#### 5. Theatre Seats Table

![Theatre Seats Table](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Theaterseatstable.png)

---

If you like this project, consider giving it a star on GitHub!
