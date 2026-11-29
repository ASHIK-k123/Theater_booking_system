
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

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.repository.TheatreRepository;

@Service
public class TheatreServiceImpl implements TheatreService {

    private final TheatreRepository theatreRepository;

    private static final BigDecimal UNIT_PRICE = new BigDecimal("150.00");

    private static final DateTimeFormatter TIME_FORMATTER =
            new DateTimeFormatterBuilder()
                    .appendPattern("HH:mm")
                    .toFormatter(Locale.ROOT)
                    .withResolverStyle(ResolverStyle.STRICT);

    public TheatreServiceImpl(TheatreRepository theatreRepository) {
        this.theatreRepository = theatreRepository;
    }

    // Add a new booking
    @Override
    public TheatreBookingDTO addBooking(TheatreBookingDTO bookingDTO) {

        validateBooking(bookingDTO);

        TheatreBooking booking = new TheatreBooking();

        booking.setCustomerName(bookingDTO.getCustomerName());
        booking.setMovieName(bookingDTO.getMovieName());
        booking.setShowDate(bookingDTO.getShowDate());
        booking.setShowTime(bookingDTO.getShowTime());
        booking.setSeatsBooked(bookingDTO.getSeatsBooked());

        BigDecimal totalAmount = UNIT_PRICE.multiply(
                BigDecimal.valueOf(bookingDTO.getSeatsBooked()));

        booking.setTotalAmount(totalAmount);

        TheatreBooking savedBooking = theatreRepository.save(booking);

        return convertToDTO(savedBooking);
    }

    // Display all bookings
    @Override
    public List<TheatreBookingDTO> getAllBookings() {

        return theatreRepository.findAll()
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // Get booking by ID
    @Override
    public TheatreBookingDTO getBookingById(Integer id) {

        TheatreBooking booking = theatreRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Booking not found with ID: " + id));

        return convertToDTO(booking);
    }

    // Update existing booking
    @Override
    public TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO bookingDTO) {

        validateBooking(bookingDTO);

        TheatreBooking booking = theatreRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Booking not found with ID: " + id));

        booking.setCustomerName(bookingDTO.getCustomerName());
        booking.setMovieName(bookingDTO.getMovieName());
        booking.setShowDate(bookingDTO.getShowDate());
        booking.setShowTime(bookingDTO.getShowTime());
        booking.setSeatsBooked(bookingDTO.getSeatsBooked());

        BigDecimal totalAmount = UNIT_PRICE.multiply(
                BigDecimal.valueOf(bookingDTO.getSeatsBooked()));

        booking.setTotalAmount(totalAmount);

        TheatreBooking updatedBooking = theatreRepository.save(booking);

        return convertToDTO(updatedBooking);
    }

    // Cancel booking
    @Override
    public void cancelBooking(Integer id) {

        TheatreBooking booking = theatreRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Booking not found with ID: " + id));

        theatreRepository.delete(booking);
    }

    // Get bookings by date
    @Override
    public List<TheatreBookingDTO> getBookingsByDate(LocalDate showDate) {

        return theatreRepository.findByShowDate(showDate)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // Get bookings by movie name
    @Override
    public List<TheatreBookingDTO> getBookingsByMovie(String movieName) {

        return theatreRepository.findByMovieNameIgnoreCase(movieName)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // Get bookings by customer name
    @Override
    public List<TheatreBookingDTO> getBookingsByCustomer(String customerName) {

        return theatreRepository.findByCustomerNameIgnoreCase(customerName)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // Validate booking details
    private void validateBooking(TheatreBookingDTO bookingDTO) {

        if (bookingDTO == null) {
            throw new IllegalArgumentException("Booking details cannot be null");
        }

        if (bookingDTO.getCustomerName() == null ||
                bookingDTO.getCustomerName().isBlank()) {
            throw new IllegalArgumentException("Customer name is required");
        }

        if (bookingDTO.getMovieName() == null ||
                bookingDTO.getMovieName().isBlank()) {
            throw new IllegalArgumentException("Movie name is required");
        }

        if (bookingDTO.getShowDate() == null) {
            throw new IllegalArgumentException("Show date is required");
        }

        if (bookingDTO.getSeatsBooked() == null ||
                bookingDTO.getSeatsBooked() <= 0) {
            throw new IllegalArgumentException("Seats booked must be greater than zero");
        }

        try {
            if (bookingDTO.getShowTime() == null) {
                throw new DateTimeParseException(
                        "Show time is required", "", 0);
            }

            LocalTime.parse(bookingDTO.getShowTime(), TIME_FORMATTER);

        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException(
                    "Invalid show time. Use HH:mm format (example: 18:30)");
        }
    }

    // Convert Entity to DTO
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
