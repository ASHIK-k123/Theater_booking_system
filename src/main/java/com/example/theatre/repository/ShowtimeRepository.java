
package com.example.theatre.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.theatre.entity.Showtime;

public interface ShowtimeRepository extends JpaRepository<Showtime, Integer> {

    List<Showtime> findByMovieMovieIdAndShowDateAndActiveTrue(
            Integer movieId, LocalDate showDate
    );

    List<Showtime> findByShowDateAndActiveTrue(LocalDate showDate);
}
