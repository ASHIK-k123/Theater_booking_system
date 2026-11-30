
package com.example.theatre.scheduler;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.repository.ShowSeatStatusRepository;

@Component
public class SeatHoldScheduler {

    private final ShowSeatStatusRepository showSeatStatusRepository;

    public SeatHoldScheduler(
            ShowSeatStatusRepository showSeatStatusRepository) {
        this.showSeatStatusRepository = showSeatStatusRepository;
    }

    @Scheduled(fixedDelay = 30000)
    @Transactional
    public void releaseExpiredSeats() {

        List<ShowSeatStatus> expiredSeats =
                showSeatStatusRepository.findExpiredHeldSeatsForUpdate(
                        LocalDateTime.now()
                );

        if (expiredSeats.isEmpty()) {
            return;
        }

        for (ShowSeatStatus seat : expiredSeats) {
            seat.setStatus("AVAILABLE");
            seat.setHoldToken(null);
            seat.setHoldExpiresAt(null);
        }

        showSeatStatusRepository.saveAll(expiredSeats);
    }
}
