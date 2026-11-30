
package com.example.theatre.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.theatre.entity.TheatreSeat;

public interface TheatreSeatRepository
        extends JpaRepository<TheatreSeat, Integer> {

    List<TheatreSeat> findAllByOrderByRowLabelAscSeatNumberAsc();
}
