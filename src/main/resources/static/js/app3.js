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

    reportBookings: [],
	
		ticketCategory: ""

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
    if (step < 1 || step > 3) return;

    state.currentStep = step;

    document.querySelectorAll(".flow-stage").forEach(element => {
        element.classList.toggle("active", element.id === `stage-${step}`);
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
    const placeholder = $("poster-placeholder");

    if (poster) {
        if (movie?.posterUrl) {
            poster.src = movie.posterUrl;
            poster.alt = `${movie.movieName} poster`;
            poster.hidden = false;
            if (placeholder) placeholder.hidden = true;
        } else {
            poster.removeAttribute("src");
            poster.hidden = true;
            if (placeholder) placeholder.hidden = false;
        }
    }
}


function renderMovieCards(movies) {
    const grid = $("movie-grid");

    if (!grid) return;

    grid.innerHTML = "";

    if (!movies.length) {
        grid.innerHTML = '<div class="empty-state">No movies match your search.</div>';
        if ($("movie-count")) $("movie-count").textContent = "0 movies";
        return;
    }

    if ($("movie-count")) {
        $("movie-count").textContent = `${movies.length} movies`;
    }

    movies.forEach((movie, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "movie-card";

        const posterUrl = movie.posterUrl
            ? new URL(movie.posterUrl, window.location.origin).href
            : "";

        card.innerHTML = `
            <div class="movie-poster-wrap">
                <img class="movie-poster"
                     src="${escapeHtml(posterUrl)}"
                     alt="${escapeHtml(movie.movieName)} poster">
                <span class="poster-label">${index === 0 ? "NOW SHOWING" : "IN CINEMAS"}</span>
                <span class="poster-play">▶</span>
            </div>
            <div class="movie-card-info">
                <strong>${escapeHtml(movie.movieName)}</strong>
                <small>${escapeHtml(movie.genre || "Movie")} · ${escapeHtml(movie.durationMinutes || "—")} min</small>
                <span class="movie-check">✓</span>
            </div>
        `;

        const poster = card.querySelector(".movie-poster");

        poster.addEventListener("error", () => {
            console.error("Poster failed:", poster.src);
            poster.classList.add("poster-missing");
        });

        poster.addEventListener("load", () => {
            console.log("Poster loaded:", poster.src);
            poster.classList.remove("poster-missing");
        });

        card.addEventListener("click", () => selectMovie(movie, card));

        grid.appendChild(card);
    });
}


function getUniqueMovies(movies) {

    const uniqueMovies = [];
    const seenMovies = new Set();

    movies.forEach(movie => {

        if (!movie || movie.active === false || movie.isActive === false) {
            return;
        }

        const name = String(movie.movieName || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, " ");

        if (!name || seenMovies.has(name)) return;

        seenMovies.add(name);
        uniqueMovies.push(movie);
    });

    return uniqueMovies;
}

function shuffleMovies(movies) {

    const shuffled = [...movies];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [

            shuffled[j],

            shuffled[i]

        ];

    }

    return shuffled;

}

async function loadMovies() {
    const select = $("movie-select");

    if (!select) return;

    select.disabled = true;
    select.innerHTML = '<option value="">Loading movies...</option>';

    try {
        const result = await request(MOVIES_API);

        state.movies = getUniqueMovies(
            Array.isArray(result) ? result : []
        );

        select.innerHTML = '<option value="">Choose a movie</option>';

        state.movies.forEach(movie => {
            const option = document.createElement("option");

            option.value = movie.movieId;
            option.textContent = movie.movieName;

            select.appendChild(option);
        });

        select.disabled = false;

        if ($("movie-count")) {
            $("movie-count").textContent =
                `${state.movies.length} movies`;
        }
				renderMovieCards(state.movies);

    } catch (error) {
        select.innerHTML =
            '<option value="">Could not load movies</option>';

        if ($("movie-error")) {
            $("movie-error").textContent = error.message;
        }

        console.error(error);
    }
}

function filterMovies() {

    const query = ($("movie-search")?.value || "").trim().toLowerCase();

    const filtered = state.movies.filter(movie =>

        String(movie.movieName || "").toLowerCase().includes(query) ||

        String(movie.genre || "").toLowerCase().includes(query)

    );

    renderMovieCards(filtered);

}

function selectMovie(movie) {

    state.selectedMovie = movie;
    state.showtimes = [];
    state.selectedSeats.clear();

    const dateInput = $("showDate");

    if (dateInput) {
        dateInput.min = todayString();

        if (!dateInput.value || dateInput.value < todayString()) {
            dateInput.value = todayString();
        }
    }

    const timeSelect = $("showTime");

    if (timeSelect) {
        timeSelect.value = "";
        timeSelect.disabled = true;
        timeSelect.innerHTML =
            '<option value="">Loading showtimes...</option>';
    }

    if ($("movie-error")) {
        $("movie-error").textContent = "";
    }

    if ($("movie-error-details")) {
        $("movie-error-details").textContent = "";
    }

    updateSeatSummary();
    updateSummary();

    if (movie) {
        loadShowtimes();
    }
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
			button.disabled =
			button.dataset.category !== state.ticketCategory;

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
			    button.disabled =
			        button.dataset.category !== state.ticketCategory;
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
    if (event) event.preventDefault();

    const customerName = $("customer-name")?.value.trim() || "";
    const selectedTime = normalizeTime($("showTime")?.value || "");

    const showtime = state.showtimes.find(item =>
        normalizeTime(item.showTime) === selectedTime
    );

    if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(customerName.trim())) {
    toast("Customer name must contain only letters.");
    $("customer-name")?.focus();
    return;
}

    if (!state.selectedMovie) {
        toast("Please select a movie.");
        return;
    }

    if (!showtime) {
        toast("Please select a valid showtime.");
        return;
    }

    if (!state.ticketCategory) {
        toast("Please select Gold or Silver ticket category.");
        return;
    }

    if (state.selectedSeats.size === 0) {
        toast("Please select at least one seat.");
        return;
    }

    const invalidCategorySeat = [...state.selectedSeats].some(seat =>
        getSeatCategory(seat) !== state.ticketCategory
    );

    if (invalidCategorySeat) {
        toast("Selected seats do not match your ticket category.");
        return;
    }

    const seatIds = [...state.selectedSeats].map(getSeatIdFromCode);

    if (seatIds.some(id => id === null)) {
        toast("Invalid seat selection.");
        return;
    }

    const totalAmount = getSelectedSeatTotal();

    const button = $("confirm-booking");

    if (!button) {
        toast("Booking button not found.");
        return;
    }

    const originalButtonContent = button.innerHTML;

    button.disabled = true;
    button.textContent = "Processing...";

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
            throw new Error("Could not reserve seats.");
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

        holdToken = null;

        const finalBooking = {
            ...booking,
            bookingID: booking.bookingID ?? booking.bookingId,
            customerName: booking.customerName || customerName,
            movieName: booking.movieName || state.selectedMovie.movieName,
            showDate: booking.showDate || $("showDate").value,
            showTime: booking.showTime || $("showTime").value,
            seatsBooked: booking.seatsBooked ?? state.selectedSeats.size,
            totalAmount: booking.totalAmount ?? totalAmount
        };

        renderConfirmation(finalBooking, customerName);

        setStep(3);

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
                console.error("Seat release failed:", releaseError);
            }
        }

        console.error("Booking error:", error);
        toast(`Booking failed: ${error.message}`);

    } finally {
        button.disabled = false;
        button.innerHTML = originalButtonContent;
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

        renderBookings();

    } catch (error) {

        container.innerHTML = `

            <div class="empty-state">

                Could not load bookings: ${escapeHtml(error.message)}

            </div>

        `;

        console.error("Bookings API error:", error);

    }

}

function renderBookings() {

const container = $("bookings-list");

if (!container) return;

const query = ($("history-search")?.value || "")

    .trim()

    .toLowerCase();

console.log("Search query:", query);

const filteredBookings = state.bookings.filter(booking => {

    const movieName = String(booking.movieName || "").toLowerCase();

    const customerName = String(booking.customerName || "").toLowerCase();

    return movieName.includes(query) ||

        customerName.includes(query);

});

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

            query

                ? `${filteredBookings.length} of ${state.bookings.length} reservation(s) found`

                : `${state.bookings.length} reservation(s) found`;

    }

    if (!filteredBookings.length) {

        container.innerHTML = `

            <div class="empty-state">

                No bookings found for "${escapeHtml(query)}".

            </div>

        `;

        return;

    }

    container.innerHTML = "";

    filteredBookings.slice().reverse().forEach(booking => {

        const bookingId = booking.bookingID ?? booking.bookingId;

        const card = document.createElement("article");

        card.className = "booking-card";

        const seatsText = booking.seatCodes?.length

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

                    <button class="edit-btn" type="button" title="Edit booking" aria-label="Edit booking">
    <i class="bi bi-pencil-square"></i>
</button>

<button class="delete-btn" type="button" title="Delete booking" aria-label="Delete booking">
    <i class="bi bi-trash3-fill"></i>
</button>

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
    $("edit-seats").value = (booking.seatCodes || []).join(", ");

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

    const validTypes = ["overall", "movie", "date", "customer", "time"];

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

        customer: "Customer Report",

        time: "Showtime Report"

    };

    const descriptions = {

        overall: "Complete booking statistics.",

        movie: "Analyze bookings for a selected movie.",

        date: "Analyze bookings for a selected date.",

        customer: "Find bookings made by a customer.",

        time: "Analyze bookings for a selected showtime."

    };

    $("report-filter-heading").textContent = headings[type];

    $("report-filter-description").textContent = descriptions[type];

    $("report-movie-filter").hidden = type !== "movie";

    $("report-date-filter").hidden = type !== "date";

    $("report-customer-filter").hidden = type !== "customer";

    $("report-time-filter").hidden = type !== "time";

    if (type === "customer") {

        $("report-customer").value = "";

        $("report-filter-status").textContent =

            "Enter a customer name to generate the report.";

        return;

    }

    generateReport();

}

async function generateReport() {

    const type = state.reportType;

    const allBookings = state.reportBookings;

    let filteredBookings = [...allBookings];

    const status = $("report-filter-status");

    try {

        if (type === "movie") {

            const selectedMovie = $("report-movie").value;

            if (selectedMovie) {

                status.textContent = "Loading movie report...";

                const result = await request(

                    `${API}/reports/movie?movieName=${encodeURIComponent(selectedMovie)}`

                );

                filteredBookings = Array.isArray(result) ? result : [];

            }

        }

        if (type === "date") {

            const selectedDate = $("report-date").value;

            if (!selectedDate) {

                filteredBookings = [];

            } else {

                status.textContent = "Loading date report...";

                const result = await request(

                    `${API}/reports/date?showDate=${encodeURIComponent(selectedDate)}`

                );

                filteredBookings = Array.isArray(result) ? result : [];

            }

        }

        if (type === "customer") {

            const customerName = $("report-customer").value.trim();

            if (!customerName) {

                filteredBookings = [];

            } else {

                status.textContent = "Loading customer report...";

                const result = await request(

                    `${API}/reports/customer?customerName=${encodeURIComponent(customerName)}`

                );

                filteredBookings = Array.isArray(result) ? result : [];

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

            customer: "Customer Booking Records",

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

            customer: $("report-customer").value.trim()

                ? `Showing bookings for ${$("report-customer").value.trim()}`

                : "Please enter a customer name to generate the report",

            time: $("report-time").value

                ? `Showing bookings for ${formatTime($("report-time").value)}`

                : "Showing bookings for all showtimes"

        };

        status.textContent = statusMessages[type];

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

    } catch (error) {

        console.error("Report generation error:", error);

        status.textContent = `Could not generate report: ${error.message}`;

        $("report-table-body").innerHTML = `

            <tr>

                <td colspan="7">

                    Could not load report: ${escapeHtml(error.message)}

                </td>

            </tr>

        `;

        $("report-result-count").textContent = "0 records found";

        $("report-bookings").textContent = "0";

        $("report-seats").textContent = "0";

        $("report-revenue").textContent = "₹0";

        $("report-movies").textContent = "0";

    }

}

async function initialize() {

    console.log("CineBook JavaScript initialized.");

    $("customer-name")?.addEventListener("input", function () {
    this.value = this.value.replace(/[^a-zA-Z ]/g, "");
});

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

    const dateInput = $("showDate");

    if (dateInput) {
        dateInput.min = todayString();
        dateInput.value = todayString();
    }

    bind("movie-select", "change", () => {
        const movieId = $("movie-select").value;

        const movie = state.movies.find(item =>
            String(item.movieId) === movieId
        );

        selectMovie(movie || null);
    });

    bind("showDate", "change", () => {
        state.selectedSeats.clear();
        $("showTime").value = "";
        $("showTime").disabled = true;
        updateSeatSummary();

        if (state.selectedMovie) {
            loadShowtimes();
        }
    });

    bind("showTime", "change", () => {
        state.selectedSeats.clear();
        updateSeatSummary();
    });

    const continueButton = $("to-seats");

    if (continueButton) {
        continueButton.addEventListener("click", async () => {

            const error = $("movie-error-details");

            if (error) error.textContent = "";

            const customerName = $("customer-name")?.value.trim();
            const showDate = $("showDate")?.value;
            const showTime = $("showTime")?.value;

            if (!state.selectedMovie) {
                if (error) error.textContent = "Please select a movie.";
                return;
            }

            if (!showDate || !showTime) {
                if (error) error.textContent = "Please select a date and showtime.";
                return;
            }

            if (!customerName) {
                if (error) error.textContent = "Please enter your name.";
                $("customer-name")?.focus();
                return;
            }

            if (!state.ticketCategory) {
                if (error) {
                    error.textContent = "Please select a ticket category.";
                }

                $("ticket-category")?.focus();
                return;
            }

            try {
                await resetSeats();
                setStep(2);
            } catch (err) {
                console.error("Seat loading error:", err);

                if (error) {
                    error.textContent = "Unable to load seats. Please try again.";
                }
            }
        });
    }

    document.querySelectorAll("[data-back]").forEach(button => {
        button.addEventListener("click", () => {
            setStep(Number(button.dataset.back));
        });
    });

    bind("confirm-booking", "click", createBooking);

    bind("back-home", "click", () => {
        state.selectedSeats.clear();
        state.selectedMovie = null;
        state.showtimes = [];

        $("movie-select").value = "";
        $("customer-name").value = "";
        $("showDate").value = todayString();
        $("showTime").value = "";
        $("showTime").disabled = true;

        updateSeatSummary();
        updateSummary();

        showPage("booking-page");
        setStep(1);
    });

    bind("refresh-bookings", "click", loadBookings);
    bind("history-search", "input", renderBookings);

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

    bind("movie-search", "input", filterMovies);

    bind("report-customer", "input", () => {
        if (state.reportType === "customer") {
            generateReport();
        }
    });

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
            $("edit-modal").classList.contains("open")
        ) {
            closeEdit();
        }
    });

    bind("ticket-category", "change", () => {
        state.ticketCategory = $("ticket-category").value;
        state.selectedSeats.clear();
        createSeatMap();
        updateSeatSummary();
    });

    createSeatMap();
    updateSeatSummary();
    updateSummary();

    await loadMovies();
}

document.addEventListener("DOMContentLoaded", initialize);