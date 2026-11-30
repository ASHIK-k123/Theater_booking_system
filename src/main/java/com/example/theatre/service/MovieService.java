
package com.example.theatre.service;

import java.time.LocalDate;
import java.util.List;

import com.example.theatre.entity.Movie;
import com.example.theatre.entity.Showtime;

public interface MovieService {

    List<Movie> getAllMovies();

    List<Showtime> getShowtimes(Integer movieId, LocalDate showDate);
}
