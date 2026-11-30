# CineBook – API Documentation

## 1. Project Overview

**Project Name:** CineBook – Theatre Ticket Booking Management System

**Backend:** Spring Boot 4.0.9

**Database:** MySQL

**API Architecture:** REST API

**Base URL:** `http://localhost:8080`

CineBook is a theatre ticket booking system that allows users to browse movies, view showtimes, check seat availability, temporarily hold seats, confirm bookings, manage bookings, and generate booking reports.

---

## 2. Technologies Used

- Java 21
- Spring Boot
- Spring Data JPA
- Hibernate
- MySQL
- RESTful Web Services
- HTML5
- CSS3
- Bootstrap 5
- Vanilla JavaScript

---

## 3. API Architecture

The backend follows a four-layer architecture:

1. **Controller Layer:** Handles HTTP requests and responses.
2. **Service Layer:** Implements business logic.
3. **Repository Layer:** Communicates with the database using Spring Data JPA.
4. **Database Layer:** Stores application data in MySQL.

---

## 4. Theatre Booking APIs

**Base Endpoint:** `/api/v1/theatre-bookings`

### 4.1 Create Booking

- **Method:** POST
- **Endpoint:** `/api/v1/theatre-bookings`
- **Success Status:** 201 Created
- **Description:** Creates a new theatre booking.

**Request Body:**

```json
{
  "customerName": "Ashik",
  "movieName": "Kantara 2",
  "showDate": "2026-11-30",
  "showTime": "17:30",
  "seatsBooked": 2
}
```

**Example Response:**

```json
{
  "bookingID": 1,
  "customerName": "Ashik",
  "movieName": "Kantara 2",
  "showDate": "2026-11-30",
  "showTime": "17:30",
  "seatsBooked": 2,
  "totalAmount": 500
}
```

The total amount is calculated according to the selected seat categories. This example assumes two Gold seats at ₹250 each.

### 4.2 Get All Bookings

- **Method:** GET
- **Endpoint:** `/api/v1/theatre-bookings`
- **Success Status:** 200 OK
- **Description:** Retrieves all theatre bookings.

### 4.3 Get Booking by ID

- **Method:** GET
- **Endpoint:** `/api/v1/theatre-bookings/{id}`
- **Example:** `/api/v1/theatre-bookings/1`
- **Success Status:** 200 OK
- **Description:** Retrieves a specific booking using its ID.

### 4.4 Update Booking

- **Method:** PUT
- **Endpoint:** `/api/v1/theatre-bookings/{id}`
- **Example:** `/api/v1/theatre-bookings/1`
- **Success Status:** 200 OK
- **Description:** Updates an existing booking.

**Request Body:**

```json
{
  "customerName": "Ashik",
  "movieName": "Kantara 2",
  "showDate": "2026-11-30",
  "showTime": "19:30",
  "seatsBooked": 2
}
```

The update operation recalculates the total amount based on the booking's existing seat categories. The number of seats cannot be changed without reassigning seats.

### 4.5 Delete Booking

- **Method:** DELETE
- **Endpoint:** `/api/v1/theatre-bookings/{id}`
- **Example:** `/api/v1/theatre-bookings/1`
- **Success Status:** 204 No Content
- **Description:** Cancels a booking and releases its associated seats.

### 4.6 Get Bookings by Date

- **Method:** GET
- **Endpoint:** `/api/v1/theatre-bookings/reports/date?showDate=2026-11-30`
- **Success Status:** 200 OK
- **Description:** Retrieves bookings for a particular show date.

### 4.7 Get Bookings by Movie

- **Method:** GET
- **Endpoint:** `/api/v1/theatre-bookings/reports/movie?movieName=Kantara%202`
- **Success Status:** 200 OK
- **Description:** Retrieves bookings for a particular movie.

### 4.8 Get Bookings by Customer

- **Method:** GET
- **Endpoint:** `/api/v1/theatre-bookings/reports/customer?customerName=Ashik`
- **Success Status:** 200 OK
- **Description:** Retrieves bookings made by a particular customer.

---

## 5. Movie and Showtime APIs

**Base Endpoint:** `/api/v1`

### 5.1 Get All Active Movies

- **Method:** GET
- **Endpoint:** `/api/v1/movies`
- **Success Status:** 200 OK
- **Description:** Retrieves all active movies.

**Example Response:**

```json
[
  {
    "movieId": 1,
    "movieName": "Kantara 2",
    "description": "Movie description",
    "genre": "Action",
    "durationMinutes": 150,
    "posterUrl": "/images/kantara2.jpeg",
    "active": true
  }
]
```

### 5.2 Get Showtimes by Movie and Date

- **Method:** GET
- **Endpoint:** `/api/v1/showtimes`

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| movieId | Integer | Selected movie ID |
| showDate | Date | Selected show date (YYYY-MM-DD) |

**Example Request:**

`/api/v1/showtimes?movieId=1&showDate=2026-11-30`

- **Success Status:** 200 OK
- **Description:** Retrieves showtimes for the selected movie on the specified date.

**Example Response:**

```json
[
  {
    "showtimeId": 1,
    "movie": {
      "movieId": 1,
      "movieName": "Kantara 2"
    },
    "showDate": "2026-11-30",
    "showTime": "17:30",
    "active": true
  }
]
```

---

## 6. Seat Booking APIs

**Base Endpoint:** `/api/v1/seats`

### 6.1 Get Seat Availability

- **Method:** GET
- **Endpoint:** `/api/v1/seats/availability?showtimeId=1`
- **Success Status:** 200 OK
- **Description:** Retrieves seat availability for the selected showtime.

**Example Response:**

```json
[
  {
    "showtimeId": 1,
    "seatId": 1,
    "status": "AVAILABLE",
    "holdToken": null,
    "holdExpiresAt": null,
    "bookingId": null,
    "updatedAt": "2026-11-29T17:00:00"
  }
]
```

### 6.2 Hold Seats

- **Method:** POST
- **Endpoint:** `/api/v1/seats/hold`
- **Success Status:** 201 Created
- **Description:** Temporarily holds selected seats for five minutes.

**Request Body:**

```json
{
  "showtimeId": 1,
  "seatIds": [1, 2]
}
```

**Example Response:**

```json
{
  "message": "Seats held successfully for 5 minutes",
  "holdToken": "generated-hold-token"
}
```

### 6.3 Release Held Seats

- **Method:** POST
- **Endpoint:** `/api/v1/seats/release`
- **Success Status:** 200 OK
- **Description:** Releases temporarily held seats using the hold token.

**Request Body:**

```json
{
  "showtimeId": 1,
  "holdToken": "generated-hold-token"
}
```

**Example Response:**

```text
Seats released successfully
```

### 6.4 Confirm Booking

- **Method:** POST
- **Endpoint:** `/api/v1/seats/confirm`
- **Success Status:** 201 Created
- **Description:** Confirms the booking using the held seats and hold token.

**Request Body:**

```json
{
  "customerName": "Ashik",
  "showtimeId": 1,
  "seatIds": [1, 2],
  "holdToken": "generated-hold-token"
}
```

**Example Response:**

```json
{
  "message": "Booking confirmed successfully",
  "bookingId": 1,
  "customerName": "Ashik",
  "movieName": "Kantara 2",
  "seatsBooked": 2,
  "totalAmount": 500
}
```

### 6.5 Get Booked Seat Codes

- **Method:** GET
- **Endpoint:** `/api/v1/seats/bookings/{bookingId}/seat-codes`
- **Example:** `/api/v1/seats/bookings/1/seat-codes`
- **Success Status:** 200 OK
- **Description:** Retrieves the actual seat numbers associated with a booking.

**Example Response:**

```json
[
  "A1",
  "A2"
]
```

---

## 7. Seat Pricing

CineBook uses different pricing based on seat categories.

| Seat Category | Rows | Price per Seat |
|---|---|---:|
| Gold | A, B, C | ₹250 |
| Silver | D, E, F, G, H, I, J | ₹150 |

The total booking amount is calculated according to the selected seats.

---

## 8. Seat Status Management

The seat booking system maintains seat status separately for each showtime.

| Status | Description |
|---|---|
| AVAILABLE | Seat is available for booking |
| HELD | Seat is temporarily reserved |
| BOOKED | Seat has been successfully booked |

- Seats are temporarily held for five minutes.
- Held seats can be released before confirmation.
- Expired holds are eligible for release.
- Confirmed bookings mark the associated seats as booked.
- Cancelling a booking releases its associated seats.

---

## 9. Request Validation

The booking API validates incoming data using Jakarta Bean Validation.

| Field | Validation |
|---|---|
| customerName | Required, maximum 100 characters |
| movieName | Required, maximum 100 characters |
| showDate | Required |
| showTime | Required, HH:mm format |
| seatsBooked | Required, minimum 1 |

**Valid Time Format:** `17:30`

**Invalid Time Format:** `5:30 PM`

The backend calculates the booking amount rather than requiring the client to supply it.

---

## 10. Error Handling

The application uses a global exception handler through `@RestControllerAdvice`.

### 10.1 Validation Failed – 400 Bad Request

**Example Response:**

```json
{
  "status": 400,
  "error": "Validation Failed",
  "messages": {
    "customerName": "Customer name is required",
    "seatsBooked": "At least one seat must be booked"
  }
}
```

### 10.2 Bad Request – 400

**Example Response:**

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid request"
}
```

### 10.3 Resource Not Found – 404

**Example Response:**

```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Booking not found with ID: 100"
}
```

### 10.4 Invalid JSON or Request Data – 400

**Example Response:**

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid request data. Check date, time and JSON formats."
}
```

---

## 11. HTTP Status Codes

| Status Code | Meaning |
|---|---|
| 200 | OK – Request completed successfully |
| 201 | Created – Resource created successfully |
| 204 | No Content – Resource deleted successfully |
| 400 | Bad Request – Invalid request or validation failure |
| 404 | Not Found – Requested resource does not exist |

---

## 12. Running the Application

1. Open the project in Spring Tool Suite (STS).
2. Configure the MySQL database in `application.properties`.
3. Ensure the MySQL server is running.
4. Run the Spring Boot application.
5. Open the frontend in a browser.

**Application URL:** `http://localhost:8080`

**API Base URL:** `http://localhost:8080/api/v1`

---

## 13. Database

The application uses MySQL database `theatre_db`.

Main database tables include:

- `theatrebookings`
- `movies`
- `showtimes`
- `theatre_seats`
- `show_seat_status`

---

## 14. Conclusion

CineBook provides a complete theatre ticket booking workflow, including movie discovery, showtime selection, interactive seat selection, temporary seat holding, booking confirmation, booking management, cancellation, and report generation.

The REST APIs support communication between the frontend and Spring Boot backend while using MySQL for persistent data storage.
