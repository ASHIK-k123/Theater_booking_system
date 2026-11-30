
package com.example.theatre.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.service.SeatBookingService;

@RestController
@RequestMapping("/api/v1/seats")
public class SeatBookingController {

    private final SeatBookingService seatBookingService;

    public SeatBookingController(SeatBookingService seatBookingService) {
        this.seatBookingService = seatBookingService;
    }

    @GetMapping("/availability")
    public List<ShowSeatStatus> getSeatAvailability(
            @RequestParam Integer showtimeId) {

        return seatBookingService.getSeatAvailability(showtimeId);
    }

    @PostMapping("/hold")
    @ResponseStatus(HttpStatus.CREATED)
    public HoldResponse holdSeats(@RequestBody HoldRequest request) {

        String token = seatBookingService.holdSeats(
                request.getShowtimeId(),
                request.getSeatIds()
        );

        return new HoldResponse(
                "Seats held successfully for 5 minutes",
                token
        );
    }

    @PostMapping("/release")
    public String releaseSeats(@RequestBody ReleaseRequest request) {

        seatBookingService.releaseSeats(
                request.getShowtimeId(),
                request.getHoldToken()
        );

        return "Seats released successfully";
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.CREATED)
    public ConfirmResponse confirmBooking(
            @RequestBody ConfirmRequest request) {

        TheatreBooking booking = seatBookingService.confirmBooking(
                request.getCustomerName(),
                request.getShowtimeId(),
                request.getSeatIds(),
                request.getHoldToken()
        );

        return new ConfirmResponse(
                "Booking confirmed successfully",
                booking.getBookingID(),
                booking.getCustomerName(),
                booking.getMovieName(),
                booking.getSeatsBooked(),
                booking.getTotalAmount()
        );
    }

    public static class HoldRequest {

        private Integer showtimeId;
        private List<Integer> seatIds;

        public Integer getShowtimeId() {
            return showtimeId;
        }

        public void setShowtimeId(Integer showtimeId) {
            this.showtimeId = showtimeId;
        }

        public List<Integer> getSeatIds() {
            return seatIds;
        }

        public void setSeatIds(List<Integer> seatIds) {
            this.seatIds = seatIds;
        }
    }

    public static class ReleaseRequest {

        private Integer showtimeId;
        private String holdToken;

        public Integer getShowtimeId() {
            return showtimeId;
        }

        public void setShowtimeId(Integer showtimeId) {
            this.showtimeId = showtimeId;
        }

        public String getHoldToken() {
            return holdToken;
        }

        public void setHoldToken(String holdToken) {
            this.holdToken = holdToken;
        }
    }

    public static class ConfirmRequest {

        private String customerName;
        private Integer showtimeId;
        private List<Integer> seatIds;
        private String holdToken;

        public String getCustomerName() {
            return customerName;
        }

        public void setCustomerName(String customerName) {
            this.customerName = customerName;
        }

        public Integer getShowtimeId() {
            return showtimeId;
        }

        public void setShowtimeId(Integer showtimeId) {
            this.showtimeId = showtimeId;
        }

        public List<Integer> getSeatIds() {
            return seatIds;
        }

        public void setSeatIds(List<Integer> seatIds) {
            this.seatIds = seatIds;
        }

        public String getHoldToken() {
            return holdToken;
        }

        public void setHoldToken(String holdToken) {
            this.holdToken = holdToken;
        }
    }

    public static class HoldResponse {

        private String message;
        private String holdToken;

        public HoldResponse(String message, String holdToken) {
            this.message = message;
            this.holdToken = holdToken;
        }

        public String getMessage() {
            return message;
        }

        public String getHoldToken() {
            return holdToken;
        }
    }

    public static class ConfirmResponse {

        private String message;
        private Integer bookingId;
        private String customerName;
        private String movieName;
        private Integer seatsBooked;
        private BigDecimal totalAmount;

        public ConfirmResponse(
                String message,
                Integer bookingId,
                String customerName,
                String movieName,
                Integer seatsBooked,
                BigDecimal totalAmount) {

            this.message = message;
            this.bookingId = bookingId;
            this.customerName = customerName;
            this.movieName = movieName;
            this.seatsBooked = seatsBooked;
            this.totalAmount = totalAmount;
        }

        public String getMessage() {
            return message;
        }

        public Integer getBookingId() {
            return bookingId;
        }

        public String getCustomerName() {
            return customerName;
        }

        public String getMovieName() {
            return movieName;
        }

        public Integer getSeatsBooked() {
            return seatsBooked;
        }

        public BigDecimal getTotalAmount() {
            return totalAmount;
        }
    }
    

@GetMapping("/bookings/{bookingId}/seat-codes")
public List<String> getBookedSeatCodes(
        @PathVariable Integer bookingId) {

    return seatBookingService.getBookedSeatCodes(bookingId);
}

}
