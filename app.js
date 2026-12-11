// ============================================================================
// MCA COLLEGE NOTICEBOARD – PRACTICAL 8
// Firebase Authentication (Register, Login, Logout) + Cloud Firestore CRUD
// ============================================================================
// Architecture:
//   1. Firebase SDK Imports & Single App Initialization (Auth + Firestore)
//   2. DOM Element References
//   3. UI Helper Functions
//   4. Firebase Authentication Functions (registerUser, loginUser, logoutUser)
//   5. Authentication State Monitoring (onAuthStateChanged)
//   6. Authenticated Firestore CRUD Operations (addNotice, fetchNotices, updateNotice, delete)
//   7. Event Listeners
// ============================================================================

// ----------------------------------------------------------------------------
// 1. FIREBASE SDK IMPORTS (Version 12.0.0 - ES6 Modules)
// ----------------------------------------------------------------------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// ----------------------------------------------------------------------------
// FIREBASE CONFIGURATION & INITIALIZATION
// ----------------------------------------------------------------------------
// IMPORTANT: Replace the placeholder values below with your own Firebase
// project configuration from:
// Firebase Console -> Project Settings -> General -> Your apps -> Web app
const firebaseConfig = {
    apiKey: "AIzaSyDQxqKgdHDIu24gvqzc-wky5srP21WkYiw",
    authDomain: "mca-college-noticeboard.firebaseapp.com",
    projectId: "mca-college-noticeboard",
    storageBucket: "mca-college-noticeboard.firebasestorage.app",
    messagingSenderId: "818373013826",
    appId: "1:818373013826:web:b5b59a03b075cb4b7998db"
};

// Initialize Firebase App once, then attach Auth and Firestore to the same app
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Reference to the "notices" collection in Firestore
const noticesCollectionRef = collection(db, "notices");

/**
 * Checks whether the developer has replaced the Firebase config placeholders.
 * @returns {boolean} True if placeholders are still present.
 */
function isFirebaseConfigMissing() {
    return Object.values(firebaseConfig).some((value) =>
        typeof value === "string" && value.startsWith("YOUR_")
    );
}

// ----------------------------------------------------------------------------
// 2. DOM ELEMENT REFERENCES
// ----------------------------------------------------------------------------
// Header & Sections
const headerNav = document.getElementById("header-nav");
const authSection = document.getElementById("auth-section");
const noticeboardSection = document.getElementById("noticeboard-section");

// Authentication Elements
const authForm = document.getElementById("auth-form");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const loginBtn = document.getElementById("login-btn");
const registerBtn = document.getElementById("register-btn");
const logoutBtn = document.getElementById("logout-btn");
const userEmailEl = document.getElementById("user-email");
const authMessageEl = document.getElementById("auth-message");

// Noticeboard Form Elements
const noticeForm = document.getElementById("notice-form");
const noticeIdInput = document.getElementById("notice-id");
const noticeTitleInput = document.getElementById("notice-title");
const noticeCategorySelect = document.getElementById("notice-category");
const noticeDescriptionInput = document.getElementById("notice-description");
const saveBtn = document.getElementById("save-btn");
const clearBtn = document.getElementById("clear-btn");
const refreshBtn = document.getElementById("refresh-btn");

// Noticeboard Display Elements
const statusMessageEl = document.getElementById("status-message");
const loadingStateEl = document.getElementById("loading-state");
const emptyStateEl = document.getElementById("empty-state");
const noticesListEl = document.getElementById("notices-list");
const noticeCountEl = document.getElementById("notice-count");

// ----------------------------------------------------------------------------
// 3. UI HELPER FUNCTIONS
// ----------------------------------------------------------------------------

/**
 * Displays a success or error message inside the Authentication section.
 * @param {string} message
 * @param {"success"|"error"} type
 */
function showAuthMessage(message, type = "success") {
    authMessageEl.textContent = message;
    authMessageEl.className = `status-banner ${type}`;
    authMessageEl.classList.remove("hidden");
}

/**
 * Hides the Authentication status message.
 */
function hideAuthMessage() {
    authMessageEl.textContent = "";
    authMessageEl.classList.add("hidden");
}

/**
 * Displays a success or error notification banner inside the Noticeboard section.
 * @param {string} message
 * @param {"success"|"error"} type
 */
function showStatusMessage(message, type = "success") {
    statusMessageEl.textContent = message;
    statusMessageEl.className = `status-banner ${type}`;
    statusMessageEl.classList.remove("hidden");
}

/**
 * Hides the Noticeboard notification banner.
 */
function hideStatusMessage() {
    statusMessageEl.textContent = "";
    statusMessageEl.classList.add("hidden");
}

/**
 * Toggles the loading indicator while Firestore requests are in progress.
 * @param {boolean} isLoading
 */
function setLoading(isLoading) {
    if (isLoading) {
        loadingStateEl.classList.remove("hidden");
    } else {
        loadingStateEl.classList.add("hidden");
    }
}

/**
 * Resets the notice form back to "Create" mode and clears all inputs.
 */
function clearForm() {
    noticeForm.reset();
    noticeIdInput.value = "";
    saveBtn.textContent = "Save Notice";
}

/**
 * Converts Firebase Auth error codes into beginner-friendly messages.
 * @param {object} error
 * @returns {string}
 */
function getFriendlyAuthError(error) {
    switch (error.code) {
        case "auth/email-already-in-use":
            return "This email is already registered. Please log in instead.";
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/weak-password":
            return "Password must be at least 6 characters long.";
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential":
            return "Invalid email or password. Please check your credentials.";
        case "auth/too-many-requests":
            return "Too many failed attempts. Please wait a moment and try again.";
        default:
            return error.message || "Authentication failed. Please try again.";
    }
}

/**
 * Formats a Firestore Timestamp into a readable date and time string.
 * @param {object|null} timestamp - Firestore Timestamp object.
 * @returns {string} Formatted date string.
 */
function formatPublishedDate(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== "function") {
        return "Just now";
    }
    const date = timestamp.toDate();
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/**
 * Safely creates a single notice card element using document.createElement and
 * textContent (never unsafe innerHTML) to prevent XSS from user input.
 * @param {object} notice - Notice data object including Firestore document id.
 * @returns {HTMLElement} The constructed article card element.
 */
function createNoticeCard(notice) {
    const card = document.createElement("article");
    card.className = "card notice-card";

    // Top content wrapper
    const topSection = document.createElement("div");
    topSection.className = "notice-card-top";

    const categoryBadge = document.createElement("span");
    categoryBadge.className = "notice-category";
    categoryBadge.textContent = notice.category || "General";

    const titleEl = document.createElement("h3");
    titleEl.className = "notice-title";
    titleEl.textContent = notice.title || "Untitled Notice";

    const descriptionEl = document.createElement("p");
    descriptionEl.className = "notice-description";
    descriptionEl.textContent = notice.description || "";

    topSection.appendChild(categoryBadge);
    topSection.appendChild(titleEl);
    topSection.appendChild(descriptionEl);

    // Metadata section (Published by & Published date)
    const metaSection = document.createElement("div");
    metaSection.className = "notice-meta";

    const publishedByEl = document.createElement("span");
    publishedByEl.textContent = `Published by: ${notice.publishedBy || "Faculty"}`;

    const publishedDateEl = document.createElement("span");
    publishedDateEl.textContent = `Published on: ${formatPublishedDate(notice.publishedDate)}`;

    metaSection.appendChild(publishedByEl);
    metaSection.appendChild(publishedDateEl);

    // Action buttons (Edit & Delete)
    const actionsSection = document.createElement("div");
    actionsSection.className = "notice-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-edit";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => populateFormForEdit(notice));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => handleDeleteNotice(notice.id, notice.title));

    actionsSection.appendChild(editBtn);
    actionsSection.appendChild(deleteBtn);

    // Assemble the complete card
    card.appendChild(topSection);
    card.appendChild(metaSection);
    card.appendChild(actionsSection);

    return card;
}

/**
 * Renders the array of notice objects into the DOM or shows the empty state.
 * @param {Array<object>} notices
 */
function renderNotices(notices) {
    while (noticesListEl.firstChild) {
        noticesListEl.removeChild(noticesListEl.firstChild);
    }

    noticeCountEl.textContent = `${notices.length} ${notices.length === 1 ? "Notice" : "Notices"}`;

    if (notices.length === 0) {
        emptyStateEl.classList.remove("hidden");
        return;
    }

    emptyStateEl.classList.add("hidden");
    notices.forEach((notice) => {
        const card = createNoticeCard(notice);
        noticesListEl.appendChild(card);
    });
}

/**
 * Populates the notice form with the selected notice's details for editing.
 * @param {object} notice
 */
function populateFormForEdit(notice) {
    noticeIdInput.value = notice.id;
    noticeTitleInput.value = notice.title || "";
    noticeCategorySelect.value = notice.category || "";
    noticeDescriptionInput.value = notice.description || "";
    saveBtn.textContent = "Update Notice";

    noticeForm.scrollIntoView({ behavior: "smooth", block: "start" });
    noticeTitleInput.focus();
}

// ----------------------------------------------------------------------------
// 4. FIREBASE AUTHENTICATION FUNCTIONS
// ----------------------------------------------------------------------------

/**
 * Registers a new user with Email and Password using Firebase Authentication.
 * Firebase automatically signs in the newly registered user on success.
 */
async function registerUser() {
    hideAuthMessage();

    if (isFirebaseConfigMissing()) {
        showAuthMessage(
            "Firebase is not configured yet. Please paste your Firebase credentials in app.js.",
            "error"
        );
        return;
    }

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (!email || !password) {
        showAuthMessage("Please enter both email and password.", "error");
        return;
    }

    if (password.length < 6) {
        showAuthMessage("Password must be at least 6 characters long.", "error");
        return;
    }

    registerBtn.disabled = true;
    loginBtn.disabled = true;

    try {
        await createUserWithEmailAndPassword(auth, email, password);
        showAuthMessage("Registration successful! Redirecting to noticeboard...", "success");
        showStatusMessage("Registration successful! Welcome to the MCA Noticeboard.", "success");
    } catch (error) {
        console.error("Registration error:", error);
        showAuthMessage(getFriendlyAuthError(error), "error");
    } finally {
        registerBtn.disabled = false;
        loginBtn.disabled = false;
    }
}

/**
 * Signs in an existing user with Email and Password.
 */
async function loginUser() {
    hideAuthMessage();

    if (isFirebaseConfigMissing()) {
        showAuthMessage(
            "Firebase is not configured yet. Please paste your Firebase credentials in app.js.",
            "error"
        );
        return;
    }

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (!email || !password) {
        showAuthMessage("Please enter both email and password.", "error");
        return;
    }

    loginBtn.disabled = true;
    registerBtn.disabled = true;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        showAuthMessage("Login successful!", "success");
        showStatusMessage("Login successful! Welcome back.", "success");
    } catch (error) {
        console.error("Login error:", error);
        showAuthMessage(getFriendlyAuthError(error), "error");
    } finally {
        loginBtn.disabled = false;
        registerBtn.disabled = false;
    }
}

/**
 * Signs out the currently logged-in user and shows a logout confirmation.
 */
async function logoutUser() {
    try {
        await signOut(auth);
        showAuthMessage("You have been logged out successfully.", "success");
    } catch (error) {
        console.error("Logout error:", error);
        showStatusMessage(`Failed to log out: ${error.message}`, "error");
    }
}

// ----------------------------------------------------------------------------
// 5. AUTHENTICATION STATE MANAGEMENT
// ----------------------------------------------------------------------------

/**
 * Monitors Firebase authentication state changes (including on page refresh).
 * Switches between the Auth view and the Noticeboard view automatically.
 */
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is logged in
        authSection.classList.add("hidden");
        noticeboardSection.classList.remove("hidden");
        headerNav.classList.remove("hidden");

        userEmailEl.textContent = user.email || "Authenticated User";
        authPasswordInput.value = "";

        fetchNotices();
    } else {
        // User is logged out
        authSection.classList.remove("hidden");
        noticeboardSection.classList.add("hidden");
        headerNav.classList.add("hidden");

        userEmailEl.textContent = "";
        authPasswordInput.value = "";
        clearForm();
        hideStatusMessage();
        renderNotices([]);
    }
});

// ----------------------------------------------------------------------------
// 6. AUTHENTICATED FIRESTORE CRUD OPERATIONS
// ----------------------------------------------------------------------------

/**
 * READ: Fetches all documents from the "notices" collection for authenticated users.
 */
async function fetchNotices() {
    if (!auth.currentUser) {
        return;
    }

    if (isFirebaseConfigMissing()) {
        renderNotices([]);
        showStatusMessage(
            "Firebase is not configured yet. Please paste your Firebase credentials in app.js.",
            "error"
        );
        return;
    }

    setLoading(true);
    try {
        const querySnapshot = await getDocs(noticesCollectionRef);
        const notices = [];

        querySnapshot.forEach((docSnap) => {
            notices.push({
                id: docSnap.id,
                ...docSnap.data()
            });
        });

        // Sort newest notices first (based on Firestore Timestamp seconds)
        notices.sort((a, b) => {
            const timeA = a.publishedDate?.seconds || 0;
            const timeB = b.publishedDate?.seconds || 0;
            return timeB - timeA;
        });

        renderNotices(notices);
    } catch (error) {
        console.error("Error fetching notices:", error);
        showStatusMessage(
            `Unable to retrieve notices from Firestore: ${error.message}`,
            "error"
        );
    } finally {
        setLoading(false);
    }
}

/**
 * CREATE: Adds a new notice document to Firestore for the authenticated user.
 * Stores publishedBy (user email) and userId (user UID).
 * @param {{ title: string, description: string, category: string }} noticeData
 */
async function addNotice(noticeData) {
    if (!auth.currentUser) {
        showStatusMessage("You must be logged in to publish a notice.", "error");
        return;
    }

    const newNotice = {
        title: noticeData.title,
        description: noticeData.description,
        category: noticeData.category,
        publishedBy: auth.currentUser.email,
        userId: auth.currentUser.uid,
        status: "Published",
        publishedDate: serverTimestamp()
    };

    await addDoc(noticesCollectionRef, newNotice);
}

/**
 * UPDATE: Updates an existing notice document in Firestore for authenticated users.
 * @param {string} id - Firestore document ID.
 * @param {{ title: string, description: string, category: string }} noticeData
 */
async function updateNotice(id, noticeData) {
    if (!auth.currentUser) {
        showStatusMessage("You must be logged in to update a notice.", "error");
        return;
    }

    const noticeDocRef = doc(db, "notices", id);
    await updateDoc(noticeDocRef, {
        title: noticeData.title,
        description: noticeData.description,
        category: noticeData.category
    });
}

/**
 * DELETE: Prompts for confirmation and deletes a notice for authenticated users.
 * @param {string} id - Firestore document ID.
 * @param {string} title - Notice title shown in the confirmation prompt.
 */
async function handleDeleteNotice(id, title) {
    if (!auth.currentUser) {
        showStatusMessage("You must be logged in to delete a notice.", "error");
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to delete the notice "${title}"?`
    );
    if (!confirmed) {
        return;
    }

    try {
        const noticeDocRef = doc(db, "notices", id);
        await deleteDoc(noticeDocRef);

        if (noticeIdInput.value === id) {
            clearForm();
        }

        showStatusMessage("Notice deleted successfully.", "success");
        await fetchNotices();
    } catch (error) {
        console.error("Error deleting notice:", error);
        showStatusMessage(`Failed to delete notice: ${error.message}`, "error");
    }
}

/**
 * Handles notice form submission for both CREATE (addNotice) and UPDATE (updateNotice).
 * @param {SubmitEvent} event
 */
async function handleFormSubmit(event) {
    event.preventDefault();
    hideStatusMessage();

    if (!auth.currentUser) {
        showStatusMessage("Please log in to manage notices.", "error");
        return;
    }

    const title = noticeTitleInput.value.trim();
    const category = noticeCategorySelect.value.trim();
    const description = noticeDescriptionInput.value.trim();
    const existingId = noticeIdInput.value.trim();

    if (!title || !category || !description) {
        showStatusMessage(
            "Please fill in Notice Title, Category, and Notice Description.",
            "error"
        );
        return;
    }

    saveBtn.disabled = true;

    try {
        if (existingId) {
            await updateNotice(existingId, { title, category, description });
            showStatusMessage("Notice updated successfully.", "success");
        } else {
            await addNotice({ title, category, description });
            showStatusMessage("Notice published successfully.", "success");
        }

        clearForm();
        await fetchNotices();
    } catch (error) {
        console.error("Error saving notice:", error);
        showStatusMessage(`Failed to save notice: ${error.message}`, "error");
    } finally {
        saveBtn.disabled = false;
    }
}

// ----------------------------------------------------------------------------
// 7. EVENT LISTENERS
// ----------------------------------------------------------------------------
registerBtn.addEventListener("click", registerUser);
loginBtn.addEventListener("click", loginUser);
logoutBtn.addEventListener("click", logoutUser);

// Allow pressing Enter inside the auth form to trigger Login
authForm.addEventListener("submit", (event) => {
    event.preventDefault();
    loginUser();
});

noticeForm.addEventListener("submit", handleFormSubmit);

clearBtn.addEventListener("click", () => {
    clearForm();
    hideStatusMessage();
});

refreshBtn.addEventListener("click", () => {
    hideStatusMessage();
    fetchNotices();
});
