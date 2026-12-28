// ==========================================
// SKILLSWAP - PROFILE, SKILLS AND EXPLORE
// SUPABASE + PROFILE PHOTOS FOR SKILL PROVIDERS
// ==========================================

let currentUser = null;
let systemStarted = false;

document.addEventListener("skillSwapUserReady", function(event) {
    startSkillSwap(event.detail);
});

if (window.skillSwapCurrentUser) {
    startSkillSwap(window.skillSwapCurrentUser);
}


async function startSkillSwap(user) {

    if (systemStarted || !user) return;

    systemStarted = true;
    currentUser = user;

    const emailKey = (currentUser.email || "").replace(/[^a-z0-9]/gi, "_");
    const skillsKey = "skillSwapSkills_" + emailKey;


    // ======================================
    // HELPER FUNCTIONS
    // ======================================

    function readStorage(key, fallback) {
        try {
            const saved = localStorage.getItem(key);
            return saved ? JSON.parse(saved) : fallback;
        } catch (error) {
            return fallback;
        }
    }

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
        return (name || "?").trim().charAt(0).toUpperCase() || "?";
    }


    // ======================================
    // PROFILE PHOTO ELEMENTS
    // ======================================

    const profilePhotoInput = document.getElementById("profilePhotoInput");
    const profilePhoto = document.getElementById("profilePhoto");
    const profileInitial = document.getElementById("profileInitial");
    const avatarUploadMessage = document.getElementById("avatarUploadMessage");

    function displayProfilePhoto(photoUrl) {

        if (photoUrl && profilePhoto) {

            profilePhoto.src = photoUrl;
            profilePhoto.style.display = "block";

            if (profileInitial) {
                profileInitial.style.display = "none";
            }

            currentUser.avatar_url = photoUrl;

        } else {

            if (profilePhoto) {
                profilePhoto.removeAttribute("src");
                profilePhoto.style.display = "none";
            }

            if (profileInitial) {
                profileInitial.style.display = "inline-flex";
            }

            currentUser.avatar_url = null;
        }
    }


    // ======================================
    // SAMPLE SKILLS
    // ======================================

    const sampleSkills = [
        ["Web Development", "Learn HTML, CSS and JavaScript to build websites.", "Technology"],
        ["Graphic Design", "Learn to create posters, logos and digital designs.", "Creative"],
        ["Photography", "Learn camera skills, lighting and photo composition.", "Creative"],
        ["Video Editing", "Learn to edit videos for social media and projects.", "Creative"],
        ["Digital Marketing", "Learn online marketing and how to reach customers.", "Business"],
        ["Microsoft Excel", "Learn spreadsheets, formulas and data organization.", "Technology"],
        ["Python Programming", "Learn the basics of Python programming.", "Technology"],
        ["Mobile App Design", "Learn how to plan and design mobile applications.", "Technology"],
        ["Content Writing", "Learn to write articles, blogs and engaging content.", "Writing"],
        ["English Language", "Improve your English speaking and writing skills.", "Languages"],
        ["French Language", "Learn basic French vocabulary and conversation.", "Languages"],
        ["Public Speaking", "Build confidence when speaking before people.", "Personal Growth"],
        ["Entrepreneurship", "Learn how to develop and grow a business idea.", "Business"],
        ["Accounting Basics", "Understand basic bookkeeping and finances.", "Business"],
        ["Cooking", "Learn recipes, food preparation and kitchen skills.", "Practical"],
        ["Baking", "Learn how to bake cakes, bread and pastries.", "Practical"],
        ["Tailoring", "Learn sewing, measurements and clothing design.", "Practical"],
        ["Music Production", "Learn music creation and audio production basics.", "Creative"],
        ["Social Media Management", "Learn how to manage social media accounts.", "Business"],
        ["Mathematics Tutoring", "Get help understanding mathematics topics.", "Education"]
    ];

    const demoSkills = sampleSkills.map(function(item, index) {
        return {
            id: "sample-" + index,
            userId: null,
            title: item[0],
            description: item[1],
            category: item[2],
            type: "Open to discussion",
            price: "",
            owner: "SkillSwap Community",
            avatar_url: null,
            email: "",
            sample: true
        };
    });


    // ======================================
    // SKILLS STORAGE
    // ======================================

    function getSkills() {

        const saved = readStorage(skillsKey, []);

        return demoSkills.concat(
            saved.filter(function(skill) {
                return skill.sample !== true;
            })
        );
    }

    let skills = getSkills();

    function saveSkills() {
        localStorage.setItem(skillsKey, JSON.stringify(skills));
    }


    // ======================================
    // EXPLORE SKILLS
    // ======================================

    const skillsContainer = document.getElementById("skillsContainer");
    const searchInput = document.getElementById("searchInput");

    function displaySkills(list) {

        if (!skillsContainer) return;

        if (!list.length) {
            skillsContainer.innerHTML =
                "<p class='empty-message'>No skills found. Try another search.</p>";
            return;
        }

      
skillsContainer.innerHTML = list.map(function(skill) {

    const owner = skill.owner || "SkillSwap member";
    const initial = getInitial(owner);

    const providerAvatar = skill.avatar_url
        ? `
            <img
                src="${escapeHTML(skill.avatar_url)}"
                alt="${escapeHTML(owner)}"
                class="skill-provider-photo"
                style="width:38px;height:38px;min-width:38px;border-radius:50%;object-fit:cover;"
            >
        `
        : `
            <span
                class="skill-provider-initial"
                style="width:38px;height:38px;min-width:38px;border-radius:50%;background:linear-gradient(135deg,#3478f6,#8757e8);color:white;display:inline-flex;align-items:center;justify-content:center;font-weight:bold;"
            >${escapeHTML(initial)}</span>
        `;

    return `
        <article class="skill-card">

            ${skill.sample ? `
                <span style="display:inline-block;background:#fff0df;color:#a65b00;padding:5px 10px;border-radius:20px;font-size:11px;font-weight:bold;margin-bottom:10px;">
                    SAMPLE LISTING
                </span>
            ` : ""}

            <span class="skill-category">
                ${escapeHTML(skill.category || "General")}
            </span>

            <h3>${escapeHTML(skill.title)}</h3>

            <p>${escapeHTML(skill.description)}</p>

            <p>
                <strong>Teaching option:</strong>
                ${escapeHTML(skill.type)}
            </p>

            ${skill.price ? `
                <p>
                    <strong>Price:</strong>
                    ${escapeHTML(skill.price)}
                </p>
            ` : ""}

            <div class="skill-provider"
                 style="display:flex;align-items:center;gap:10px;margin:15px 0;">

                ${providerAvatar}

                <span>
                    <small style="display:block;color:#777;">Offered by</small>
                    <strong>${escapeHTML(owner)}</strong>
                </span>

            </div>

            <button
                type="button"
                class="contact-skill-btn"
                data-skill-id="${escapeHTML(skill.id)}"
                ${skill.sample ? "disabled" : ""}>
                ${skill.sample ? "Demo only" : "Contact"}
            </button>

        </article>
    `;

}).join("");

    }


    function filterSkills() {

        const term = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const filtered = skills.filter(function(skill) {

            return (
                (skill.title || "").toLowerCase().includes(term) ||
                (skill.description || "").toLowerCase().includes(term) ||
                (skill.category || "").toLowerCase().includes(term) ||
                (skill.owner || "").toLowerCase().includes(term)
            );

        });

        displaySkills(filtered);
    }


    // ======================================
    // LOAD COMMUNITY SKILLS AND MEMBER PHOTOS
    // ======================================

    async function loadCommunitySkills() {

        try {

            const { data, error } = await supabaseClient
                .from("skills")
                .select("id, user_id, title, description, category, price_type, price_amount, original_price, created_at")
                .order("created_at", { ascending: false });

            if (error) throw error;

            const rows = data || [];

            // Get unique member IDs who offer skills.
            const memberIds = [
                ...new Set(
                    rows
                        .map(skill => skill.user_id)
                        .filter(Boolean)
                )
            ];

            let memberProfiles = {};

            // Retrieve member names and photos using the existing RPC.
            if (memberIds.length > 0) {

                const { data: profiles, error: profilesError } =
                    await supabaseClient.rpc("get_chat_profiles", {
                        p_user_ids: memberIds
                    });

                if (profilesError) {

                    console.warn(
                        "Could not load provider photos:",
                        profilesError
                    );

                } else {

                    (profiles || []).forEach(function(profile) {

                        memberProfiles[profile.id] = {
                            name: profile.full_name,
                            avatar_url: profile.avatar_url
                        };

                    });
                }
            }

            const remoteSkills = rows.map(function(skill) {

                const member = memberProfiles[skill.user_id] || {};

                const isOwnSkill = skill.user_id === currentUser.id;

                return {

                    id: skill.id,

                    userId: skill.user_id,

                    title: skill.title,

                    description: skill.description,

                    category: skill.category || "Community",

                    type: skill.price_type || "Open to discussion",

                    price: skill.price_amount != null
                        ? String(skill.price_amount)
                        : "",

                    owner: isOwnSkill
                        ? currentUser.name
                        : member.name || "SkillSwap member",

                    avatar_url: isOwnSkill
                        ? currentUser.avatar_url || member.avatar_url || null
                        : member.avatar_url || null,

                    email: "",

                    sample: false,

                    remote: true
                };

            });


            const remoteIds = new Set(
                remoteSkills.map(function(skill) {
                    return String(skill.id);
                })
            );

            const localSkills = skills.filter(function(skill) {

                return (
                    !skill.sample &&
                    !remoteIds.has(String(skill.id))
                );

            });

            skills = demoSkills.concat(localSkills, remoteSkills);

            filterSkills();

        } catch (error) {

            console.error("Explore loading error:", error);

            filterSkills();

            alert("Could not load community skills: " + error.message);
        }
    }


    if (searchInput) {
        searchInput.addEventListener("input", filterSkills);
    }

    await loadCommunitySkills();


    // ======================================
    // OFFER A SKILL - SAVE TO SUPABASE
    // ======================================

    const skillForm = document.getElementById("skillForm");

    if (skillForm) {

        skillForm.addEventListener("submit", async function(event) {

            event.preventDefault();

            const title = document.getElementById("skillTitle").value.trim();

            const description =
                document.getElementById("skillDescription").value.trim();

            const type = document.getElementById("teachingType").value;

            const priceInput = document.getElementById("skillPrice");

            const price = priceInput ? priceInput.value.trim() : "";

            if (!title || !description || !type) {
                alert("Please complete all required fields.");
                return;
            }

            if (type === "Paid" && !price) {
                alert("Please enter your price.");
                return;
            }

            const amountMatch = price.match(/[0-9]+(\.[0-9]+)?/);

            const priceAmount = amountMatch
                ? Number(amountMatch[0])
                : null;

            const submitButton =
                skillForm.querySelector('button[type="submit"]');

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Publishing...";
            }

            try {

                const { data, error } = await supabaseClient
                    .from("skills")
                    .insert({
                        user_id: currentUser.id,
                        title: title,
                        description: description,
                        category: "Community",
                        price_type: type,
                        price_amount: priceAmount,
                        original_price: null
                    })
                    .select()
                    .single();

                if (error) throw error;

                skills.push({

                    id: data.id,

                    userId: currentUser.id,

                    title: data.title,

                    description: data.description,

                    category: data.category || "Community",

                    type: data.price_type,

                    price: price,

                    owner: currentUser.name,

                    avatar_url: currentUser.avatar_url || null,

                    email: currentUser.email,

                    sample: false,

                    remote: true

                });

                saveSkills();

                skillForm.reset();

                alert("Your skill has been successfully saved to Supabase!");

            } catch (error) {

                console.error("Skill saving error:", error);

                alert("Could not save your skill: " + error.message);

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Publish My Skill";
                }
            }

        });
    }


    // ======================================
    // LOAD PROFILE FROM SUPABASE
    // ======================================

    const profileForm = document.getElementById("profileForm");

    const profileFullName = document.getElementById("profileFullName");

    const offeredSkills = document.getElementById("offeredSkills");

    const learningSkills = document.getElementById("learningSkills");

    const profileMessage = document.getElementById("profileMessage");


    async function loadProfile() {

        if (!profileForm) return;

        try {

            const { data, error } = await supabaseClient
                .from("profiles")
                .select("*")
                .eq("id", currentUser.id)
                .single();

            if (error) throw error;

            const savedName = data.full_name || currentUser.name;

            if (profileFullName) {
                profileFullName.value = savedName;
            }

            if (offeredSkills) {
                offeredSkills.value = data.skills_offered || "";
            }

            if (learningSkills) {
                learningSkills.value = data.learning_goals || "";
            }

            const profileName = document.getElementById("profileName");

            if (profileName) {
                profileName.textContent = savedName;
            }

            if (profileInitial) {
                profileInitial.textContent = getInitial(savedName);
            }

            displayProfilePhoto(data.avatar_url || null);

        } catch (error) {

            console.error("Profile loading error:", error);

            if (profileMessage) {
                profileMessage.textContent =
                    "Could not load your profile. Please refresh the page.";

                profileMessage.style.color = "red";
            }
        }
    }

    await loadProfile();


    // ======================================
    // UPLOAD PROFILE PHOTO TO SUPABASE
    // ======================================

    if (profilePhotoInput) {

        profilePhotoInput.addEventListener("change", async function() {

            const file = profilePhotoInput.files[0];

            if (!file) return;

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(file.type)) {

                alert("Please choose a JPG, PNG or WebP image.");

                profilePhotoInput.value = "";

                return;
            }

            if (file.size > 5 * 1024 * 1024) {

                alert("Your picture is too large. Please choose an image smaller than 5 MB.");

                profilePhotoInput.value = "";

                return;
            }

            if (avatarUploadMessage) {

                avatarUploadMessage.textContent =
                    "Uploading your profile picture...";

                avatarUploadMessage.style.color = "#3478f6";
            }

            profilePhotoInput.disabled = true;

            try {

                const fileExtension =
                    file.name.split(".").pop().toLowerCase();

                const filePath =
                    currentUser.id + "/" +
                    Date.now() + "." + fileExtension;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from("avatars")
                    .upload(filePath, file, {
                        cacheControl: "3600",
                        upsert: false
                    });

                if (uploadError) throw uploadError;

                const { data: publicData } = supabaseClient
                    .storage
                    .from("avatars")
                    .getPublicUrl(filePath);

                const photoUrl = publicData.publicUrl;

                const { error: updateError } = await supabaseClient
                    .from("profiles")
                    .update({
                        avatar_url: photoUrl
                    })
                    .eq("id", currentUser.id);

                if (updateError) throw updateError;

                displayProfilePhoto(photoUrl);

                if (avatarUploadMessage) {

                    avatarUploadMessage.textContent =
                        "Your profile picture has been uploaded successfully!";

                    avatarUploadMessage.style.color = "green";
                }

                alert("Your profile picture has been saved!");

            } catch (error) {

                console.error("Profile photo upload error:", error);

                if (avatarUploadMessage) {

                    avatarUploadMessage.textContent =
                        "Photo upload failed: " + error.message;

                    avatarUploadMessage.style.color = "red";
                }

                alert("Could not upload your picture: " + error.message);

            } finally {

                profilePhotoInput.disabled = false;

                profilePhotoInput.value = "";
            }

        });
    }


    // ======================================
    // SAVE PROFILE TO SUPABASE
    // ======================================

    if (profileForm) {

        profileForm.addEventListener("submit", async function(event) {

            event.preventDefault();

            const newName = profileFullName.value.trim();

            if (!newName) {
                alert("Please enter your full name.");
                return;
            }

            const submitButton =
                profileForm.querySelector('button[type="submit"]');

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Saving...";
            }

            if (profileMessage) {

                profileMessage.textContent = "Saving your profile...";

                profileMessage.style.color = "#3478f6";
            }

            try {

                const { error } = await supabaseClient
                    .from("profiles")
                    .update({
                        full_name: newName,
                        skills_offered: offeredSkills
                            ? offeredSkills.value.trim()
                            : "",
                        learning_goals: learningSkills
                            ? learningSkills.value.trim()
                            : ""
                    })
                    .eq("id", currentUser.id);

                if (error) throw error;

                const { error: authError } =
                    await supabaseClient.auth.updateUser({
                        data: {
                            full_name: newName
                        }
                    });

                if (authError) {
                    console.warn("Name metadata update warning:", authError);
                }

                currentUser.name = newName;

                window.skillSwapCurrentUser = currentUser;

                const welcomeName =
                    document.getElementById("welcomeName");

                const accountDisplayName =
                    document.getElementById("accountDisplayName");

                const accountName =
                    document.getElementById("accountName");

                const profileName =
                    document.getElementById("profileName");

                if (welcomeName) {
                    welcomeName.textContent = newName;
                }

                if (accountDisplayName) {
                    accountDisplayName.textContent = newName;
                } else if (accountName) {
                    accountName.textContent = newName;
                }

                if (profileName) {
                    profileName.textContent = newName;
                }

                if (profileInitial && !currentUser.avatar_url) {
                    profileInitial.textContent = getInitial(newName);
                }

                if (profileMessage) {

                    profileMessage.textContent =
                        "Profile saved successfully!";

                    profileMessage.style.color = "green";
                }

                alert("Your profile has been saved to Supabase!");

            } catch (error) {

                console.error("Profile saving error:", error);

                if (profileMessage) {

                    profileMessage.textContent =
                        "Could not save your profile: " + error.message;

                    profileMessage.style.color = "red";

                } else {

                    alert("Could not save your profile: " + error.message);
                }

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Save My Profile";
                }
            }

        });
    }


    // ======================================
    // CONTACT A SKILL OWNER
    // ======================================

    if (skillsContainer) {

        skillsContainer.addEventListener("click", function(event) {

            const button = event.target.closest(".contact-skill-btn");

            if (!button) return;

            const selectedSkill = skills.find(function(skill) {

                return String(skill.id) === button.dataset.skillId;

            });

            if (!selectedSkill) return;

            if (selectedSkill.sample) {

                alert("This is a demonstration skill. Contact is available for real member skill offers.");

                return;
            }

            if (!selectedSkill.userId) {

                alert("We couldn't identify this skill owner's account. Please refresh and try again.");

                return;
            }

            if (selectedSkill.userId === currentUser.id) {

                alert("This is your own skill offer.");

                return;
            }

            localStorage.setItem(
                "skillSwapOpenChat",
                JSON.stringify({
                    name: selectedSkill.owner,
                    email: selectedSkill.email || "",
                    userId: selectedSkill.userId
                })
            );

            window.location.href = "messages.html";

        });
    }

}