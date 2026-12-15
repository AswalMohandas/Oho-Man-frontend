const STATUS_LABELS = {
    requested: "Requested",
    accepted: "Accepted",
    rejected: "Rejected",
    on_the_way: "On the way",
    work_started: "Work started",
    work_completed: "Work completed",
    cancelled: "Cancelled"
};

function BookingStatus({ status }) {
    const label = STATUS_LABELS[status] || "Unknown";

    return (
        <span className={`booking-status status-${status || "unknown"}`}>
            {label}
        </span>
    );
}

export default BookingStatus;
