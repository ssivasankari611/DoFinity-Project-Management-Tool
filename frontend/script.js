
const API_URL = "https://dofinity-project-management-tool.onrender.com/api";

// CUSTOM DOFINITY POPUP
function showPopup(title, message, type = "success", buttonText = "Continue", callback = null) {
    const oldPopup = document.getElementById("dofinityPopup");
    if (oldPopup) oldPopup.remove();

    const styles = `
        #dofinityPopup {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            background: rgba(20, 10, 40, 0.65);
            backdrop-filter: blur(8px);
            animation: popupFade 0.3s ease;
        }

        #dofinityPopup .popup-card {
            width: 100%;
            max-width: 390px;
            padding: 35px 28px;
            text-align: center;
            border-radius: 25px;
            background: linear-gradient(145deg, #ffffff, #f4edff);
            box-shadow: 0 20px 60px rgba(0,0,0,0.25);
            animation: popupScale 0.35s ease;
        }

        #dofinityPopup .popup-icon {
            width: 85px;
            height: 85px;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            font-size: 42px;
            background: linear-gradient(135deg, #d8ffe9, #a8f0c6);
            color: #16834c;
        }

        #dofinityPopup h2 {
            margin: 0 0 12px;
            font-size: 26px;
            color: #342052;
        }

        #dofinityPopup p {
            margin: 0 0 25px;
            color: #70677f;
            font-size: 15px;
            line-height: 1.6;
        }

        #dofinityPopup .popup-button {
            width: 100%;
            padding: 14px;
            border: none;
            border-radius: 13px;
            color: white;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            background: linear-gradient(110deg, #7138c8, #b15ce5, #e06bb5);
            box-shadow: 0 7px 18px rgba(125, 65, 190, 0.25);
            transition: transform 0.2s, box-shadow 0.2s;
        }

        #dofinityPopup .popup-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 22px rgba(125, 65, 190, 0.35);
        }

        @keyframes popupFade {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        @keyframes popupScale {
            from { transform: scale(0.85); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
        }
    `;

    if (!document.getElementById("dofinityPopupStyles")) {
        const styleElement = document.createElement("style");
        styleElement.id = "dofinityPopupStyles";
        styleElement.textContent = styles;
        document.head.appendChild(styleElement);
    }

    const popup = document.createElement("div");
    popup.id = "dofinityPopup";

    const icon = type === "success" ? "✓" : "!";

    popup.innerHTML = `
        <div class="popup-card">
            <div class="popup-icon">${icon}</div>
            <h2>${title}</h2>
            <p>${message}</p>
            <button class="popup-button" id="popupContinue">
                ${buttonText}
            </button>
        </div>
    `;

    document.body.appendChild(popup);

    document.getElementById("popupContinue").addEventListener("click", () => {
        popup.remove();
        if (callback) callback();
    });
}


// GOOGLE SIGN-IN BUTTON - LOGIN AND SIGNUP
document.querySelectorAll(".google-button").forEach(function (button) {
    button.addEventListener("click", function (event) {
        event.preventDefault();

        showPopup(
            "Google Sign-In Unavailable",
            "Google Sign-In is temporarily unavailable. Kindly sign up or log in using your email address.",
            "error",
            "Okay"
        );
    });
});


// SIGNUP
const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nameInput = signupForm.querySelector(
            'input[name="name"], input[autocomplete="name"]'
        ) || signupForm.querySelector('input[type="text"]');

        const emailInput = signupForm.querySelector('input[type="email"]');

        const passwordInputs = signupForm.querySelectorAll(
            'input[type="password"]'
        );

        const name = nameInput?.value.trim();
        const email = emailInput?.value.trim();
        const password = passwordInputs[0]?.value;
        const confirmPassword = passwordInputs[1]?.value;

        if (!name || !email || !password || !confirmPassword) {
            showPopup("Missing Details", "Please fill in all fields.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showPopup("Password Mismatch", "Your passwords do not match. Please try again.", "error");
            return;
        }

        try {
            const response = await fetch(`${API_URL}/auth/signup`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                showPopup("Signup Failed", data.message || "Please try again.", "error");
                return;
            }

            showPopup(
                "Account Created!",
                "You're all set! Welcome to DOFINITY. Your productivity journey starts here.",
                "success",
                "Continue to Login",
                () => {
                    window.location.href = "index.html";
                }
            );

        } catch (error) {
            showPopup("Connection Error", "Cannot connect to the server. Please try again.", "error");
            console.error(error);
        }
    });
}


// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = loginForm.querySelector(
            'input[type="email"]'
        )?.value.trim();

        const password = loginForm.querySelector(
            'input[type="password"]'
        )?.value;

        if (!email || !password) {
            showPopup("Missing Details", "Please enter your email and password.", "error");
            return;
        }

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                showPopup("Login Failed", data.message || "Please check your details.", "error");
                return;
            }

            // SAVE USER AND JWT TOKEN
            sessionStorage.setItem(
                "dofinityUser",
                JSON.stringify(data.user)
            );

            sessionStorage.setItem(
                "dofinityToken",
                data.token
            );

            showPopup(
                "Welcome to DOFINITY!",
                `Great to see you, ${data.user.name}! Let's make today productive.`,
                "success",
                "Let's Go!",
                () => {
                    window.location.href = "dashboard.html";
                }
            );

        } catch (error) {
            showPopup("Connection Error", "Cannot connect to the server. Please try again.", "error");
            console.error(error);
        }
    });
}
