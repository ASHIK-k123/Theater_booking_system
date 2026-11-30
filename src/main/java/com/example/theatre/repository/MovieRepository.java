
package com.example.theatre.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.theatre.entity.Movie;

public interface MovieRepository extends JpaRepository<Movie, Integer> {

    List<Movie> findByActiveTrue();
}
