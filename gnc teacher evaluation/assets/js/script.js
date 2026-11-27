
"use strict";

/* =========================================================
   GNCI FACULTY EVALUATION PORTAL
   Login | Registration | Homepage | Navigation
   PHP/MySQL student and admin authentication connected
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================================
       1. ELEMENTS
    ===================================================== */

    const $ = (id) => document.getElementById(id);

    const loginPage = $("loginPage");
    const registrationPage = $("registrationPage");

    const loginForm = $("loginForm");
    const registrationForm = $("registrationForm");

    const loginMessage = $("message");
    const registerMessage = $("registerMessage");

    const studentId = $("studentId");
    const password = $("password");

    const rememberMe =
        $("rememberMe") ||
        document.querySelector('.options input[type="checkbox"]');

    const registerLink = $("register");
    const backToLogin = $("backToLogin");

    const forgotLink = $("forgot");
    const microsoftButton = $("microsoft");
    const helpLink = $("help");

    const privacyLink = $("privacy");
    const privacyLink2 = $("privacyLink");
    const termsLink = $("termsLink");

    const homePage = $("homePage");
    const facultyPage = $("facultyPage");
    const departmentPage = $("departmentPage");
    const myEvaluationPage = $("myEvaluationPage");
    const myEvaluationGrid = $("myEvaluationGrid");
    const myEvaluationEmpty = $("myEvaluationEmpty");
    const myEvaluationSearch = $("myEvaluationSearch");
    const myEvaluationMessage = $("myEvaluationMessage");
    const myEvaluationFilterButtons = document.querySelectorAll(
        "[data-evaluation-filter]"
    );
    let activeMyEvaluationFilter = "all";

    const homeLogout = $("homeLogout");
    const homeStudentName = $("homeStudentName");

    const homeEvaluateButton =
        $("homeEvaluateButton") ||
        document.querySelector(".home-evaluate-btn");

    const viewDepartmentButton = $("viewDepartment");
    const homePrivacy = $("homePrivacy");

    const STORAGE_KEY = "gnci_saved_student_id";
    const SESSION_KEY = "gnci_current_student_name";
    let csrfToken = "";

    async function parseApiResponse(response) {
        const responseText = await response.text();
        try {
            return JSON.parse(responseText);
        } catch (_error) {
            throw new Error(
                "The API returned HTML instead of JSON. Open the site through XAMPP Apache at " +
                "http://localhost/gnc%20teacher%20evaluation/pages/login.php, not VS Code Live Server or file://. " +
                "If you are already using XAMPP, check the Apache/PHP error log."
            );
        }
    }

    async function apiRequest(action, options = {}, csrfRetry = false) {
        const method = options.method || "GET";
        const headers = {
            "Accept": "application/json"
        };

        if (options.body !== undefined) {
            headers["Content-Type"] = "application/json";
        }
        if (csrfToken && method !== "GET") {
            headers["X-CSRF-Token"] = csrfToken;
        }

        const query = new URLSearchParams({ action: action });
        if (options.query) {
            Object.keys(options.query).forEach(function (key) {
                query.set(key, String(options.query[key]));
            });
        }

        const response = await fetch("../api/api.php?" + query.toString(), {
            method: method,
            credentials: "same-origin",
            headers: headers,
            body: options.body === undefined
                ? undefined
                : JSON.stringify(options.body)
        });
        const result = await parseApiResponse(response);

        if (!response.ok) {
            if (
                response.status === 403 &&
                result.error === "Session expired. Refresh and try again." &&
                method !== "GET" &&
                !csrfRetry
            ) {
                const statusResponse = await fetch("../api/api.php?action=status", {
                    credentials: "same-origin",
                    headers: { "Accept": "application/json" }
                });
                const statusResult = await parseApiResponse(statusResponse);
                if (!statusResponse.ok || !statusResult.csrfToken) {
                    throw new Error(
                        statusResult.error || "Unable to refresh your session. Reload the page and sign in again."
                    );
                }
                csrfToken = statusResult.csrfToken;
                return apiRequest(action, options, true);
            }
            throw new Error(result.error || "The request could not be completed.");
        }
        if (result.csrfToken) {
            csrfToken = result.csrfToken;
        }
        return result;
    }

    const evaluationSectionDefinitions = [
        {
            key: "student",
            title: "Student information",
            description: "Confirm the student account submitting this evaluation.",
            questions: []
        },
        {
            key: "mastery",
            title: "Mastery of the subject",
            description: "Select one rating for each statement. All items are required.",
            questions: [
                "Demonstrates comprehensive, accurate, and up-to-date knowledge of the subject.",
                "Explains subject concepts clearly and answers questions accurately.",
                "Connects course topics to practical and real-world applications.",
                "Presents lessons in a logical sequence that supports understanding.",
                "Encourages students to think critically about the subject."
            ]
        },
        {
            key: "lectures",
            title: "Lecture & activities",
            description: "Rate the instructor's teaching strategies and learning activities.",
            questions: [
                "Explains lesson objectives and expectations clearly.",
                "Uses teaching methods that help students understand the lessons.",
                "Provides activities that support the stated learning objectives.",
                "Uses learning materials and technology effectively.",
                "Encourages active participation and questions during class."
            ]
        },
        {
            key: "relationships",
            title: "Relationship with students",
            description: "Rate the instructor's communication and interaction with students.",
            questions: [
                "Treats students fairly and respectfully.",
                "Listens to student questions, concerns, and ideas.",
                "Communicates expectations and instructions courteously.",
                "Creates an inclusive and supportive learning environment.",
                "Is approachable when students need academic guidance."
            ]
        },
        {
            key: "time",
            title: "Use of time",
            description: "Rate how effectively class time and course activities are managed.",
            questions: [
                "Begins and ends class sessions on time.",
                "Uses class time productively for learning.",
                "Maintains an appropriate pace for lessons and activities.",
                "Provides enough time to discuss important topics.",
                "Keeps class activities organized and focused."
            ]
        },
        {
            key: "grading",
            title: "Grading",
            description: "Rate the fairness and clarity of assessment and grading.",
            questions: [
                "Explains grading criteria and assessment requirements clearly.",
                "Uses assessments that reflect the topics and learning objectives.",
                "Grades student work fairly and consistently.",
                "Returns graded work and feedback within a reasonable time.",
                "Provides useful feedback that helps students improve."
            ]
        },
        {
            key: "comments",
            title: "Comments and suggestions",
            description: "Share constructive feedback to help improve the learning experience.",
            questions: []
        }
    ];

    const evaluationRatingLabels = [
        "Poor",
        "Fair",
        "Good",
        "Very Good",
        "Excellent"
    ];


    /* =====================================================
       2. SAFE STORAGE FUNCTIONS
    ===================================================== */

    function getSavedStudentId() {
        try {
            return localStorage.getItem(STORAGE_KEY) || "";
        } catch (error) {
            return "";
        }
    }

    function saveStudentId(value) {
        try {
            localStorage.setItem(STORAGE_KEY, value);
        } catch (error) {
            console.warn("Unable to save Student ID.");
        }
    }

    function removeSavedStudentId() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (error) {
            console.warn("Unable to remove saved Student ID.");
        }
    }


    /* =====================================================
       3. MESSAGE FUNCTION
    ===================================================== */

    function showMessage(element, message = "", type = "error") {

        if (!element) return;

        element.textContent = message;

        element.style.color =
            type === "success" ? "#198754" : "#b33c35";

        element.style.display = message ? "block" : "";
    }


    /* =====================================================
       4. PAGE SWITCHING
    ===================================================== */

    function showLoginPage() {

        if (!loginPage || !registrationPage) return;

        loginPage.hidden = false;
        registrationPage.hidden = true;

        showMessage(loginMessage, "");
        showMessage(registerMessage, "");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }


    function showRegistrationPage() {

        if (!loginPage || !registrationPage) return;

        loginPage.hidden = true;
        registrationPage.hidden = false;

        showMessage(loginMessage, "");
        showMessage(registerMessage, "");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        $("regFullName")?.focus();
    }


    /* =====================================================
       5. REGISTER / BACK TO LOGIN
    ===================================================== */

    registerLink?.addEventListener("click", function (event) {

        event.preventDefault();
        showMessage(
            loginMessage,
            "Student accounts are created by the GNCI administrator. Please contact your school administrator."
        );

    });


    backToLogin?.addEventListener("click", function (event) {

        event.preventDefault();
        showLoginPage();

    });


    /* =====================================================
       6. OPEN HOMEPAGE
    ===================================================== */

    function openHomePage(name = "Student") {

        try {
            sessionStorage.setItem(SESSION_KEY, name || "Student");
        } catch (error) {
            console.error("Unable to start a student session.", error);
            showMessage(
                loginMessage,
                "Unable to start a session. Please enable browser storage and try again."
            );
            return;
        }

        window.location.href = "index.php";
    }


    /* =====================================================
       7. LOGOUT
    ===================================================== */

    homeLogout?.addEventListener("click", function (event) {

        event.preventDefault();

        apiRequest("student/logout", { method: "POST" })
            .then(function () {
                try {
                    sessionStorage.removeItem(SESSION_KEY);
                } catch (error) {
                    console.error("Unable to clear the student session.", error);
                }
                window.location.href = "login.php";
            })
            .catch(function (error) {
                if (error.message.includes("Student sign-in")) {
                    window.location.href = "login.php";
                    return;
                }
                window.alert("Unable to sign out from the server. Please try again.\n\n" + error.message);
            });
    });


    /* =====================================================
       8. HOMEPAGE NAVIGATION
    ===================================================== */

    const homeNavLinks = document.querySelectorAll(
        ".home-nav-link"
    );

    homeNavLinks.forEach(function (link) {

        link.addEventListener("click", function (event) {

            const targetId = this.getAttribute("href");

            if (targetId && targetId.includes(".php")) {
                return;
            }

            event.preventDefault();

            // Remove active from all navigation links
            homeNavLinks.forEach(function (nav) {
                nav.classList.remove("active");
            });

            // Activate clicked link
            this.classList.add("active");

            if (!targetId || targetId === "#") return;

            const targetElement = $(targetId.substring(1));

            if (targetElement) {

                targetElement.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    });


    /* =====================================================
       9. EVALUATE NOW BUTTON
    ===================================================== */

    homeEvaluateButton?.addEventListener("click", function (event) {

        event.preventDefault();

        const evaluationsSection = $("homeEvaluations");

        // Go to the evaluation progress section if available,
        // otherwise fall back to the department section.
        const target =
            evaluationsSection || $("homeDepartment");

        target?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });


    /* =====================================================
       10. VIEW DEPARTMENT
    ===================================================== */

    viewDepartmentButton?.addEventListener("click", function (event) {
        window.location.href = "department.php";
    });


    /* =====================================================
       11. LOGIN VALIDATION
    ===================================================== */

    loginForm?.addEventListener("submit", function (event) {

        event.preventDefault();

        const username = studentId?.value.trim() || "";
        const userPassword = password?.value || "";

        showMessage(loginMessage, "");

        // Check empty fields
        if (!username || !userPassword) {

            showMessage(
                loginMessage,
                "Please enter your Student ID or School Email and password."
            );

            return;
        }

        // Check Student ID length
        if (username.length < 3) {

            showMessage(
                loginMessage,
                "Please enter a valid Student ID or School Email."
            );

            return;
        }

        loginForm.querySelector('button[type="submit"]')?.setAttribute("disabled", "disabled");
        apiRequest("status")
            .then(function (status) {
                csrfToken = status.csrfToken;
                return apiRequest("student/login", {
                    method: "POST",
                    body: { identifier: username, password: userPassword }
                });
            })
            .then(function (result) {
                if (rememberMe?.checked) {
                    saveStudentId(username);
                } else {
                    removeSavedStudentId();
                }
                openHomePage(result.student.fullName);
            })
            .catch(function (error) {
                showMessage(loginMessage, error.message);
            })
            .finally(function () {
                loginForm.querySelector('button[type="submit"]')?.removeAttribute("disabled");
            });

    });


    /* =====================================================
       12. REGISTRATION VALIDATION
    ===================================================== */

    registrationForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        showMessage(
            registerMessage,
            "Student accounts are created by the GNCI administrator. Please contact your school administrator."
        );
    });


    /* =====================================================
       13. REMEMBER ME
    ===================================================== */

    if (studentId && rememberMe) {

        const savedId = getSavedStudentId();

        if (savedId) {

            studentId.value = savedId;
            rememberMe.checked = true;

        }

        rememberMe.addEventListener("change", function () {

            if (!this.checked) {
                removeSavedStudentId();
            } else if (studentId.value.trim()) {
                saveStudentId(studentId.value.trim());
            }

        });

        studentId.addEventListener("input", function () {

            if (rememberMe.checked) {
                saveStudentId(this.value.trim());
            }

        });

    }


    /* =====================================================
       14. FORGOT PASSWORD
    ===================================================== */

    forgotLink?.addEventListener("click", function (event) {

        event.preventDefault();

        const emailOrId =
            studentId?.value.trim() || "";

        showMessage(loginMessage, "");

        if (!emailOrId) {

            showMessage(
                loginMessage,
                "Please enter your Student ID or School Email first."
            );

            studentId?.focus();

            return;
        }

        showMessage(
            loginMessage,
            "Password recovery is not yet connected. Please contact GNCI support."
        );

    });


    /* =====================================================
       15. MICROSOFT SIGN-IN
    ===================================================== */

    microsoftButton?.addEventListener("click", function (event) {

        event.preventDefault();

        alert(
            "Microsoft sign-in is not yet configured.\n\n" +
            "Please contact the system administrator."
        );

    });


    /* =====================================================
       16. HELP & SUPPORT
    ===================================================== */

    helpLink?.addEventListener("click", function (event) {

        event.preventDefault();

        alert(
            "GNCI FACULTY EVALUATION PORTAL\n\n" +
            "For account assistance, please contact the school " +
            "administrator or IT support."
        );

    });


    /* =====================================================
       17. PRIVACY NOTICE
    ===================================================== */

    function showPrivacyNotice(event) {

        event?.preventDefault();

        alert(
            "GNCI PRIVACY NOTICE\n\n" +
            "Your personal information should only be collected, " +
            "processed, and used for authorized academic and " +
            "faculty evaluation purposes.\n\n" +
            "Please contact the school administration for the " +
            "official privacy policy."
        );

    }

    privacyLink?.addEventListener("click", showPrivacyNotice);
    privacyLink2?.addEventListener("click", showPrivacyNotice);
    homePrivacy?.addEventListener("click", showPrivacyNotice);


    /* =====================================================
       18. TERMS OF USE
    ===================================================== */

    termsLink?.addEventListener("click", function (event) {

        event.preventDefault();

        alert(
            "TERMS OF USE\n\n" +
            "By registering, you agree to use the GNCI Faculty " +
            "Evaluation Portal responsibly and provide honest, " +
            "respectful, and appropriate feedback."
        );

    });


    /* =====================================================
       19. FACULTY DIRECTORY
    ===================================================== */

    const facultySearch = $("facultySearch");
    const facultyGrid = $("facultyGrid");
    const facultyEmpty = $("facultyEmpty");
    const facultyFilterButtons = document.querySelectorAll(
        ".faculty-filter button"
    );
    const evaluationForm = $("evaluationForm");
    const evaluationWizard = $("evaluationWizard");
    const evaluationSectionContent = $("evaluationSectionContent");
    const evaluationSectionNav = $("evaluationSectionNav");
    const evaluationValidation = $("evaluationValidation");
    let activeFacultyFilter = "all";
    let selectedFaculty = null;
    let evaluationStudent = { fullName: "Student", studentId: "", department: "" };
    let currentEvaluationSection = 0;
    let furthestEvaluationSection = 0;
    let evaluationDraftAnswers = {};
    let evaluationDraftComments = "";

    function applyFacultyFilters() {
        if (!facultyGrid) return;

        const searchValue =
            facultySearch?.value.trim().toLowerCase() || "";
        let visibleCount = 0;

        document.querySelectorAll(".faculty-card").forEach(function (card) {
            const name = (card.dataset.name || "").toLowerCase();
            const subject = (card.dataset.subject || "").toLowerCase();
            const matchesSearch =
                !searchValue ||
                name.includes(searchValue) ||
                subject.includes(searchValue);
            const matchesFilter =
                activeFacultyFilter === "all" ||
                card.dataset.status === activeFacultyFilter;

            const isVisible = matchesSearch && matchesFilter;
            card.hidden = !isVisible;
            if (isVisible) visibleCount += 1;
        });

        if (facultyEmpty) {
            facultyEmpty.hidden = visibleCount !== 0;
        }
    }

    function formatMyEvaluationDate(value) {
        if (!value) return "Date unavailable";
        const date = new Date(String(value).replace(" ", "T"));
        if (Number.isNaN(date.getTime())) return String(value);
        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
        }).format(date);
    }

    function applyMyEvaluationFilters() {
        if (!myEvaluationGrid) return;

        const searchValue = myEvaluationSearch?.value.trim().toLowerCase() || "";
        let visibleCount = 0;
        myEvaluationGrid.querySelectorAll(".my-evaluation-card").forEach(function (card) {
            const matchesSearch =
                !searchValue ||
                card.dataset.name.includes(searchValue) ||
                card.dataset.subject.includes(searchValue);
            const matchesFilter =
                activeMyEvaluationFilter === "all" ||
                card.dataset.status === activeMyEvaluationFilter;
            card.hidden = !matchesSearch || !matchesFilter;
            if (!card.hidden) visibleCount += 1;
        });

        if (myEvaluationEmpty) {
            const hasRecords = myEvaluationGrid.querySelector(".my-evaluation-card");
            myEvaluationEmpty.hidden = visibleCount > 0;
            const heading = myEvaluationEmpty.querySelector("h3");
            const description = myEvaluationEmpty.querySelector("p");
            if (!hasRecords) {
                if (heading) heading.textContent = "No faculty evaluations yet";
                if (description) {
                    description.textContent =
                        "Faculty evaluations will appear here when they are available.";
                }
            } else {
                if (heading) heading.textContent = "No matching evaluations";
                if (description) {
                    description.textContent =
                        "Try changing your search or filter, or browse the faculty directory.";
                }
            }
        }
    }

    function renderMyEvaluations(rows) {
        if (!myEvaluationGrid) return;

        myEvaluationGrid.replaceChildren();
        const completedCount = rows.filter(function (faculty) {
            return faculty.rating !== null && faculty.rating !== undefined;
        }).length;
        const pendingCount = rows.length - completedCount;
        const progress = rows.length
            ? Math.round((completedCount / rows.length) * 100)
            : 0;

        $("myEvaluationTotal").textContent = String(rows.length);
        $("myEvaluationCompleted").textContent = String(completedCount);
        $("myEvaluationPending").textContent = String(pendingCount);
        $("myEvaluationProgressText").textContent =
            completedCount + " of " + rows.length + " evaluations submitted";
        $("myEvaluationProgressHint").textContent = rows.length
            ? (pendingCount
                ? pendingCount + " evaluation" + (pendingCount === 1 ? " remains" : "s remain") + " to complete."
                : "You have completed all available faculty evaluations.")
            : "There are no faculty evaluations available right now.";
        $("myEvaluationProgress").setAttribute("aria-valuenow", String(progress));
        $("myEvaluationProgressFill").style.width = progress + "%";

        rows.forEach(function (faculty) {
            const completed =
                faculty.rating !== null && faculty.rating !== undefined;
            const name = faculty.full_name || "Faculty member";
            const subject = faculty.subject || "Course not specified";
            const card = document.createElement("article");
            card.className = "my-evaluation-card";
            card.dataset.status = completed ? "completed" : "pending";
            card.dataset.name = name.toLowerCase();
            card.dataset.subject = subject.toLowerCase();

            const top = document.createElement("div");
            top.className = "my-evaluation-card-top";
            const avatar = document.createElement("span");
            avatar.className = "my-evaluation-avatar";
            avatar.setAttribute("aria-hidden", "true");
            avatar.textContent = name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map(function (part) { return part.charAt(0); })
                .join("")
                .toUpperCase();
            const status = document.createElement("span");
            status.className = "my-evaluation-status " +
                (completed ? "completed" : "pending");
            status.textContent = completed ? "Submitted" : "To complete";
            top.append(avatar, status);

            const title = document.createElement("h3");
            title.textContent = name;
            const position = document.createElement("p");
            position.className = "my-evaluation-position";
            position.textContent = faculty.position || "Faculty";
            const subjectRow = document.createElement("p");
            subjectRow.className = "my-evaluation-subject";
            const subjectLabel = document.createElement("strong");
            subjectLabel.textContent = "SUBJECT";
            const subjectValue = document.createElement("span");
            subjectValue.textContent = subject;
            subjectRow.append(subjectLabel, subjectValue);

            card.append(top, title, position, subjectRow);

            if (completed) {
                const result = document.createElement("div");
                result.className = "my-evaluation-result";
                const ratingGroup = document.createElement("div");
                const ratingLabel = document.createElement("span");
                ratingLabel.className = "my-evaluation-result-label";
                ratingLabel.textContent = "Your overall rating";
                const rating = document.createElement("strong");
                rating.textContent = faculty.rating + " / 5";
                ratingGroup.append(ratingLabel, rating);

                const submitted = document.createElement("time");
                submitted.className = "my-evaluation-submitted-date";
                submitted.dateTime = faculty.submitted_at || "";
                submitted.textContent = formatMyEvaluationDate(faculty.submitted_at);
                result.append(ratingGroup, submitted);
                card.appendChild(result);

                if (faculty.comments) {
                    const comment = document.createElement("p");
                    comment.className = "my-evaluation-comment";
                    comment.textContent = faculty.comments;
                    card.appendChild(comment);
                }
            } else {
                const description = document.createElement("p");
                description.className = "my-evaluation-pending-copy";
                description.textContent =
                    "You have not submitted feedback for this instructor yet.";
                const action = document.createElement("a");
                action.className = "my-evaluation-action";
                action.href = "faculty.php";
                action.textContent = "Evaluate faculty";
                const arrow = document.createElement("span");
                arrow.setAttribute("aria-hidden", "true");
                arrow.textContent = "➜";
                action.appendChild(arrow);
                card.append(description, action);
            }

            myEvaluationGrid.appendChild(card);
        });

        applyMyEvaluationFilters();
    }

    myEvaluationSearch?.addEventListener("input", applyMyEvaluationFilters);
    myEvaluationFilterButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            myEvaluationFilterButtons.forEach(function (filterButton) {
                const active = filterButton === button;
                filterButton.classList.toggle("active", active);
                filterButton.setAttribute("aria-pressed", String(active));
            });
            activeMyEvaluationFilter =
                button.dataset.evaluationFilter || "all";
            applyMyEvaluationFilters();
        });
    });

    facultySearch?.addEventListener("input", applyFacultyFilters);

    facultyFilterButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            facultyFilterButtons.forEach(function (filterButton) {
                filterButton.classList.remove("active");
            });
            button.classList.add("active");
            activeFacultyFilter = button.dataset.filter || "all";
            applyFacultyFilters();
        });
    });

    facultyGrid?.addEventListener("click", function (event) {
        const button = event.target.closest(".faculty-evaluate-btn");
        if (!button || button.classList.contains("completed")) return;

        const card = button.closest(".faculty-card");
        if (!card) return;

        selectedFaculty = {
            id: card.dataset.id,
            name: card.dataset.name || button.dataset.faculty || "Faculty",
            subject: card.dataset.subject || "Course"
        };
        currentEvaluationSection = 0;
        furthestEvaluationSection = 0;
        evaluationDraftAnswers = {};
        evaluationDraftComments = "";
        evaluationForm.reset();
        $("evaluationStudentContext").textContent = evaluationStudent.fullName;
        $("evaluationFacultyContext").textContent = selectedFaculty.name;
        $("evaluationCourseContext").textContent = selectedFaculty.subject;
        $("facultyDirectory").hidden = true;
        evaluationWizard.hidden = false;
        renderEvaluationSection();
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    function showEvaluationValidation(message) {
        evaluationValidation.textContent = message || "";
        evaluationValidation.hidden = !message;
    }

    function validateEvaluationSection(index) {
        const section = evaluationSectionDefinitions[index];
        if (section.key === "student") return true;

        if (section.questions.length) {
            for (let questionIndex = 0; questionIndex < section.questions.length; questionIndex += 1) {
                const inputName =
                    "rating_" + section.key + "_" + (questionIndex + 1);
                if (!evaluationForm.querySelector(
                    'input[name="' + inputName + '"]:checked'
                )) {
                    showEvaluationValidation(
                        "Please rate each required statement before continuing."
                    );
                    return false;
                }
            }
        }

        if (
            section.key === "comments" &&
            !$("evaluationComments").value.trim()
        ) {
            showEvaluationValidation("Please enter a comment or suggestion before submitting.");
            $("evaluationComments").focus();
            return false;
        }

        showEvaluationValidation("");
        return true;
    }

    function saveEvaluationDraftSection(index) {
        const section = evaluationSectionDefinitions[index];
        if (section.key === "comments") {
            evaluationDraftComments =
                $("evaluationComments")?.value.trim() || "";
            return;
        }

        section.questions.forEach(function (_question, questionIndex) {
            const itemNumber = questionIndex + 1;
            const input = evaluationForm.querySelector(
                'input[name="rating_' + section.key + "_" + itemNumber + '"]:checked'
            );
            if (input) {
                evaluationDraftAnswers[section.key + ":" + itemNumber] =
                    Number(input.value);
            }
        });
    }

    function renderEvaluationSection() {
        const section = evaluationSectionDefinitions[currentEvaluationSection];
        const sectionNumber = currentEvaluationSection + 1;
        const percent = (sectionNumber / evaluationSectionDefinitions.length) * 100;

        $("evaluationSectionCount").textContent =
            "SECTION " + sectionNumber + " OF " + evaluationSectionDefinitions.length;
        $("evaluationProgressPercent").textContent = percent.toFixed(1) + "%";
        $("evaluationProgressFill").style.width = percent + "%";
        document.querySelector(".evaluation-progress-track").setAttribute(
            "aria-valuenow",
            String(sectionNumber)
        );
        $("evaluationSectionTitle").textContent = section.title;
        $("evaluationSectionHelp").textContent = section.description;
        $("evaluationPrevious").hidden = currentEvaluationSection === 0;
        $("evaluationNext").hidden =
            currentEvaluationSection === evaluationSectionDefinitions.length - 1;
        $("evaluationSubmit").hidden = !$("evaluationNext").hidden;
        showEvaluationValidation("");
        evaluationSectionContent.replaceChildren();

        if (section.key === "student") {
            const info = document.createElement("div");
            info.className = "evaluation-student-information";
            [
                ["Student name", evaluationStudent.fullName],
                ["Student ID", evaluationStudent.studentId],
                ["Department", evaluationStudent.department]
            ].forEach(function (entry) {
                const item = document.createElement("div");
                const label = document.createElement("small");
                label.textContent = entry[0];
                const value = document.createElement("strong");
                value.textContent = entry[1] || "Not provided";
                item.append(label, value);
                info.appendChild(item);
            });
            evaluationSectionContent.appendChild(info);
        } else if (section.questions.length) {
            section.questions.forEach(function (question, index) {
                const questionNumber = index + 1;
                const fieldset = document.createElement("fieldset");
                fieldset.className = "evaluation-question";
                const legend = document.createElement("legend");
                legend.textContent = questionNumber + ". " + question;
                fieldset.appendChild(legend);

                const options = document.createElement("div");
                options.className = "evaluation-rating-options";
                evaluationRatingLabels.forEach(function (label, ratingIndex) {
                    const rating = ratingIndex + 1;
                    const option = document.createElement("label");
                    option.className = "evaluation-rating-option";
                    const input = document.createElement("input");
                    input.type = "radio";
                    input.name =
                        "rating_" + section.key + "_" + questionNumber;
                    input.value = String(rating);
                    input.setAttribute("aria-label", rating + " " + label);
                    input.checked =
                        evaluationDraftAnswers[
                            section.key + ":" + questionNumber
                        ] === rating;
                    const number = document.createElement("span");
                    number.textContent = String(rating);
                    const ratingLabel = document.createElement("small");
                    ratingLabel.textContent = label;
                    option.append(input, number, ratingLabel);
                    options.appendChild(option);
                });
                fieldset.appendChild(options);
                evaluationSectionContent.appendChild(fieldset);
            });
        } else {
            const label = document.createElement("label");
            label.className = "evaluation-comment";
            label.htmlFor = "evaluationComments";
            label.textContent = "Comments and suggestions";
            const textarea = document.createElement("textarea");
            textarea.id = "evaluationComments";
            textarea.name = "comments";
            textarea.maxLength = 2000;
            textarea.required = true;
            textarea.value = evaluationDraftComments;
            textarea.placeholder =
                "Share respectful, constructive feedback or suggestions...";
            label.appendChild(textarea);
            evaluationSectionContent.appendChild(label);
        }

        evaluationSectionNav.replaceChildren();
        evaluationSectionDefinitions.forEach(function (navSection, index) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "evaluation-section-nav-item";
            button.disabled = index > furthestEvaluationSection;
            button.classList.toggle("active", index === currentEvaluationSection);
            button.classList.toggle("complete", index < currentEvaluationSection);
            const number = document.createElement("span");
            number.textContent = String(index + 1).padStart(2, "0");
            const title = document.createElement("span");
            title.textContent = navSection.title;
            button.append(number, title);
            button.addEventListener("click", function () {
                if (index > furthestEvaluationSection) return;
                saveEvaluationDraftSection(currentEvaluationSection);
                currentEvaluationSection = index;
                renderEvaluationSection();
            });
            evaluationSectionNav.appendChild(button);
        });
    }

    $("evaluationNext")?.addEventListener("click", function () {
        if (!validateEvaluationSection(currentEvaluationSection)) return;
        saveEvaluationDraftSection(currentEvaluationSection);
        currentEvaluationSection += 1;
        furthestEvaluationSection = Math.max(
            furthestEvaluationSection,
            currentEvaluationSection
        );
        renderEvaluationSection();
    });

    $("evaluationPrevious")?.addEventListener("click", function () {
        saveEvaluationDraftSection(currentEvaluationSection);
        currentEvaluationSection = Math.max(0, currentEvaluationSection - 1);
        renderEvaluationSection();
    });

    $("evaluationReturn")?.addEventListener("click", function () {
        saveEvaluationDraftSection(currentEvaluationSection);
        evaluationWizard.hidden = true;
        $("facultyDirectory").hidden = false;
        showEvaluationValidation("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    evaluationForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!selectedFaculty || !validateEvaluationSection(currentEvaluationSection)) return;
        saveEvaluationDraftSection(currentEvaluationSection);

        const answers = [];
        evaluationSectionDefinitions.forEach(function (section) {
            section.questions.forEach(function (_question, index) {
                const rating =
                    evaluationDraftAnswers[section.key + ":" + (index + 1)];
                if (rating) {
                    answers.push({
                        section: section.key,
                        item: index + 1,
                        rating: rating
                    });
                }
            });
        });

        const submitButton = $("evaluationSubmit");
        submitButton.disabled = true;
        $("evaluationSubmitMessage").textContent = "";
        apiRequest("faculty/evaluate", {
            method: "POST",
            body: {
                faculty_id: selectedFaculty.id,
                answers: answers,
                comments: evaluationDraftComments
            }
        })
            .then(function () {
                evaluationWizard.hidden = true;
                $("facultyDirectory").hidden = false;
                $("facultyPageMessage").textContent = "Evaluation submitted successfully.";
                window.scrollTo({ top: 0, behavior: "smooth" });
                return apiRequest("faculty/list")
                    .then(function (result) {
                        renderFacultyDirectory(result.faculty);
                    })
                    .catch(function (error) {
                        console.error("Evaluation saved, but the faculty list could not be refreshed.", error);
                    });
            })
            .catch(function (error) {
                showEvaluationValidation(error.message);
            })
            .finally(function () {
                submitButton.disabled = false;
            });
    });

    function renderFacultyDirectory(rows) {
        if (!facultyGrid) return;
        facultyGrid.replaceChildren();

        rows.forEach(function (faculty) {
            const completed = faculty.rating !== null;
            const card = document.createElement("article");
            card.className = "faculty-card";
            card.dataset.id = faculty.id;
            card.dataset.status = completed ? "completed" : "open";
            card.dataset.name = faculty.full_name;
            card.dataset.subject = faculty.subject;

            const top = document.createElement("div");
            top.className = "faculty-card-top";

            const avatar = document.createElement("div");
            avatar.className = "faculty-avatar";
            avatar.setAttribute("aria-hidden", "true");
            avatar.textContent = faculty.full_name
                .split(/\s+/)
                .slice(0, 2)
                .map(function (part) { return part.charAt(0); })
                .join("")
                .toUpperCase();

            const status = document.createElement("span");
            status.className = "faculty-status " + (completed ? "completed" : "open");
            status.textContent = completed ? "Completed" : "To Evaluate";
            top.append(avatar, status);

            const name = document.createElement("h2");
            name.textContent = faculty.full_name;
            const position = document.createElement("p");
            position.className = "faculty-position";
            position.textContent = faculty.position;

            const details = document.createElement("div");
            details.className = "faculty-details";
            [
                ["Subject", faculty.subject],
                ["Schedule", faculty.schedule]
            ].forEach(function (item) {
                const row = document.createElement("span");
                const label = document.createElement("b");
                label.textContent = item[0];
                row.append(label, document.createTextNode(item[1]));
                details.appendChild(row);
            });

            const button = document.createElement("button");
            button.type = "button";
            button.className = "faculty-evaluate-btn" + (completed ? " completed" : "");
            button.dataset.faculty = faculty.full_name;
            button.textContent = completed ? "Evaluation Completed" : "Evaluate Faculty";
            if (!completed) {
                const arrow = document.createElement("span");
                arrow.setAttribute("aria-hidden", "true");
                arrow.textContent = "➜";
                button.appendChild(arrow);
            }

            card.append(top, name, position, details, button);
            facultyGrid.appendChild(card);
        });

        if ($("facultyTotal")) $("facultyTotal").textContent = rows.length;
        const completedCount = rows.filter(function (row) {
            return row.rating !== null;
        }).length;
        if ($("facultyCompleted")) $("facultyCompleted").textContent = completedCount;
        if ($("facultyPending")) {
            $("facultyPending").textContent = rows.length - completedCount;
        }
        applyFacultyFilters();
    }

    if (facultyPage) {
        apiRequest("status")
            .then(function (status) {
                csrfToken = status.csrfToken;
                if (status.student) {
                    evaluationStudent = status.student;
                }
                return apiRequest("faculty/list");
            })
            .then(function (result) {
                renderFacultyDirectory(result.faculty);
            })
            .catch(function (error) {
                if (error.message.includes("Student sign-in")) {
                    window.location.replace("login.php");
                    return;
                }
                if (facultyEmpty) {
                    facultyEmpty.hidden = false;
                    facultyEmpty.textContent = error.message;
                }
            });
    }

    if (homePage || departmentPage) {
        if (homeLogout) homeLogout.disabled = true;
        apiRequest("status")
            .then(function (status) {
                csrfToken = status.csrfToken;
                if (status.role !== "student") {
                    window.location.replace("login.php");
                    return;
                }
                if (homeLogout) homeLogout.disabled = false;
            })
            .catch(function (error) {
                console.error("Unable to verify the student session.", error);
            });
    }

    /* =====================================================
       20. ADMINISTRATION
    ===================================================== */

    const adminApp = $("adminApp");
    const adminAuth = $("adminAuth");
    const adminDashboard = $("adminDashboard");
    const adminAuthForm = $("adminAuthForm");
    const adminAuthMessage = $("adminAuthMessage");
    const adminAuthSubmit = $("adminAuthSubmit");
    const adminConfirmField = $("adminConfirmField");
    const adminConfirmPassword = $("adminConfirmPassword");
    const adminSetupNote = $("adminSetupNote");
    const adminStudentsRows = $("adminStudentsRows");
    const adminFacultyRows = $("adminFacultyRows");
    const addStudentForm = $("addStudentForm");
    const addFacultyForm = $("addFacultyForm");
    let adminSetupMode = false;

    function showAdminMessage(element, message, success) {
        if (!element) return;
        element.textContent = message || "";
        element.classList.toggle("success", Boolean(success));
    }

    function setAdminAuthMode(setupMode) {
        adminSetupMode = setupMode;
        $("adminAuthTitle").textContent =
            setupMode ? "Create first admin" : "Admin sign in";
        $("adminAuthEyebrow").textContent =
            setupMode ? "INITIAL ADMIN SETUP" : "SECURE ADMINISTRATION";
        $("adminAuthDescription").textContent = setupMode
            ? "Create the first administrator account for this portal."
            : "Sign in to manage student accounts and faculty records.";
        $("adminAuthSubmit").textContent =
            setupMode ? "Create admin account" : "Sign in";
        $("adminConfirmField").hidden = !setupMode;
        $("adminConfirmPassword").required = setupMode;
        $("adminPassword").autocomplete =
            setupMode ? "new-password" : "current-password";
        $("adminSetupNote").hidden = !setupMode;
    }

    function adminTableCell(row, value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
        return cell;
    }

    function addAdminDeleteButton(row, label, action, id, reload) {
        const cell = document.createElement("td");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "admin-delete-btn";
        button.textContent = "Remove";
        button.addEventListener("click", function () {
            const relatedRecords = action === "admin/faculty"
                ? " Their evaluation records will also be deleted."
                : " Their submitted evaluations will also be deleted.";
            if (!window.confirm("Remove " + label + "?" + relatedRecords + " This cannot be undone.")) return;
            apiRequest(action, {
                method: "DELETE",
                query: { id: id }
            })
                .then(reload)
                .catch(function (error) {
                    window.alert(error.message);
                });
        });
        cell.appendChild(button);
        row.appendChild(cell);
    }

    async function loadAdminRecords() {
        const [studentsResult, facultyResult, evaluationsResult] = await Promise.all([
            apiRequest("admin/students"),
            apiRequest("admin/faculty"),
            apiRequest("admin/evaluations")
        ]);

        adminStudentsRows.replaceChildren();
        studentsResult.students.forEach(function (student) {
            const row = document.createElement("tr");
            adminTableCell(row, student.full_name);
            adminTableCell(row, student.student_id);
            adminTableCell(row, student.email);
            adminTableCell(row, student.department);
            addAdminDeleteButton(
                row,
                "student account for " + student.full_name,
                "admin/students",
                student.id,
                loadAdminRecords
            );
            adminStudentsRows.appendChild(row);
        });

        adminFacultyRows.replaceChildren();
        facultyResult.faculty.forEach(function (faculty) {
            const row = document.createElement("tr");
            adminTableCell(row, faculty.full_name);
            adminTableCell(row, faculty.position);
            adminTableCell(row, faculty.subject);
            adminTableCell(row, faculty.schedule);
            adminTableCell(row, faculty.department);
            addAdminDeleteButton(
                row,
                faculty.full_name,
                "admin/faculty",
                faculty.id,
                loadAdminRecords
            );
            adminFacultyRows.appendChild(row);
        });

        const evaluationRows = $("adminEvaluationsRows");
        evaluationRows.replaceChildren();
        evaluationsResult.evaluations.forEach(function (evaluation) {
            const row = document.createElement("tr");
            adminTableCell(row, evaluation.student_name);
            adminTableCell(row, evaluation.student_id);
            adminTableCell(row, evaluation.faculty_name);
            adminTableCell(row, evaluation.subject);
            adminTableCell(row, evaluation.rating + " / 5");
            const responseCell = document.createElement("td");
            if (evaluation.answers && evaluation.answers.length) {
                const details = document.createElement("details");
                const summary = document.createElement("summary");
                summary.textContent = evaluation.answers.length + " ratings";
                details.appendChild(summary);

                evaluationSectionDefinitions.forEach(function (section) {
                    if (!section.questions.length) return;
                    const sectionAnswers = evaluation.answers.filter(
                        function (answer) {
                            return answer.section === section.key;
                        }
                    );
                    if (!sectionAnswers.length) return;

                    const group = document.createElement("div");
                    group.className = "admin-evaluation-response-group";
                    const heading = document.createElement("strong");
                    heading.textContent = section.title;
                    group.appendChild(heading);
                    sectionAnswers.forEach(function (answer) {
                        const item = document.createElement("p");
                        const question =
                            section.questions[answer.item - 1] ||
                            "Question " + answer.item;
                        item.textContent =
                            question + " — " + answer.rating + " / 5";
                        group.appendChild(item);
                    });
                    details.appendChild(group);
                });
                responseCell.appendChild(details);
            } else {
                responseCell.textContent = "Legacy evaluation";
            }
            row.appendChild(responseCell);
            const feedbackCell = adminTableCell(row, evaluation.comments);
            feedbackCell.className = "admin-evaluation-feedback";
            adminTableCell(row, evaluation.submitted_at);
            evaluationRows.appendChild(row);
        });

        $("adminStudentCount").textContent = studentsResult.students.length;
        $("adminFacultyCount").textContent = facultyResult.faculty.length;
        $("adminEvaluationCount").textContent =
            evaluationsResult.evaluations.length;
        $("adminStudentsEmpty").hidden = studentsResult.students.length !== 0;
        $("adminFacultyEmpty").hidden = facultyResult.faculty.length !== 0;
        $("adminEvaluationsEmpty").hidden =
            evaluationsResult.evaluations.length !== 0;
    }

    function showAdminDashboard() {
        adminAuth.hidden = true;
        adminDashboard.hidden = false;
        loadAdminRecords().catch(function (error) {
            window.alert(error.message);
        });
    }

    document.querySelectorAll("[data-admin-tab]").forEach(function (button) {
        button.addEventListener("click", function () {
            document.querySelectorAll("[data-admin-tab]").forEach(function (tab) {
                tab.classList.toggle("active", tab === button);
            });
            const activePanel = "admin" +
                button.dataset.adminTab.charAt(0).toUpperCase() +
                button.dataset.adminTab.slice(1) +
                "Panel";
            ["adminStudentsPanel", "adminFacultyPanel", "adminEvaluationsPanel"]
                .forEach(function (panelId) {
                    $(panelId).hidden = panelId !== activePanel;
                });
        });
    });

    adminAuthForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        showAdminMessage(adminAuthMessage, "", false);

        const username = $("adminUsername").value.trim();
        const passwordValue = $("adminPassword").value;
        let action = "admin/login";

        if (adminSetupMode) {
            if (passwordValue !== adminConfirmPassword.value) {
                showAdminMessage(adminAuthMessage, "Passwords do not match.", false);
                adminConfirmPassword.focus();
                return;
            }
            action = "admin/setup";
        }

        adminAuthSubmit.disabled = true;
        apiRequest(action, {
            method: "POST",
            body: { username: username, password: passwordValue }
        })
            .then(function () {
                showAdminDashboard();
            })
            .catch(function (error) {
                showAdminMessage(adminAuthMessage, error.message, false);
            })
            .finally(function () {
                adminAuthSubmit.disabled = false;
            });
    });

    addStudentForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        const data = {};
        new FormData(addStudentForm).forEach(function (value, key) {
            data[key] = value;
        });
        apiRequest("admin/students", { method: "POST", body: data })
            .then(function (result) {
                addStudentForm.reset();
                addStudentForm.elements.department.value = "Information Technology";
                showAdminMessage($("studentAdminMessage"), result.message, true);
                return loadAdminRecords();
            })
            .catch(function (error) {
                showAdminMessage($("studentAdminMessage"), error.message, false);
            });
    });

    addFacultyForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        const data = {};
        new FormData(addFacultyForm).forEach(function (value, key) {
            data[key] = value;
        });
        apiRequest("admin/faculty", { method: "POST", body: data })
            .then(function (result) {
                addFacultyForm.reset();
                addFacultyForm.elements.department.value = "Information Technology";
                showAdminMessage($("facultyAdminMessage"), result.message, true);
                return loadAdminRecords();
            })
            .catch(function (error) {
                showAdminMessage($("facultyAdminMessage"), error.message, false);
            });
    });

    $("adminLogout")?.addEventListener("click", function () {
        apiRequest("admin/logout", { method: "POST" })
            .then(function () {
                window.location.reload();
            })
            .catch(function (error) {
                window.alert(error.message);
            });
    });

    if (adminApp) {
        adminAuthSubmit.disabled = true;
        apiRequest("status")
            .then(function (status) {
                csrfToken = status.csrfToken;
                adminAuthSubmit.disabled = false;
                if (status.role === "admin") {
                    showAdminDashboard();
                } else {
                    adminAuth.hidden = false;
                    adminDashboard.hidden = true;
                    setAdminAuthMode(!status.adminExists);
                }
            })
            .catch(function (error) {
                adminAuthSubmit.disabled = true;
                adminAuth.hidden = false;
                adminDashboard.hidden = true;
                setAdminAuthMode(false);
                showAdminMessage(
                    adminAuthMessage,
                    error.message + " Import database/database.sql into MySQL first.",
                    false
                );
            });
    }


    /* =====================================================
       19. INITIALIZE
    ===================================================== */

    if (homePage || departmentPage || facultyPage || myEvaluationPage) {
        let currentStudentName = "";

        try {
            currentStudentName = sessionStorage.getItem(SESSION_KEY) || "";
        } catch (error) {
            console.error("Unable to read the student session.", error);
        }

        if (!currentStudentName) {
            window.location.replace("login.php");
            return;
        }

        if (homeStudentName) {
            homeStudentName.textContent = currentStudentName;
        }

        if (homePage) {
            apiRequest("student/summary")
                .then(function (summary) {
                    const percent = summary.total
                        ? Math.round((summary.completed / summary.total) * 100)
                        : 0;
                    const countLabel =
                        summary.completed + " of " + summary.total + " completed";
                    const status = document.querySelector(".home-progress-status");
                    const bar = document.querySelector(".home-progress-bar");
                    const fill = document.querySelector(".home-progress-fill");
                    const strong = document.querySelector(".home-progress-top strong");
                    const percentLabel = status?.querySelector("small");

                    if (strong) strong.textContent = countLabel;
                    if (percentLabel) percentLabel.textContent = percent + "%";
                    if (fill) fill.style.width = percent + "%";
                    if (bar) bar.setAttribute("aria-valuenow", String(percent));
                    if (status) {
                        status.setAttribute(
                            "aria-label",
                            summary.completed + " of " + summary.total + " evaluations completed"
                        );
                    }
                })
                .catch(function (error) {
                    if (error.message.includes("Student sign-in")) {
                        window.location.replace("login.php");
                    } else {
                        console.error("Unable to load evaluation progress.", error);
                    }
                });
        }

        if (myEvaluationPage) {
            apiRequest("status")
                .then(function (status) {
                    if (status.role !== "student") {
                        window.location.replace("login.php");
                        return null;
                    }
                    const name = status.student?.fullName || currentStudentName;
                    const studentName = $("myEvaluationStudentName");
                    if (studentName) studentName.textContent = name;
                    return apiRequest("faculty/list");
                })
                .then(function (result) {
                    if (result) renderMyEvaluations(result.faculty);
                })
                .catch(function (error) {
                    if (error.message.includes("Student sign-in")) {
                        window.location.replace("login.php");
                        return;
                    }
                    console.error("Unable to load your evaluations.", error);
                    if (myEvaluationMessage) {
                        myEvaluationMessage.textContent =
                            "We could not load your evaluations. Please refresh the page and try again.";
                    }
                });
        }
    } else {
        if (loginPage) loginPage.hidden = false;
        if (registrationPage) registrationPage.hidden = true;
    }

    // Clear messages
    showMessage(loginMessage, "");
    showMessage(registerMessage, "");

    console.log(
        "GNCI Faculty Evaluation Portal initialized."
    );

});
