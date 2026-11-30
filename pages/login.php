
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <meta name="description" content="GNCI Faculty Evaluation Portal. Sign in or register to participate in faculty evaluations.">
    <meta name="theme-color" content="#0b3d2e">

    <title>GNCI | Faculty Evaluation Portal</title>

    <link rel="stylesheet" href="../assets/css/style.css?v=20261130-password-visibility-v2">
    <noscript>
        <style>
            .page-loader {
                display: none !important;
            }
        </style>
    </noscript>
</head>

<body>

    <div class="page-loader" id="pageLoader" role="status" aria-live="polite">
        <div class="page-loader-content">
            <img src="../assets/images/gncilogo.png" alt="">
            <p>Guagua National Colleges Inc.</p>
        </div>
        <span class="page-loader-line" aria-hidden="true"></span>
    </div>

    <!-- =========================
         LOGIN / REGISTRATION HEADER
    ========================== -->
    <header class="header" id="mainHeader">

        <a href="#" class="logo" aria-label="GNCI Evaluation Home">

            <div class="logo-icon">
                <img src="../assets/images/gncilogo.png" alt="GNCI Logo">
            </div>

            <div class="logo-text">
                <h2>GNCI Evaluation</h2>
                <small>Fides. Sciencia. Patria.</small>
            </div>

        </a>

        <a href="#" id="help" class="help-link">
            <span aria-hidden="true">ⓘ</span>
            Help &amp; Support
        </a>

    </header>


    <!-- =========================
         LOGIN / REGISTRATION MAIN
    ========================== -->
    <main class="container" id="authContainer">

        <!-- LEFT PANEL -->
        <section class="left-panel" aria-label="Portal introduction">

            <div class="intro">

                <div class="line"></div>

                <p class="label">
                    STUDENT FACULTY EVALUATION PORTAL
                </p>

                <h1>
                    Your Voice.<br>
                    Better Learning.
                </h1>

                <p class="description">
                    Help improve teaching through
                    thoughtful feedback.
                </p>

            </div>

            <div class="image-container">

                <img
                    src="../assets/images/imagegnc.png"
                    alt="GNCI Campus"
                    loading="lazy"
                >

            </div>

        </section>


        <!-- RIGHT PANEL -->
        <section class="right-panel" aria-label="Account access">

            <div class="login-content">


                <!-- =========================
                     LOGIN PAGE
                ========================== -->
                <div id="loginPage">

                    <div class="welcome">

                        <div class="line"></div>

                        <h6>WELCOME, USER!</h6>

                    </div>

                    <h2>Sign in</h2>

                    <p class="subtitle">
                        Access your faculty evaluations.
                    </p>


                    <!-- LOGIN FORM -->
                    <form id="loginForm">

                        <!-- STUDENT ID / EMAIL -->
                        <div class="input-group">

                            <label for="studentId">
                                Student ID or School Email
                            </label>

                            <input
                                type="text"
                                id="studentId"
                                name="studentId"
                                placeholder="Enter your ID or School Email"
                                autocomplete="username"
                                autocapitalize="none"
                                spellcheck="false"
                                required
                            >

                        </div>


                        <!-- PASSWORD -->
                        <div class="input-group">

                            <label for="password">
                                Password
                            </label>

                            <div class="password-input-wrap">
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    placeholder="Enter your password"
                                    autocomplete="current-password"
                                    required
                                >
                                <button
                                    type="button"
                                    class="password-visibility-toggle"
                                    id="passwordVisibilityToggle"
                                    aria-label="Show password"
                                    aria-controls="password"
                                    aria-pressed="false"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                        <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                        <path class="password-visibility-slash" d="m4 4 16 16"></path>
                                    </svg>
                                </button>
                            </div>

                        </div>


                        <!-- LOGIN OPTIONS -->
                        <div class="options">

                            <label class="remember-option">

                                <input
                                    type="checkbox"
                                    id="rememberMe"
                                    name="rememberMe"
                                    checked
                                >

                                <span>Remember me</span>

                            </label>

                            <a href="#" id="forgot">
                                Forgot password?
                            </a>

                        </div>


                        <!-- SIGN IN BUTTON -->
                        <button
                            type="submit"
                            class="signin-btn"
                            id="signinButton"
                        >
                            Sign in <span aria-hidden="true">➜</span>
                        </button>

                        <!-- LOGIN MESSAGE -->
                        <p
                            id="message"
                            class="form-message"
                            role="status"
                            aria-live="polite"
                        ></p>

                    </form>


                    <!-- DIVIDER -->
                    <div class="divider" aria-hidden="true">

                        <span></span>
                        <small>or</small>
                        <span></span>

                    </div> 


                    <!-- REGISTRATION LINK -->
                    <p class="register">
                        Student accounts are provided by your administrator.
                    </p>


                    <!-- SECURITY NOTICE -->
                    <div class="notice">

                        <div class="shield" aria-hidden="true">

                            <svg
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                            >

                                <path
                                    d="M12 1.5L21 5V11.5C21 16.8 17.2 20.7 12 22.5C6.8 20.7 3 16.8 3 11.5V5L12 1.5Z"
                                    fill="#198754"
                                />

                                <path
                                    d="M8 12L10.5 14.5L16 9"
                                    fill="none"
                                    stroke="#FFFFFF"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                />

                            </svg>

                        </div>

                        <div class="notice-content">

                            <strong>
                                Use your registered student account.
                            </strong>

                            <p>
                                Sign in with your official school email
                                or Student ID to access the evaluation portal.
                            </p>

                        </div>

                    </div>

                </div>


                <!-- =========================
                     REGISTRATION PAGE
                ========================== -->
                <div id="registrationPage" hidden>

                    <div class="welcome">

                        <div class="line"></div>

                        <h6>JOIN YOUR LEARNING COMMUNITY</h6>

                    </div>

                    <h2>Create an account</h2>

                    <p class="subtitle">
                        Register to evaluate your instructors.
                    </p>


                    <!-- REGISTRATION FORM -->
                    <form id="registrationForm">

                        <!-- FULL NAME -->
                        <div class="input-group">

                            <label for="regFullName">
                                Full name
                            </label>

                            <input
                                type="text"
                                id="regFullName"
                                name="fullName"
                                placeholder="Enter your full name"
                                autocomplete="name"
                                maxlength="100"
                                required
                            >

                        </div>


                        <!-- STUDENT ID -->
                        <div class="input-group">

                            <label for="regStudentId">
                                Student ID
                            </label>

                            <input
                                type="text"
                                id="regStudentId"
                                name="studentId"
                                placeholder="Enter your student ID"
                                autocomplete="off"
                                maxlength="30"
                                required
                            >

                        </div>


                        <!-- SCHOOL EMAIL -->
                        <div class="input-group">

                            <label for="regEmail">
                                School email
                            </label>

                            <input
                                type="email"
                                id="regEmail"
                                name="email"
                                placeholder="name@gnci.edu.ph"
                                autocomplete="email"
                                autocapitalize="none"
                                spellcheck="false"
                                maxlength="120"
                                required
                            >

                        </div>


                        <!-- DEPARTMENT -->
                        <div class="input-group">

                            <label for="regDepartment">
                                Department
                            </label>

                            <input
                                type="text"
                                id="regDepartment"
                                name="department"
                                placeholder="Information Technology"
                                maxlength="100"
                                required
                            >

                        </div>


                        <!-- PASSWORD -->
                        <div class="input-group password-group">

                            <label for="regPassword">
                                Password
                            </label>

                            <input
                                type="password"
                                id="regPassword"
                                name="password"
                                placeholder="Enter your password"
                                minlength="8"
                                maxlength="72"
                                autocomplete="new-password"
                                required
                            >

                            <small class="password-hint">
                                Use at least 8 characters.
                            </small>

                        </div>


                        <!-- CONFIRM PASSWORD -->
                        <div class="input-group">

                            <label for="regConfirmPassword">
                                Confirm password
                            </label>

                            <input
                                type="password"
                                id="regConfirmPassword"
                                name="confirmPassword"
                                placeholder="Confirm your password"
                                minlength="8"
                                maxlength="72"
                                autocomplete="new-password"
                                required
                            >

                        </div>


                        <!-- TERMS AND PRIVACY -->
                        <div class="terms">

                            <label for="agreeTerms">

                                <input
                                    type="checkbox"
                                    id="agreeTerms"
                                    name="agreeTerms"
                                    required
                                >

                                <span>

                                    I agree to the

                                    <a href="#" id="termsLink">
                                        Terms of Use
                                    </a>

                                    and

                                    <a href="#" id="privacyLink">
                                        Privacy Notice
                                    </a>.

                                </span>

                            </label>

                        </div>


                        <!-- REGISTER BUTTON -->
                        <button
                            type="submit"
                            class="signin-btn"
                            id="createAccountButton"
                        >
                            Create account
                        </button>


                        <!-- REGISTRATION MESSAGE -->
                        <p
                            id="registerMessage"
                            class="form-message"
                            role="status"
                            aria-live="polite"
                        ></p>

                    </form>


                    <!-- BACK TO LOGIN -->
                    <p class="register registration-back">

                        Already registered?

                        <a href="#loginPage" id="backToLogin">
                            Sign in
                        </a>

                    </p>

                </div>

            </div>

        </section>

    </main>


    <!-- =========================
         LOGIN / REGISTRATION FOOTER
    ========================== -->
    <footer class="footer" id="authFooter">

        <span>
            GNCI. Faculty Evaluation Portal
        </span>

        <a href="#" id="privacy">
            Privacy Notice
        </a>

        <a href="admin.php">
            Admin Login
        </a>

    </footer>

    <dialog class="student-modal" id="passwordResetDialog" aria-labelledby="passwordResetTitle">
        <section class="student-modal-card">
            <header class="student-modal-heading">
                <div>
                    <p class="department-eyebrow">ADMIN APPROVED</p>
                    <h2 id="passwordResetTitle">Set a new password</h2>
                </div>
                <button type="button" class="student-modal-close" id="passwordResetClose" aria-label="Close password reset">&times;</button>
            </header>
            <p class="student-modal-description">Your administrator approved the request. Choose a new password within 24 hours to regain access.</p>
            <form id="passwordResetForm" class="student-profile-form">
                <div class="student-profile-fields">
                    <label class="student-profile-field">New password
                        <input name="new_password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
                    </label>
                    <label class="student-profile-field">Confirm new password
                        <input name="confirm_password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
                    </label>
                </div>
                <p class="student-modal-message" id="passwordResetFormMessage" role="status" aria-live="polite"></p>
                <div class="student-modal-actions">
                    <button type="button" class="student-modal-secondary" id="passwordResetCancel">Close</button>
                    <button type="submit" class="student-modal-primary" id="passwordResetSubmit">Reset password</button>
                </div>
            </form>
        </section>
    </dialog>


    <!-- =========================
         JAVASCRIPT
    ========================== -->
    <script src="../assets/js/script.js?v=20261130-password-visibility-v2" defer></script>

</body>
</html>
