
package com.example.theatre.repository;

import java.util.List;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.entity.ShowSeatStatusId;
import java.time.LocalDateTime;
import jakarta.persistence.LockModeType;

public interface ShowSeatStatusRepository
        extends JpaRepository<ShowSeatStatus, ShowSeatStatusId> {

    List<ShowSeatStatus> findByShowtimeIdOrderBySeatIdAsc(Integer showtimeId);
    
    List<ShowSeatStatus> findByBookingId(Integer bookingId);
    
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s FROM ShowSeatStatus s
        WHERE s.status = 'HELD'
        AND s.holdExpiresAt <= :now
        """)
    List<ShowSeatStatus> findExpiredHeldSeatsForUpdate(
            @Param("now") LocalDateTime now
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ShowSeatStatus s WHERE s.showtimeId = :showtimeId AND s.seatId = :seatId")
    Optional<ShowSeatStatus> findSeatForUpdate(
            @Param("showtimeId") Integer showtimeId,
            @Param("seatId") Integer seatId
    );

    List<ShowSeatStatus> findByShowtimeIdAndStatus(
            Integer showtimeId,
            String status
    );
    
    List<ShowSeatStatus> findByShowtimeIdAndHoldToken(
            Integer showtimeId,
            String holdToken
    );
    
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s FROM ShowSeatStatus s
        WHERE s.showtimeId = :showtimeId
        AND s.holdToken = :holdToken
        ORDER BY s.seatId
        """)
    List<ShowSeatStatus> findHeldSeatsForUpdate(
            @Param("showtimeId") Integer showtimeId,
            @Param("holdToken") String holdToken
    );
    

@Query("""
    SELECT seat.seatCode
    FROM ShowSeatStatus status
    JOIN TheatreSeat seat ON seat.seatId = status.seatId
    WHERE status.bookingId = :bookingId
    ORDER BY seat.rowLabel ASC, seat.seatNumber ASC
    """)
List<String> findSeatCodesByBookingId(
        @Param("bookingId") Integer bookingId
);

}
