
package com.example.theatre.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.repository.TheatreRepository;
import org.springframework.transaction.annotation.Transactional;

import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.repository.ShowSeatStatusRepository;

@Service
@Transactional
public class TheatreServiceImpl implements TheatreService {

	private final TheatreRepository theatreRepository;
	private final ShowSeatStatusRepository showSeatStatusRepository;

    private static final BigDecimal UNIT_PRICE = new BigDecimal("150.00");

    private static final DateTimeFormatter TIME_FORMATTER =
            new DateTimeFormatterBuilder()
                    .appendPattern("HH:mm")
                    .toFormatter(Locale.ROOT)
                    .withResolverStyle(ResolverStyle.STRICT);

    public TheatreServiceImpl(
            TheatreRepository theatreRepository,
            ShowSeatStatusRepository showSeatStatusRepository) {

        this.theatreRepository = theatreRepository;
        this.showSeatStatusRepository = showSeatStatusRepository;
    }

    @Override
    public TheatreBookingDTO addBooking(TheatreBookingDTO bookingDTO) {

        validateBooking(bookingDTO);

        TheatreBooking booking = new TheatreBooking();

        booking.setCustomerName(bookingDTO.getCustomerName().trim());
        booking.setMovieName(bookingDTO.getMovieName().trim());
        booking.setShowDate(bookingDTO.getShowDate());
        booking.setShowTime(bookingDTO.getShowTime());
        booking.setSeatsBooked(bookingDTO.getSeatsBooked());

        BigDecimal totalAmount = UNIT_PRICE.multiply(
                BigDecimal.valueOf(bookingDTO.getSeatsBooked()));

        booking.setTotalAmount(totalAmount);

        TheatreBooking savedBooking = theatreRepository.save(booking);

        return convertToDTO(savedBooking);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getAllBookings() {

        return theatreRepository.findAll()
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TheatreBookingDTO getBookingById(Integer id) {

        TheatreBooking booking = theatreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Booking not found with ID: " + id));

        return convertToDTO(booking);
    }


@Override
public TheatreBookingDTO updateBooking(Integer id,
        TheatreBookingDTO bookingDTO) {

    validateBooking(bookingDTO);

    TheatreBooking booking = theatreRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                    "Booking not found with ID: " + id));

    List<String> bookedSeatCodes =
            showSeatStatusRepository.findSeatCodesByBookingId(id);

    if (bookedSeatCodes.isEmpty()) {
        throw new IllegalArgumentException(
                "No assigned seats found for this booking.");
    }

    if (bookedSeatCodes.size() != bookingDTO.getSeatsBooked()) {
        throw new IllegalArgumentException(
                "The number of seats cannot be changed without updating seat assignments.");
    }

    BigDecimal totalAmount = bookedSeatCodes.stream()
            .map(seatCode -> {
                String row = seatCode.substring(0, 1);

                if (row.equals("A") || row.equals("B") || row.equals("C")) {
                    return BigDecimal.valueOf(250);
                }

                if (row.matches("[D-J]")) {
                    return BigDecimal.valueOf(150);
                }

                throw new IllegalArgumentException(
                        "Invalid seat code: " + seatCode);
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);

    booking.setCustomerName(bookingDTO.getCustomerName().trim());
    booking.setMovieName(bookingDTO.getMovieName().trim());
    booking.setShowDate(bookingDTO.getShowDate());
    booking.setShowTime(bookingDTO.getShowTime());
    booking.setSeatsBooked(bookingDTO.getSeatsBooked());
    booking.setTotalAmount(totalAmount);

    TheatreBooking updatedBooking = theatreRepository.save(booking);

    return convertToDTO(updatedBooking);
}

    @Override
    @Transactional
    public void cancelBooking(Integer id) {

        TheatreBooking booking = theatreRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Booking not found with ID: " + id
                        )
                );

        List<ShowSeatStatus> bookedSeats =
                showSeatStatusRepository.findByBookingId(id);

        for (ShowSeatStatus seat : bookedSeats) {

            seat.setStatus("AVAILABLE");
            seat.setBookingId(null);
            seat.setHoldToken(null);
            seat.setHoldExpiresAt(null);
        }

        showSeatStatusRepository.saveAll(bookedSeats);

        theatreRepository.delete(booking);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getBookingsByDate(LocalDate showDate) {

        if (showDate == null) {
            throw new IllegalArgumentException("Show date is required");
        }

        return theatreRepository.findByShowDate(showDate)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getBookingsByMovie(String movieName) {

        if (movieName == null || movieName.isBlank()) {
            throw new IllegalArgumentException("Movie name is required");
        }

        return theatreRepository.findByMovieNameIgnoreCase(movieName.trim())
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getBookingsByCustomer(String customerName) {

        if (customerName == null || customerName.isBlank()) {
            throw new IllegalArgumentException("Customer name is required");
        }

        return theatreRepository.findByCustomerNameIgnoreCase(customerName.trim())
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private void validateBooking(TheatreBookingDTO bookingDTO) {

        if (bookingDTO == null) {
            throw new IllegalArgumentException(
                    "Booking details cannot be null");
        }

        if (bookingDTO.getCustomerName() == null ||
                bookingDTO.getCustomerName().isBlank()) {
            throw new IllegalArgumentException(
                    "Customer name is required");
        }

        if (bookingDTO.getCustomerName().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Customer name cannot exceed 100 characters");
        }

        if (bookingDTO.getMovieName() == null ||
                bookingDTO.getMovieName().isBlank()) {
            throw new IllegalArgumentException(
                    "Movie name is required");
        }

        if (bookingDTO.getMovieName().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Movie name cannot exceed 100 characters");
        }

        if (bookingDTO.getShowDate() == null) {
            throw new IllegalArgumentException(
                    "Show date is required");
        }

        if (bookingDTO.getSeatsBooked() == null ||
                bookingDTO.getSeatsBooked() <= 0) {
            throw new IllegalArgumentException(
                    "Seats booked must be greater than zero");
        }

        try {
            if (bookingDTO.getShowTime() == null ||
                    bookingDTO.getShowTime().isBlank()) {
                throw new DateTimeParseException(
                        "Show time is required", "", 0);
            }

            LocalTime.parse(
                    bookingDTO.getShowTime().trim(),
                    TIME_FORMATTER);

        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException(
                    "Invalid show time. Use HH:mm format (example: 18:30)");
        }
    }

    private TheatreBookingDTO convertToDTO(TheatreBooking booking) {

        TheatreBookingDTO dto = new TheatreBookingDTO();

        dto.setBookingID(booking.getBookingID());
        dto.setCustomerName(booking.getCustomerName());
        dto.setMovieName(booking.getMovieName());
        dto.setShowDate(booking.getShowDate());
        dto.setShowTime(booking.getShowTime());
        dto.setSeatsBooked(booking.getSeatsBooked());
        dto.setTotalAmount(booking.getTotalAmount());

        return dto;
    }
}
