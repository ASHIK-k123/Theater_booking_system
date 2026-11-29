
package com.example.theatre.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import com.example.theatre.entity.Movie;
import com.example.theatre.entity.Showtime;
import com.example.theatre.service.MovieService;

@RestController
@RequestMapping("/api/v1")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    // Fetch all active movies
    @GetMapping("/movies")
    public List<Movie> getAllMovies() {
        return movieService.getAllMovies();
    }

    // Fetch showtimes for selected movie and date
    @GetMapping("/showtimes")
    public List<Showtime> getShowtimes(
            @RequestParam Integer movieId,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate showDate) {

        return movieService.getShowtimes(movieId, showDate);
    }
}
