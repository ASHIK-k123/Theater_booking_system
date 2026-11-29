
package com.example.theatre.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.entity.Showtime;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.entity.TheatreSeat;
import com.example.theatre.repository.ShowSeatStatusRepository;
import com.example.theatre.repository.ShowtimeRepository;
import com.example.theatre.repository.TheatreRepository;
import com.example.theatre.repository.TheatreSeatRepository;

@Service
public class SeatBookingService {

    private final TheatreSeatRepository theatreSeatRepository;
    private final ShowSeatStatusRepository showSeatStatusRepository;
    private final ShowtimeRepository showtimeRepository;
    private final TheatreRepository theatreRepository;

    private static final BigDecimal GOLD_PRICE =
            new BigDecimal("250.00");

    private static final BigDecimal SILVER_PRICE =
            new BigDecimal("150.00");

    public SeatBookingService(
            TheatreSeatRepository theatreSeatRepository,
            ShowSeatStatusRepository showSeatStatusRepository,
            ShowtimeRepository showtimeRepository,
            TheatreRepository theatreRepository) {

        this.theatreSeatRepository = theatreSeatRepository;
        this.showSeatStatusRepository = showSeatStatusRepository;
        this.showtimeRepository = showtimeRepository;
        this.theatreRepository = theatreRepository;
    }

    private BigDecimal getSeatPrice(Integer seatId) {

        TheatreSeat seat = theatreSeatRepository.findById(seatId)
                .orElseThrow(() -> new IllegalStateException(
                        "Seat not found: " + seatId
                ));

        String rowLabel = seat.getRowLabel();

        if ("A".equalsIgnoreCase(rowLabel)
                || "B".equalsIgnoreCase(rowLabel)
                || "C".equalsIgnoreCase(rowLabel)) {
            return GOLD_PRICE;
        }

        if ("D".equalsIgnoreCase(rowLabel)
                || "E".equalsIgnoreCase(rowLabel)
                || "F".equalsIgnoreCase(rowLabel)
                || "G".equalsIgnoreCase(rowLabel)
                || "H".equalsIgnoreCase(rowLabel)
                || "I".equalsIgnoreCase(rowLabel)
                || "J".equalsIgnoreCase(rowLabel)) {
            return SILVER_PRICE;
        }

        throw new IllegalStateException(
                "Invalid seat row: " + rowLabel
        );
        
        
    }

    @Transactional
    public List<ShowSeatStatus> getSeatAvailability(Integer showtimeId) {

        validateShowtime(showtimeId);

        List<ShowSeatStatus> seats =
                showSeatStatusRepository
                        .findByShowtimeIdOrderBySeatIdAsc(showtimeId);

        LocalDateTime now = LocalDateTime.now();

        for (ShowSeatStatus seat : seats) {

            if ("HELD".equals(seat.getStatus())
                    && seat.getHoldExpiresAt() != null
                    && !seat.getHoldExpiresAt().isAfter(now)) {

                seat.setStatus("AVAILABLE");
                seat.setHoldToken(null);
                seat.setHoldExpiresAt(null);
            }
        }

        return showSeatStatusRepository.saveAll(seats);
    }

    @Transactional
    public String holdSeats(
            Integer showtimeId,
            List<Integer> seatIds) {

        validateShowtime(showtimeId);

        if (seatIds == null || seatIds.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select at least one seat"
            );
        }

        if (seatIds.stream().anyMatch(Objects::isNull)
                || seatIds.stream().distinct().count() != seatIds.size()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or duplicate seat selection"
            );
        }

        String holdToken = UUID.randomUUID().toString();

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = now.plusMinutes(5);

        for (Integer seatId : seatIds) {

            ShowSeatStatus seat =
                    showSeatStatusRepository
                            .findSeatForUpdate(showtimeId, seatId)
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Seat not found for this show: " + seatId
                            ));

            if ("HELD".equals(seat.getStatus())
                    && seat.getHoldExpiresAt() != null
                    && !seat.getHoldExpiresAt().isAfter(now)) {

                seat.setStatus("AVAILABLE");
                seat.setHoldToken(null);
                seat.setHoldExpiresAt(null);
            }

            if (!"AVAILABLE".equals(seat.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Seat is not available: " + seatId
                );
            }

            seat.setStatus("HELD");
            seat.setHoldToken(holdToken);
            seat.setHoldExpiresAt(expiry);

            showSeatStatusRepository.save(seat);
        }

        return holdToken;
    }

    @Transactional
    public void releaseSeats(
            Integer showtimeId,
            String holdToken) {

        if (holdToken == null || holdToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hold token is required"
            );
        }

        List<ShowSeatStatus> heldSeats =
                showSeatStatusRepository.findByShowtimeIdAndHoldToken(
                        showtimeId,
                        holdToken
                );

        if (heldSeats.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No seats found for this hold token"
            );
        }

        for (ShowSeatStatus seat : heldSeats) {
            seat.setStatus("AVAILABLE");
            seat.setHoldToken(null);
            seat.setHoldExpiresAt(null);
        }

        showSeatStatusRepository.saveAll(heldSeats);
    }

    @Transactional
    public TheatreBooking confirmBooking(
            String customerName,
            Integer showtimeId,
            List<Integer> seatIds,
            String holdToken) {

        if (customerName == null || customerName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer name is required"
            );
        }

        if (holdToken == null || holdToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hold token is required"
            );
        }

        if (seatIds == null || seatIds.isEmpty()
                || seatIds.stream().anyMatch(Objects::isNull)
                || seatIds.stream().distinct().count() != seatIds.size()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid seat selection"
            );
        }

        Showtime showtime = validateShowtime(showtimeId);

        List<ShowSeatStatus> heldSeats =
                showSeatStatusRepository.findHeldSeatsForUpdate(
                        showtimeId,
                        holdToken
                );

        Set<Integer> requestedIds = new HashSet<>(seatIds);
        Set<Integer> heldIds = new HashSet<>();

        for (ShowSeatStatus seat : heldSeats) {
            heldIds.add(seat.getSeatId());
        }

        if (heldSeats.isEmpty() || !heldIds.equals(requestedIds)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seat hold is invalid or does not match your selection"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        for (ShowSeatStatus seat : heldSeats) {

            if (!"HELD".equals(seat.getStatus())
                    || seat.getHoldExpiresAt() == null
                    || !seat.getHoldExpiresAt().isAfter(now)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Your seat hold has expired"
                );
            }
        }

        TheatreBooking booking = new TheatreBooking();

        booking.setCustomerName(customerName.trim());
        booking.setMovieName(showtime.getMovie().getMovieName());
        booking.setShowDate(showtime.getShowDate());
        booking.setShowTime(showtime.getShowTime());
        booking.setSeatsBooked(heldSeats.size());

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (ShowSeatStatus seat : heldSeats) {
            totalAmount = totalAmount.add(
                    getSeatPrice(seat.getSeatId())
            );
        }

        booking.setTotalAmount(totalAmount);

        TheatreBooking savedBooking =
                theatreRepository.save(booking);

        for (ShowSeatStatus seat : heldSeats) {

            seat.setStatus("BOOKED");
            seat.setBookingId(savedBooking.getBookingID());
            seat.setHoldToken(null);
            seat.setHoldExpiresAt(null);
        }

        showSeatStatusRepository.saveAll(heldSeats);

        return savedBooking;
    }

    private Showtime validateShowtime(Integer showtimeId) {

        Showtime showtime = showtimeRepository.findById(showtimeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Showtime not found"
                ));

        if (!showtime.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This showtime is inactive"
            );
        }

        return showtime;
    }
    

public List<String> getBookedSeatCodes(Integer bookingId) {
    return showSeatStatusRepository.findSeatCodesByBookingId(bookingId);
}

}
