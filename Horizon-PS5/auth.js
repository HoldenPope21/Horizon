
const GOOGLE_CLIENT_ID = "1041104165753-9ucthi1qppdf9atp7pc93gigqgllujct.apps.googleusercontent.com";

let deviceCode = null;
let pollTimer = null;
let pollInterval = 5;
let googleAccessToken = null;

function showSignIn() {
    const old = document.getElementById("signin-overlay");
    if (old) old.remove();

    const overlay = document.createElement("div");
    overlay.id = "signin-overlay";

    overlay.innerHTML = `
        <div class="signin-box">
            <button id="signin-close">✕</button>
            <h1>Sign in to YouTube</h1>
            <p>Use your phone or computer to sign in.</p>
            <div id="signin-qr">Preparing QR code...</div>
            <h2 id="signin-code"></h2>
            <p id="signin-status">Connecting to Google...</p>
            <button id="signin-retry">Try again</button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("signin-close").onclick = () => {
        clearTimeout(pollTimer);
        deviceCode = null;
        overlay.remove();
    };

    document.getElementById("signin-retry").onclick = startGoogleSignIn;

    startGoogleSignIn();
}

async function startGoogleSignIn() {
    const status = document.getElementById("signin-status");
    const qr = document.getElementById("signin-qr");
    const code = document.getElementById("signin-code");

    if (!status || !qr || !code) return;

    clearTimeout(pollTimer);
    deviceCode = null;
    googleAccessToken = null;
    pollInterval = 5;

    status.textContent = "Connecting to Google...";
    qr.textContent = "Preparing QR code...";
    code.textContent = "";

    try {
        const response = await fetch(
            "https://oauth2.googleapis.com/device/code",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    scope: "https://www.googleapis.com/auth/youtube.readonly"
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error_description || data.error);
        }

        deviceCode = data.device_code;
        pollInterval = data.interval || 5;

        const verificationUrl =
            data.verification_url || data.verification_uri;

        code.textContent = data.user_code;

        qr.innerHTML = `
            <img
                alt="Google sign-in QR code"
                src="https://quickchart.io/qr?size=220&text=${encodeURIComponent(verificationUrl)}"
            >
            <p><a href="${verificationUrl}" target="_blank">Open Google sign-in</a></p>
        `;

        status.textContent = "Scan the QR code and enter the code shown above.";

        checkGoogleSignIn();

    } catch (error) {
        status.textContent = error.message;
        qr.textContent = "QR code unavailable.";
        console.error("Google sign-in error:", error);
    }
}

async function checkGoogleSignIn() {
    if (!deviceCode) return;

    try {
        const response = await fetch(
            "https://oauth2.googleapis.com/token",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    device_code: deviceCode,
                    grant_type: "urn:ietf:params:oauth:grant-type:device_code"
                })
            }
        );

        const data = await response.json();

        if (data.access_token) {
            clearTimeout(pollTimer);
            googleAccessToken = data.access_token;
            deviceCode = null;

            const status = document.getElementById("signin-status");
            const code = document.getElementById("signin-code");
            const qr = document.getElementById("signin-qr");
            const button = document.getElementById("youtube-signin");

            if (status) status.textContent = "You're signed in to YouTube!";
            if (code) code.textContent = "Welcome!";
            if (qr) qr.textContent = "✓";
            if (button) button.textContent = "Account connected";

            console.log("Google authorization successful!");
            return;
        }

        if (data.error === "slow_down") {
            pollInterval += 5;
        } else if (data.error === "access_denied" ||
                   data.error === "expired_token") {
            clearTimeout(pollTimer);
            deviceCode = null;

            const status = document.getElementById("signin-status");
            if (status) status.textContent = "Sign-in expired or was denied. Please try again.";
            return;
        } else if (data.error && data.error !== "authorization_pending") {
            console.error("Google OAuth error:", data);
        }

    } catch (error) {
        console.error("Sign-in check failed:", error);
    }

    if (deviceCode) {
        pollTimer = setTimeout(checkGoogleSignIn, pollInterval * 1000);
    }
}

function addSignInButton() {
    if (document.getElementById("youtube-signin")) return;

    const button = document.createElement("button");
    button.id = "youtube-signin";
    button.textContent = "Sign in";
    button.onclick = showSignIn;

    Object.assign(button.style, {
        position: "fixed",
        top: "18px",
        right: "30px",
        zIndex: "99999",
        background: "#3ea6ff",
        color: "#0f0f0f",
        border: "none",
        borderRadius: "20px",
        padding: "11px 22px",
        fontSize: "16px",
        fontWeight: "600",
        cursor: "pointer"
    });

    document.body.appendChild(button);

    const search = document.getElementById("search");
    if (search && search.parentElement) {
        search.parentElement.style.transform = "translateX(-75px)";
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addSignInButton);
} else {
    addSignInButton();
}
