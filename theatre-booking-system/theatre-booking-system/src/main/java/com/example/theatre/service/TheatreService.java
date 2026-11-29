
package com.example.theatre.service;

import java.time.LocalDate;
import java.util.List;

import com.example.theatre.dto.TheatreBookingDTO;

public interface TheatreService {

    TheatreBookingDTO addBooking(TheatreBookingDTO bookingDTO);

    List<TheatreBookingDTO> getAllBookings();

    TheatreBookingDTO getBookingById(Integer id);

    TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO bookingDTO);

    void cancelBooking(Integer id);

    List<TheatreBookingDTO> getBookingsByDate(LocalDate showDate);

    List<TheatreBookingDTO> getBookingsByMovie(String movieName);

    List<TheatreBookingDTO> getBookingsByCustomer(String customerName);
}
