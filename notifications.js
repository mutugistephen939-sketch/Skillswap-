
// ==========================================
// SKILLSWAP - LIVE MESSAGE NOTIFICATIONS
// ==========================================

let notificationUser = null;
let notificationChannel = null;
let notificationStartedFor = null;

// ==========================================
// GET THE NOTIFICATION DOT
// ==========================================

function getNotificationBadge() {
    return document.getElementById("messageNotificationBadge");
}

// ==========================================
// INITIALIZE NOTIFICATIONS
// ==========================================

function initializeNotifications() {

    const badge = getNotificationBadge();

    if (!badge) {
        console.error("Message notification badge not found.");
        return;
    }

    if (window.skillSwapCurrentUser) {
        startNotifications(window.skillSwapCurrentUser);
    }
}

// Listen for the logged-in user
document.addEventListener("skillSwapUserReady", function(event) {

    notificationUser = event.detail;

    if (document.readyState !== "loading") {
        startNotifications(notificationUser);
    }
});

// Wait until the dashboard is ready
if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeNotifications
    );

} else {

    initializeNotifications();

}

// ==========================================
// START NOTIFICATIONS
// ==========================================

async function startNotifications(user) {

    if (!user || !user.id) return;

    notificationUser = user;

    const badge = getNotificationBadge();

    if (!badge) {
        console.error("Notification badge is missing.");
        return;
    }

    // Avoid starting the same user's notifications twice
    if (notificationStartedFor === user.id) {
        await updateNotificationCount();
        return;
    }

    notificationStartedFor = user.id;

    await updateNotificationCount();

    if (notificationChannel) {
        await supabaseClient.removeChannel(notificationChannel);
        notificationChannel = null;
    }

    notificationChannel = supabaseClient
        .channel("skill-notifications-" + user.id)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "messages",
                filter: "receiver_id=eq." + user.id
            },
            function() {
                updateNotificationCount();
            }
        )
        .subscribe();
}

// ==========================================
// UPDATE THE RED NOTIFICATION DOT
// ==========================================

async function updateNotificationCount() {

    const badge = getNotificationBadge();

    if (!notificationUser || !badge) return;

    const { count, error } = await supabaseClient
        .from("messages")
        .select("id", {
            count: "exact",
            head: true
        })
        .eq("receiver_id", notificationUser.id)
        .eq("is_read", false);

    if (error) {
        console.error("Notification error:", error);
        return;
    }

    const unreadCount = count || 0;

    // Show the red dot when unread messages exist
    badge.style.setProperty(
        "display",
        unreadCount > 0 ? "inline-block" : "none",
        "important"
    );

    badge.title = unreadCount + " unread messages";
}

// Refresh the count when returning to the dashboard
window.addEventListener("pageshow", function() {
    if (notificationUser) {
        updateNotificationCount();
    }
});
