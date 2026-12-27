
 // ==========================================
 // SAFEBRIDGE CONFIGURATION
 // ==========================================

const API_BASE = "https://safebridge-api.onrender.com";

const loggedInUser = JSON.parse(
    localStorage.getItem("bridgeguard_user")
);

const token = localStorage.getItem("bridgeguard_token");

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

if (!loggedInUser || !token) {
    window.location.href = "login.html?reason=notloggedin";
    throw new Error("Please log in.");
}

if (loggedInUser.role !== "admin") {
    window.location.href = "login.html?reason=unauthorized";
    throw new Error("Admin access required.");
}

// ==========================================
// AUTHENTICATION HEADERS
// ==========================================

function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// ==========================================
// LOAD EXISTING STAFF ACCOUNTS
// ==========================================

async function loadStaffList() {
    const listBox = document.getElementById("staff-list");

    listBox.innerHTML = "<p>Loading accounts...</p>";

    try {
        const response = await fetch(
            `${API_BASE}/api/users`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const users = await response.json();

        if (!response.ok) {
            listBox.textContent =
                users.error || "Failed to load accounts.";
            return;
        }

        if (!Array.isArray(users)) {
            listBox.textContent = "Unexpected response from server.";
            return;
        }

        listBox.innerHTML = "";

        if (users.length === 0) {
            listBox.textContent = "No accounts found.";
            return;
        }

        users.forEach((user) => {
            const row = document.createElement("div");
            row.className = "manage-row";

            const details = document.createElement("div");

            const title = document.createElement("div");
            title.className = "manage-row-title";
            title.textContent =
                `${user.name} ${user.surname} (@${user.username})`;

            const subtitle = document.createElement("div");
            subtitle.className = "manage-row-sub";
            subtitle.textContent = user.role;

            details.appendChild(title);
            details.appendChild(subtitle);

            row.appendChild(details);

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "Delete";
            deleteButton.setAttribute("data-id", user.id);

            row.appendChild(deleteButton);
            listBox.appendChild(row);
        });

        // ==========================================
        // DELETE STAFF ACCOUNT
        // ==========================================

        document.querySelectorAll(".delete-btn").forEach((btn) => {

            btn.addEventListener("click", async () => {

                const id = btn.getAttribute("data-id");

                if (!confirm("Mark this account as inactive?")) {
                    return;
                }

                try {
                    const response = await fetch(
                        `${API_BASE}/api/users/${id}`,
                        {
                            method: "DELETE",
                            headers: getAuthHeaders()
                        }
                    );

                    const data = await response.json();

                    if (response.ok) {
                        alert("Account successfully marked as inactive.");
                        await loadStaffList();
                    } else {
                        alert(
                            data.error || "Failed to delete account."
                        );
                    }

                } catch (error) {
                    console.error("Delete account error:", error);
                    alert("Could not connect to the server.");
                }
            });
        });

    } catch (error) {
        console.error("Load staff error:", error);

        listBox.textContent =
            "Could not connect to the server. Please try again.";
    }
}

// ==========================================
// ADD NEW STAFF ACCOUNT
// ==========================================

document
    .getElementById("add-staff-form")
    .addEventListener("submit", async (e) => {

        e.preventDefault();

        const messageBox = document.getElementById("form-message");

        messageBox.textContent = "";

        const body = {
            name: document.getElementById("name").value.trim(),

            surname: document.getElementById("surname").value.trim(),

            username: document.getElementById("username").value.trim(),

            password: document.getElementById("password").value,

            phone_number: document.getElementById("phone_number").value.trim(),

            role: document.getElementById("role").value
        };

        try {
            const response = await fetch(
                `${API_BASE}/api/users`,
                {
                    method: "POST",

                    headers: getAuthHeaders(),

                    body: JSON.stringify(body)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                messageBox.style.color = "#f87171";

                messageBox.textContent =
                    data.error || "Failed to add account.";

                return;
            }

            messageBox.style.color = "#34d399";

            messageBox.textContent =
                `Account "${data.username}" created successfully.`;

            document.getElementById("add-staff-form").reset();

            // Refresh existing accounts
            await loadStaffList();

        } catch (error) {
            console.error("Add staff error:", error);

            messageBox.style.color = "#f87171";

            messageBox.textContent =
                "Could not reach the server. Please try again.";
        }
    });

// ==========================================
// INITIALISE STAFF MANAGEMENT
// ==========================================

loadStaffList();
