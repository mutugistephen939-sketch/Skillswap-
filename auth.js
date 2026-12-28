// ==========================================
// SKILLSWAP - SUPABASE AUTHENTICATION
// ==========================================

// ==========================================
// SKILLSWAP - SUPABASE CONNECTION
// ==========================================

const SUPABASE_URL = "https://dowqosnedmambzxwqruk.supabase.co";

const SUPABASE_KEY = "sb_publishable_lMeeFxVNFtc6WKfkyPSwYA_9nqfsZB9";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. HELPER FUNCTIONS

function showAuthMessage(element, message, success = false) {
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "green" : "red";
}

function getCurrentPage() {
    return window.location.pathname.split("/").pop();
}


// 3. SIGN UP

const signupForm = document.getElementById("signupForm");

if (signupForm) {

    signupForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const message = document.getElementById("signupMessage");

        if (!name || !email || !password || !confirmPassword) {
            showAuthMessage(message, "Please fill in all fields.");
            return;
        }

        if (password.length < 8) {
            showAuthMessage(message, "Password must have at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showAuthMessage(message, "Your passwords do not match.");
            return;
        }

        const submitButton = signupForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Creating account...";

        try {

            const { data, error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        full_name: name
                    }
                }
            });

            if (error) throw error;

            if (data.session) {

                showAuthMessage(
                    message,
                    "Account created successfully!",
                    true
                );

                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 1000);

            } else {

                showAuthMessage(
                    message,
                    "Account created! Please check your email and click the confirmation link before signing in.",
                    true
                );

                submitButton.disabled = false;
                submitButton.textContent = "Create My Account";
            }

        } catch (error) {

            showAuthMessage(message, error.message);

            submitButton.disabled = false;
            submitButton.textContent = "Create My Account";
        }

    });
}


// 4. LOG IN

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("loginName").value.trim();
        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;
        const message = document.getElementById("loginMessage");

        if (!name || !email || !password) {
            showAuthMessage(message, "Please fill in all fields.");
            return;
        }

        const submitButton = loginForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Signing in...";

        try {

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) throw error;

            const { data: profile, error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .select("full_name")
                    .eq("id", data.user.id)
                    .maybeSingle();

            if (profileError) throw profileError;

            const savedName = profile?.full_name ||
                data.user.user_metadata?.full_name || "";

            if (savedName.toLowerCase() !== name.toLowerCase()) {

                await supabaseClient.auth.signOut();

                showAuthMessage(
                    message,
                    "The full name does not match this account."
                );

                submitButton.disabled = false;
                submitButton.textContent = "Sign In";

                return;
            }

            showAuthMessage(message, "Login successful!", true);

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 700);

        } catch (error) {

            showAuthMessage(message, error.message);

            submitButton.disabled = false;
            submitButton.textContent = "Sign In";
        }

    });
}


// 5. PROTECT PRIVATE PAGES

const protectedPages = [
    "dashboard.html",
    "messages.html",
    "profile.html",
    "explore.html"
];

const currentPage = getCurrentPage();

if (protectedPages.includes(currentPage)) {

    async function protectPage() {

        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            window.location.href = "login.html";
            return;
        }

        const user = data.user;

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .maybeSingle();

        if (profileError) {

            alert("Could not load your profile. Please refresh the page.");

            return;
        }

        const currentUser = {
            id: user.id,
            name: profile?.full_name ||
                user.user_metadata?.full_name || "",
            email: user.email,
            avatar_url: profile?.avatar_url || null
        };

        window.skillSwapCurrentUser = currentUser;


        // UPDATE WELCOME NAME

        const welcomeName = document.getElementById("welcomeName");

        if (welcomeName) {
            welcomeName.textContent = currentUser.name;
        }


        // UPDATE ACCOUNT NAME WITHOUT REMOVING AVATAR

        const accountDisplayName =
            document.getElementById("accountDisplayName");

        if (accountDisplayName) {
            accountDisplayName.textContent = currentUser.name;
        }


        // UPDATE PROFILE INFORMATION

        const profileName = document.getElementById("profileName");
        const profileEmail = document.getElementById("profileEmail");
        const profileFullName = document.getElementById("profileFullName");
        const profileEmailInput = document.getElementById("profileEmailInput");

        if (profileName) {
            profileName.textContent = currentUser.name;
        }

        if (profileEmail) {
            profileEmail.textContent = currentUser.email;
        }

        if (profileFullName) {
            profileFullName.value = currentUser.name;
        }

        if (profileEmailInput) {
            profileEmailInput.value = currentUser.email;
        }


        // NOTIFY OTHER SKILLSWAP PAGES

        document.dispatchEvent(
            new CustomEvent("skillSwapUserReady", {
                detail: currentUser
            })
        );

    }

    protectPage();

}


// 6. LOG OUT

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function() {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {

            alert("Could not log out. Please try again.");

            return;
        }

        window.location.href = "index.html";

    });

}