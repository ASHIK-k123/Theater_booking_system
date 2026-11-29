
package com.example.theatre.entity;

import java.io.Serializable;
import java.util.Objects;

public class ShowSeatStatusId implements Serializable {

    private Integer showtimeId;
    private Integer seatId;

    public ShowSeatStatusId() {
    }

    public ShowSeatStatusId(Integer showtimeId, Integer seatId) {
        this.showtimeId = showtimeId;
        this.seatId = seatId;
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

    @Override
    public boolean equals(Object object) {
        if (this == object) return true;
        if (!(object instanceof ShowSeatStatusId)) return false;

        ShowSeatStatusId that = (ShowSeatStatusId) object;

        return Objects.equals(showtimeId, that.showtimeId)
                && Objects.equals(seatId, that.seatId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(showtimeId, seatId);
    }
}
