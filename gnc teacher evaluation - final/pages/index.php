<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="GNCI Faculty Evaluation Portal student dashboard.">
    <meta name="theme-color" content="#0b3d2e">
    <title>GNCI | Faculty Evaluation Portal</title>
    <link rel="stylesheet" href="../assets/css/style.css?v=20261130-password-reset">
</head>
<body>

    <!-- =========================
         HOME PAGE
    ========================== -->
    <section id="homePage" aria-label="Student dashboard">


        <!-- HOME NAVBAR -->
        <header class="home-navbar">

            <!-- LOGO -->
            <a href="#homePage" class="home-brand">

                <img
                    src="../assets/images/gncilogo.png"
                    alt="GNCI Logo"
                >

                <div class="home-brand-text">

                    <h2>GNCI Evaluation</h2>

                    <small>Fides. Sciencia. Patria.</small>

                </div>

            </a>


            <!-- NAVIGATION -->
            <nav class="home-navigation" aria-label="Dashboard navigation">

                <a href="#homePage" class="home-nav-link active">
                    Home
                </a>

                <a href="department.php" class="home-nav-link">
                    Department
                </a>

                <a href="myevaluation.php" class="home-nav-link">
                    My Evaluations
                </a>

            </nav>


            <!-- LOGOUT -->
            <button
                type="button"
                class="home-login-btn"
                id="homeLogout"
                aria-label="Account menu"
                aria-haspopup="dialog"
                aria-controls="studentAccountDialog"
            >
                <span class="home-profile-head" aria-hidden="true"></span>
                <span class="home-profile-body" aria-hidden="true"></span>
                <img class="home-profile-image" id="homeProfileImage" alt="" hidden>
            </button>

        </header>


        <!-- WELCOME -->
        <section class="home-welcome">

            <div>

                <h1>
                    Welcome,
                    <span id="homeStudentName">Student</span>!
                </h1>

                <p>Let's make a difference together.</p>

            </div>

            <div class="home-school-year">

                <span class="home-calendar" aria-hidden="true">
                    ▣
                </span>

                <span>A.Y. 2026-2027</span>

            </div>

        </section>


        <!-- MAIN HOMEPAGE CONTENT -->
        <main class="home-main-content">


            <!-- HERO BANNER -->
            <section class="home-hero">

                <div class="home-hero-overlay"></div>

                <div class="home-hero-content">

                    <div class="home-hero-line"></div>

                    <p class="home-hero-label">
                        STUDENT FACULTY EVALUATION PORTAL
                    </p>

                    <h1>
                        Your Voice.<br>
                        Better Learning.
                    </h1>

                    <p class="home-hero-description">
                        Share your classroom experience and help<br>
                        improve teaching across your department.
                    </p>

                    <a
                        href="#homeDepartment"
                        class="home-evaluate-btn"
                    >
                        <span aria-hidden="true">✎</span>
                        Evaluate Now
                        <span aria-hidden="true">›</span>
                    </a>

                </div>


                <!-- HERO CAPTION -->
                <div class="home-hero-caption">

                    <span>FIDES,</span>
                    <span>SCIENTIA</span>
                    <span>PATRIA</span>

                </div>

            </section>


            <!-- EVALUATION PROGRESS -->
            <section
                class="home-progress-card"
                id="homeEvaluations"
                aria-label="Evaluation progress"
            >

                <div class="home-progress-icon" aria-hidden="true">
                    ▣
                </div>


                <!-- PROGRESS INFORMATION -->
                <div class="home-progress-info">

                    <h3>Evaluation period: Open</h3>

                    <p>
                        Now accepting evaluation for 2nd Semester,
                        A.Y. 2026-2027
                    </p>

                </div>


                <!-- PROGRESS STATUS -->
                <div
                    class="home-progress-status"
                    aria-label="0 of 6 evaluations completed"
                >

                    <div class="home-progress-top">
                        <strong>0 of 6 completed</strong>
                    </div>

                    <div
                        class="home-progress-bar"
                        role="progressbar"
                        aria-label="Evaluation completion"
                        aria-valuenow="0"
                        aria-valuemin="0"
                        aria-valuemax="100"
                    >

                        <div class="home-progress-fill"></div>

                    </div>

                    <small>0%</small>

                </div>

            </section>


            <!-- DEPARTMENT SECTION -->
            <section
                class="home-department-section"
                id="homeDepartment"
            >

                <div class="home-section-heading">

                    <h2>Your Department</h2>

                    <p>
                        Find your instructors and complete your evaluations.
                    </p>

                </div>


                <!-- DEPARTMENT CARD -->
                <article class="home-department-card">


                    <!-- CLASSROOM IMAGE -->
                    <div class="home-department-image">

                        <img
                            src="../assets/images/labimage.png"
                            alt="Information Technology classroom"
                            loading="lazy"
                        >

                    </div>


                    <!-- DEPARTMENT DETAILS -->
                    <div class="home-department-info">

                        <div class="home-department-title">

                            <h2>Information Technology</h2>

                            <span class="home-department-badge">
                                BSIT
                            </span>

                        </div>

                        <p>
                            Find your instructors and complete
                            <br class="home-desktop-break">
                            your evaluations.
                        </p>


                        <!-- VIEW DEPARTMENT -->
                        <a
                            href="department.php"
                            class="home-department-btn"
                            id="viewDepartment"
                        >
                            View Department
                            <span aria-hidden="true">➜</span>
                        </a>

                    </div>

                </article>

            </section>

            <!-- HOW IT WORKS -->
            <section class="home-how-section" aria-labelledby="homeHowHeading">
                <div class="home-section-heading home-how-heading">
                    <h2 id="homeHowHeading">How it works</h2>
                    <p>A simple process for a better learning community.</p>
                </div>

                <div class="home-how-grid">
                    <article class="home-how-step">
                        <span class="home-how-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path></svg>
                        </span>
                        <div>
                            <strong>01</strong>
                            <h3>Select Instructor</h3>
                            <p>Choose from your list<br>of assigned instructors.</p>
                        </div>
                    </article>

                    <article class="home-how-step">
                        <span class="home-how-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><path d="M4 5h16v12H8l-4 4z"></path><path d="M8 10h8M8 13h5"></path></svg>
                        </span>
                        <div>
                            <strong>02</strong>
                            <h3>Share Feedback</h3>
                            <p>Complete the evaluation<br>about your experiences.</p>
                        </div>
                    </article>

                    <article class="home-how-step">
                        <span class="home-how-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><path d="M21 3L10 14"></path><path d="M21 3l-7 18-4-7-7-4z"></path></svg>
                        </span>
                        <div>
                            <strong>03</strong>
                            <h3>Submit evaluation</h3>
                            <p>Submit your response and<br>help improve teaching.</p>
                        </div>
                    </article>
                </div>
            </section>

        </main>


        <!-- HOME FOOTER -->
        <footer class="home-footer home-footer-with-note">
            <div class="department-tip">
                <span aria-hidden="true">◉</span>
                <span>Your feedback helps improve the quality of teaching.</span>
            </div>

            <div class="home-footer-bottom">
                <span>GNCI. Faculty Evaluation Portal</span>

                <a href="#" id="homePrivacy">
                    <span aria-hidden="true">ⓘ</span>
                    Help &amp; Support
                </a>
            </div>

        </footer>

    </section>



    <?php require __DIR__ . "/student_account_modals.php"; ?>
    <script src="../assets/js/script.js?v=20261130-password-visibility-v2" defer></script>

</body>
</html>
