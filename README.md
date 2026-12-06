# 🎬 CineBook – Theatre Ticket Booking Management System

CineBook is a web-based theatre ticket booking and management application developed using **Java, Spring Boot, MySQL, HTML5, CSS3, Bootstrap 5, and JavaScript**.

It provides a complete online theatre booking experience where users can explore movies, select show dates and showtimes, choose seats, and confirm bookings. It also includes booking history, ticket management, and report generation.

🌐 **Live Website:** https://theaterbookingsystem-production.up.railway.app/

📂 **GitHub Repository:** https://github.com/ASHIK-k123/Theater_booking_system

---

## ✨ Features

### 🎥 Movie Management
- Display available movies with poster images.
- Search movies by name or genre.
- Random movie display on the home page.
- Display movie details and descriptions.
- View available showtimes based on the selected movie and date.
- Automatically filter unavailable or inactive movies.

### 🎟️ Ticket Booking
- Select a movie, booking date, and showtime.
- Interactive theatre seat selection.
- 120 seats arranged in 10 rows (A–J), with 12 seats per row.
- Real-time seat availability checking.
- Temporary seat holding to prevent duplicate bookings.
- Booking confirmation with customer details.
- Automatic ticket price calculation.

### 💺 Seat Categories and Pricing

| Seat Category | Rows | Price per Seat |
|---|---|---:|
| Gold | A, B, C | ₹250 |
| Silver | D–J | ₹150 |

### 📋 Booking Management
- View complete booking history.
- Display actual booked seat numbers (A1, A2, etc.).
- Edit customer details.
- Cancel existing bookings.
- Automatically release cancelled seats for future bookings.
- Prevent multiple customers from booking the same seat simultaneously.

### 📊 Reports and Analytics
- Overall booking report.
- Movie-wise booking report.
- Date-wise booking report.
- Customer-wise booking report.
- Showtime-wise booking report.
- Booking statistics and summaries.
- Total bookings, seats booked, and revenue calculation.

### 🕒 Automatic Showtime Scheduling
- Automatically generates showtimes for the next 10 days.
- Generates up to three showtimes per movie per day.
- Avoids duplicate showtime generation.
- Prevents past showtimes from appearing for the current date.
- Automatically creates seat availability records for generated showtimes.
- Runs at application startup and checks the schedule daily at midnight (Asia/Kolkata).

### 🔒 Validation and Error Handling
- Customer name validation.
- Positive seat count validation.
- Show time format validation.
- Automatic booking amount calculation.
- Centralized exception handling.
- Appropriate HTTP response status codes.

---

## 🛠️ Technologies Used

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
- Hibernate ORM
- RESTful APIs

### Database
- MySQL 8
- MySQL Workbench

### Development and Deployment Tools
- Spring Tool Suite (STS)
- Visual Studio Code
- Maven
- Git and GitHub
- Railway

---

## 🏗️ Project Architecture

The backend follows a four-layer architecture:

1. **Controller Layer** – Handles incoming HTTP requests and returns responses.
2. **Service Layer** – Implements business logic, validation, and booking operations.
3. **Repository Layer** – Handles database operations using Spring Data JPA.
4. **Entity Layer** – Represents database tables and their relationships.

Additional packages include DTOs, exception handling, and the automatic showtime scheduler.

---

## 📁 Project Structure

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
│           │   │   └── app3.js
│           │   └── images/
│           │
│           └── application.properties
│
├── API_DOCUMENTATION.md
├── pom.xml
└── README.md
```

---

## 🗄️ Database Configuration

### 1. Create the Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE theatre_db;
```

### 2. Configure Database Credentials

Open:

`src/main/resources/application.properties`

Configure your local database connection:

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

Set these environment variables in your Spring Boot run configuration:

- `DB_USERNAME` – Your MySQL username.
- `DB_PASSWORD` – Your MySQL password.

**Security Note:** Never upload actual database passwords or sensitive credentials to GitHub.

### 3. Initial Database Data

Ensure that the required initial data is available:

- Active movie records in the `movies` table.
- 120 theatre seat records (A1–J12) in the `theatre_seats` table.
- Movie poster images inside `src/main/resources/static/images/`.

### 4. Automatic Showtime Generation

CineBook uses a scheduled background process to maintain a rolling 10-day showtime schedule.

The scheduler:
- Checks the upcoming 10 days.
- Generates up to three showtimes per movie per day.
- Avoids duplicate showtimes.
- Creates corresponding seat availability records.
- Runs at application startup and checks daily at midnight using the Asia/Kolkata timezone.

---

## 🚀 How to Run the Project

### Prerequisites
- Java 21
- MySQL Server 8
- Spring Tool Suite (STS)
- Maven

### Installation Steps

1. Clone or download the GitHub repository.

```bash
git clone https://github.com/ASHIK-k123/Theater_booking_system.git
```

2. Open the project in Spring Tool Suite.
3. Create the `theatre_db` database in MySQL Workbench.
4. Configure the database environment variables.
5. Ensure the initial movie and theatre seat records are available.
6. Wait for Maven dependencies to download.
7. Run the Spring Boot application.
8. Open your browser and visit:

**http://localhost:8080/**

---

## 🔗 REST API Documentation

**Local Base URL:**

```text
http://localhost:8080/api/v1/theatre-bookings
```

### Theatre Booking APIs

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a booking |
| GET | `/` | Retrieve all bookings |
| GET | `/{id}` | Retrieve booking by ID |
| PUT | `/{id}` | Update booking |
| DELETE | `/{id}` | Cancel booking |
| GET | `/reports/date?showDate=YYYY-MM-DD` | Date-wise report |
| GET | `/reports/movie?movieName=NAME` | Movie-wise report |
| GET | `/reports/customer?customerName=NAME` | Customer-wise report |

### Additional APIs

The application also provides APIs for:

- Retrieving movies.
- Retrieving available showtimes.
- Checking seat availability.
- Temporarily holding seats.
- Releasing held seats.
- Confirming bookings.
- Retrieving actual booked seat numbers.

For complete endpoint details, request formats, response examples, and error codes, refer to **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)**.

### HTTP Response Status Codes

| Status Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource successfully created |
| 204 | Resource successfully deleted |
| 400 | Invalid request or validation failure |
| 404 | Requested resource not found |

---

## 📸 Project Screenshots

### Booking Process

### Application Screenshots

#### 1. Booking Home Screen

![Booking Home Screen](https://github.com/user-attachments/assets/cc5c09e9-9dcb-4d29-adc4-6ec839216e92)

#### 2. Seat Selection

![Seat Selection](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Seatselection.png)

#### 3. Ticket Generation

![Ticket Generation](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Ticketgenration.png)

#### 4. Booking History

![Booking History](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Bookinghistory.png)

#### 5. Booking Edit / Update

![Booking Edit](https://raw.githubusercontent.com/ASHIK-k123/Theater_booking_system/main/Bookingsedit.png)

#### 6. Report Generation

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

## 📡 API Endpoint Screenshots

### Endpoint 1

![Endpoint 1](Endpoint1.png)

### Endpoint 2

![Endpoint 2](Endpoint2.png)

### Endpoint 3

![Endpoint 3](Endpoint3.png)

### Endpoint 4

![Endpoint 4](Endpoint4.png)

### Endpoint 5

![Endpoint 5](Endpoint5.png)

### Endpoint 6

![Endpoint 6](Endpoint6.png)

### Endpoint 7

![Endpoint 7](Endpoint7.png)

### Endpoint 8

![Endpoint 8](Endpoint8.png)

---

## 🔮 Future Enhancements

- Online payment integration.
- User authentication and authorization.
- Email booking confirmation.
- Dedicated administrator dashboard.

---

## 👨‍💻 Developer

**Ashik**

Engineering Student  
Alva's Institute of Engineering and Technology

---

⭐ If you like this project, consider giving the repository a star on GitHub!
