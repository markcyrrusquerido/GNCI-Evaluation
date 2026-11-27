<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="GNCI evaluation portal administration.">
    <meta name="theme-color" content="#0b3d2e">
    <title>GNCI | Administration</title>
    <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body>
    <main class="admin-shell" id="adminApp">
        <section class="admin-auth-card" id="adminAuth" aria-labelledby="adminAuthTitle">
            <a href="login.php" class="home-brand admin-brand">
                <img src="../assets/images/gncilogo.png" alt="GNCI Logo">
                <div class="home-brand-text">
                    <h2>GNCI Evaluation</h2>
                    <small>Administration</small>
                </div>
            </a>
            <p class="department-eyebrow" id="adminAuthEyebrow">SECURE ADMINISTRATION</p>
            <h1 id="adminAuthTitle">Admin sign in</h1>
            <p id="adminAuthDescription">Sign in to manage student accounts and faculty records.</p>

            <form id="adminAuthForm">
                <label class="admin-field" for="adminUsername">
                    Admin username
                    <input id="adminUsername" name="username" type="text" autocomplete="username" maxlength="60" required>
                </label>
                <label class="admin-field" for="adminPassword">
                    Password
                    <input id="adminPassword" name="password" type="password" autocomplete="current-password" required>
                </label>
                <label class="admin-field" id="adminConfirmField" for="adminConfirmPassword" hidden>
                    Confirm password
                    <input id="adminConfirmPassword" name="confirmPassword" type="password" autocomplete="new-password">
                </label>
                <p class="admin-message" id="adminAuthMessage" role="status" aria-live="polite"></p>
                <button class="admin-primary-btn" id="adminAuthSubmit" type="submit">Sign in</button>
            </form>
            <p class="admin-setup-note" id="adminSetupNote" hidden>
                The first admin account can only be created from the XAMPP computer. Choose a password with at least 12 characters.
            </p>
            <a class="admin-back-link" href="login.php">Return to student sign in</a>
        </section>

        <section class="admin-dashboard" id="adminDashboard" hidden>
            <header class="admin-header">
                <a href="index.php" class="home-brand">
                    <img src="../assets/images/gncilogo.png" alt="GNCI Logo">
                    <div class="home-brand-text">
                        <h2>GNCI Evaluation</h2>
                        <small>Administration</small>
                    </div>
                </a>
                <button type="button" class="admin-logout-btn" id="adminLogout">Sign out</button>
            </header>

            <div class="admin-content">
                <div class="admin-page-heading">
                    <div>
                        <p class="department-eyebrow">PORTAL MANAGEMENT</p>
                        <h1>Admin dashboard</h1>
                        <p>Manage student access, faculty, and submitted evaluations.</p>
                    </div>
                </div>

                <section class="admin-stats" aria-label="Record totals">
                    <div><strong id="adminStudentCount">0</strong><span>Students</span></div>
                    <div><strong id="adminFacultyCount">0</strong><span>Faculty</span></div>
                    <div><strong id="adminEvaluationCount">0</strong><span>Evaluations</span></div>
                </section>

                <nav class="admin-tabs" aria-label="Admin sections">
                    <button type="button" class="active" data-admin-tab="students">Students</button>
                    <button type="button" data-admin-tab="faculty">Faculty</button>
                    <button type="button" data-admin-tab="evaluations">Evaluations</button>
                </nav>

                <section class="admin-panel" id="adminStudentsPanel" aria-labelledby="adminStudentsTitle">
                    <div class="admin-panel-heading">
                        <div>
                            <h2 id="adminStudentsTitle">Student accounts</h2>
                            <p>Add students who are authorized to sign in to the evaluation portal.</p>
                        </div>
                    </div>

                    <form id="addStudentForm" class="admin-record-form">
                        <label class="admin-field">Full name
                            <input name="full_name" type="text" maxlength="100" required>
                        </label>
                        <label class="admin-field">Student ID
                            <input name="student_id" type="text" maxlength="30" required>
                        </label>
                        <label class="admin-field">School email
                            <input name="email" type="email" maxlength="120" required>
                        </label>
                        <label class="admin-field">Department
                            <input name="department" type="text" value="Information Technology" maxlength="100" required>
                        </label>
                        <label class="admin-field">Initial password
                            <input name="password" type="password" minlength="8" autocomplete="new-password" required>
                        </label>
                        <button class="admin-primary-btn" type="submit">Add student</button>
                    </form>

                    <p class="admin-message" id="studentAdminMessage" role="status" aria-live="polite"></p>
                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead><tr><th>Student</th><th>Student ID</th><th>Email</th><th>Department</th><th>Action</th></tr></thead>
                            <tbody id="adminStudentsRows"></tbody>
                        </table>
                        <p class="admin-empty" id="adminStudentsEmpty" hidden>No student accounts yet.</p>
                    </div>
                </section>

                <section class="admin-panel" id="adminFacultyPanel" aria-labelledby="adminFacultyTitle" hidden>
                    <div class="admin-panel-heading">
                        <div>
                            <h2 id="adminFacultyTitle">Faculty records</h2>
                            <p>Faculty records added here appear in the student evaluation directory.</p>
                        </div>
                    </div>

                    <form id="addFacultyForm" class="admin-record-form faculty-admin-form">
                        <label class="admin-field">Faculty name
                            <input name="full_name" type="text" maxlength="100" required>
                        </label>
                        <label class="admin-field">Position
                            <input name="position" type="text" maxlength="100" placeholder="Instructor" required>
                        </label>
                        <label class="admin-field">Subject
                            <input name="subject" type="text" maxlength="120" required>
                        </label>
                        <label class="admin-field">Schedule
                            <input name="schedule" type="text" maxlength="120" placeholder="Mon &amp; Wed, 8:00 AM" required>
                        </label>
                        <label class="admin-field">Department
                            <input name="department" type="text" value="Information Technology" maxlength="100" required>
                        </label>
                        <button class="admin-primary-btn" type="submit">Add faculty</button>
                    </form>

                    <p class="admin-message" id="facultyAdminMessage" role="status" aria-live="polite"></p>
                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead><tr><th>Faculty</th><th>Position</th><th>Subject</th><th>Schedule</th><th>Department</th><th>Action</th></tr></thead>
                            <tbody id="adminFacultyRows"></tbody>
                        </table>
                        <p class="admin-empty" id="adminFacultyEmpty" hidden>No faculty records yet.</p>
                    </div>
                </section>

                <section class="admin-panel" id="adminEvaluationsPanel" aria-labelledby="adminEvaluationsTitle" hidden>
                    <div class="admin-panel-heading">
                        <div>
                            <h2 id="adminEvaluationsTitle">Submitted evaluations</h2>
                            <p>Review the faculty ratings and feedback submitted by students.</p>
                        </div>
                    </div>
                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Student ID</th>
                                    <th>Faculty</th>
                                    <th>Subject</th>
                                    <th>Rating</th>
                                    <th>Responses</th>
                                    <th>Feedback</th>
                                    <th>Submitted</th>
                                </tr>
                            </thead>
                            <tbody id="adminEvaluationsRows"></tbody>
                        </table>
                        <p class="admin-empty" id="adminEvaluationsEmpty" hidden>No evaluations have been submitted yet.</p>
                    </div>
                </section>
            </div>
        </section>
    </main>
    <script src="../assets/js/script.js" defer></script>
</body>
</html>