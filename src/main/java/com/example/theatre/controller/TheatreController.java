
package com.example.theatre.controller;

import java.time.LocalDate;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.service.TheatreService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/theatre-bookings")
public class TheatreController {

    private final TheatreService theatreService;

    public TheatreController(TheatreService theatreService) {
        this.theatreService = theatreService;
    }

    // 1. Add a new booking
    @PostMapping
    public ResponseEntity<TheatreBookingDTO> addBooking(
            @Valid @RequestBody TheatreBookingDTO bookingDTO) {

        TheatreBookingDTO savedBooking =
                theatreService.addBooking(bookingDTO);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedBooking);
    }

    // 2. Get all bookings
    @GetMapping
    public ResponseEntity<List<TheatreBookingDTO>> getAllBookings() {

        List<TheatreBookingDTO> bookings =
                theatreService.getAllBookings();

        return ResponseEntity.ok(bookings);
    }

    // 3. Get booking by ID
    @GetMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> getBookingById(
            @PathVariable Integer id) {

        TheatreBookingDTO booking =
                theatreService.getBookingById(id);

        return ResponseEntity.ok(booking);
    }

    // 4. Update booking
    @PutMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> updateBooking(
            @PathVariable Integer id,
            @Valid @RequestBody TheatreBookingDTO bookingDTO) {

        TheatreBookingDTO updatedBooking =
                theatreService.updateBooking(id, bookingDTO);

        return ResponseEntity.ok(updatedBooking);
    }

    // 5. Cancel booking
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelBooking(
            @PathVariable Integer id) {

        theatreService.cancelBooking(id);

        return ResponseEntity.noContent().build();
    }

    // 6. Get bookings by show date
    @GetMapping("/reports/date")
    public ResponseEntity<List<TheatreBookingDTO>> getBookingsByDate(
            @RequestParam LocalDate showDate) {

        List<TheatreBookingDTO> bookings =
                theatreService.getBookingsByDate(showDate);

        return ResponseEntity.ok(bookings);
    }

    // 7. Get bookings by movie name
    @GetMapping("/reports/movie")
    public ResponseEntity<List<TheatreBookingDTO>> getBookingsByMovie(
            @RequestParam String movieName) {

        List<TheatreBookingDTO> bookings =
                theatreService.getBookingsByMovie(movieName);

        return ResponseEntity.ok(bookings);
    }

    // 8. Get bookings by customer name
    @GetMapping("/reports/customer")
    public ResponseEntity<List<TheatreBookingDTO>> getBookingsByCustomer(
            @RequestParam String customerName) {

        List<TheatreBookingDTO> bookings =
                theatreService.getBookingsByCustomer(customerName);

        return ResponseEntity.ok(bookings);
    }
}
