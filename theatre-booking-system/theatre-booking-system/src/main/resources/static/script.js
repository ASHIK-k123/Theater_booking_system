
const API = "/api/v1/theatre-bookings";
const MOVIES_API = "/api/v1/movies";
const SHOWTIMES_API = "/api/v1/showtimes";
const SEATS_API = "/api/v1/seats";
const PRICE_PER_SEAT = 150;

const state = {
    movies: [],
    selectedMovie: null,
    selectedSeats: new Set(),
    bookings: [],
    showtimes: [],
    currentStep: 1,
    showtimeRequestId: 0,
    dateMovieRequestId: 0,
    reportType: "overall",
    reportBookings: []
};

const $ = id => document.getElementById(id);

function bind(id, event, callback) {
    const element = $(id);

    if (!element) {
        console.error(`CineBook: Missing HTML element with id="${id}"`);
        return;
    }

    element.addEventListener(event, callback);
}

function getTodayInIndia() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const year = parts.find(part => part.type === "year").value;
    const month = parts.find(part => part.type === "month").value;
    const day = parts.find(part => part.type === "day").value;

    return `${year}-${month}-${day}`;
}

function todayString() {
    return getTodayInIndia();
}

function getCurrentMinutesInIndia() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const hours = Number(parts.find(part => part.type === "hour").value);
    const minutes = Number(parts.find(part => part.type === "minute").value);

    return hours * 60 + minutes;
}

function normalizeTime(value) {
    if (!value) return "";

    return String(value).slice(0, 5);
}

function normalizeDate(value) {
    return String(value ?? "").slice(0, 10);
}

function isPastShowtime(showDate, showTime) {
    const today = todayString();

    if (showDate < today) return true;
    if (showDate > today) return false;

    const time = normalizeTime(showTime);
    const [hours, minutes] = time.split(":").map(Number);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
        return true;
    }

    return hours * 60 + minutes <= getCurrentMinutesInIndia();
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(`${normalizeDate(value)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatTime(value) {
    if (!value) return "—";

    const time = normalizeTime(value);
    const [hours, minutes] = time.split(":").map(Number);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
        return value;
    }

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

function formatAmount(value) {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

async function request(url, options = {}) {
    const response = await fetch(url, options);
    const raw = await response.text();

    let data = null;

    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            data = raw;
        }
    }

    if (!response.ok) {
        const message = typeof data === "object" && data !== null
            ? data.message || data.error || JSON.stringify(data)
            : data || `HTTP ${response.status}`;

        throw new Error(message);
    }

    return data;
}

function toast(message) {
    const element = $("toast");

    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        element.classList.remove("show");
    }, 3500);
}

function showPage(pageId) {
    const targetPage = $(pageId);

    if (!targetPage) {
        toast("This page is not available yet.");
        return;
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.toggle("active", page.id === pageId);
    });

    document.querySelectorAll(".side-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    const heading = $("page-heading");

    if (heading) {
        if (pageId === "history-page") {
            heading.textContent = "Your tickets, all together.";
        } else if (pageId === "reports-page") {
            heading.textContent = "Your booking reports.";
        } else {
            heading.textContent = "Find your next movie.";
        }
    }

    if (pageId === "history-page") {
        loadBookings();
    }

    if (pageId === "reports-page") {
        loadReportData();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function setStep(step) {
    if (step < 1 || step > 4) return;

    state.currentStep = step;

    document.querySelectorAll(".flow-stage").forEach((element, index) => {
        element.classList.toggle("active", index + 1 === step);
    });

    document.querySelectorAll("[data-step-indicator]").forEach(element => {
        const number = Number(element.dataset.stepIndicator);

        element.classList.toggle("active", number === step);
        element.classList.toggle("completed", number < step);
    });

    const stepper = $("stepper");

    if (stepper) {
        window.scrollTo({
            top: Math.max(0, stepper.offsetTop - 22),
            behavior: "smooth"
        });
    }
}

function updateSummary() {
    const movie = state.selectedMovie;

    if ($("summary-movie")) {
        $("summary-movie").textContent =
            movie?.movieName || "Choose a movie";
    }

    if ($("summary-genre")) {
        $("summary-genre").textContent =
            movie?.genre || "Movie screening";
    }

    const poster = $("summary-poster");

    if (poster) {
        poster.src = movie?.posterUrl || "";
        poster.alt = movie
            ? `${movie.movieName} poster`
            : "Movie poster";
    }

    if ($("summary-date")) {
        $("summary-date").textContent =
            formatDate($("showDate")?.value);
    }

    if ($("summary-time")) {
        $("summary-time").textContent =
            formatTime($("showTime")?.value);
    }

    if ($("summary-seats")) {
        $("summary-seats").textContent =
            [...state.selectedSeats].sort().join(", ") || "—";
    }

    if ($("summary-count")) {
        $("summary-count").textContent = state.selectedSeats.size;
    }

    if ($("summary-total")) {
        $("summary-total").textContent =
            formatAmount(getSelectedSeatTotal());
    }
}

async function loadMovies() {
    const grid = $("movie-grid");

    if (!grid) return;

    grid.innerHTML =
        '<div class="loading-card">Loading movies…</div>';

    try {
        const result = await request(MOVIES_API);

        state.movies = Array.isArray(result) ? result : [];
        state.selectedMovie = null;

        if (!state.movies.length) {
            grid.innerHTML =
                '<div class="empty-state">No movies available.</div>';
            return;
        }

        if ($("movie-count")) {
            $("movie-count").textContent = "Select a date";
        }

        grid.innerHTML =
            '<div class="empty-state">Please select a show date first.</div>';

        if ($("showTime")) {
            $("showTime").disabled = true;
            $("showTime").innerHTML =
                '<option value="">Select a movie first</option>';
        }

    } catch (error) {
        grid.innerHTML = `
            <div class="empty-state">
                Could not load movies: ${escapeHtml(error.message)}
            </div>
        `;

        console.error("Movies API error:", error);
    }
}

async function loadMoviesForDate() {
    const date = $("showDate")?.value;
    const grid = $("movie-grid");

    if (!date || !grid) return;

    const requestId = ++state.dateMovieRequestId;

    state.selectedMovie = null;
    state.showtimes = [];
    state.selectedSeats.clear();

    $("showTime").disabled = true;
    $("showTime").innerHTML =
        '<option value="">Select a movie first</option>';

    grid.innerHTML =
        '<div class="loading-card">Finding available movies…</div>';

    if ($("movie-count")) {
        $("movie-count").textContent = "Checking availability";
    }

    updateSummary();

    try {
        const results = await Promise.all(
            state.movies.map(async movie => {
                const url =
                    `${SHOWTIMES_API}?movieId=${encodeURIComponent(movie.movieId)}&showDate=${encodeURIComponent(date)}`;

                const result = await request(url);

                const showtimes = Array.isArray(result) ? result : [];

                const available = showtimes.filter(item =>
                    item.active !== false &&
                    !isPastShowtime(date, item.showTime)
                );

                return available.length > 0 ? movie : null;
            })
        );

        if (requestId !== state.dateMovieRequestId) return;

        const availableMovies = results.filter(Boolean);

        grid.innerHTML = "";

        if (!availableMovies.length) {
            grid.innerHTML = `
                <div class="empty-state">
                    No movies have upcoming shows on this date.
                    Please select another date.
                </div>
            `;

            $("movie-count").textContent = "0 movies available";
            return;
        }

        $("movie-count").textContent =
            `${availableMovies.length} movies available`;

        availableMovies.forEach((movie, index) => {
            const card = document.createElement("button");

            card.type = "button";
            card.className = "movie-card";

            card.innerHTML = `
                <div class="movie-poster-wrap">
                    <img
                        class="movie-poster"
                        src="${escapeHtml(movie.posterUrl || "")}"
                        alt="${escapeHtml(movie.movieName)} poster"
                    >

                    <span class="poster-label">
                        ${index === 0 ? "NOW SHOWING" : "IN CINEMAS"}
                    </span>

                    <span class="poster-play">▶</span>
                </div>

                <div class="movie-card-info">
                    <strong>${escapeHtml(movie.movieName)}</strong>

                    <small>
                        ${escapeHtml(movie.genre || "Movie")} ·
                        ${escapeHtml(movie.durationMinutes || "—")} min
                    </small>

                    <span class="movie-check">✓</span>
                </div>
            `;

            const poster = card.querySelector(".movie-poster");

            poster.addEventListener("error", () => {
                console.error("Poster image failed to load:", poster.src);
                poster.classList.add("poster-missing");
            });

            poster.addEventListener("load", () => {
                poster.classList.remove("poster-missing");
            });

            card.addEventListener("click", () => {
                selectMovie(movie, card);
            });

            grid.appendChild(card);
        });

    } catch (error) {
        if (requestId !== state.dateMovieRequestId) return;

        grid.innerHTML = `
            <div class="empty-state">
                Could not check movie availability:
                ${escapeHtml(error.message)}
            </div>
        `;

        $("movie-count").textContent = "Unavailable";

        console.error("Movie availability error:", error);
    }
}

function selectMovie(movie, card) {
    state.selectedMovie = movie;
    state.showtimes = [];
    state.selectedSeats.clear();

    document.querySelectorAll(".movie-card").forEach(element => {
        element.classList.remove("selected");
    });

    if (card) {
        card.classList.add("selected");
    }

    if ($("movie-error")) {
        $("movie-error").textContent = "";
    }

    updateSummary();
    loadShowtimes();
}

async function loadShowtimes() {
    const date = $("showDate")?.value;
    const select = $("showTime");

    if (!select) return;

    const requestId = ++state.showtimeRequestId;

    state.showtimes = [];

    select.disabled = true;
    select.innerHTML =
        '<option value="">Loading showtimes…</option>';

    if (!state.selectedMovie || !date) {
        select.innerHTML =
            '<option value="">Select a movie first</option>';

        updateSummary();
        return;
    }

    try {
        const url =
            `${SHOWTIMES_API}?movieId=${encodeURIComponent(state.selectedMovie.movieId)}&showDate=${encodeURIComponent(date)}`;

        const result = await request(url);

        if (requestId !== state.showtimeRequestId) return;

        state.showtimes = Array.isArray(result) ? result : [];

        const available = state.showtimes.filter(item =>
            item.active !== false &&
            !isPastShowtime(date, item.showTime)
        );

        select.innerHTML =
            '<option value="">Choose a showtime</option>';

        if (!available.length) {
            select.innerHTML =
                '<option value="">No upcoming shows available</option>';

            updateSummary();
            return;
        }

        available.forEach(item => {
            const option = document.createElement("option");

            option.value = normalizeTime(item.showTime);
            option.textContent = formatTime(item.showTime);

            select.appendChild(option);
        });

        select.disabled = false;

        if (available.length === 1) {
            select.value = normalizeTime(available[0].showTime);
        }

        updateSummary();

    } catch (error) {
        if (requestId !== state.showtimeRequestId) return;

        select.innerHTML =
            '<option value="">Could not load showtimes</option>';

        if ($("movie-error")) {
            $("movie-error").textContent = error.message;
        }

        console.error("Showtimes API error:", error);
    }
}

function getSeatCategory(seatCode) {
    const row = seatCode.charAt(0);

    return ["A", "B", "C"].includes(row) ? "GOLD" : "SILVER";
}

function getSeatPrice(seatCode) {
    return getSeatCategory(seatCode) === "GOLD" ? 250 : 150;
}

function getSelectedSeatTotal() {
    return [...state.selectedSeats].reduce(
        (total, seat) => total + getSeatPrice(seat),
        0
    );
}

function createSeatMap() {
    const map = $("seat-map");

    if (!map) return;

    map.innerHTML = "";

    const rows = "ABCDEFGHIJ";

    rows.split("").forEach(row => {
        const rowContainer = document.createElement("div");

        rowContainer.className =
            `theatre-row ${getSeatCategory(row + "1").toLowerCase()}-row`;

        const rowLabel = document.createElement("span");
        rowLabel.className = "row-label";
        rowLabel.textContent = row;

        const seatGroup = document.createElement("div");
        seatGroup.className = "seat-group";

        for (let number = 1; number <= 12; number++) {
            if (number === 7) {
                const aisle = document.createElement("div");
                aisle.className = "seat-aisle";
                seatGroup.appendChild(aisle);
            }

            const name = `${row}${number}`;
            const button = document.createElement("button");

            button.type = "button";
            button.className =
                `seat ${getSeatCategory(name).toLowerCase()}-seat`;

            button.textContent = number;

            button.setAttribute(
                "aria-label",
                `${getSeatCategory(name)} seat ${name}`
            );

            button.dataset.seatCode = name;
            button.dataset.category = getSeatCategory(name);
            button.title =
                `${name} · ${getSeatCategory(name)} · ₹${getSeatPrice(name)}`;

            button.addEventListener("click", () => {
                if (button.disabled) return;

                if (state.selectedSeats.has(name)) {
                    state.selectedSeats.delete(name);
                } else {
                    state.selectedSeats.add(name);
                }

                button.classList.toggle(
                    "selected",
                    state.selectedSeats.has(name)
                );

                updateSeatSummary();
            });

            seatGroup.appendChild(button);
        }

        const rightLabel = document.createElement("span");
        rightLabel.className = "row-label";
        rightLabel.textContent = row;

        rowContainer.append(rowLabel, seatGroup, rightLabel);
        map.appendChild(rowContainer);
    });
}

function getSeatCodeFromId(seatId) {
    const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

    const number = Math.floor((seatId - 1) / 10) + 1;
    const rowIndex = (10 - (seatId % 10)) % 10;

    if (number < 1 || number > 12 || !rows[rowIndex]) {
        return null;
    }

    return `${rows[rowIndex]}${number}`;
}

function getSeatIdFromCode(code) {
    const match = /^([A-J])(1[0-2]|[1-9])$/.exec(code);

    if (!match) return null;

    const rowIndex = "ABCDEFGHIJ".indexOf(match[1]);
    const seatNumber = Number(match[2]);

    return (10 - rowIndex) + (seatNumber - 1) * 10;
}

async function loadSeatAvailability() {
    const selectedTime = normalizeTime($("showTime")?.value);

    const showtime = state.showtimes.find(
        item => normalizeTime(item.showTime) === selectedTime
    );

    if (!showtime) {
        toast("Please select a valid showtime.");
        return;
    }

    const map = $("seat-map");

    if (!map) return;

    const buttons = map.querySelectorAll(".seat");

    buttons.forEach(button => {
        button.disabled = true;
        button.classList.remove("occupied", "selected");
    });

    try {
        const result = await request(
            `${SEATS_API}/availability?showtimeId=${encodeURIComponent(showtime.showtimeId)}`
        );

        if (!Array.isArray(result)) {
            throw new Error("Invalid seat availability response.");
        }

        const statusByCode = new Map();

        result.forEach(seat => {
            const seatCode = getSeatCodeFromId(Number(seat.seatId));

            if (seatCode) {
                statusByCode.set(seatCode, seat.status);
            }
        });

        buttons.forEach(button => {
            const status = statusByCode.get(button.dataset.seatCode);

            if (status === "AVAILABLE") {
                button.disabled = false;
            } else {
                button.disabled = true;
                button.classList.add("occupied");
            }
        });

    } catch (error) {
        console.error("Seat availability error:", error);
        toast(`Could not load seats: ${error.message}`);
    }
}

function updateSeatSummary() {
    const seats = [...state.selectedSeats].sort();
    const count = seats.length;

    if ($("seat-selected-label")) {
        $("seat-selected-label").textContent =
            `${count} seat${count === 1 ? "" : "s"} selected`;
    }

    if ($("seat-list")) {
        $("seat-list").textContent =
            count ? seats.join(", ") : "None yet";
    }

    if ($("seat-total")) {
        $("seat-total").textContent =
            formatAmount(getSelectedSeatTotal());
    }

    updateSummary();
}

async function resetSeats() {
    state.selectedSeats.clear();

    createSeatMap();
    updateSeatSummary();

    await loadSeatAvailability();
}

function renderConfirmation(booking, customerName) {
    const movie = state.selectedMovie;
    const poster = $("confirm-poster");

    if (poster) {
        poster.src = movie?.posterUrl || "";
        poster.alt = movie
            ? `${movie.movieName} poster`
            : "Movie poster";
    }

    if ($("confirm-id")) {
        const bookingId = booking.bookingID ?? booking.bookingId ?? "Created";
        $("confirm-id").textContent = `#${bookingId}`;
    }

    if ($("confirm-movie")) {
        $("confirm-movie").textContent =
            booking.movieName || movie?.movieName || "Movie";
    }

    if ($("confirm-customer")) {
        $("confirm-customer").textContent =
            `Booked by ${booking.customerName || customerName}`;
    }

    if ($("confirm-show")) {
        $("confirm-show").textContent =
            `${formatDate(booking.showDate)} · ${formatTime(booking.showTime)}`;
    }

    if ($("confirm-seats")) {
        const seats = [...state.selectedSeats].sort();

        $("confirm-seats").textContent = seats.length
            ? seats.join(", ")
            : `${booking.seatsBooked ?? 0} ticket(s)`;
    }

    if ($("confirm-total")) {
        $("confirm-total").textContent = formatAmount(
            booking.totalAmount ??
            getSelectedSeatTotal()
        );
    }
}

async function createBooking(event) {
    event.preventDefault();

    const customerName = $("customerName").value.trim();
    const selectedTime = normalizeTime($("showTime").value);

    const showtime = state.showtimes.find(
        item => normalizeTime(item.showTime) === selectedTime
    );

    if (!customerName || !showtime || state.selectedSeats.size === 0) {
        toast("Please complete all booking details.");
        return;
    }

    const seatIds = [...state.selectedSeats].map(getSeatIdFromCode);

    if (seatIds.some(id => id === null)) {
        toast("Invalid seat selection.");
        return;
    }

    const button = $("confirm-booking");

    if (button) {
        button.disabled = true;
        button.textContent = "Processing…";
    }

    let holdToken = null;

    try {
        const hold = await request(`${SEATS_API}/hold`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                showtimeId: showtime.showtimeId,
                seatIds
            })
        });

        holdToken = hold.holdToken;

        if (!holdToken) {
            throw new Error("Could not reserve the selected seats.");
        }

        const booking = await request(`${SEATS_API}/confirm`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                customerName,
                showtimeId: showtime.showtimeId,
                seatIds,
                holdToken
            })
        });

        const normalizedBooking = {
            ...booking,
            bookingID: booking.bookingID ?? booking.bookingId,
            customerName: booking.customerName || customerName,
            movieName: booking.movieName || state.selectedMovie?.movieName,
            showDate: booking.showDate || $("showDate").value,
            showTime: booking.showTime || $("showTime").value,
            seatsBooked: booking.seatsBooked ?? state.selectedSeats.size,
            totalAmount: booking.totalAmount ?? getSelectedSeatTotal()
        };

        holdToken = null;

        renderConfirmation(normalizedBooking, customerName);

        await loadSeatAvailability();

        setStep(4);

        toast("Booking confirmed successfully!");

    } catch (error) {
        if (holdToken) {
            try {
                await request(`${SEATS_API}/release`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        showtimeId: showtime.showtimeId,
                        holdToken
                    })
                });
            } catch (releaseError) {
                console.error("Seat release error:", releaseError);
            }
        }

        console.error("Booking error:", error);
        toast(`Booking failed: ${error.message}`);

    } finally {
        if (button) {
            button.disabled = false;
            button.innerHTML = 'Confirm booking <span>→</span>';
        }
    }
}

async function loadBookings() {
    const container = $("bookings-list");

    if (!container) return;

    container.innerHTML =
        '<div class="loading-card">Loading bookings…</div>';

    try {
        const result = await request(API);

        const bookings = Array.isArray(result) ? result : [];

        state.bookings = await Promise.all(
            bookings.map(async booking => {
                const bookingId = booking.bookingID ?? booking.bookingId;

                try {
                    const seatCodes = await request(
                        `${SEATS_API}/bookings/${encodeURIComponent(bookingId)}/seat-codes`
                    );

                    return {
                        ...booking,
                        seatCodes: Array.isArray(seatCodes) ? seatCodes : []
                    };

                } catch (error) {
                    console.error(
                        `Could not load seats for booking #${bookingId}:`,
                        error
                    );

                    return {
                        ...booking,
                        seatCodes: []
                    };
                }
            })
        );

        if ($("history-count")) {
            $("history-count").textContent = state.bookings.length;
        }

        if (!state.bookings.length) {
            container.innerHTML =
                '<div class="empty-state">No bookings yet.</div>';

            if ($("history-subtitle")) {
                $("history-subtitle").textContent = "No reservations yet";
            }

            return;
        }

        if ($("history-subtitle")) {
            $("history-subtitle").textContent =
                `${state.bookings.length} reservation(s) found`;
        }

        container.innerHTML = "";

        state.bookings.slice().reverse().forEach(booking => {
            const bookingId = booking.bookingID ?? booking.bookingId;

            const card = document.createElement("article");

            card.className = "booking-card";

            const seatsText = booking.seatCodes.length
                ? booking.seatCodes.join(", ")
                : `${booking.seatsBooked} seat(s)`;

            card.innerHTML = `
                <div class="booking-card-main">
                    <span class="booking-id">
                        BOOKING #${escapeHtml(bookingId)}
                    </span>

                    <h3>${escapeHtml(booking.movieName)}</h3>

                    <p>
                        Booked by ${escapeHtml(booking.customerName)}
                    </p>

                    <p>
                        ${formatDate(booking.showDate)} ·
                        ${formatTime(booking.showTime)}
                    </p>

                    <p>
                        <strong>Seats:</strong>
                        ${escapeHtml(seatsText)}
                    </p>
                </div>

                <div class="booking-card-side">
                    <strong>${formatAmount(booking.totalAmount)}</strong>

                    <div class="booking-actions">
                        <button class="edit-btn" type="button">Edit</button>
                        <button class="delete-btn" type="button">Cancel</button>
                    </div>
                </div>
            `;

            const editButton = card.querySelector(".edit-btn");
            const deleteButton = card.querySelector(".delete-btn");

            editButton.addEventListener("click", () => {
                openEdit(booking);
            });

            deleteButton.addEventListener("click", event => {
                deleteBooking(bookingId, event.currentTarget);
            });

            container.appendChild(card);
        });

    } catch (error) {
        container.innerHTML = `
            <div class="empty-state">
                Could not load bookings: ${escapeHtml(error.message)}
            </div>
        `;

        console.error("Bookings API error:", error);
    }
}

async function deleteBooking(id, button) {
    if (!confirm(`Cancel booking #${id}?`)) return;

    button.disabled = true;

    try {
        await request(`${API}/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        toast(`Booking #${id} cancelled.`);

        await loadBookings();

    } catch (error) {
        button.disabled = false;
        toast(`Could not cancel booking: ${error.message}`);
    }
}

function openEdit(booking) {
    const bookingId = booking.bookingID ?? booking.bookingId;

    $("edit-id").value = bookingId;
    $("edit-customer").value = booking.customerName || "";
    $("edit-movie").value = booking.movieName || "";
    $("edit-date").value = formatDate(booking.showDate);
    $("edit-time").value = formatTime(booking.showTime);
    $("edit-seats").value = booking.seatsBooked || 1;
    $("edit-error").textContent = "";

    $("edit-modal").classList.add("open");
    $("edit-modal").setAttribute("aria-hidden", "false");
}

function closeEdit() {
    $("edit-modal").classList.remove("open");
    $("edit-modal").setAttribute("aria-hidden", "true");
}

async function saveEdit(event) {
    event.preventDefault();

    $("edit-error").textContent = "";

    const id = $("edit-id").value;
    const customerName = $("edit-customer").value.trim();

    if (!customerName) {
        $("edit-error").textContent =
            "Please enter a valid customer name.";
        return;
    }

    const button = $("save-edit");

    button.disabled = true;
    button.textContent = "Saving…";

    try {
        const existingBooking = await request(
            `${API}/${encodeURIComponent(id)}`
        );

        const payload = {
            customerName,
            movieName: existingBooking.movieName,
            showDate: existingBooking.showDate,
            showTime: existingBooking.showTime,
            seatsBooked: existingBooking.seatsBooked
        };

        await request(`${API}/${encodeURIComponent(id)}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        closeEdit();

        toast(`Booking #${id} customer name updated.`);

        await loadBookings();

    } catch (error) {
        $("edit-error").textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Save changes";
    }
}

async function loadReportData() {
    const status = $("report-filter-status");

    if (status) {
        status.textContent = "Loading booking records...";
    }

    try {
        const result = await request(API);

        state.reportBookings = Array.isArray(result) ? result : [];

        const movies = [...new Set(
            state.reportBookings
                .map(booking => booking.movieName)
                .filter(Boolean)
        )].sort();

        const times = [...new Set(
            state.reportBookings
                .map(booking => normalizeTime(booking.showTime))
                .filter(Boolean)
        )].sort();

        const movieSelect = $("report-movie");
        const timeSelect = $("report-time");

        if (movieSelect) {
            const previousValue = movieSelect.value;

            movieSelect.innerHTML =
                '<option value="">All movies</option>';

            movies.forEach(movie => {
                const option = document.createElement("option");
                option.value = movie;
                option.textContent = movie;
                movieSelect.appendChild(option);
            });

            movieSelect.value = movies.includes(previousValue)
                ? previousValue
                : "";
        }

        if (timeSelect) {
            const previousValue = timeSelect.value;

            timeSelect.innerHTML =
                '<option value="">All showtimes</option>';

            times.forEach(time => {
                const option = document.createElement("option");
                option.value = time;
                option.textContent = formatTime(time);
                timeSelect.appendChild(option);
            });

            timeSelect.value = times.includes(previousValue)
                ? previousValue
                : "";
        }

        generateReport();

    } catch (error) {
        console.error("Reports API error:", error);

        if (status) {
            status.textContent =
                `Could not load reports: ${error.message}`;
        }

        if ($("report-table-body")) {
            $("report-table-body").innerHTML = `
                <tr>
                    <td colspan="7">
                        Could not load booking records.
                    </td>
                </tr>
            `;
        }

        if ($("report-result-count")) {
            $("report-result-count").textContent = "0 records found";
        }

        if ($("report-bookings")) {
            $("report-bookings").textContent = "0";
        }

        if ($("report-seats")) {
            $("report-seats").textContent = "0";
        }

        if ($("report-revenue")) {
            $("report-revenue").textContent = "₹0";
        }

        if ($("report-movies")) {
            $("report-movies").textContent = "0";
        }
    }
}

function setReportType(type) {
    const validTypes = ["overall", "movie", "date", "time"];

    if (!validTypes.includes(type)) return;

    state.reportType = type;

    document.querySelectorAll(".report-tab").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.reportType === type
        );
    });

    const headings = {
        overall: "Overall Report",
        movie: "Movie Report",
        date: "Date Report",
        time: "Showtime Report"
    };

    const descriptions = {
        overall: "Complete booking statistics.",
        movie: "Analyze bookings for a selected movie.",
        date: "Analyze bookings for a selected date.",
        time: "Analyze bookings for a selected showtime."
    };

    $("report-filter-heading").textContent = headings[type];
    $("report-filter-description").textContent = descriptions[type];

    $("report-movie-filter").hidden = type !== "movie";
    $("report-date-filter").hidden = type !== "date";
    $("report-time-filter").hidden = type !== "time";

    generateReport();
}

function generateReport() {
    const allBookings = state.reportBookings;
    const type = state.reportType;

    let filteredBookings = [...allBookings];

    if (type === "movie") {
        const selectedMovie = $("report-movie").value;

        if (selectedMovie) {
            filteredBookings = filteredBookings.filter(
                booking => booking.movieName === selectedMovie
            );
        }
    }

    if (type === "date") {
        const selectedDate = $("report-date").value;

        if (!selectedDate) {
            filteredBookings = [];
        } else {
            filteredBookings = filteredBookings.filter(
                booking =>
                    normalizeDate(booking.showDate) === selectedDate
            );
        }
    }

    if (type === "time") {
        const selectedTime = $("report-time").value;

        if (selectedTime) {
            filteredBookings = filteredBookings.filter(
                booking =>
                    normalizeTime(booking.showTime) === selectedTime
            );
        }
    }

    const totalBookings = filteredBookings.length;

    const totalSeats = filteredBookings.reduce(
        (total, booking) =>
            total + Number(booking.seatsBooked || 0),
        0
    );

    const totalRevenue = filteredBookings.reduce(
        (total, booking) =>
            total + Number(booking.totalAmount || 0),
        0
    );

    const uniqueMovies = new Set(
        filteredBookings.map(booking => booking.movieName)
    );

    $("report-bookings").textContent = totalBookings;
    $("report-seats").textContent = totalSeats;
    $("report-revenue").textContent = formatAmount(totalRevenue);
    $("report-movies").textContent = uniqueMovies.size;

    const headings = {
        overall: "All Booking Records",
        movie: "Movie Booking Records",
        date: "Date Booking Records",
        time: "Showtime Booking Records"
    };

    $("report-result-title").textContent = headings[type];

    $("report-result-count").textContent =
        `${totalBookings} record${totalBookings === 1 ? "" : "s"} found`;

    const statusMessages = {
        overall: `Showing all ${totalBookings} booking records`,
        movie: $("report-movie").value
            ? `Showing bookings for ${$("report-movie").value}`
            : "Showing bookings for all movies",
        date: $("report-date").value
            ? `Showing bookings for ${formatDate($("report-date").value)}`
            : "Please select a date to generate the report",
        time: $("report-time").value
            ? `Showing bookings for ${formatTime($("report-time").value)}`
            : "Showing bookings for all showtimes"
    };

    $("report-filter-status").textContent = statusMessages[type];

    const tableBody = $("report-table-body");

    if (!filteredBookings.length) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    No booking records found for this selection.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = filteredBookings
        .slice()
        .sort((a, b) =>
            Number(b.bookingID ?? b.bookingId ?? 0) -
            Number(a.bookingID ?? a.bookingId ?? 0)
        )
        .map(booking => {
            const bookingId =
                booking.bookingID ?? booking.bookingId ?? "—";

            return `
                <tr>
                    <td>#${escapeHtml(bookingId)}</td>
                    <td>${escapeHtml(booking.customerName)}</td>
                    <td>${escapeHtml(booking.movieName)}</td>
                    <td>${escapeHtml(formatDate(booking.showDate))}</td>
                    <td>${escapeHtml(formatTime(booking.showTime))}</td>
                    <td>${escapeHtml(booking.seatsBooked)}</td>
                    <td>${escapeHtml(formatAmount(booking.totalAmount))}</td>
                </tr>
            `;
        })
        .join("");
}

async function initialize() {
    console.log("CineBook JavaScript initialized.");

    document.querySelectorAll(".side-link").forEach(link => {
        link.addEventListener("click", () => {
            showPage(link.dataset.page);
        });
    });

    const brand = document.querySelector(".brand");

    if (brand) {
        brand.addEventListener("click", event => {
            event.preventDefault();
            showPage("booking-page");
            setStep(1);
        });
    }

    bind("showDate", "change", loadMoviesForDate);

    bind("showTime", "change", () => {
        if ($("movie-error")) {
            $("movie-error").textContent = "";
        }

        state.selectedSeats.clear();
        updateSummary();
    });

    bind("to-seats", "click", async () => {
        $("movie-error").textContent = "";

        if (!state.selectedMovie) {
            $("movie-error").textContent = "Please select a movie.";
            return;
        }

        if (!$("showDate").value || !$("showTime").value) {
            $("movie-error").textContent =
                "Please select a date and showtime.";
            return;
        }

        await resetSeats();
        setStep(2);
    });

    document.querySelectorAll("[data-back]").forEach(button => {
        button.addEventListener("click", () => {
            setStep(Number(button.dataset.back));
        });
    });

    bind("to-details", "click", () => {
        $("seat-error").textContent = "";

        if (!state.selectedSeats.size) {
            $("seat-error").textContent =
                "Please select at least one seat.";
            return;
        }

        updateSummary();
        setStep(3);
    });

    bind("customer-form", "submit", createBooking);

    bind("back-home", "click", () => {
        state.selectedSeats.clear();

        $("customer-form").reset();

        updateSeatSummary();

        $("movie-error").textContent = "";
        $("seat-error").textContent = "";
        $("details-error").textContent = "";

        showPage("booking-page");
        setStep(1);
    });

    bind("refresh-bookings", "click", loadBookings);

    document.querySelectorAll(".report-tab").forEach(button => {
        button.addEventListener("click", () => {
            setReportType(button.dataset.reportType);
        });
    });

    bind("generate-report", "click", generateReport);
    bind("refresh-report", "click", loadReportData);

    bind("report-movie", "change", generateReport);
    bind("report-date", "change", generateReport);
    bind("report-time", "change", generateReport);

    bind("close-edit", "click", closeEdit);
    bind("cancel-edit", "click", closeEdit);
    bind("edit-form", "submit", saveEdit);

    bind("edit-modal", "click", event => {
        if (event.target === $("edit-modal")) {
            closeEdit();
        }
    });

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            $("edit-modal")?.classList.contains("open")
        ) {
            closeEdit();
        }
    });

    $("showDate").min = todayString();
    $("showDate").value = todayString();

    $("showTime").disabled = true;
    $("showTime").innerHTML =
        '<option value="">Select a movie first</option>';

    createSeatMap();
    updateSeatSummary();

    await loadMovies();
    await loadMoviesForDate();
}

document.addEventListener("DOMContentLoaded", initialize);
