// ==========================================
// SAFEBRIDGE ADMIN AUTHENTICATION
// ==========================================

const loggedInUser = JSON.parse(
    localStorage.getItem("bridgeguard_user")
);

// Check whether the user is logged in and is an admin
if (!loggedInUser || loggedInUser.role !== "admin") {
    window.location.href = "login.html?reason=unauthorized";
    throw new Error("Admin access required.");
}

// Display logged-in admin
document.getElementById("welcome-text").textContent =
    `Logged in as ${loggedInUser.name} (Admin)`;