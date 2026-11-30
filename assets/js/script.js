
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
    const pageLoader = $("pageLoader");

    if (pageLoader) {
        const loaderStartedAt = performance.now();
        let loaderDismissed = false;

        const dismissPageLoader = function () {
            if (loaderDismissed) return;
            loaderDismissed = true;

            const remainingTime = Math.max(
                0,
                650 - (performance.now() - loaderStartedAt)
            );
            window.setTimeout(function () {
                pageLoader.classList.add("is-hidden");
                pageLoader.setAttribute("aria-hidden", "true");
                window.setTimeout(function () {
                    pageLoader.remove();
                }, 500);
            }, remainingTime);
        };

        window.addEventListener("load", dismissPageLoader, { once: true });
        window.setTimeout(dismissPageLoader, 8000);
        if (document.readyState === "complete") dismissPageLoader();
    }

    const loginPage = $("loginPage");
    const registrationPage = $("registrationPage");

    const loginForm = $("loginForm");
    const registrationForm = $("registrationForm");

    const loginMessage = $("message");
    const registerMessage = $("registerMessage");

    const studentId = $("studentId");
    const password = $("password");
    const passwordVisibilityToggle = $("passwordVisibilityToggle");

    function bindPasswordVisibilityToggle(input, toggle) {
        if (!input || !toggle) return;

        toggle.addEventListener("click", function () {
            const showPassword = input.type === "password";
            input.type = showPassword ? "text" : "password";
            toggle.setAttribute("aria-pressed", String(showPassword));
            toggle.setAttribute(
                "aria-label",
                showPassword ? "Hide password" : "Show password"
            );
        });
    }

    bindPasswordVisibilityToggle(password, passwordVisibilityToggle);

    const rememberMe =
        $("rememberMe") ||
        document.querySelector('.options input[type="checkbox"]');

    const registerLink = $("register");
    const backToLogin = $("backToLogin");

    const forgotLink = $("forgot");
    const passwordResetDialog = $("passwordResetDialog");
    const passwordResetForm = $("passwordResetForm");
    const passwordResetFormMessage = $("passwordResetFormMessage");
    const passwordResetSubmit = $("passwordResetSubmit");
    const PASSWORD_RESET_STORAGE_KEY = "gnci_password_reset_pending";
    let passwordResetPollTimer = null;
    let passwordResetPollInFlight = false;
    let passwordResetInProgress = false;
    try {
        passwordResetInProgress =
            sessionStorage.getItem(PASSWORD_RESET_STORAGE_KEY) === "1";
    } catch (error) {
        console.error("Unable to restore the password reset status.", error);
    }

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
    const studentAccountDialog = $("studentAccountDialog");
    const studentAccountName = $("studentAccountName");
    const studentAccountMessage = $("studentAccountMessage");
    const studentProfileDialog = $("studentProfileDialog");
    const studentProfileForm = $("studentProfileForm");
    const studentProfileMessage = $("studentProfileMessage");
    const studentProfileSave = $("studentProfileSave");
    const studentProfilePicture = $("studentProfilePicture");
    const studentProfilePictureInput = $("studentProfilePictureInput");
    const studentProfilePictureUpload = $("studentProfilePictureUpload");
    const studentProfilePictureMessage = $("studentProfilePictureMessage");
    const homeProfileImage = $("homeProfileImage");
    const studentLogoutConfirm = $("studentLogoutConfirm");
    let profilePicturePreviewUrl = "";
    let currentProfileImageUrl = null;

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

        const isFormData = options.body instanceof FormData;
        if (options.body !== undefined && !isFormData) {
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
                : isFormData
                    ? options.body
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
        const displayedName =
            homeStudentName?.textContent ||
            $("myEvaluationStudentName")?.textContent ||
            "Student";
        if (studentAccountName) studentAccountName.textContent = displayedName;
        if (studentAccountMessage) {
            studentAccountMessage.textContent = "";
            studentAccountMessage.classList.remove("success");
        }
        studentAccountDialog?.showModal();
    });

    function renderStudentPicture(imageUrl) {
        currentProfileImageUrl = imageUrl || null;
        const fallback = $("studentProfileAvatarFallback");
        if (imageUrl && studentProfilePicture) {
            studentProfilePicture.src = imageUrl;
            studentProfilePicture.hidden = false;
            if (fallback) fallback.hidden = true;
        } else {
            if (studentProfilePicture) {
                studentProfilePicture.removeAttribute("src");
                studentProfilePicture.hidden = true;
            }
            if (fallback) fallback.hidden = false;
        }

        if (homeProfileImage) {
            if (imageUrl) {
                homeProfileImage.src = imageUrl;
                homeProfileImage.hidden = false;
                homeLogout?.classList.add("has-profile-image");
            } else {
                homeProfileImage.removeAttribute("src");
                homeProfileImage.hidden = true;
                homeLogout?.classList.remove("has-profile-image");
            }
        }
    }

    function clearProfilePicturePreview() {
        if (profilePicturePreviewUrl) {
            URL.revokeObjectURL(profilePicturePreviewUrl);
            profilePicturePreviewUrl = "";
        }
        if (studentProfilePictureInput) studentProfilePictureInput.value = "";
    }

    studentProfilePictureInput?.addEventListener("change", function () {
        const file = studentProfilePictureInput.files?.[0];
        if (profilePicturePreviewUrl) {
            URL.revokeObjectURL(profilePicturePreviewUrl);
            profilePicturePreviewUrl = "";
        }
        if (!file) return;
        profilePicturePreviewUrl = URL.createObjectURL(file);
        const fallback = $("studentProfileAvatarFallback");
        if (!studentProfilePicture) return;
        studentProfilePicture.src = profilePicturePreviewUrl;
        studentProfilePicture.hidden = false;
        if (fallback) fallback.hidden = true;
    });

    $("studentProfileOpen")?.addEventListener("click", function () {
        studentAccountDialog?.close();
        studentProfileDialog?.showModal();
        if (!studentProfileForm || !studentProfileSave) return;

        clearProfilePicturePreview();
        renderStudentPicture(currentProfileImageUrl);
        if (studentProfilePictureMessage) {
            studentProfilePictureMessage.textContent = "";
            studentProfilePictureMessage.classList.remove("success");
        }
        studentProfileForm.reset();
        studentProfileSave.disabled = true;
        studentProfileMessage.textContent = "Loading your profile…";
        studentProfileMessage.classList.remove("success");
        apiRequest("student/profile")
            .then(function (result) {
                const student = result.student;
                studentProfileForm.elements.full_name.value = student.fullName;
                studentProfileForm.elements.email.value = student.email;
                $("studentProfileId").value = student.studentId;
                $("studentProfileDepartment").value = student.department;
                studentProfileForm.elements.current_password.value = "";
                studentProfileForm.elements.new_password.value = "";
                studentProfileForm.elements.confirm_password.value = "";
                updateStudentProfileDisplay(student);
                studentProfileMessage.textContent = "";
            })
            .catch(function (error) {
                studentProfileMessage.textContent = error.message;
            })
            .finally(function () {
                studentProfileSave.disabled = false;
            });
    });

    studentProfilePictureUpload?.addEventListener("click", function () {
        const file = studentProfilePictureInput?.files?.[0];
        if (!file) {
            studentProfilePictureMessage.textContent = "Choose a profile picture first.";
            studentProfilePictureMessage.classList.remove("success");
            return;
        }

        const body = new FormData();
        body.append("profile_picture", file);
        studentProfilePictureUpload.disabled = true;
        studentProfilePictureMessage.textContent = "Uploading your photo…";
        studentProfilePictureMessage.classList.remove("success");
        apiRequest("student/profile", { method: "POST", body: body })
            .then(function (result) {
                clearProfilePicturePreview();
                updateStudentProfileDisplay({
                    fullName: homeStudentName?.textContent || "Student",
                    profileImageUrl: result.profileImageUrl
                });
                studentProfilePictureMessage.textContent = result.message;
                studentProfilePictureMessage.classList.add("success");
            })
            .catch(function (error) {
                studentProfilePictureMessage.textContent = error.message;
            })
            .finally(function () {
                studentProfilePictureUpload.disabled = false;
            });
    });

    studentProfileForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!studentProfileForm.reportValidity()) return;

        const newPassword = studentProfileForm.elements.new_password.value;
        const confirmPassword = studentProfileForm.elements.confirm_password.value;
        if (newPassword !== confirmPassword) {
            studentProfileMessage.textContent = "New password confirmation does not match.";
            studentProfileMessage.classList.remove("success");
            studentProfileForm.elements.confirm_password.focus();
            return;
        }

        studentProfileSave.disabled = true;
        studentProfileMessage.textContent = "Saving your profile…";
        studentProfileMessage.classList.remove("success");
        apiRequest("student/profile", {
            method: "PUT",
            body: {
                full_name: studentProfileForm.elements.full_name.value.trim(),
                email: studentProfileForm.elements.email.value.trim(),
                current_password: studentProfileForm.elements.current_password.value,
                new_password: newPassword,
                confirm_password: confirmPassword
            }
        })
            .then(function (result) {
                updateStudentProfileDisplay(result.student);
                studentProfileForm.elements.current_password.value = "";
                studentProfileForm.elements.new_password.value = "";
                studentProfileForm.elements.confirm_password.value = "";
                studentProfileMessage.textContent = result.message;
                studentProfileMessage.classList.add("success");
            })
            .catch(function (error) {
                studentProfileMessage.textContent = error.message;
            })
            .finally(function () {
                studentProfileSave.disabled = false;
            });
    });

    function updateStudentProfileDisplay(student) {
        const fullName = student.fullName || "Student";
        renderStudentPicture(student.profileImageUrl || null);
        if (studentAccountName) studentAccountName.textContent = fullName;
        if (homeStudentName) homeStudentName.textContent = fullName;
        const evaluationName = $("myEvaluationStudentName");
        if (evaluationName) evaluationName.textContent = fullName;
        if (typeof evaluationStudent !== "undefined") {
            evaluationStudent.fullName = fullName;
        }
        try {
            sessionStorage.setItem(SESSION_KEY, fullName);
        } catch (error) {
            console.error("Unable to update the saved student name.", error);
        }
    }

    document.querySelectorAll("[data-close-account]").forEach(function (button) {
        button.addEventListener("click", function () {
            studentAccountDialog?.close();
        });
    });
    studentAccountDialog?.addEventListener("click", function (event) {
        if (event.target === studentAccountDialog) studentAccountDialog.close();
    });

    document.querySelectorAll("[data-close-profile]").forEach(function (button) {
        button.addEventListener("click", function () {
            studentProfileDialog?.close();
        });
    });
    studentProfileDialog?.addEventListener("click", function (event) {
        if (event.target === studentProfileDialog) studentProfileDialog.close();
    });

    studentLogoutConfirm?.addEventListener("click", function () {
        studentLogoutConfirm.disabled = true;
        if (studentAccountMessage) {
            studentAccountMessage.textContent = "Signing out…";
            studentAccountMessage.classList.remove("success");
        }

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
                if (studentAccountMessage) {
                    studentAccountMessage.textContent =
                        "Unable to sign out. Please try again. " + error.message;
                }
                studentLogoutConfirm.disabled = false;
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
        const identifier = studentId?.value.trim() || "";
        showMessage(loginMessage, "");
        if (!identifier) {
            showMessage(loginMessage, "Please enter your Student ID or School Email first.");
            studentId?.focus();
            return;
        }

        forgotLink.setAttribute("aria-disabled", "true");
        apiRequest("status")
            .then(function (status) {
                csrfToken = status.csrfToken;
                return apiRequest("student/password-reset", {
                    method: "POST",
                    body: { identifier: identifier }
                });
            })
            .then(function (result) {
                setPasswordResetTracking(true);
                showMessage(loginMessage, result.message, "success");
                startPasswordResetPolling();
            })
            .catch(function (error) {
                showMessage(loginMessage, error.message);
            })
            .finally(function () {
                forgotLink.removeAttribute("aria-disabled");
            });
    });

    function setPasswordResetTracking(active) {
        passwordResetInProgress = active;
        try {
            if (active) {
                sessionStorage.setItem(PASSWORD_RESET_STORAGE_KEY, "1");
            } else {
                sessionStorage.removeItem(PASSWORD_RESET_STORAGE_KEY);
            }
        } catch (error) {
            console.error("Unable to save the password reset status.", error);
        }

        if (!active && passwordResetPollTimer !== null) {
            window.clearInterval(passwordResetPollTimer);
            passwordResetPollTimer = null;
        }
    }

    function startPasswordResetPolling() {
        if (!passwordResetInProgress || !loginPage) return;

        const checkStatus = async function () {
            if (passwordResetPollInFlight) return;
            passwordResetPollInFlight = true;
            try {
                if (!csrfToken) {
                    const session = await apiRequest("status");
                    csrfToken = session.csrfToken;
                }
                const result = await apiRequest("student/password-reset/status");
                if (result.status === "approved") {
                    if (passwordResetPollTimer !== null) {
                        window.clearInterval(passwordResetPollTimer);
                        passwordResetPollTimer = null;
                    }
                    showMessage(loginMessage, "Your administrator approved the request. Set your new password to continue.", "success");
                    if (passwordResetDialog && !passwordResetDialog.open) {
                        passwordResetDialog.showModal();
                    }
                } else if (result.status === "denied") {
                    setPasswordResetTracking(false);
                    showMessage(loginMessage, "Your password reset request was declined. Please contact the administrator if you still need help.");
                } else if (result.status === "expired") {
                    setPasswordResetTracking(false);
                    showMessage(loginMessage, "The password reset approval expired. Submit a new request to try again.");
                } else if (result.status === "completed") {
                    setPasswordResetTracking(false);
                    showMessage(loginMessage, "Your password was reset. Sign in with your new password.", "success");
                } else if (result.status === "cancelled") {
                    setPasswordResetTracking(false);
                    showMessage(loginMessage, "This request was closed after a password reset. Sign in with your new password or submit a new request.");
                } else if (result.status === "none") {
                    setPasswordResetTracking(false);
                    showMessage(loginMessage, "This reset request is no longer available. Submit it again if you still need help.");
                } else {
                    showMessage(loginMessage, "Your request is waiting for administrator approval. Wait 5 minutes before submitting another reset request.", "success");
                }
            } catch (error) {
                showMessage(loginMessage, "Unable to check the reset request. " + error.message);
            } finally {
                passwordResetPollInFlight = false;
            }
        };

        checkStatus();
        if (passwordResetPollTimer === null) {
            passwordResetPollTimer = window.setInterval(checkStatus, 8000);
        }
    }

    if (loginPage && passwordResetInProgress) {
        startPasswordResetPolling();
    }

    passwordResetForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!passwordResetForm.reportValidity()) return;

        const newPassword = passwordResetForm.elements.new_password.value;
        const confirmPassword = passwordResetForm.elements.confirm_password.value;
        if (newPassword !== confirmPassword) {
            passwordResetFormMessage.textContent = "Password confirmation does not match.";
            passwordResetFormMessage.classList.remove("success");
            passwordResetForm.elements.confirm_password.focus();
            return;
        }

        passwordResetSubmit.disabled = true;
        passwordResetFormMessage.textContent = "Updating your password…";
        passwordResetFormMessage.classList.remove("success");
        apiRequest("student/password-reset/complete", {
            method: "POST",
            body: {
                new_password: newPassword,
                confirm_password: confirmPassword
            }
        })
            .then(function (result) {
                setPasswordResetTracking(false);
                passwordResetDialog.close();
                passwordResetForm.reset();
                passwordResetFormMessage.textContent = "";
                showMessage(loginMessage, result.message, "success");
                studentId?.focus();
            })
            .catch(function (error) {
                passwordResetFormMessage.textContent = error.message;
                passwordResetFormMessage.classList.remove("success");
            })
            .finally(function () {
                passwordResetSubmit.disabled = false;
            });
    });

    ["passwordResetClose", "passwordResetCancel"].forEach(function (id) {
        $(id)?.addEventListener("click", function () {
            passwordResetDialog?.close();
        });
    });
    passwordResetDialog?.addEventListener("click", function (event) {
        if (event.target === passwordResetDialog) passwordResetDialog.close();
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
            if (faculty.profileImageUrl) {
                const image = document.createElement("img");
                image.src = faculty.profileImageUrl;
                image.alt = "";
                image.addEventListener("error", function () {
                    image.remove();
                }, { once: true });
                avatar.appendChild(image);
            }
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
        const photoButton = event.target.closest(".faculty-avatar-button");
        if (photoButton) {
            event.preventDefault();
            const photoDialog = $("facultyPhotoDialog");
            const photoImage = $("facultyPhotoDialogImage");
            const photoName = $("facultyPhotoDialogName");
            if (photoDialog && photoImage && photoName) {
                const name = photoButton.dataset.facultyName || "Faculty member";
                photoImage.src = photoButton.dataset.photoUrl || "";
                photoImage.alt = "Profile picture of " + name;
                photoName.textContent = name;
                photoDialog.showModal();
            }
            return;
        }

        const button = event.target.closest(".faculty-evaluate-btn");
        if (!button || button.classList.contains("completed")) return;

        const card = button.closest(".faculty-card");
        if (!card) return;

        selectedFaculty = {
            id: card.dataset.id,
            name: card.dataset.name || button.dataset.faculty || "Faculty",
            subject: card.dataset.subject || "Course",
            profileImageUrl: card.dataset.photo || ""
        };
        currentEvaluationSection = 0;
        furthestEvaluationSection = 0;
        evaluationDraftAnswers = {};
        evaluationDraftComments = "";
        evaluationForm.reset();
        $("evaluationStudentContext").textContent = evaluationStudent.fullName;
        $("evaluationFacultyContext").textContent = selectedFaculty.name;
        $("evaluationCourseContext").textContent = selectedFaculty.subject;
        const evaluationFacultyImage = $("evaluationFacultyImage");
        const evaluationFacultyFallback = $("evaluationFacultyFallback");
        if (selectedFaculty.profileImageUrl && evaluationFacultyImage) {
            evaluationFacultyImage.src = selectedFaculty.profileImageUrl;
            evaluationFacultyImage.hidden = false;
            if (evaluationFacultyFallback) evaluationFacultyFallback.hidden = true;
        } else {
            if (evaluationFacultyImage) {
                evaluationFacultyImage.removeAttribute("src");
                evaluationFacultyImage.hidden = true;
            }
            if (evaluationFacultyFallback) evaluationFacultyFallback.hidden = false;
        }
        $("facultyDirectory").hidden = true;
        evaluationWizard.hidden = false;
        renderEvaluationSection();
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const facultyPhotoDialog = $("facultyPhotoDialog");
    $("facultyPhotoDialogClose")?.addEventListener("click", function () {
        facultyPhotoDialog?.close();
    });
    facultyPhotoDialog?.addEventListener("click", function (event) {
        if (event.target === facultyPhotoDialog) facultyPhotoDialog.close();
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
                    const ratingLabel = document.createElement("small");
                    ratingLabel.textContent = label;
                    option.append(input, ratingLabel);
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
            card.dataset.photo = faculty.profileImageUrl || "";

            const top = document.createElement("div");
            top.className = "faculty-card-top";

            const hasPhoto = Boolean(faculty.profileImageUrl);
            const avatar = document.createElement(hasPhoto ? "button" : "div");
            avatar.className = "faculty-avatar";
            if (hasPhoto) {
                avatar.type = "button";
                avatar.classList.add("faculty-avatar-button");
                avatar.dataset.facultyName = faculty.full_name;
                avatar.dataset.photoUrl = faculty.profileImageUrl;
                avatar.setAttribute("aria-label", "View " + faculty.full_name + "'s photo");
            } else {
                avatar.setAttribute("aria-hidden", "true");
            }
            avatar.textContent = faculty.full_name
                .split(/\s+/)
                .slice(0, 2)
                .map(function (part) { return part.charAt(0); })
                .join("")
                .toUpperCase();
            if (hasPhoto) {
                const image = document.createElement("img");
                image.src = faculty.profileImageUrl;
                image.alt = "";
                image.addEventListener("error", function () {
                    image.remove();
                    avatar.disabled = true;
                    avatar.classList.remove("faculty-avatar-button");
                    avatar.removeAttribute("aria-label");
                }, { once: true });
                avatar.appendChild(image);
            }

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
                ["Subject", faculty.subject]
            ].forEach(function (item) {
                const row = document.createElement("span");
                const label = document.createElement("b");
                label.textContent = item[0];
                row.append(label, document.createTextNode(" " + item[1]));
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
                    updateStudentProfileDisplay(status.student);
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
                if (status.student) updateStudentProfileDisplay(status.student);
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
    const adminForgotPasswordOpen = $("adminForgotPasswordOpen");
    const adminPasswordRecoveryDialog = $("adminPasswordRecoveryDialog");
    const adminPasswordRecoveryForm = $("adminPasswordRecoveryForm");
    const adminPasswordRecoveryMessage = $("adminPasswordRecoveryMessage");
    const adminPasswordRecoverySubmit = $("adminPasswordRecoverySubmit");
    const adminAccountMenu = $("adminAccountMenu");
    const adminChangePasswordOpen = $("adminChangePasswordOpen");
    const adminGenerateRecoveryCodeOpen = $("adminGenerateRecoveryCodeOpen");
    const adminRecoveryCodeDialog = $("adminRecoveryCodeDialog");
    const adminRecoveryCodeForm = $("adminRecoveryCodeForm");
    const adminRecoveryCodeMessage = $("adminRecoveryCodeMessage");
    const adminRecoveryCodeSubmit = $("adminRecoveryCodeSubmit");
    const adminRecoveryCodeField = $("adminRecoveryCodeField");
    const adminRecoveryCodeValue = $("adminRecoveryCodeValue");
    const adminPasswordChangeDialog = $("adminPasswordChangeDialog");
    const adminPasswordChangeForm = $("adminPasswordChangeForm");
    const adminPasswordChangeMessage = $("adminPasswordChangeMessage");
    const adminPasswordChangeSubmit = $("adminPasswordChangeSubmit");
    const adminPassword = $("adminPassword");
    const adminPasswordVisibilityToggle = $("adminPasswordVisibilityToggle");
    const adminConfirmField = $("adminConfirmField");
    const adminConfirmPassword = $("adminConfirmPassword");
    const adminSetupNote = $("adminSetupNote");
    const adminStudentsRows = $("adminStudentsRows");
    const adminFacultyRows = $("adminFacultyRows");
    const adminFacultyDirectorySearch = $("adminFacultyDirectorySearch");
    const adminFacultyEmpty = $("adminFacultyEmpty");
    const adminFacultyNameSearch = $("adminFacultyNameSearch");
    const adminEvaluationRows = $("adminEvaluationsRows");
    const adminEvaluationsEmpty = $("adminEvaluationsEmpty");
    const adminPasswordResetRows = $("adminPasswordResetRows");
    const adminPasswordResetMessage = $("adminPasswordResetMessage");
    const addStudentForm = $("addStudentForm");
    const addFacultyForm = $("addFacultyForm");
    let adminPasswordResetPollTimer = null;
    let adminSetupMode = false;

    bindPasswordVisibilityToggle(adminPassword, adminPasswordVisibilityToggle);

    function filterAdminEvaluationsByFaculty() {
        const query = adminFacultyNameSearch.value.trim().toLocaleLowerCase();
        const rows = Array.from(adminEvaluationRows.rows).filter(function (row) {
            return row.classList.contains("admin-evaluation-row");
        });
        let visibleRows = 0;

        rows.forEach(function (row) {
            const facultyCell = row.querySelector(".admin-evaluation-faculty");
            const facultyName = facultyCell
                ? facultyCell.textContent.trim().toLocaleLowerCase()
                : "";
            const matches = facultyName.includes(query);
            row.hidden = !matches;
            const detailsRow = row.nextElementSibling;
            if (
                detailsRow &&
                detailsRow.classList.contains("admin-evaluation-details-row")
            ) {
                const details = row.querySelector("details");
                detailsRow.hidden = !matches || !details.open;
            }
            if (matches) visibleRows += 1;
        });

        adminEvaluationsEmpty.textContent = rows.length
            ? "No evaluations match that faculty name."
            : "No evaluations have been submitted yet.";
        adminEvaluationsEmpty.hidden = visibleRows !== 0;
    }

    adminFacultyNameSearch?.addEventListener(
        "input",
        filterAdminEvaluationsByFaculty
    );

    function filterAdminFacultyRecords() {
        const query = adminFacultyDirectorySearch.value.trim().toLocaleLowerCase();
        const rows = Array.from(adminFacultyRows.rows);
        let visibleRows = 0;

        rows.forEach(function (row) {
            const nameCell = row.querySelector(".admin-faculty-name");
            const facultyName = nameCell
                ? nameCell.textContent.trim().toLocaleLowerCase()
                : "";
            const matches = facultyName.includes(query);
            row.hidden = !matches;
            if (matches) visibleRows += 1;
        });

        adminFacultyEmpty.textContent = rows.length
            ? "No faculty match your search."
            : "No faculty records yet.";
        adminFacultyEmpty.hidden = visibleRows !== 0;
    }

    adminFacultyDirectorySearch?.addEventListener(
        "input",
        filterAdminFacultyRecords
    );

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
        adminForgotPasswordOpen.hidden = setupMode;
    }

    function adminTableCell(row, value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
        return cell;
    }

    function beginAdminRecordEdit(row, actionCell, record, action, id, fields, messageElement, reload) {
        const inputs = [];
        fields.forEach(function (field, index) {
            const input = document.createElement("input");
            input.type = field.type || "text";
            input.maxLength = field.maxLength;
            input.required = true;
            input.value = record[field.key] || "";
            input.setAttribute("aria-label", field.label);
            row.cells[index].replaceChildren(input);
            inputs.push(input);
        });

        actionCell.replaceChildren();
        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "admin-save-btn";
        saveButton.textContent = "Save";
        saveButton.addEventListener("click", function () {
            const invalidInput = inputs.find(function (input) {
                return !input.reportValidity();
            });
            if (invalidInput) return;

            const data = {};
            fields.forEach(function (field, index) {
                data[field.key] = inputs[index].value.trim();
            });
            saveButton.disabled = true;
            apiRequest(action, {
                method: "PUT",
                query: { id: id },
                body: data
            })
                .then(function (result) {
                    showAdminMessage(messageElement, result.message, true);
                    return reload();
                })
                .catch(function (error) {
                    showAdminMessage(messageElement, error.message, false);
                    saveButton.disabled = false;
                });
        });

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "admin-cancel-btn";
        cancelButton.textContent = "Cancel";
        cancelButton.addEventListener("click", function () {
            reload().catch(function (error) {
                showAdminMessage(messageElement, error.message, false);
            });
        });
        actionCell.append(saveButton, cancelButton);
    }

    function addAdminActions(row, record, label, action, id, fields, messageElement, reload) {
        const cell = document.createElement("td");
        cell.className = "admin-actions-cell";
        if (action === "admin/faculty") {
            const photoInput = document.createElement("input");
            photoInput.type = "file";
            photoInput.accept = "image/jpeg,image/png,image/webp";
            photoInput.hidden = true;
            photoInput.setAttribute("aria-label", "Choose a profile photo for " + label);

            const photoButton = document.createElement("button");
            photoButton.type = "button";
            photoButton.className = "admin-photo-upload-btn";
            photoButton.textContent = "Upload photo";
            photoButton.addEventListener("click", function () {
                photoInput.click();
            });
            photoInput.addEventListener("change", function () {
                const file = photoInput.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.append("profile_picture", file);
                photoButton.disabled = true;
                apiRequest("admin/faculty-picture", {
                    method: "POST",
                    query: { id: id },
                    body: body
                })
                    .then(function (result) {
                        showAdminMessage(messageElement, result.message, true);
                        return reload();
                    })
                    .catch(function (error) {
                        showAdminMessage(messageElement, error.message, false);
                    })
                    .finally(function () {
                        photoButton.disabled = false;
                        photoInput.value = "";
                    });
            });
            cell.append(photoInput, photoButton);
        }

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "admin-edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", function () {
            beginAdminRecordEdit(
                row,
                cell,
                record,
                action,
                id,
                fields,
                messageElement,
                reload
            );
        });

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
        cell.append(editButton, button);
        row.appendChild(cell);
    }

    function renderAdminPasswordResetRequests(rows) {
        if (!adminPasswordResetRows) return;
        adminPasswordResetRows.replaceChildren();
        rows.forEach(function (request) {
            const row = document.createElement("tr");
            adminTableCell(row, request.full_name);
            adminTableCell(row, request.student_id);
            adminTableCell(row, request.email);
            adminTableCell(row, request.created_at);

            const actions = document.createElement("td");
            actions.className = "admin-actions-cell";
            [
                ["approve", "Approve", "admin-reset-approve-btn"],
                ["deny", "Deny", "admin-reset-deny-btn"]
            ].forEach(function (choice) {
                const button = document.createElement("button");
                button.type = "button";
                button.className = choice[2];
                button.textContent = choice[1];
                button.addEventListener("click", function () {
                    if (!window.confirm(
                        choice[0] === "approve"
                            ? "Approve this password reset request?"
                            : "Deny this password reset request?"
                    )) return;

                    button.disabled = true;
                    apiRequest("admin/password-reset-requests", {
                        method: "PUT",
                        query: { id: request.id },
                        body: { decision: choice[0] }
                    })
                        .then(function (result) {
                            showAdminMessage(adminPasswordResetMessage, result.message, true);
                            return loadAdminRecords();
                        })
                        .catch(function (error) {
                            showAdminMessage(adminPasswordResetMessage, error.message, false);
                            button.disabled = false;
                        });
                });
                actions.appendChild(button);
            });
            row.appendChild(actions);
            adminPasswordResetRows.appendChild(row);
        });
        $("adminPasswordResetEmpty").hidden = rows.length !== 0;
    }

    async function loadAdminPasswordResetRequests() {
        const result = await apiRequest("admin/password-reset-requests");
        renderAdminPasswordResetRequests(result.requests);
    }

    async function loadAdminRecords() {
        const [studentsResult, facultyResult, evaluationsResult, resetRequestsResult] = await Promise.all([
            apiRequest("admin/students"),
            apiRequest("admin/faculty"),
            apiRequest("admin/evaluations"),
            apiRequest("admin/password-reset-requests")
        ]);
        renderAdminPasswordResetRequests(resetRequestsResult.requests);

        adminStudentsRows.replaceChildren();
        studentsResult.students.forEach(function (student) {
            const row = document.createElement("tr");
            adminTableCell(row, student.full_name);
            adminTableCell(row, student.student_id);
            adminTableCell(row, student.email);
            adminTableCell(row, student.department);
            addAdminActions(
                row,
                student,
                "student account for " + student.full_name,
                "admin/students",
                student.id,
                [
                    { key: "full_name", label: "Full name", maxLength: 100 },
                    { key: "student_id", label: "Student ID", maxLength: 30 },
                    { key: "email", label: "Email", maxLength: 120, type: "email" },
                    { key: "department", label: "Department", maxLength: 100 }
                ],
                $("studentAdminMessage"),
                loadAdminRecords
            );
            adminStudentsRows.appendChild(row);
        });

        adminFacultyRows.replaceChildren();
        facultyResult.faculty.forEach(function (faculty) {
            const row = document.createElement("tr");
            const facultyNameCell = adminTableCell(row, faculty.full_name);
            facultyNameCell.classList.add("admin-faculty-name");
            adminTableCell(row, faculty.position);
            adminTableCell(row, faculty.subject);
            adminTableCell(row, faculty.department);
            const photoCell = document.createElement("td");
            const photo = document.createElement(faculty.profileImageUrl ? "img" : "span");
            photo.className = "admin-faculty-thumbnail";
            if (faculty.profileImageUrl) {
                photo.src = faculty.profileImageUrl;
                photo.alt = faculty.full_name + " profile picture";
                photo.addEventListener("error", function () {
                    const fallback = document.createElement("span");
                    fallback.className = "admin-faculty-thumbnail";
                    fallback.textContent = faculty.full_name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map(function (part) { return part.charAt(0); })
                        .join("")
                        .toUpperCase();
                    photo.replaceWith(fallback);
                }, { once: true });
            } else {
                photo.textContent = faculty.full_name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map(function (part) { return part.charAt(0); })
                    .join("")
                    .toUpperCase();
            }
            photoCell.appendChild(photo);
            row.appendChild(photoCell);
            addAdminActions(
                row,
                faculty,
                faculty.full_name,
                "admin/faculty",
                faculty.id,
                [
                    { key: "full_name", label: "Faculty name", maxLength: 100 },
                    { key: "position", label: "Position", maxLength: 100 },
                    { key: "subject", label: "Subject", maxLength: 120 },
                    { key: "department", label: "Department", maxLength: 100 }
                ],
                $("facultyAdminMessage"),
                loadAdminRecords
            );
            adminFacultyRows.appendChild(row);
        });
        filterAdminFacultyRecords();

        adminEvaluationRows.replaceChildren();
        evaluationsResult.evaluations.forEach(function (evaluation) {
            const row = document.createElement("tr");
            row.className = "admin-evaluation-row";
            adminTableCell(row, evaluation.student_name);
            adminTableCell(row, evaluation.student_id);
            const facultyCell = adminTableCell(row, evaluation.faculty_name);
            facultyCell.classList.add("admin-evaluation-faculty");
            adminTableCell(row, evaluation.subject);
            adminTableCell(row, evaluation.rating + " / 5");
            const responseCell = document.createElement("td");
            if (evaluation.answers && evaluation.answers.length) {
                const details = document.createElement("details");
                const summary = document.createElement("summary");
                summary.textContent = evaluation.answers.length + " ratings";
                details.appendChild(summary);

                const detailsRow = document.createElement("tr");
                detailsRow.className = "admin-evaluation-details-row";
                detailsRow.hidden = true;
                const detailsCell = document.createElement("td");
                detailsCell.colSpan = 8;
                detailsCell.className = "admin-evaluation-details-cell";
                const responseGrid = document.createElement("div");
                responseGrid.className = "admin-evaluation-response-grid";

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
                    responseGrid.appendChild(group);
                });
                detailsCell.appendChild(responseGrid);
                detailsRow.appendChild(detailsCell);
                details.addEventListener("toggle", function () {
                    detailsRow.hidden = !details.open || row.hidden;
                });
                responseCell.appendChild(details);
                row.appendChild(responseCell);
                const feedbackCell = adminTableCell(row, evaluation.comments);
                feedbackCell.className = "admin-evaluation-feedback";
                adminTableCell(row, evaluation.submitted_at);
                adminEvaluationRows.appendChild(row);
                adminEvaluationRows.appendChild(detailsRow);
            } else {
                responseCell.textContent = "Legacy evaluation";
                row.appendChild(responseCell);
                const feedbackCell = adminTableCell(row, evaluation.comments);
                feedbackCell.className = "admin-evaluation-feedback";
                adminTableCell(row, evaluation.submitted_at);
                adminEvaluationRows.appendChild(row);
            }
        });
        filterAdminEvaluationsByFaculty();

        $("adminStudentCount").textContent = studentsResult.students.length;
        $("adminFacultyCount").textContent = facultyResult.faculty.length;
        $("adminEvaluationCount").textContent =
            evaluationsResult.evaluations.length;
        $("adminStudentsEmpty").hidden = studentsResult.students.length !== 0;
    }

    function showAdminDashboard() {
        adminAuth.hidden = true;
        adminDashboard.hidden = false;
        loadAdminRecords().catch(function (error) {
            window.alert(error.message);
        });
        if (adminPasswordResetPollTimer === null) {
            adminPasswordResetPollTimer = window.setInterval(function () {
                if (document.hidden || adminDashboard.hidden) return;
                loadAdminPasswordResetRequests().catch(function (error) {
                    console.error("Unable to refresh password reset requests.", error);
                });
            }, 15000);
        }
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
            [
                "adminStudentsPanel",
                "adminFacultyPanel",
                "adminEvaluationsPanel",
                "adminPasswordResetRequestsPanel"
            ]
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
        const submitButton = addFacultyForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;
        apiRequest("admin/faculty", {
            method: "POST",
            body: new FormData(addFacultyForm)
        })
            .then(function (result) {
                addFacultyForm.reset();
                addFacultyForm.elements.department.value = "Information Technology";
                showAdminMessage($("facultyAdminMessage"), result.message, true);
                return loadAdminRecords();
            })
            .catch(function (error) {
                showAdminMessage($("facultyAdminMessage"), error.message, false);
            })
            .finally(function () {
                if (submitButton) submitButton.disabled = false;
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

    adminForgotPasswordOpen?.addEventListener("click", function () {
        adminPasswordRecoveryForm.reset();
        adminPasswordRecoveryForm.elements.username.value =
            $("adminUsername").value.trim();
        showAdminMessage(adminPasswordRecoveryMessage, "", false);
        adminPasswordRecoveryDialog.showModal();
    });

    adminPasswordRecoveryForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!adminPasswordRecoveryForm.reportValidity()) return;

        const newPassword =
            adminPasswordRecoveryForm.elements.new_password.value;
        const confirmPassword =
            adminPasswordRecoveryForm.elements.confirm_password.value;
        if (newPassword !== confirmPassword) {
            showAdminMessage(
                adminPasswordRecoveryMessage,
                "New password confirmation does not match.",
                false
            );
            adminPasswordRecoveryForm.elements.confirm_password.focus();
            return;
        }

        adminPasswordRecoverySubmit.disabled = true;
        showAdminMessage(adminPasswordRecoveryMessage, "", false);
        apiRequest("admin/recover-password", {
            method: "POST",
            body: {
                username: adminPasswordRecoveryForm.elements.username.value.trim(),
                recovery_code:
                    adminPasswordRecoveryForm.elements.recovery_code.value.trim(),
                new_password: newPassword,
                confirm_password: confirmPassword
            }
        })
            .then(function (result) {
                const username =
                    adminPasswordRecoveryForm.elements.username.value.trim();
                adminPasswordRecoveryForm.reset();
                adminPasswordRecoveryDialog.close();
                $("adminUsername").value = username;
                $("adminPassword").value = "";
                showAdminMessage(adminAuthMessage, result.message, true);
            })
            .catch(function (error) {
                showAdminMessage(
                    adminPasswordRecoveryMessage,
                    error.message,
                    false
                );
            })
            .finally(function () {
                adminPasswordRecoverySubmit.disabled = false;
            });
    });

    ["adminPasswordRecoveryClose", "adminPasswordRecoveryCancel"].forEach(
        function (id) {
            $(id)?.addEventListener("click", function () {
                adminPasswordRecoveryDialog.close();
            });
        }
    );

    adminPasswordRecoveryDialog?.addEventListener("click", function (event) {
        if (event.target === adminPasswordRecoveryDialog) {
            adminPasswordRecoveryDialog.close();
        }
    });

    adminPasswordRecoveryDialog?.addEventListener("close", function () {
        adminPasswordRecoveryForm.reset();
        showAdminMessage(adminPasswordRecoveryMessage, "", false);
    });

    adminGenerateRecoveryCodeOpen?.addEventListener("click", function () {
        adminAccountMenu.open = false;
        adminRecoveryCodeForm.reset();
        adminRecoveryCodeValue.value = "";
        adminRecoveryCodeField.hidden = true;
        showAdminMessage(adminRecoveryCodeMessage, "", false);
        adminRecoveryCodeDialog.showModal();
    });

    adminRecoveryCodeForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!adminRecoveryCodeForm.reportValidity()) return;

        adminRecoveryCodeSubmit.disabled = true;
        showAdminMessage(adminRecoveryCodeMessage, "", false);
        apiRequest("admin/generate-recovery-code", {
            method: "POST",
            body: {
                current_password:
                    adminRecoveryCodeForm.elements.current_password.value
            }
        })
            .then(function (result) {
                adminRecoveryCodeForm.reset();
                adminRecoveryCodeValue.value = result.recoveryCode;
                adminRecoveryCodeField.hidden = false;
                showAdminMessage(
                    adminRecoveryCodeMessage,
                    result.message,
                    true
                );
            })
            .catch(function (error) {
                showAdminMessage(adminRecoveryCodeMessage, error.message, false);
            })
            .finally(function () {
                adminRecoveryCodeSubmit.disabled = false;
            });
    });

    ["adminRecoveryCodeClose", "adminRecoveryCodeCancel"].forEach(
        function (id) {
            $(id)?.addEventListener("click", function () {
                adminRecoveryCodeDialog.close();
            });
        }
    );

    adminRecoveryCodeDialog?.addEventListener("click", function (event) {
        if (event.target === adminRecoveryCodeDialog) {
            adminRecoveryCodeDialog.close();
        }
    });

    adminRecoveryCodeDialog?.addEventListener("close", function () {
        adminRecoveryCodeForm.reset();
        adminRecoveryCodeValue.value = "";
        adminRecoveryCodeField.hidden = true;
        showAdminMessage(adminRecoveryCodeMessage, "", false);
    });

    adminChangePasswordOpen?.addEventListener("click", function () {
        adminAccountMenu.open = false;
        adminPasswordChangeForm.reset();
        showAdminMessage(adminPasswordChangeMessage, "", false);
        adminPasswordChangeDialog.showModal();
    });

    adminPasswordChangeForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!adminPasswordChangeForm.reportValidity()) return;

        const newPassword = adminPasswordChangeForm.elements.new_password.value;
        const confirmPassword =
            adminPasswordChangeForm.elements.confirm_password.value;
        if (newPassword !== confirmPassword) {
            showAdminMessage(
                adminPasswordChangeMessage,
                "New password confirmation does not match.",
                false
            );
            adminPasswordChangeForm.elements.confirm_password.focus();
            return;
        }

        adminPasswordChangeSubmit.disabled = true;
        showAdminMessage(adminPasswordChangeMessage, "", false);
        apiRequest("admin/change-password", {
            method: "POST",
            body: {
                current_password:
                    adminPasswordChangeForm.elements.current_password.value,
                new_password: newPassword,
                confirm_password: confirmPassword
            }
        })
            .then(function (result) {
                adminPasswordChangeForm.reset();
                showAdminMessage(
                    adminPasswordChangeMessage,
                    result.message,
                    true
                );
            })
            .catch(function (error) {
                showAdminMessage(
                    adminPasswordChangeMessage,
                    error.message,
                    false
                );
            })
            .finally(function () {
                adminPasswordChangeSubmit.disabled = false;
            });
    });

    ["adminPasswordChangeClose", "adminPasswordChangeCancel"].forEach(
        function (id) {
            $(id)?.addEventListener("click", function () {
                adminPasswordChangeDialog.close();
            });
        }
    );

    adminPasswordChangeDialog?.addEventListener("click", function (event) {
        if (event.target === adminPasswordChangeDialog) {
            adminPasswordChangeDialog.close();
        }
    });

    adminPasswordChangeDialog?.addEventListener("close", function () {
        adminPasswordChangeForm.reset();
        showAdminMessage(adminPasswordChangeMessage, "", false);
    });

    document.addEventListener("click", function (event) {
        if (
            adminAccountMenu?.open &&
            !adminAccountMenu.contains(event.target)
        ) {
            adminAccountMenu.open = false;
        }
    });

    adminAccountMenu?.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            adminAccountMenu.open = false;
            adminAccountMenu.querySelector("summary").focus();
        }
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
                    csrfToken = status.csrfToken;
                    const name = status.student?.fullName || currentStudentName;
                    if (status.student) updateStudentProfileDisplay(status.student);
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
