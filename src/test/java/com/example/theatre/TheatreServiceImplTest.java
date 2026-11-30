
package com.example.theatre;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.theatre.dto.TheatreBookingDTO;
import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.entity.TheatreBooking;
import com.example.theatre.exception.ResourceNotFoundException;
import com.example.theatre.repository.ShowSeatStatusRepository;
import com.example.theatre.repository.TheatreRepository;
import com.example.theatre.service.TheatreServiceImpl;

@ExtendWith(MockitoExtension.class)
class TheatreServiceImplTest {

    @Mock
    private TheatreRepository theatreRepository;

    @Mock
    private ShowSeatStatusRepository showSeatStatusRepository;

    @InjectMocks
    private TheatreServiceImpl theatreService;

    private TheatreBookingDTO createDTO() {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setCustomerName("Ashik");
        dto.setMovieName("Kantara 2");
        dto.setShowDate(LocalDate.of(2026, 11, 30));
        dto.setShowTime("17:30");
        dto.setSeatsBooked(2);
        return dto;
    }

    private TheatreBooking createBooking() {
        TheatreBooking booking = new TheatreBooking();
        booking.setBookingID(1);
        booking.setCustomerName("Ashik");
        booking.setMovieName("Kantara 2");
        booking.setShowDate(LocalDate.of(2026, 11, 30));
        booking.setShowTime("17:30");
        booking.setSeatsBooked(2);
        booking.setTotalAmount(new BigDecimal("300.00"));
        return booking;
    }

    @Test
    void addBookingShouldCalculateTotalAmount() {
        TheatreBooking saved = createBooking();

        when(theatreRepository.save(any(TheatreBooking.class)))
                .thenReturn(saved);

        TheatreBookingDTO result =
                theatreService.addBooking(createDTO());

        assertEquals("Ashik", result.getCustomerName());
        assertEquals(new BigDecimal("300.00"), result.getTotalAmount());

        verify(theatreRepository).save(any(TheatreBooking.class));
    }

    @Test
    void addBookingShouldRejectInvalidSeats() {
        TheatreBookingDTO dto = createDTO();
        dto.setSeatsBooked(0);

        assertThrows(IllegalArgumentException.class,
                () -> theatreService.addBooking(dto));

        verify(theatreRepository, never()).save(any());
    }

    @Test
    void addBookingShouldRejectInvalidTime() {
        TheatreBookingDTO dto = createDTO();
        dto.setShowTime("5:30 PM");

        assertThrows(IllegalArgumentException.class,
                () -> theatreService.addBooking(dto));

        verify(theatreRepository, never()).save(any());
    }

    @Test
    void getBookingByIdShouldReturnBooking() {
        when(theatreRepository.findById(1))
                .thenReturn(Optional.of(createBooking()));

        TheatreBookingDTO result =
                theatreService.getBookingById(1);

        assertEquals(1, result.getBookingID());
        assertEquals("Ashik", result.getCustomerName());
    }

    @Test
    void getBookingByIdShouldThrowWhenNotFound() {
        when(theatreRepository.findById(100))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> theatreService.getBookingById(100));
    }

    @Test
    void updateBookingShouldCalculateGoldSeatAmount() {
        TheatreBooking existing = createBooking();

        when(theatreRepository.findById(1))
                .thenReturn(Optional.of(existing));

        when(showSeatStatusRepository.findSeatCodesByBookingId(1))
                .thenReturn(List.of("A1", "A2"));

        when(theatreRepository.save(any(TheatreBooking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TheatreBookingDTO result =
                theatreService.updateBooking(1, createDTO());

        assertEquals(new BigDecimal("500"), result.getTotalAmount());
    }

    @Test
    void cancelBookingShouldReleaseSeats() {
        TheatreBooking booking = createBooking();

        ShowSeatStatus seat = new ShowSeatStatus();
        seat.setStatus("BOOKED");
        seat.setBookingId(1);
        seat.setHoldToken("token");
        
        when(theatreRepository.findById(1))
                .thenReturn(Optional.of(booking));

        when(showSeatStatusRepository.findByBookingId(1))
                .thenReturn(List.of(seat));

        theatreService.cancelBooking(1);

        assertEquals("AVAILABLE", seat.getStatus());
        assertNull(seat.getBookingId());
        assertNull(seat.getHoldToken());

        verify(showSeatStatusRepository).saveAll(anyList());
        verify(theatreRepository).delete(booking);
    }

    @Test
    void cancelBookingShouldThrowWhenNotFound() {
        when(theatreRepository.findById(100))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> theatreService.cancelBooking(100));

        verify(theatreRepository, never()).delete(any());
    }

    @Test
    void getAllBookingsShouldReturnBookings() {
        when(theatreRepository.findAll())
                .thenReturn(List.of(createBooking()));

        List<TheatreBookingDTO> result =
                theatreService.getAllBookings();

        assertEquals(1, result.size());
        assertEquals("Ashik", result.get(0).getCustomerName());
    }
}
