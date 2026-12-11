# MCA College Noticeboard – Practical 8

**Practical 8: Implementing User Registration, Login, and Logout Using Firebase Authentication (Upgraded from Practical 7)**

A responsive College Noticeboard Management System built with **HTML5**, **CSS3**, **Vanilla JavaScript (ES6 Modules)**, **Firebase Authentication**, and **Firebase Cloud Firestore (SDK v12.0.0)**.

---

## Project Structure

```text
firestore-crud/
├── index.html   # Authentication UI + Noticeboard CRUD UI
├── style.css    # Responsive Royal Navy Blue (#243B64) theme styling
├── app.js       # Firebase v12.0.0 Auth + Authenticated Firestore CRUD
└── README.md    # Setup, security rules, running, and testing guide
```

---

## 1. Firebase Project Setup

1. Open your existing Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. **Enable Email/Password Authentication:**
   - Go to **Build > Authentication > Get started**.
   - Under **Sign-in method**, click **Email/Password**, enable it, and click **Save**.
3. **Verify Firebase Configuration in `app.js`:**
   - Open `firestore-crud/app.js` and ensure your `firebaseConfig` object (lines 41–48) contains your real credentials from **Project Settings > General > Your apps > Web app**:
     ```javascript
     const firebaseConfig = {
         apiKey: "YOUR_API_KEY",
         authDomain: "YOUR_AUTH_DOMAIN",
         projectId: "YOUR_PROJECT_ID",
         storageBucket: "YOUR_STORAGE_BUCKET",
         messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
         appId: "YOUR_APP_ID"
     };
     ```

---

## 2. Firestore Security Rules (Practical 8)

In Firebase Console, go to **Firestore Database > Rules** and update **only** the `notices` collection rule inside your dedicated practical database (do not overwrite rules for any other collections if they exist):

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /notices/{noticeId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Click **Publish**.

### Important Note on These Classroom Rules

- These classroom rules ensure that **only authenticated users** (`request.auth != null`) can read or write to the `notices` collection.
- However, they allow **every authenticated user** to read, create, update, and delete **all** notices—they do **not** enforce individual notice ownership (i.e., one logged-in user can still edit or delete another user's notice).

---

## 3. Running the Application Locally

1. Open the `pwa-program` folder in **VS Code**.
2. Open the integrated terminal (`Terminal > New Terminal`).
3. Run:
   ```bash
   cd firestore-crud
   npx http-server -p 8081
   ```
4. Open Google Chrome and visit `http://localhost:8081`.

---

## 4. Step-by-Step Testing Guide (Practical 8)

1. **Register a new dummy user:** Enter an email (e.g., `student1@mca.edu`) and a password of at least 6 characters (e.g., `test1234`), then click **Register**.
2. **Verify user in Firebase Console:** Open **Authentication > Users** and confirm `student1@mca.edu` appears with a UID.
3. **Verify noticeboard appears:** Confirm the authentication section hides and **Welcome to MCA Noticeboard** appears showing `Logged in as: student1@mca.edu`.
4. **Log out:** Click **Logout**. Confirm the logout message appears and the login/registration screen returns.
5. **Log in with the registered account:** Enter `student1@mca.edu` and `test1234`, then click **Login**. Confirm the noticeboard opens.
6. **Test incorrect login credentials:** Log out, enter a wrong password, and click **Login**. Confirm a friendly error message appears and the noticeboard remains hidden. Log back in with the correct credentials.
7. **Add a notice:** Enter a title, category, and description, then click **Save Notice**. Confirm the notice appears in the list.
8. **Edit the notice:** Click **Edit** on the notice card, change the title, and click **Update Notice**. Confirm the updated title appears.
9. **Delete the notice:** Click **Delete**, confirm the prompt, and verify the notice disappears.
10. **Add another notice and check Firestore:** Add a new notice, then open **Firestore Database > Data > notices** in Firebase Console.
11. **Verify `publishedBy`:** Confirm `publishedBy` stores the authenticated user's email (`student1@mca.edu`).
12. **Verify `userId`:** Confirm `userId` stores the user's Firebase UID (matching **Authentication > Users**).
13. **Refresh the browser:** Press `F5` / `Cmd+R` while logged in. Confirm `onAuthStateChanged` keeps you logged in and reloads the noticeboard automatically.
