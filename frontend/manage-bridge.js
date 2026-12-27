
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
// LOAD ALL EXISTING BRIDGES
// ==========================================

async function loadBridgeList() {
    const listBox = document.getElementById("bridge-list");

    listBox.innerHTML = "<p>Loading bridges...</p>";

    try {
        const response = await fetch(
            `${API_BASE}/api/bridges/all`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            listBox.innerHTML =
                `<p>Failed to load bridges: ${data.error || "Unknown error"}</p>`;
            return;
        }

        listBox.innerHTML = "";

        if (!Array.isArray(data) || data.length === 0) {
            listBox.innerHTML = "<p>No bridges have been added yet.</p>";
            return;
        }

        data.forEach((bridge) => {
            const row = document.createElement("div");

            row.className = "manage-row";

            const status = bridge.is_active
                ? "Active"
                : "Inactive";

            row.innerHTML = `
                <div>
                    <div class="manage-row-title">
                        ${bridge.name} (${bridge.code})
                    </div>

                    <div class="manage-row-sub">
                        ${bridge.location}
                    </div>

                    <div class="manage-row-sub">
                        Status: ${status}
                    </div>
                </div>

                ${
                    bridge.is_active
                    ? `<button class="delete-btn" data-id="${bridge.id}">
                        Delete
                       </button>`
                    : `<span>Inactive</span>`
                }
            `;

            listBox.appendChild(row);
        });

        // ==========================================
        // DELETE BRIDGE
        // ==========================================

        document.querySelectorAll(".delete-btn").forEach((btn) => {

            btn.addEventListener("click", async () => {

                const id = btn.getAttribute("data-id");

                if (!confirm("Mark this bridge as inactive?")) {
                    return;
                }

                try {
                    const response = await fetch(
                        `${API_BASE}/api/bridges/${id}`,
                        {
                            method: "DELETE",
                            headers: getAuthHeaders()
                        }
                    );

                    const result = await response.json();

                    if (response.ok) {
                        alert("Bridge successfully marked as inactive.");
                        await loadBridgeList();
                    } else {
                        alert(
                            result.error || "Failed to delete bridge."
                        );
                    }

                } catch (error) {
                    alert("Could not connect to the server.");
                }
            });
        });

    } catch (error) {
        console.error("Error loading bridges:", error);

        listBox.innerHTML =
            "<p>Could not connect to the server. Please try again.</p>";
    }
}

// ==========================================
// ADD NEW BRIDGE
// ==========================================

document
    .getElementById("add-bridge-form")
    .addEventListener("submit", async (e) => {

        e.preventDefault();

        const messageBox = document.getElementById("form-message");

        messageBox.textContent = "";

        const body = {
            code: document.getElementById("code").value,

            name: document.getElementById("name").value,

            location: document.getElementById("location").value,

            warning_threshold_cm: parseFloat(
                document.getElementById("warning_threshold_cm").value
            ),

            danger_threshold_cm: parseFloat(
                document.getElementById("danger_threshold_cm").value
            ),

            vibration_threshold_g: parseFloat(
                document.getElementById("vibration_threshold_g").value
            ),

            latitude: parseFloat(
                document.getElementById("latitude").value
            ),

            longitude: parseFloat(
                document.getElementById("longitude").value
            )
        };

        try {
            const response = await fetch(
                `${API_BASE}/api/bridges`,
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
                    data.error || "Failed to add bridge.";

                return;
            }

            messageBox.style.color = "#34d399";

            messageBox.textContent =
                `Bridge "${data.name}" added successfully.`;

            document.getElementById("add-bridge-form").reset();

            // Refresh the complete bridge list
            await loadBridgeList();

        } catch (error) {
            console.error("Error adding bridge:", error);

            messageBox.style.color = "#f87171";

            messageBox.textContent =
                "Could not reach the server. Please try again.";
        }
    });

// ==========================================
// INITIALISE BRIDGE LIST
// ==========================================

loadBridgeList();
