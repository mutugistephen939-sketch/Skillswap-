// ==========================================
// SKILLSWAP - MESSAGING SYSTEM
// SUPABASE + MEMBER PHOTOS + UNREAD MESSAGES
// ==========================================

let currentUser = null;
let activeConversation = null;
let conversations = [];
let realtimeChannel = null;
let messagingStarted = false;

const chatList = document.getElementById("chatList");
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatHeader = document.getElementById("chatHeader");
const conversationSearch = document.getElementById("conversationSearch");

// ==========================================
// USER READY
// ==========================================

document.addEventListener("skillSwapUserReady", function(event) {
    startMessaging(event.detail);
});

if (window.skillSwapCurrentUser) {
    startMessaging(window.skillSwapCurrentUser);
}

// ==========================================
// HELPERS
// ==========================================

function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

function getInitial(name) {
    return (name || "?").trim().charAt(0).toUpperCase();
}

function getOtherUserId(conversation) {
    return conversation.participant_one === currentUser.id
        ? conversation.participant_two
        : conversation.participant_one;
}

// ==========================================
// START MESSAGING
// ==========================================

async function startMessaging(user) {
    if (messagingStarted || !user) return;

    messagingStarted = true;
    currentUser = user;

    try {
        await loadConversations();

        let pendingChat = null;

        try {
            pendingChat = JSON.parse(
                localStorage.getItem("skillSwapOpenChat") || "null"
            );
        } catch (error) {
            pendingChat = null;
        }

        if (pendingChat && pendingChat.userId) {
            await openConversation(
                pendingChat.userId,
                pendingChat.name
            );

            localStorage.removeItem("skillSwapOpenChat");
        } else {
            displayConversations();
            displayMessages();
        }

    } catch (error) {
        console.error("Messaging startup error:", error);
        alert("Could not load your conversations: " + error.message);
    }
}

// ==========================================
// LOAD CONVERSATIONS AND MEMBER PROFILES
// ==========================================

async function loadConversations() {
    const { data, error } = await supabaseClient
        .from("conversations")
        .select("*")
        .or(
            "participant_one.eq." + currentUser.id +
            ",participant_two.eq." + currentUser.id
        )
        .order("last_message_at", { ascending: false });

    if (error) throw error;

    conversations = data || [];

    if (!conversations.length) {
        displayConversations();
        return;
    }

    const otherUserIds = conversations.map(function(conversation) {
        return getOtherUserId(conversation);
    });

    // Get names and profile photos from Supabase.
    const { data: profiles, error: profileError } =
        await supabaseClient.rpc("get_chat_profiles", {
            p_user_ids: otherUserIds
        });

    if (profileError) throw profileError;

    const profileMap = {};

    (profiles || []).forEach(function(profile) {
        profileMap[profile.id] = {
            name: profile.full_name || "SkillSwap member",
            avatar: profile.avatar_url || ""
        };
    });

    conversations.forEach(function(conversation) {
        const otherId = getOtherUserId(conversation);
        const profile = profileMap[otherId];

        conversation.otherName = profile
            ? profile.name
            : "SkillSwap member";

        conversation.otherAvatar = profile
            ? profile.avatar
            : "";
    });

    // Load latest messages and unread counts.
    const conversationIds = conversations.map(function(item) {
        return item.id;
    });

    const { data: allMessages, error: messagesError } =
        await supabaseClient
            .from("messages")
            .select("conversation_id, content, created_at, sender_id, receiver_id, is_read")
            .in("conversation_id", conversationIds)
            .order("created_at", { ascending: false });

    if (messagesError) throw messagesError;

    conversations.forEach(function(conversation) {
        const conversationMessages = (allMessages || []).filter(function(message) {
            return message.conversation_id === conversation.id;
        });

        conversation.lastMessage = conversationMessages[0] || null;

        conversation.unreadCount = conversationMessages.filter(function(message) {
            return (
                message.receiver_id === currentUser.id &&
                message.is_read === false
            );
        }).length;
    });

    displayConversations();
}

// ==========================================
// DISPLAY CONVERSATION LIST
// ==========================================

function displayConversations() {
    if (!chatList) return;

    const term = conversationSearch
        ? conversationSearch.value.toLowerCase().trim()
        : "";

    const filtered = conversations.filter(function(conversation) {
        return (conversation.otherName || "")
            .toLowerCase()
            .includes(term);
    });

    if (!filtered.length) {
        chatList.innerHTML =
            "<p class='empty-message'>No conversations yet.</p>";
        return;
    }

    chatList.innerHTML = filtered.map(function(conversation) {
        const name = conversation.otherName || "SkillSwap member";
        const initial = getInitial(name);
        const photo = conversation.otherAvatar || "";

        const avatarHTML = photo
            ? `
                <span class="chat-avatar">
                    <img
                        class="chat-avatar-image"
                        src="${escapeHTML(photo)}"
                        alt="${escapeHTML(name)}"
                        onerror="this.remove()">
                    <span class="chat-avatar-initial">
                        ${escapeHTML(initial)}
                    </span>
                </span>
            `
            : `
                <span class="chat-avatar">
                    ${escapeHTML(initial)}
                </span>
            `;

        const preview = conversation.lastMessage
            ? conversation.lastMessage.content
            : "Start a conversation";

        const unread = conversation.unreadCount || 0;

        const time = conversation.lastMessage
            ? new Date(conversation.lastMessage.created_at)
                .toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                })
            : "";

        return `
            <button
                type="button"
                class="conversation-btn ${
                    activeConversation &&
                    activeConversation.id === conversation.id
                        ? "active"
                        : ""
                }"
                data-id="${escapeHTML(conversation.id)}">

                ${avatarHTML}

                <span class="conversation-details">
                    <strong>${escapeHTML(name)}</strong>
                    <span class="conversation-preview">
                        ${escapeHTML(preview)}
                    </span>
                </span>

                <span class="conversation-meta">
                    <small>${escapeHTML(time)}</small>
                    ${unread > 0
                        ? `<span class="unread-dot">${unread}</span>`
                        : ""}
                </span>
            </button>
        `;
    }).join("");
}

// ==========================================
// OPEN OR CREATE CONVERSATION
// ==========================================

async function openConversation(otherUserId, otherName) {
    if (!otherUserId || otherUserId === currentUser.id) {
        alert("You cannot start a conversation with yourself.");
        return;
    }

    let existing = conversations.find(function(conversation) {
        return (
            conversation.participant_one === otherUserId ||
            conversation.participant_two === otherUserId
        );
    });

    if (existing) {
        activeConversation = existing;

    } else {
        const { data, error } = await supabaseClient
            .from("conversations")
            .insert({
                participant_one: currentUser.id,
                participant_two: otherUserId
            })
            .select()
            .single();

        if (error) throw error;

        activeConversation = data;
        activeConversation.otherName =
            otherName || "SkillSwap member";
    }

    await loadConversations();

    const refreshed = conversations.find(function(item) {
        return item.id === activeConversation.id;
    });

    if (refreshed) {
        activeConversation = refreshed;
    }

    await markMessagesAsRead();
    await loadMessages();
    displayConversations();
    subscribeToMessages();
}

// ==========================================
// MARK RECEIVED MESSAGES AS READ
// ==========================================

async function markMessagesAsRead() {
    if (!activeConversation) return;

    const { error } = await supabaseClient
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", activeConversation.id)
        .eq("receiver_id", currentUser.id)
        .eq("is_read", false);

    if (error) {
        console.error("Read status error:", error);
    }

    await loadConversations();
}

// ==========================================
// LOAD MESSAGES
// ==========================================

async function loadMessages() {
    if (!activeConversation) return;

    const { data, error } = await supabaseClient
        .from("messages")
        .select("*")
        .eq("conversation_id", activeConversation.id)
        .order("created_at", { ascending: true });

    if (error) throw error;

    displayMessages(data || []);
}

// ==========================================
// DISPLAY MESSAGES
// ==========================================

function displayMessages(messages) {
    if (!chatMessages) return;

    if (!activeConversation) {
        if (chatHeader) {
            chatHeader.textContent = "Select a conversation";
        }

        chatMessages.innerHTML = `
            <div class="chat-welcome">
                <h2>Welcome to SkillSwap Messages</h2>
                <p>Select a conversation to start chatting.</p>
            </div>
        `;
        return;
    }

    if (chatHeader) {
        chatHeader.textContent = activeConversation.otherName;
    }

    if (!messages.length) {
        chatMessages.innerHTML =
            "<p class='empty-message'>No messages yet. Say hello!</p>";
        return;
    }

    chatMessages.innerHTML = messages.map(function(message) {
        const isMine = message.sender_id === currentUser.id;

        const time = new Date(message.created_at)
            .toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });

        return `
            <div class="message-row ${
                isMine ? "sent-row" : "received-row"
            }">
                <div class="message ${
                    isMine ? "my-message" : "their-message"
                }">
                    <p>${escapeHTML(message.content)}</p>
                    <small>${escapeHTML(time)}</small>
                </div>
            </div>
        `;
    }).join("");

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ==========================================
// REALTIME MESSAGE UPDATES
// ==========================================

function subscribeToMessages() {
    if (realtimeChannel) {
        supabaseClient.removeChannel(realtimeChannel);
        realtimeChannel = null;
    }

    if (!activeConversation) return;

    const conversationId = activeConversation.id;

    realtimeChannel = supabaseClient
        .channel("conversation-" + conversationId)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "messages",
                filter: "conversation_id=eq." + conversationId
            },
            async function() {
                await loadMessages();
                await loadConversations();
            }
        )
        .subscribe();
}

// ==========================================
// SELECT A CONVERSATION
// ==========================================

if (chatList) {
    chatList.addEventListener("click", async function(event) {
        const button = event.target.closest(".conversation-btn");
        if (!button) return;

        const conversation = conversations.find(function(item) {
            return item.id === button.dataset.id;
        });

        if (!conversation) return;

        activeConversation = conversation;

        try {
            await markMessagesAsRead();
            await loadMessages();
            displayConversations();
            subscribeToMessages();

        } catch (error) {
            alert("Could not open messages: " + error.message);
        }
    });
}

// ==========================================
// SEARCH CONVERSATIONS
// ==========================================

if (conversationSearch) {
    conversationSearch.addEventListener(
        "input",
        displayConversations
    );
}

// ==========================================
// SEND MESSAGE
// ==========================================

if (chatForm) {
    chatForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const content = messageInput.value.trim();

        if (!content) return;

        if (!activeConversation) {
            alert("Please select a conversation first.");
            return;
        }

        const submitButton =
            chatForm.querySelector('button[type="submit"]');

        if (submitButton) submitButton.disabled = true;

        try {
            const { error } = await supabaseClient
                .from("messages")
                .insert({
                    conversation_id: activeConversation.id,
                    sender_id: currentUser.id,
                    receiver_id: getOtherUserId(activeConversation),
                    content: content
                });

            if (error) throw error;

            messageInput.value = "";

            await supabaseClient
                .from("conversations")
                .update({
                    last_message_at: new Date().toISOString()
                })
                .eq("id", activeConversation.id);

            await loadMessages();
            await loadConversations();

            const refreshed = conversations.find(function(item) {
                return item.id === activeConversation.id;
            });

            if (refreshed) activeConversation = refreshed;

            displayConversations();

        } catch (error) {
            alert("Message could not be sent: " + error.message);

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}