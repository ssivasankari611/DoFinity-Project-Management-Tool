
import { auth } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    updateProfile,
    signOut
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

    const card = document.createElement("div");
    card.className = "dofinity-popup-card";

    const icon = document.createElement("div");
    icon.className = `popup-icon ${isSuccess ? "success" : "error"}`;
    icon.textContent = isSuccess ? "✓" : "!";

    const label = document.createElement("span");
    label.className = "popup-label";
    label.textContent = isSuccess
        ? "WELCOME TO DOFINITY"
        : "DOFINITY NOTICE";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const description = document.createElement("p");
    description.textContent = message;

    const button = document.createElement("button");
    button.type = "button";
    button.id = "popupContinueButton";
    button.append(document.createTextNode(buttonText + " "));

    const arrow = document.createElement("span");
    arrow.textContent = "→";
    button.appendChild(arrow);

    const footer = document.createElement("div");
    footer.className = "popup-footer";
    footer.textContent = "✦  Plan better. Achieve more.";

    card.append(icon, label, heading, description, button, footer);
    overlay.appendChild(card);

    // Add popup styles only once
    if (!document.getElementById("dofinityPopupStyles")) {
        const styles = document.createElement("style");
        styles.id = "dofinityPopupStyles";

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
                background: linear-gradient(
                    110deg, #7138c8, #a85cdd, #d16cbb
                );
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
    }

    document.body.appendChild(overlay);

    button.addEventListener("click", () => {
        overlay.remove();

        if (callback) callback();
    });
}


// Google sign-up is intentionally unavailable. Use the existing branded
// popup instead of a browser alert.
const googleSignupButton = document.getElementById("googleSignupButton");
if (googleSignupButton) {
    googleSignupButton.addEventListener("click", function (event) {
        event.preventDefault();
        showPopup(
            "Google Sign-in Unavailable",
            "Google sign-in is currently unavailable. Please use your email address and password to create an account.",
            "error",
            "Got it"
        );
    });
}

// ========================================
// SIGNUP FORM
// ========================================

const signupForm = document.getElementById("signupForm");

if (signupForm) {

    signupForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const submitButton =
            signupForm.querySelector('button[type="submit"]');

        // VALIDATE NAME

        if (!name) {
            showPopup(
                "Name Required",
                "Please enter your full name to create your DOFINITY account.",
                "error",
                "Try Again"
            );
            return;
        }

        // VALIDATE PASSWORD

        if (password !== confirmPassword) {
            showPopup(
                "Passwords Don't Match",
                "Please make sure both password fields contain the same password.",
                "error",
                "Try Again"
            );
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Creating Account...";
        }

        let accountCreated = false;

        try {

            // CREATE FIREBASE ACCOUNT

            const userCredential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

            // SAVE USER DISPLAY NAME

            await updateProfile(userCredential.user, {
                displayName: name
            });

            accountCreated = true;

        } catch (error) {

            console.error("Signup error:", error);

            let title = "Signup Failed";
            let message = "Something went wrong. Please try again.";

            if (error.code === "auth/email-already-in-use") {
                title = "Email Already Registered";
                message =
                    "This email is already associated with an account. Please log in instead.";

            } else if (error.code === "auth/weak-password") {
                title = "Weak Password";
                message =
                    "Please choose a stronger password with at least 6 characters.";

            } else if (error.code === "auth/invalid-email") {
                title = "Invalid Email";
                message = "Please enter a valid email address.";

            } else if (error.code === "auth/network-request-failed") {
                title = "Connection Problem";
                message =
                    "Please check your internet connection and try again.";

            } else {
                message = error.message;
            }

            showPopup(title, message, "error", "Try Again");

        }

        if (accountCreated) {

            try {

                // SIGN OUT AFTER ACCOUNT CREATION
                // USER MUST LOG IN AGAIN

                await signOut(auth);

                showPopup(
                    "Account Created!",
                    `Welcome to DOFINITY, ${name}! Your account has been created successfully. Please log in to continue.`,
                    "success",
                    "Go to Login",
                    function () {
                        window.location.href = "index.html";
                    }
                );

            } catch (error) {

                console.error("Sign-out error:", error);

                showPopup(
                    "Account Created!",
                    "Your account was created, but automatic sign-out failed. Please sign out before logging in again.",
                    "success",
                    "Go to Login",
                    function () {
                        window.location.href = "index.html";
                    }
                );
            }
        }

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Create Account";
        }
    });
}
// ========================================
// GOOGLE SIGNUP BUTTON
// ========================================

document.addEventListener("DOMContentLoaded", function () {

    const googleSignupButton =
        document.getElementById("googleSignupButton");

    if (googleSignupButton) {
        googleSignupButton.addEventListener("click", function (event) {
            event.preventDefault();

            showPopup(
                "Google Sign-up Unavailable",
                "Google sign-in is currently unavailable. Please use your email address and password to create an account.",
                "error",
                "Got it"
            );
        });
    }

});