<dialog class="student-modal student-account-modal" id="studentAccountDialog" aria-labelledby="studentAccountTitle">
    <section class="student-modal-card student-account-card">
        <header class="student-modal-heading">
            <div>
                <p class="department-eyebrow">STUDENT ACCOUNT</p>
                <h2 id="studentAccountTitle">Account</h2>
            </div>
            <button type="button" class="student-modal-close" data-close-account aria-label="Close account menu">&times;</button>
        </header>
        <p class="student-account-name" id="studentAccountName">Student</p>
        <p class="student-modal-message" id="studentAccountMessage" role="status" aria-live="polite"></p>
        <div class="student-modal-actions">
            <button type="button" class="student-modal-primary" id="studentProfileOpen">Edit profile</button>
            <button type="button" class="student-modal-logout" id="studentLogoutConfirm">Sign out</button>
        </div>
    </section>
</dialog>

<dialog class="student-modal" id="studentProfileDialog" aria-labelledby="studentProfileTitle">
    <section class="student-modal-card">
        <header class="student-modal-heading">
            <div>
                <p class="department-eyebrow">ACCOUNT SETTINGS</p>
                <h2 id="studentProfileTitle">Edit profile</h2>
            </div>
            <button type="button" class="student-modal-close" data-close-profile aria-label="Close profile">&times;</button>
        </header>
        <p class="student-modal-description">Update your name, email, or password. Student ID and department are managed by the school.</p>
        <form id="studentProfileForm" class="student-profile-form">
            <div class="student-profile-picture">
                <div class="student-profile-avatar">
                    <span id="studentProfileAvatarFallback" aria-hidden="true">♟</span>
                    <img id="studentProfilePicture" alt="Your profile picture" hidden>
                </div>
                <label class="student-profile-field">Profile picture
                    <input id="studentProfilePictureInput" name="profile_picture" type="file" accept="image/jpeg,image/png,image/webp">
                </label>
                <button type="button" class="student-picture-upload-btn" id="studentProfilePictureUpload">Upload photo</button>
                <p class="student-profile-hint">JPEG, PNG, or WebP. Maximum file size: 10 MB.</p>
                <p class="student-modal-message" id="studentProfilePictureMessage" role="status" aria-live="polite"></p>
            </div>
            <div class="student-profile-fields">
                <label class="student-profile-field">Full name
                    <input name="full_name" type="text" maxlength="100" autocomplete="name" required>
                </label>
                <label class="student-profile-field">School email
                    <input name="email" type="email" maxlength="120" autocomplete="email" required>
                </label>
                <label class="student-profile-field">Student ID
                    <input id="studentProfileId" type="text" readonly>
                </label>
                <label class="student-profile-field">Department
                    <input id="studentProfileDepartment" type="text" readonly>
                </label>
                <label class="student-profile-field student-profile-field-wide">Current password
                    <input name="current_password" type="password" maxlength="128" autocomplete="current-password" required>
                </label>
                <label class="student-profile-field">New password
                    <input name="new_password" type="password" minlength="8" maxlength="128" autocomplete="new-password">
                </label>
                <label class="student-profile-field">Confirm new password
                    <input name="confirm_password" type="password" minlength="8" maxlength="128" autocomplete="new-password">
                </label>
            </div>
            <p class="student-profile-hint">Leave the new password fields blank to keep your current password. Enter your current password to save changes.</p>
            <p class="student-modal-message" id="studentProfileMessage" role="status" aria-live="polite"></p>
            <div class="student-modal-actions">
                <button type="button" class="student-modal-secondary" data-close-profile>Cancel</button>
                <button type="submit" class="student-modal-primary" id="studentProfileSave">Save profile</button>
            </div>
        </form>
    </section>
</dialog>
