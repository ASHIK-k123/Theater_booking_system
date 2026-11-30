
package com.example.theatre.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.theatre.entity.Movie;
import com.example.theatre.entity.ShowSeatStatus;
import com.example.theatre.entity.Showtime;
import com.example.theatre.entity.TheatreSeat;
import com.example.theatre.repository.MovieRepository;
import com.example.theatre.repository.ShowSeatStatusRepository;
import com.example.theatre.repository.ShowtimeRepository;
import com.example.theatre.repository.TheatreSeatRepository;

@Service
public class DailyShowtimeScheduler {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("HH:mm");

    private static final int SCHEDULE_DAYS = 10;

    private static final int SHOWS_PER_DAY = 3;

    private final MovieRepository movieRepository;
    private final ShowtimeRepository showtimeRepository;
    private final TheatreSeatRepository theatreSeatRepository;
    private final ShowSeatStatusRepository showSeatStatusRepository;

    public DailyShowtimeScheduler(
            MovieRepository movieRepository,
            ShowtimeRepository showtimeRepository,
            TheatreSeatRepository theatreSeatRepository,
            ShowSeatStatusRepository showSeatStatusRepository) {

        this.movieRepository = movieRepository;
        this.showtimeRepository = showtimeRepository;
        this.theatreSeatRepository = theatreSeatRepository;
        this.showSeatStatusRepository = showSeatStatusRepository;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void generateScheduleOnStartup() {
        generateNextTenDays();
    }

    @Scheduled(cron = "0 1 0 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void generateScheduleAtMidnight() {
        generateNextTenDays();
    }

    private void generateNextTenDays() {

        LocalDate today = LocalDate.now(ZONE);

        for (int day = 0; day < SCHEDULE_DAYS; day++) {
            LocalDate date = today.plusDays(day);
            generateDailySchedule(date);
        }

        System.out.println(
                "10-day rolling showtime schedule checked successfully."
        );
    }

    private void generateDailySchedule(LocalDate date) {

        List<Movie> activeMovies = movieRepository.findByActiveTrue();

        List<TheatreSeat> seats =
                theatreSeatRepository.findAllByOrderByRowLabelAscSeatNumberAsc();

        if (activeMovies.isEmpty() || seats.isEmpty()) {
            return;
        }

        Map<String, Movie> uniqueMovies = new LinkedHashMap<>();

        for (Movie movie : activeMovies) {

            String movieName = movie.getMovieName()
                    .trim()
                    .toLowerCase();

            uniqueMovies.putIfAbsent(movieName, movie);
        }

        List<Showtime> existingShowtimes =
                showtimeRepository.findByShowDateAndActiveTrue(date);

        Set<LocalTime> usedTimes = new HashSet<>();

        Map<Integer, List<LocalTime>> movieTimes = new LinkedHashMap<>();

        for (Showtime existing : existingShowtimes) {

            LocalTime time = LocalTime.parse(
                    existing.getShowTime().substring(0, 5),
                    TIME_FORMAT
            );

            usedTimes.add(time);

            Integer movieId = existing.getMovie().getMovieId();

            movieTimes.computeIfAbsent(
                    movieId,
                    key -> new ArrayList<>()
            ).add(time);
        }

        LocalTime currentTime = LocalTime.now(ZONE);

        int newShowtimes = 0;
        int newSeatRecords = 0;

        for (Movie movie : uniqueMovies.values()) {

            Integer movieId = movie.getMovieId();

            List<LocalTime> existingTimes =
                    movieTimes.getOrDefault(
                            movieId,
                            new ArrayList<>()
                    );

            for (int period = 0; period < SHOWS_PER_DAY; period++) {

                int startMinute = period * 480;
                int endMinute = (period + 1) * 480;

                boolean periodAlreadyScheduled = existingTimes.stream()
                        .anyMatch(time ->
                                time.getHour() * 60 + time.getMinute() >= startMinute
                                && time.getHour() * 60 + time.getMinute() < endMinute
                        );

                if (periodAlreadyScheduled) {
                    continue;
                }

                int adjustedStartMinute = startMinute;

                if (date.equals(LocalDate.now(ZONE))) {

                    int currentMinute =
                            currentTime.getHour() * 60
                                    + currentTime.getMinute();

                    adjustedStartMinute = Math.max(
                            startMinute,
                            currentMinute + 1
                    );
                }

                if (adjustedStartMinute >= endMinute) {
                    continue;
                }

                LocalTime selectedTime = null;

                for (int attempt = 0; attempt < 2000; attempt++) {

                    int randomMinute = ThreadLocalRandom.current()
                            .nextInt(adjustedStartMinute, endMinute);

                    LocalTime candidate = LocalTime.of(
                            randomMinute / 60,
                            randomMinute % 60
                    );

                    if (usedTimes.add(candidate)) {
                        selectedTime = candidate;
                        break;
                    }
                }

                if (selectedTime == null) {
                    continue;
                }

                Showtime showtime = new Showtime();
                showtime.setMovie(movie);
                showtime.setShowDate(date);
                showtime.setShowTime(
                        selectedTime.format(TIME_FORMAT)
                );
                showtime.setActive(true);

                Showtime savedShowtime =
                        showtimeRepository.save(showtime);

                List<ShowSeatStatus> seatStatuses = new ArrayList<>();

                for (TheatreSeat seat : seats) {

                    ShowSeatStatus status = new ShowSeatStatus();

                    status.setShowtimeId(
                            savedShowtime.getShowtimeId()
                    );

                    status.setSeatId(seat.getSeatId());
                    status.setStatus("AVAILABLE");

                    seatStatuses.add(status);
                }

                showSeatStatusRepository.saveAll(seatStatuses);

                existingTimes.add(selectedTime);
                newShowtimes++;
                newSeatRecords += seatStatuses.size();
            }
        }

        System.out.println(
                "Schedule checked for " + date
                + " | New showtimes: " + newShowtimes
                + " | New seat records: " + newSeatRecords
        );
    }
}
