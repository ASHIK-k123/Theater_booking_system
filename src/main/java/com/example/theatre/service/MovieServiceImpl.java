
package com.example.theatre.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.theatre.entity.Movie;
import com.example.theatre.entity.Showtime;
import com.example.theatre.repository.MovieRepository;
import com.example.theatre.repository.ShowtimeRepository;

@Service
public class MovieServiceImpl implements MovieService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final MovieRepository movieRepository;
    private final ShowtimeRepository showtimeRepository;

    public MovieServiceImpl(
            MovieRepository movieRepository,
            ShowtimeRepository showtimeRepository) {

        this.movieRepository = movieRepository;
        this.showtimeRepository = showtimeRepository;
    }

    @Override
    public List<Movie> getAllMovies() {
        return movieRepository.findByActiveTrue();
    }

    @Override
    public List<Showtime> getShowtimes(Integer movieId, LocalDate showDate) {

        LocalDate today = LocalDate.now(ZONE);

        if (showDate.isBefore(today)) {
            return List.of();
        }

        List<Showtime> showtimes =
                showtimeRepository.findByMovieMovieIdAndShowDateAndActiveTrue(
                        movieId, showDate
                );

        if (showDate.isAfter(today)) {
            return showtimes;
        }

        LocalTime now = LocalTime.now(ZONE);

        return showtimes.stream()
                .filter(showtime ->
                        LocalTime.parse(showtime.getShowTime()).isAfter(now))
                .toList();
    }
}
