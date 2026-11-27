<?php
declare(strict_types=1);

define("GNCI_API_REQUEST", true);
header("Content-Type: application/json; charset=utf-8");

function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function request_data(): array
{
    $raw = file_get_contents("php://input");
    $data = json_decode($raw ?: "{}", true);

    if (!is_array($data)) {
        respond(400, ["error" => "Invalid request data."]);
    }

    return $data;
}

function require_method(string $method): void
{
    if ($_SERVER["REQUEST_METHOD"] !== $method) {
        header("Allow: " . $method);
        respond(405, ["error" => "Method not allowed."]);
    }
}

function require_same_origin(): void
{
    $origin = $_SERVER["HTTP_ORIGIN"] ?? "";
    if ($origin !== "") {
        $originHost = parse_url($origin, PHP_URL_HOST);
        $requestHost = explode(":", $_SERVER["HTTP_HOST"] ?? "")[0];
        if (!$originHost || strcasecmp($originHost, $requestHost) !== 0) {
            respond(403, ["error" => "Request origin is not allowed."]);
        }
    }
}

function require_csrf(): void
{
    $token = $_SERVER["HTTP_X_CSRF_TOKEN"] ?? "";
    if (!$token || !hash_equals($_SESSION["csrf_token"] ?? "", $token)) {
        respond(403, ["error" => "Session expired. Refresh and try again."]);
    }
}

function require_admin(): void
{
    if (($_SESSION["role"] ?? "") !== "admin") {
        respond(401, ["error" => "Admin sign-in is required."]);
    }
}

function require_student(): void
{
    if (($_SESSION["role"] ?? "") !== "student" || empty($_SESSION["student_db_id"])) {
        respond(401, ["error" => "Student sign-in is required."]);
    }
}

function required_text(array $data, string $key, int $maxLength): string
{
    $value = trim((string)($data[$key] ?? ""));
    if ($value === "" || strlen($value) > $maxLength) {
        respond(422, ["error" => "Please provide a valid " . str_replace("_", " ", $key) . "."]);
    }
    return $value;
}

function local_request(): bool
{
    return in_array(
        $_SERVER["REMOTE_ADDR"] ?? "",
        ["127.0.0.1", "::1", "::ffff:127.0.0.1"],
        true
    );
}

try {
    require __DIR__ . "/../config/db.php";

    session_set_cookie_params([
        "httponly" => true,
        "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off",
        "samesite" => "Strict",
        "path" => "/"
    ]);
    session_start();

    if (empty($_SESSION["csrf_token"])) {
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
    }

    $action = (string)($_GET["action"] ?? "");

    if ($action === "status") {
        require_method("GET");
        $adminCount = (int)$pdo->query("SELECT COUNT(*) FROM admins")->fetchColumn();
        respond(200, [
            "adminExists" => $adminCount > 0,
            "role" => $_SESSION["role"] ?? null,
            "student" => ($_SESSION["role"] ?? "") === "student"
                ? [
                    "studentId" => $_SESSION["student_id"] ?? "",
                    "fullName" => $_SESSION["student_name"] ?? "Student",
                    "department" => $_SESSION["student_department"] ?? ""
                ]
                : null,
            "csrfToken" => $_SESSION["csrf_token"]
        ]);
    }

    if ($action === "admin/setup") {
        require_method("POST");
        require_same_origin();
        require_csrf();
        if (!local_request()) {
            respond(403, ["error" => "Initial admin setup is only available on this computer."]);
        }
        if (!session_write_close()) {
            respond(500, ["error" => "Unable to initialize the admin session."]);
        }
        session_start();
        $lock = $pdo->query("SELECT GET_LOCK('gnci_admin_setup', 5)")->fetchColumn();
        if ((int)$lock !== 1) {
            respond(503, ["error" => "Admin setup is busy. Please try again."]);
        }

        try {
            $count = (int)$pdo->query("SELECT COUNT(*) FROM admins")->fetchColumn();
            if ($count !== 0) {
                respond(409, ["error" => "An admin account already exists."]);
            }

            $data = request_data();
            $username = required_text($data, "username", 60);
            $password = (string)($data["password"] ?? "");
            if (strlen($password) < 12 || strlen($password) > 128) {
                respond(422, ["error" => "Admin password must contain 12 to 128 characters."]);
            }

            $statement = $pdo->prepare(
                "INSERT INTO admins (username, password_hash) VALUES (:username, :password_hash)"
            );
            $statement->execute([
                ":username" => $username,
                ":password_hash" => password_hash($password, PASSWORD_DEFAULT)
            ]);

            session_regenerate_id(true);
            $_SESSION["role"] = "admin";
            $_SESSION["admin_username"] = $username;
            $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
            respond(201, ["message" => "Admin account created.", "csrfToken" => $_SESSION["csrf_token"]]);
        } finally {
            $pdo->query("SELECT RELEASE_LOCK('gnci_admin_setup')");
        }
    }

    if ($action === "admin/login") {
        require_method("POST");
        require_same_origin();
        require_csrf();
        $data = request_data();
        $username = required_text($data, "username", 60);
        $password = (string)($data["password"] ?? "");
        if (strlen($password) > 128) {
            respond(422, ["error" => "Admin password cannot exceed 128 characters."]);
        }
        $statement = $pdo->prepare("SELECT id, username, password_hash FROM admins WHERE username = :username");
        $statement->execute([":username" => $username]);
        $admin = $statement->fetch();
        if (!$admin || !password_verify($password, $admin["password_hash"])) {
            respond(401, ["error" => "Incorrect admin username or password."]);
        }

        session_regenerate_id(true);
        $_SESSION["role"] = "admin";
        $_SESSION["admin_id"] = (int)$admin["id"];
        $_SESSION["admin_username"] = $admin["username"];
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
        respond(200, ["message" => "Signed in.", "csrfToken" => $_SESSION["csrf_token"]]);
    }

    if ($action === "admin/logout") {
        require_method("POST");
        require_same_origin();
        require_admin();
        require_csrf();
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
        respond(200, ["message" => "Signed out."]);
    }

    if (strpos($action, "admin/") === 0) {
        require_admin();

        if ($action === "admin/students" && $_SERVER["REQUEST_METHOD"] === "GET") {
            $rows = $pdo->query(
                "SELECT id, student_id, full_name, email, department, active, created_at
                 FROM students ORDER BY full_name"
            )->fetchAll();
            respond(200, ["students" => $rows]);
        }

        if ($action === "admin/students" && $_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();
            $data = request_data();
            $fullName = required_text($data, "full_name", 100);
            $studentId = required_text($data, "student_id", 30);
            $email = required_text($data, "email", 120);
            $department = required_text($data, "department", 100);
            $password = (string)($data["password"] ?? "");
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8 || strlen($password) > 128) {
                respond(422, ["error" => "Enter a valid email and a password of 8 to 128 characters."]);
            }
            $statement = $pdo->prepare(
                "INSERT INTO students (student_id, full_name, email, department, password_hash)
                 VALUES (:student_id, :full_name, :email, :department, :password_hash)"
            );
            try {
                $statement->execute([
                    ":student_id" => $studentId,
                    ":full_name" => $fullName,
                    ":email" => $email,
                    ":department" => $department,
                    ":password_hash" => password_hash($password, PASSWORD_DEFAULT)
                ]);
            } catch (PDOException $error) {
                if ($error->getCode() === "23000") {
                    respond(409, ["error" => "That student ID or email is already registered."]);
                }
                throw $error;
            }
            respond(201, ["message" => "Student account added."]);
        }

        if ($action === "admin/students" && $_SERVER["REQUEST_METHOD"] === "DELETE") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid student record."]);
            $statement = $pdo->prepare("DELETE FROM students WHERE id = :id");
            $statement->execute([":id" => $id]);
            respond(200, ["message" => "Student account removed."]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "GET") {
            $rows = $pdo->query(
                "SELECT id, full_name, position, subject, schedule, department
                 FROM faculty ORDER BY full_name"
            )->fetchAll();
            respond(200, ["faculty" => $rows]);
        }

        if ($action === "admin/evaluations" && $_SERVER["REQUEST_METHOD"] === "GET") {
            $rows = $pdo->query(
                "SELECT e.id, s.full_name AS student_name, s.student_id,
                        f.full_name AS faculty_name, f.subject,
                        e.rating, e.comments, e.submitted_at
                 FROM evaluations e
                 INNER JOIN students s ON s.id = e.student_id
                 INNER JOIN faculty f ON f.id = e.faculty_id
                 ORDER BY e.submitted_at DESC, e.id DESC"
            )->fetchAll();

            $answerRows = $pdo->query(
                "SELECT evaluation_id, section_key, item_number, rating
                 FROM evaluation_answers
                 ORDER BY evaluation_id, section_key, item_number"
            )->fetchAll();
            $answersByEvaluation = [];
            foreach ($answerRows as $answer) {
                $evaluationId = (int)$answer["evaluation_id"];
                if (!isset($answersByEvaluation[$evaluationId])) {
                    $answersByEvaluation[$evaluationId] = [];
                }
                $answersByEvaluation[$evaluationId][] = [
                    "section" => $answer["section_key"],
                    "item" => (int)$answer["item_number"],
                    "rating" => (int)$answer["rating"]
                ];
            }
            foreach ($rows as &$row) {
                $row["answers"] =
                    $answersByEvaluation[(int)$row["id"]] ?? [];
            }
            unset($row);
            respond(200, ["evaluations" => $rows]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();
            $data = request_data();
            $statement = $pdo->prepare(
                "INSERT INTO faculty (full_name, position, subject, schedule, department)
                 VALUES (:full_name, :position, :subject, :schedule, :department)"
            );
            $statement->execute([
                ":full_name" => required_text($data, "full_name", 100),
                ":position" => required_text($data, "position", 100),
                ":subject" => required_text($data, "subject", 120),
                ":schedule" => required_text($data, "schedule", 120),
                ":department" => required_text($data, "department", 100)
            ]);
            respond(201, ["message" => "Faculty member added."]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "DELETE") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid faculty record."]);
            $statement = $pdo->prepare("DELETE FROM faculty WHERE id = :id");
            $statement->execute([":id" => $id]);
            respond(200, ["message" => "Faculty member removed."]);
        }

        respond(404, ["error" => "Admin resource not found."]);
    }

    if ($action === "student/login") {
        require_method("POST");
        require_same_origin();
        require_csrf();
        $data = request_data();
        $identifier = required_text($data, "identifier", 120);
        $password = (string)($data["password"] ?? "");
        if (strlen($password) > 128) {
            respond(401, ["error" => "Student ID/email or password is incorrect."]);
        }
        $statement = $pdo->prepare(
            "SELECT id, student_id, full_name, email, department, password_hash
             FROM students
             WHERE active = 1 AND (student_id = :student_id OR email = :email)
             LIMIT 1"
        );
        $statement->execute([":student_id" => $identifier, ":email" => $identifier]);
        $student = $statement->fetch();

        if (!$student || !password_verify($password, $student["password_hash"])) {
            respond(401, ["error" => "Student ID/email or password is incorrect."]);
        }

        session_regenerate_id(true);
        $_SESSION["role"] = "student";
        $_SESSION["student_db_id"] = (int)$student["id"];
        $_SESSION["student_id"] = $student["student_id"];
        $_SESSION["student_name"] = $student["full_name"];
        $_SESSION["student_department"] = $student["department"];
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
        respond(200, [
            "message" => "Signed in.",
            "student" => [
                "studentId" => $student["student_id"],
                "fullName" => $student["full_name"],
                "department" => $student["department"]
            ],
            "csrfToken" => $_SESSION["csrf_token"]
        ]);
    }

    if ($action === "student/logout") {
        require_method("POST");
        require_same_origin();
        require_student();
        require_csrf();
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
        respond(200, ["message" => "Signed out."]);
    }

    if ($action === "faculty/list") {
        require_method("GET");
        require_student();
        $statement = $pdo->prepare(
            "SELECT f.id, f.full_name, f.position, f.subject, f.schedule, f.department,
                    e.rating, e.comments, e.submitted_at
             FROM faculty f
             LEFT JOIN evaluations e
               ON e.faculty_id = f.id AND e.student_id = :student_id
             ORDER BY f.full_name"
        );
        $statement->execute([":student_id" => (int)$_SESSION["student_db_id"]]);
        respond(200, ["faculty" => $statement->fetchAll()]);
    }

    if ($action === "student/summary") {
        require_method("GET");
        require_student();
        $statement = $pdo->prepare(
            "SELECT
                (SELECT COUNT(*) FROM faculty) AS total,
                (SELECT COUNT(*) FROM evaluations WHERE student_id = :student_id) AS completed"
        );
        $statement->execute([":student_id" => (int)$_SESSION["student_db_id"]]);
        $summary = $statement->fetch();
        respond(200, [
            "total" => (int)$summary["total"],
            "completed" => (int)$summary["completed"]
        ]);
    }

    if ($action === "faculty/evaluate") {
        require_method("POST");
        require_same_origin();
        require_student();
        require_csrf();
        $data = request_data();
        $facultyId = filter_var($data["faculty_id"] ?? null, FILTER_VALIDATE_INT);
        $answers = $data["answers"] ?? null;
        $comments = trim((string)($data["comments"] ?? ""));
        $requiredSections = [
            "mastery" => 5,
            "lectures" => 5,
            "relationships" => 5,
            "time" => 5,
            "grading" => 5
        ];
        if (!$facultyId || !is_array($answers) || count($answers) !== 25 ||
            $comments === "" || strlen($comments) > 2000) {
            respond(422, ["error" => "Complete every rating and provide a comment before submitting."]);
        }

        $validatedAnswers = [];
        $answerCounts = array_fill_keys(array_keys($requiredSections), 0);
        $ratingTotal = 0;
        foreach ($answers as $answer) {
            if (!is_array($answer)) {
                respond(422, ["error" => "Invalid evaluation response."]);
            }
            $sectionKey = (string)($answer["section"] ?? "");
            $itemNumber = filter_var($answer["item"] ?? null, FILTER_VALIDATE_INT);
            $rating = filter_var($answer["rating"] ?? null, FILTER_VALIDATE_INT);
            if (!array_key_exists($sectionKey, $requiredSections) ||
                !$itemNumber || $itemNumber > $requiredSections[$sectionKey] ||
                !$rating || $rating < 1 || $rating > 5) {
                respond(422, ["error" => "Invalid evaluation response."]);
            }
            $answerKey = $sectionKey . ":" . $itemNumber;
            if (isset($validatedAnswers[$answerKey])) {
                respond(422, ["error" => "A question has more than one rating."]);
            }
            $validatedAnswers[$answerKey] = [
                "section" => $sectionKey,
                "item" => $itemNumber,
                "rating" => $rating
            ];
            $answerCounts[$sectionKey] += 1;
            $ratingTotal += $rating;
        }
        foreach ($requiredSections as $sectionKey => $requiredCount) {
            if ($answerCounts[$sectionKey] !== $requiredCount) {
                respond(422, ["error" => "Complete every rating before submitting."]);
            }
        }

        $rating = (int)round($ratingTotal / count($validatedAnswers));
        $insertEvaluation = $pdo->prepare(
            "INSERT INTO evaluations (student_id, faculty_id, rating, comments)
             VALUES (:student_id, :faculty_id, :rating, :comments)"
        );
        $insertAnswer = $pdo->prepare(
            "INSERT INTO evaluation_answers
                (evaluation_id, section_key, item_number, rating)
             VALUES (:evaluation_id, :section_key, :item_number, :rating)"
        );
        $pdo->beginTransaction();
        try {
            $insertEvaluation->execute([
                ":student_id" => (int)$_SESSION["student_db_id"],
                ":faculty_id" => $facultyId,
                ":rating" => $rating,
                ":comments" => $comments
            ]);
            $evaluationId = (int)$pdo->lastInsertId();
            foreach ($validatedAnswers as $answer) {
                $insertAnswer->execute([
                    ":evaluation_id" => $evaluationId,
                    ":section_key" => $answer["section"],
                    ":item_number" => $answer["item"],
                    ":rating" => $answer["rating"]
                ]);
            }
            $pdo->commit();
        } catch (PDOException $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($error->getCode() === "23000") {
                respond(409, ["error" => "You have already evaluated this faculty member."]);
            }
            throw $error;
        }
        respond(201, ["message" => "Evaluation submitted."]);
    }

    respond(404, ["error" => "API action not found."]);
} catch (Throwable $error) {
    error_log("GNCI API error: " . $error->getMessage());
    respond(500, ["error" => "A server error occurred. Check the PHP error log for details."]);
}
