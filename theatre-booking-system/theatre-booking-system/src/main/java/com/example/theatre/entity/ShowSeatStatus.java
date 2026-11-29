
package com.example.theatre.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "show_seat_status")
@IdClass(ShowSeatStatusId.class)
public class ShowSeatStatus {

    @Id
    @Column(name = "showtime_id")
    private Integer showtimeId;

    @Id
    @Column(name = "seat_id")
    private Integer seatId;

    @Column(name = "status", nullable = false)
    private String status = "AVAILABLE";

    @Column(name = "hold_token")
    private String holdToken;

    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;

    @Column(name = "booking_id")
    private Integer bookingId;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    public ShowSeatStatus() {
    }

    public Integer getShowtimeId() {
        return showtimeId;
    }

    public void setShowtimeId(Integer showtimeId) {
        this.showtimeId = showtimeId;
    }

    public Integer getSeatId() {
        return seatId;
    }

    public void setSeatId(Integer seatId) {
        this.seatId = seatId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getHoldToken() {
        return holdToken;
    }

    public void setHoldToken(String holdToken) {
        this.holdToken = holdToken;
    }

    public LocalDateTime getHoldExpiresAt() {
        return holdExpiresAt;
    }

    public void setHoldExpiresAt(LocalDateTime holdExpiresAt) {
        this.holdExpiresAt = holdExpiresAt;
    }

    public Integer getBookingId() {
        return bookingId;
    }

    public void setBookingId(Integer bookingId) {
        this.bookingId = bookingId;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
