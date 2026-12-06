
import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// ========================================
// DOFINITY CUSTOM POPUP
// ========================================

function showPopup(
    title,
    message,
    type = "success",
    buttonText = "Continue",
    callback = null
) {
    const existingPopup = document.getElementById("dofinityPopup");
    if (existingPopup) existingPopup.remove();

    const isSuccess = type === "success";

    const overlay = document.createElement("div");
    overlay.id = "dofinityPopup";

    overlay.innerHTML = `
        <div class="dofinity-popup-card">
            <div class="popup-icon ${isSuccess ? "success" : "error"}">
                ${isSuccess ? "✓" : "!"}
            </div>

            <span class="popup-label">
                ${isSuccess ? "WELCOME TO DOFINITY" : "DOFINITY NOTICE"}
            </span>

            <h2>${title}</h2>
            <p>${message}</p>

            <button type="button" id="popupContinueButton">
                ${buttonText} <span>→</span>
            </button>

            <div class="popup-footer">
                ✦ &nbsp; Plan better. Achieve more.
            </div>
        </div>
    `;

    const styles = document.createElement("style");

    styles.textContent = `
        #dofinityPopup {
            position: fixed;
            inset: 0;
            z-index: 999999;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            background: rgba(25, 12, 39, .72);
            backdrop-filter: blur(10px);
            animation: popupFade .3s ease;
        }

        .dofinity-popup-card {
            width: 100%;
            max-width: 410px;
            padding: 38px 32px 28px;
            text-align: center;
            border-radius: 25px;
            background: linear-gradient(145deg, #ffffff, #f8f2ff);
            box-shadow: 0 25px 80px rgba(20, 5, 35, .3);
            animation: popupEnter .4s ease;
        }

        .popup-icon {
            width: 76px;
            height: 76px;
            margin: 0 auto 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            color: white;
            font-size: 38px;
            font-weight: 600;
        }

        .popup-icon.success {
            background: linear-gradient(135deg, #7138c8, #c16bd5);
            box-shadow: 0 10px 28px rgba(125, 65, 190, .28);
        }

        .popup-icon.error {
            background: linear-gradient(135deg, #df5476, #f18a9b);
            box-shadow: 0 10px 28px rgba(220, 75, 110, .25);
        }

        .popup-label {
            color: #9860c5;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 3px;
        }

        .dofinity-popup-card h2 {
            margin: 13px 0 10px;
            color: #342442;
            font-size: 27px;
            font-weight: 750;
        }

        .dofinity-popup-card p {
            margin: 0 auto 27px;
            max-width: 310px;
            color: #81768d;
            font-size: 13px;
            line-height: 1.8;
        }

        .dofinity-popup-card button {
            width: 100%;
            padding: 15px 18px;
            border: none;
            border-radius: 12px;
            color: white;
            background: linear-gradient(110deg, #7138c8, #a85cdd, #d16cbb);
            box-shadow: 0 8px 22px rgba(125, 65, 190, .25);
            font-size: 14px;
            font-weight: 650;
            cursor: pointer;
            transition: .25s ease;
        }

        .dofinity-popup-card button:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 28px rgba(125, 65, 190, .35);
        }

        .dofinity-popup-card button span {
            margin-left: 8px;
            font-size: 18px;
        }

        .popup-footer {
            margin-top: 23px;
            color: #a399ae;
            font-size: 10px;
            letter-spacing: .5px;
        }

        @keyframes popupFade {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        @keyframes popupEnter {
            from {
                opacity: 0;
                transform: translateY(20px) scale(.94);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
    `;

    document.head.appendChild(styles);
    document.body.appendChild(overlay);

    document.getElementById("popupContinueButton").addEventListener(
        "click",
        () => {
            overlay.remove();
            if (callback) callback();
        }
    );
}

// ========================================
// GOOGLE LOGIN BUTTON
// ========================================

document.addEventListener("DOMContentLoaded", function () {
    const googleLoginButton = document.getElementById("googleLoginButton");

    if (googleLoginButton) {
        googleLoginButton.addEventListener("click", function (event) {
            event.preventDefault();

            showPopup(
                "Google Sign-in Unavailable",
                "Google sign-in is currently unavailable. Please use your email address and password to log in.",
                "error",
                "Got it"
            );
        });
    }
});

// ========================================
// LOGIN FORM
// ========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const submitButton =
            loginForm.querySelector('button[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Logging In...";
        }

        try {
            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;
            const token = await user.getIdToken();

            sessionStorage.setItem("token", token);

            sessionStorage.setItem("user", JSON.stringify({
                uid: user.uid,
                name: user.displayName || "User",
                email: user.email
            }));

            showPopup(
                "Login Successful!",
                `Welcome back, ${user.displayName || "User"}! Your DOFINITY workspace is ready.`,
                "success",
                "Open My Dashboard",
                function () {
                    window.location.href = "dashboard.html";
                }
            );

        } catch (error) {
            console.error("Login error:", error);

            let title = "Login Failed";
            let message = "Something went wrong. Please try again.";

            if (
                error.code === "auth/invalid-credential" ||
                error.code === "auth/wrong-password" ||
                error.code === "auth/user-not-found"
            ) {
                title = "Invalid Login Details";
                message = "The email address or password is incorrect. Please check your details and try again.";

            } else if (error.code === "auth/invalid-email") {
                title = "Invalid Email";
                message = "Please enter a valid email address.";

            } else if (error.code === "auth/too-many-requests") {
                title = "Too Many Attempts";
                message = "Access has been temporarily restricted. Please try again later.";

            } else if (error.code === "auth/network-request-failed") {
                title = "Connection Problem";
                message = "Please check your internet connection and try again.";

            } else {
                message = error.message;
            }

            showPopup(title, message, "error", "Try Again");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Login";
            }
        }
    });
}

// ========================================
// FORGOT PASSWORD
// ========================================

const forgotPasswordLink =
    document.getElementById("forgotPassword");

if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        if (!email) {
            showPopup(
                "Email Required",
                "Please enter your registered email address first.",
                "error",
                "Okay"
            );
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);

            showPopup(
                "Reset Email Sent!",
                "A password reset link has been sent to your email address. Please check your inbox.",
                "success",
                "Got It"
            );

        } catch (error) {
            console.error("Password reset error:", error);

            showPopup(
                "Unable to Send Email",
                error.code === "auth/user-not-found"
                    ? "No account was found with this email address."
                    : error.message,
                "error",
                "Try Again"
            );
        }
    });
}
