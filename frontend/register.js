
const API_URL = "https://safebridge-api.onrender.com";

const registerForm = document.getElementById("register-form");
const registerError = document.getElementById("register-error");

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = document.getElementById("name").value.trim();
  const surname = document.getElementById("surname").value.trim();
  const username = document.getElementById("username").value.trim();
  const phone_number = document.getElementById("phone_number").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirm-password").value;

  registerError.textContent = "";

  // Check whether passwords match
  if (password !== confirmPassword) {
    registerError.textContent = "Passwords do not match.";
    return;
  }

  // Check password length
  if (password.length < 8) {
    registerError.textContent =
      "Password must be at least 8 characters long.";
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        surname,
        username,
        phone_number,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Registration failed.");
    }

    alert("Your SafeBridge account has been created successfully!");

    // Redirect to login page
    window.location.href = "login.html";

  } catch (error) {
    console.error("Registration error:", error);

    registerError.textContent =
      error.message || "Unable to connect to the server. Please try again.";
  }
});
