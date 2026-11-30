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

function profile_picture_url(?string $filename): ?string
{
    if (!$filename || !preg_match('/\A[a-f0-9]{32}\.(?:jpg|png|webp)\z/', $filename)) {
        return null;
    }

    return "../assets/uploads/profile-pictures/" . $filename;
}

function save_profile_picture(string $field, bool $required): ?string
{
    $file = $_FILES[$field] ?? null;
    if (!$file || ($file["error"] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        if ($required) {
            respond(422, ["error" => "Choose a profile picture to upload."]);
        }
        return null;
    }

    $uploadError = (int)($file["error"] ?? UPLOAD_ERR_NO_FILE);
    if ($uploadError !== UPLOAD_ERR_OK) {
        if ($uploadError === UPLOAD_ERR_INI_SIZE || $uploadError === UPLOAD_ERR_FORM_SIZE) {
            respond(413, ["error" => "Profile pictures must be 10 MB or smaller."]);
        }
        respond(422, ["error" => "The profile picture could not be uploaded."]);
    }

    $temporaryPath = (string)($file["tmp_name"] ?? "");
    $fileSize = (int)($file["size"] ?? 0);
    if ($temporaryPath === "" || $fileSize < 1 || $fileSize > 10 * 1024 * 1024) {
        respond(413, ["error" => "Profile pictures must be 10 MB or smaller."]);
    }

    $imageInfo = @getimagesize($temporaryPath);
    $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($temporaryPath);
    $extensions = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp"
    ];
    if (!$imageInfo || !isset($extensions[$mimeType]) || ($imageInfo["mime"] ?? "") !== $mimeType) {
        respond(422, ["error" => "Choose a valid JPEG, PNG, or WebP image."]);
    }

    $width = (int)$imageInfo[0];
    $height = (int)$imageInfo[1];
    if ($width < 1 || $height < 1 || $width > 5000 || $height > 5000 || $width * $height > 16000000) {
        respond(422, ["error" => "Profile picture dimensions are too large."]);
    }

    $directory = __DIR__ . "/../assets/uploads/profile-pictures";
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new RuntimeException("Unable to create the profile picture directory.");
    }

    $filename = bin2hex(random_bytes(16)) . "." . $extensions[$mimeType];
    if (!move_uploaded_file($temporaryPath, $directory . "/" . $filename)) {
        throw new RuntimeException("Unable to save the uploaded profile picture.");
    }

    return $filename;
}

function remove_profile_picture(?string $filename): void
{
    if (!profile_picture_url($filename)) {
        return;
    }

    $path = __DIR__ . "/../assets/uploads/profile-pictures/" . $filename;
    if (is_file($path) && !unlink($path)) {
        error_log("GNCI API warning: unable to remove profile picture " . $filename);
    }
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
                    "department" => $_SESSION["student_department"] ?? "",
                    "profileImageUrl" => profile_picture_url($_SESSION["student_profile_image"] ?? null)
                ]
                : null,
            "csrfToken" => $_SESSION["csrf_token"]
        ]);
    }

    if ($action === "admin/recover-password") {
        require_method("POST");
        require_same_origin();
        require_csrf();

        $data = request_data();
        $username = required_text($data, "username", 60);
        $recoveryCode = (string)($data["recovery_code"] ?? "");
        $newPassword = (string)($data["new_password"] ?? "");
        $confirmPassword = (string)($data["confirm_password"] ?? "");
        if (!preg_match('/\A[a-f0-9]{32}\z/', $recoveryCode)) {
            respond(422, ["error" => "Enter a valid admin recovery code."]);
        }
        if (strlen($newPassword) < 12 || strlen($newPassword) > 128) {
            respond(422, ["error" => "New admin password must contain 12 to 128 characters."]);
        }
        if (!hash_equals($newPassword, $confirmPassword)) {
            respond(422, ["error" => "New password confirmation does not match."]);
        }

        $statement = $pdo->prepare(
            "SELECT id, recovery_code_hash FROM admins WHERE username = :username"
        );
        $statement->execute([":username" => $username]);
        $admin = $statement->fetch();
        if (
            !$admin ||
            !$admin["recovery_code_hash"] ||
            !password_verify($recoveryCode, $admin["recovery_code_hash"])
        ) {
            respond(401, ["error" => "Admin username or recovery code is incorrect."]);
        }

        $statement = $pdo->prepare(
            "UPDATE admins
             SET password_hash = :password_hash, recovery_code_hash = NULL
             WHERE id = :id AND recovery_code_hash = :recovery_code_hash"
        );
        $statement->execute([
            ":password_hash" => password_hash($newPassword, PASSWORD_DEFAULT),
            ":id" => $admin["id"],
            ":recovery_code_hash" => $admin["recovery_code_hash"]
        ]);
        if ($statement->rowCount() !== 1) {
            respond(409, ["error" => "This recovery code has already been used."]);
        }

        respond(200, ["message" => "Admin password reset. Sign in with your new password."]);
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
            $_SESSION["admin_id"] = (int)$pdo->lastInsertId();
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

        if ($action === "admin/generate-recovery-code" && $_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();

            $currentPassword = (string)(request_data()["current_password"] ?? "");
            if ($currentPassword === "" || strlen($currentPassword) > 128) {
                respond(422, ["error" => "Enter your current password."]);
            }

            $username = (string)($_SESSION["admin_username"] ?? "");
            if ($username === "") {
                respond(401, ["error" => "Admin sign-in is required."]);
            }
            $statement = $pdo->prepare(
                "SELECT id, password_hash FROM admins WHERE username = :username"
            );
            $statement->execute([":username" => $username]);
            $admin = $statement->fetch();
            if (!$admin || !password_verify($currentPassword, $admin["password_hash"])) {
                respond(401, ["error" => "The current password is incorrect."]);
            }

            $recoveryCode = bin2hex(random_bytes(16));
            $statement = $pdo->prepare(
                "UPDATE admins SET recovery_code_hash = :recovery_code_hash WHERE id = :id"
            );
            $statement->execute([
                ":recovery_code_hash" => password_hash($recoveryCode, PASSWORD_DEFAULT),
                ":id" => $admin["id"]
            ]);
            if ($statement->rowCount() !== 1) {
                respond(500, ["error" => "Unable to create an admin recovery code."]);
            }

            respond(200, [
                "message" => "Save this one-time recovery code somewhere private. It will not be shown again.",
                "recoveryCode" => $recoveryCode
            ]);
        }

        if ($action === "admin/change-password" && $_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();

            $data = request_data();
            $currentPassword = (string)($data["current_password"] ?? "");
            $newPassword = (string)($data["new_password"] ?? "");
            $confirmPassword = (string)($data["confirm_password"] ?? "");
            if ($currentPassword === "" || strlen($currentPassword) > 128) {
                respond(422, ["error" => "Enter your current password."]);
            }
            if (strlen($newPassword) < 12 || strlen($newPassword) > 128) {
                respond(422, ["error" => "New admin password must contain 12 to 128 characters."]);
            }
            if (!hash_equals($newPassword, $confirmPassword)) {
                respond(422, ["error" => "New password confirmation does not match."]);
            }

            $adminId = (int)($_SESSION["admin_id"] ?? 0);
            if ($adminId > 0) {
                $statement = $pdo->prepare(
                    "SELECT id, password_hash FROM admins WHERE id = :id"
                );
                $statement->execute([":id" => $adminId]);
            } else {
                $username = (string)($_SESSION["admin_username"] ?? "");
                if ($username === "") {
                    respond(401, ["error" => "Admin sign-in is required."]);
                }
                $statement = $pdo->prepare(
                    "SELECT id, password_hash FROM admins WHERE username = :username"
                );
                $statement->execute([":username" => $username]);
            }
            $admin = $statement->fetch();
            if (!$admin || !password_verify($currentPassword, $admin["password_hash"])) {
                respond(401, ["error" => "The current password is incorrect."]);
            }

            $statement = $pdo->prepare(
                "UPDATE admins SET password_hash = :password_hash WHERE id = :id"
            );
            $statement->execute([
                ":password_hash" => password_hash($newPassword, PASSWORD_DEFAULT),
                ":id" => $admin["id"]
            ]);
            if ($statement->rowCount() !== 1) {
                respond(500, ["error" => "Unable to update the admin password."]);
            }

            session_regenerate_id(true);
            respond(200, ["message" => "Admin password updated."]);
        }

        if ($action === "admin/password-reset-requests" && $_SERVER["REQUEST_METHOD"] === "GET") {
            $rows = $pdo->query(
                "SELECT r.id, s.full_name, s.student_id, s.email, r.created_at
                 FROM password_reset_requests r
                 INNER JOIN students s ON s.id = r.student_db_id
                 WHERE r.status = 'pending' AND s.active = 1
                 ORDER BY r.created_at DESC, r.id DESC"
            )->fetchAll();
            respond(200, ["requests" => $rows]);
        }

        if ($action === "admin/password-reset-requests" && $_SERVER["REQUEST_METHOD"] === "PUT") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid password reset request."]);
            $data = request_data();
            $decision = (string)($data["decision"] ?? "");
            if (!in_array($decision, ["approve", "deny"], true)) {
                respond(422, ["error" => "Choose whether to approve or deny this request."]);
            }

            $status = $decision === "approve" ? "approved" : "denied";
            $expirySql = $decision === "approve"
                ? "DATE_ADD(NOW(), INTERVAL 1 DAY)"
                : "NULL";
            $statement = $pdo->prepare(
                "UPDATE password_reset_requests
                 SET status = :status, decided_at = NOW(), expires_at = " . $expirySql . "
                 WHERE id = :id AND status = 'pending'"
            );
            $statement->execute([":status" => $status, ":id" => $id]);
            if ($statement->rowCount() !== 1) {
                respond(409, ["error" => "This request has already been reviewed or is no longer available."]);
            }

            respond(200, [
                "message" => $decision === "approve"
                    ? "Request approved. The student can now set a new password."
                    : "Password reset request denied."
            ]);
        }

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

        if ($action === "admin/students" && $_SERVER["REQUEST_METHOD"] === "PUT") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid student record."]);
            $data = request_data();
            $fullName = required_text($data, "full_name", 100);
            $studentId = required_text($data, "student_id", 30);
            $email = required_text($data, "email", 120);
            $department = required_text($data, "department", 100);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                respond(422, ["error" => "Enter a valid email address."]);
            }
            $statement = $pdo->prepare(
                "UPDATE students
                 SET student_id = :student_id, full_name = :full_name, email = :email, department = :department
                 WHERE id = :id"
            );
            try {
                $statement->execute([
                    ":student_id" => $studentId,
                    ":full_name" => $fullName,
                    ":email" => $email,
                    ":department" => $department,
                    ":id" => $id
                ]);
            } catch (PDOException $error) {
                if ($error->getCode() === "23000") {
                    respond(409, ["error" => "That student ID or email is already registered."]);
                }
                throw $error;
            }
            if ($statement->rowCount() === 0) {
                $check = $pdo->prepare("SELECT id FROM students WHERE id = :id");
                $check->execute([":id" => $id]);
                if (!$check->fetch()) {
                    respond(404, ["error" => "Student record not found."]);
                }
            }
            respond(200, ["message" => "Student account updated."]);
        }

        if ($action === "admin/students" && $_SERVER["REQUEST_METHOD"] === "DELETE") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid student record."]);
            $imageQuery = $pdo->prepare("SELECT profile_image FROM students WHERE id = :id");
            $imageQuery->execute([":id" => $id]);
            $image = $imageQuery->fetchColumn();
            $statement = $pdo->prepare("DELETE FROM students WHERE id = :id");
            $statement->execute([":id" => $id]);
            remove_profile_picture(is_string($image) ? $image : null);
            respond(200, ["message" => "Student account removed."]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "GET") {
            $rows = $pdo->query(
                "SELECT id, full_name, position, subject, department, profile_image
                 FROM faculty ORDER BY full_name"
            )->fetchAll();
            foreach ($rows as &$row) {
                $row["profileImageUrl"] = profile_picture_url($row["profile_image"] ?? null);
                unset($row["profile_image"]);
            }
            unset($row);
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
            $data = $_POST;
            $fullName = required_text($data, "full_name", 100);
            $position = required_text($data, "position", 100);
            $subject = required_text($data, "subject", 120);
            $department = required_text($data, "department", 100);
            $profileImage = save_profile_picture("profile_picture", false);
            try {
                $statement = $pdo->prepare(
                    "INSERT INTO faculty (full_name, position, subject, department, profile_image)
                     VALUES (:full_name, :position, :subject, :department, :profile_image)"
                );
                $statement->execute([
                    ":full_name" => $fullName,
                    ":position" => $position,
                    ":subject" => $subject,
                    ":department" => $department,
                    ":profile_image" => $profileImage
                ]);
            } catch (Throwable $error) {
                remove_profile_picture($profileImage);
                throw $error;
            }
            respond(201, ["message" => "Faculty member added."]);
        }

        if ($action === "admin/faculty-picture" && $_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid faculty record."]);
            $imageQuery = $pdo->prepare("SELECT profile_image FROM faculty WHERE id = :id");
            $imageQuery->execute([":id" => $id]);
            $oldImage = $imageQuery->fetchColumn();
            if ($oldImage === false) {
                respond(404, ["error" => "Faculty record not found."]);
            }
            $newImage = save_profile_picture("profile_picture", true);
            try {
                $statement = $pdo->prepare("UPDATE faculty SET profile_image = :profile_image WHERE id = :id");
                $statement->execute([":profile_image" => $newImage, ":id" => $id]);
            } catch (Throwable $error) {
                remove_profile_picture($newImage);
                throw $error;
            }
            if ($statement->rowCount() !== 1) {
                remove_profile_picture($newImage);
                respond(404, ["error" => "Faculty record not found."]);
            }
            remove_profile_picture(is_string($oldImage) ? $oldImage : null);
            respond(200, [
                "message" => "Faculty profile picture updated.",
                "profileImageUrl" => profile_picture_url($newImage)
            ]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "PUT") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid faculty record."]);
            $data = request_data();
            $statement = $pdo->prepare(
                "UPDATE faculty
                 SET full_name = :full_name, position = :position, subject = :subject,
                     department = :department
                 WHERE id = :id"
            );
            $statement->execute([
                ":full_name" => required_text($data, "full_name", 100),
                ":position" => required_text($data, "position", 100),
                ":subject" => required_text($data, "subject", 120),
                ":department" => required_text($data, "department", 100),
                ":id" => $id
            ]);
            if ($statement->rowCount() === 0) {
                $check = $pdo->prepare("SELECT id FROM faculty WHERE id = :id");
                $check->execute([":id" => $id]);
                if (!$check->fetch()) {
                    respond(404, ["error" => "Faculty record not found."]);
                }
            }
            respond(200, ["message" => "Faculty member updated."]);
        }

        if ($action === "admin/faculty" && $_SERVER["REQUEST_METHOD"] === "DELETE") {
            require_same_origin();
            require_csrf();
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
            if (!$id) respond(422, ["error" => "Invalid faculty record."]);
            $imageQuery = $pdo->prepare("SELECT profile_image FROM faculty WHERE id = :id");
            $imageQuery->execute([":id" => $id]);
            $image = $imageQuery->fetchColumn();
            $statement = $pdo->prepare("DELETE FROM faculty WHERE id = :id");
            $statement->execute([":id" => $id]);
            remove_profile_picture(is_string($image) ? $image : null);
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
            "SELECT id, student_id, full_name, email, department, password_hash, profile_image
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
        $_SESSION["student_profile_image"] = $student["profile_image"];
        $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
        respond(200, [
            "message" => "Signed in.",
            "student" => [
                "studentId" => $student["student_id"],
                "fullName" => $student["full_name"],
                "department" => $student["department"],
                "profileImageUrl" => profile_picture_url($student["profile_image"] ?? null)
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

    if ($action === "student/password-reset") {
        require_method("POST");
        require_same_origin();
        require_csrf();
        $data = request_data();
        $identifier = required_text($data, "identifier", 120);
        $genericMessage = "If the account is eligible, a request is being processed. Keep this page open if you submitted it. Wait 5 minutes before submitting another reset request.";

        $existingRequestId = (int)($_SESSION["password_reset_request_id"] ?? 0);
        if ($existingRequestId > 0) {
            $existingQuery = $pdo->prepare(
                "SELECT status FROM password_reset_requests WHERE id = :id"
            );
            $existingQuery->execute([":id" => $existingRequestId]);
            $existingStatus = $existingQuery->fetchColumn();
            if (in_array($existingStatus, ["pending", "approved"], true)) {
                $_SESSION["password_reset_requested"] = true;
                respond(200, ["message" => $genericMessage]);
            }
        }

        $studentQuery = $pdo->prepare(
            "SELECT id FROM students
             WHERE active = 1 AND (student_id = :student_id OR email = :email)
             LIMIT 1"
        );
        $studentQuery->execute([
            ":student_id" => $identifier,
            ":email" => $identifier
        ]);
        $studentDbId = $studentQuery->fetchColumn();
        $_SESSION["password_reset_requested"] = true;
        unset($_SESSION["password_reset_request_id"]);

        if ($studentDbId !== false) {
            $pdo->beginTransaction();
            try {
                $studentLock = $pdo->prepare(
                    "SELECT id FROM students
                     WHERE id = :id AND active = 1
                     FOR UPDATE"
                );
                $studentLock->execute([":id" => (int)$studentDbId]);

                if ($studentLock->fetchColumn() !== false) {
                    $recentRequest = $pdo->prepare(
                        "SELECT id
                         FROM password_reset_requests
                         WHERE student_db_id = :student_db_id
                           AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
                         ORDER BY created_at DESC, id DESC
                         LIMIT 1"
                    );
                    $recentRequest->execute([":student_db_id" => (int)$studentDbId]);

                    if ($recentRequest->fetchColumn() === false) {
                        $statement = $pdo->prepare(
                            "INSERT INTO password_reset_requests (student_db_id)
                             VALUES (:student_db_id)"
                        );
                        $statement->execute([":student_db_id" => (int)$studentDbId]);
                        $_SESSION["password_reset_request_id"] = (int)$pdo->lastInsertId();
                    }
                }

                $pdo->commit();
            } catch (Throwable $error) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $error;
            }
        }

        respond(200, ["message" => $genericMessage]);
    }

    if ($action === "student/password-reset/status") {
        require_method("GET");
        header("Cache-Control: no-store, private");
        if (empty($_SESSION["password_reset_requested"])) {
            respond(200, ["status" => "none"]);
        }

        $requestId = (int)($_SESSION["password_reset_request_id"] ?? 0);
        if ($requestId === 0) {
            respond(200, ["status" => "pending"]);
        }

        $statement = $pdo->prepare(
            "SELECT status, expires_at
             FROM password_reset_requests
             WHERE id = :id"
        );
        $statement->execute([":id" => $requestId]);
        $request = $statement->fetch();
        if (!$request) {
            respond(200, ["status" => "pending"]);
        }

        $status = $request["status"];
        if ($status === "approved" && !empty($request["expires_at"]) &&
            strtotime($request["expires_at"]) <= time()) {
            $expire = $pdo->prepare(
                "UPDATE password_reset_requests SET status = 'expired'
                 WHERE id = :id AND status = 'approved'"
            );
            $expire->execute([":id" => $requestId]);
            $status = "expired";
        }
        respond(200, ["status" => $status]);
    }

    if ($action === "student/password-reset/complete") {
        require_method("POST");
        require_same_origin();
        require_csrf();
        $requestId = (int)($_SESSION["password_reset_request_id"] ?? 0);
        if ($requestId === 0) {
            respond(409, ["error" => "There is no approved password reset request in this session."]);
        }
        $data = request_data();
        $newPassword = (string)($data["new_password"] ?? "");
        $confirmPassword = (string)($data["confirm_password"] ?? "");
        if (strlen($newPassword) < 8 || strlen($newPassword) > 128) {
            respond(422, ["error" => "New password must contain 8 to 128 characters."]);
        }
        if (!hash_equals($newPassword, $confirmPassword)) {
            respond(422, ["error" => "New password confirmation does not match."]);
        }

        $pdo->beginTransaction();
        try {
            $requestQuery = $pdo->prepare(
                "SELECT student_db_id, status, expires_at
                 FROM password_reset_requests
                 WHERE id = :id
                 FOR UPDATE"
            );
            $requestQuery->execute([":id" => $requestId]);
            $request = $requestQuery->fetch();
            if (!$request || $request["status"] !== "approved") {
                $pdo->rollBack();
                respond(409, ["error" => "This password reset request is not approved."]);
            }

            if (!empty($request["expires_at"]) && strtotime($request["expires_at"]) <= time()) {
                $expire = $pdo->prepare(
                    "UPDATE password_reset_requests SET status = 'expired' WHERE id = :id"
                );
                $expire->execute([":id" => $requestId]);
                $pdo->commit();
                respond(410, ["error" => "The approval expired. Submit a new password reset request."]);
            }

            $studentDbId = (int)$request["student_db_id"];
            $updateStudent = $pdo->prepare(
                "UPDATE students SET password_hash = :password_hash
                 WHERE id = :id AND active = 1"
            );
            $updateStudent->execute([
                ":password_hash" => password_hash($newPassword, PASSWORD_DEFAULT),
                ":id" => $studentDbId
            ]);
            if ($updateStudent->rowCount() !== 1) {
                $pdo->rollBack();
                respond(404, ["error" => "Student account not found or inactive."]);
            }

            $cancelOthers = $pdo->prepare(
                "UPDATE password_reset_requests
                 SET status = 'cancelled'
                 WHERE student_db_id = :student_db_id
                   AND id <> :id
                   AND status IN ('pending', 'approved')"
            );
            $cancelOthers->execute([
                ":student_db_id" => $studentDbId,
                ":id" => $requestId
            ]);
            $completeRequest = $pdo->prepare(
                "UPDATE password_reset_requests SET status = 'completed' WHERE id = :id"
            );
            $completeRequest->execute([":id" => $requestId]);
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }

        unset(
            $_SESSION["password_reset_request_id"],
            $_SESSION["password_reset_requested"]
        );
        respond(200, ["message" => "Password reset complete. You can now sign in with your new password."]);
    }

    if ($action === "student/profile") {
        require_student();
        header("Cache-Control: no-store, private");
        $studentId = (int)$_SESSION["student_db_id"];

        if ($_SERVER["REQUEST_METHOD"] === "GET") {
            $statement = $pdo->prepare(
                "SELECT student_id, full_name, email, department, profile_image
                 FROM students
                 WHERE id = :id AND active = 1"
            );
            $statement->execute([":id" => $studentId]);
            $student = $statement->fetch();
            if (!$student) {
                respond(404, ["error" => "Student account not found."]);
            }
            respond(200, [
                "student" => [
                    "studentId" => $student["student_id"],
                    "fullName" => $student["full_name"],
                    "email" => $student["email"],
                    "department" => $student["department"],
                    "profileImageUrl" => profile_picture_url($student["profile_image"] ?? null)
                ]
            ]);
        }

        if ($_SERVER["REQUEST_METHOD"] === "POST") {
            require_same_origin();
            require_csrf();
            $studentQuery = $pdo->prepare(
                "SELECT profile_image FROM students WHERE id = :id AND active = 1"
            );
            $studentQuery->execute([":id" => $studentId]);
            $oldImage = $studentQuery->fetchColumn();
            if ($oldImage === false) {
                respond(404, ["error" => "Student account not found."]);
            }
            $newImage = save_profile_picture("profile_picture", true);
            try {
                $statement = $pdo->prepare(
                    "UPDATE students SET profile_image = :profile_image WHERE id = :id AND active = 1"
                );
                $statement->execute([":profile_image" => $newImage, ":id" => $studentId]);
            } catch (Throwable $error) {
                remove_profile_picture($newImage);
                throw $error;
            }
            if ($statement->rowCount() !== 1) {
                remove_profile_picture($newImage);
                respond(404, ["error" => "Student account not found."]);
            }
            remove_profile_picture(is_string($oldImage) ? $oldImage : null);
            $_SESSION["student_profile_image"] = $newImage;
            respond(200, [
                "message" => "Profile picture updated.",
                "profileImageUrl" => profile_picture_url($newImage)
            ]);
        }

        if ($_SERVER["REQUEST_METHOD"] === "PUT") {
            require_same_origin();
            require_csrf();
            $data = request_data();
            $fullName = required_text($data, "full_name", 100);
            $email = required_text($data, "email", 120);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                respond(422, ["error" => "Enter a valid email address."]);
            }

            $currentPassword = (string)($data["current_password"] ?? "");
            if ($currentPassword === "" || strlen($currentPassword) > 128) {
                respond(422, ["error" => "Enter your current password to confirm these changes."]);
            }
            $statement = $pdo->prepare(
                "SELECT password_hash
                 FROM students
                 WHERE id = :id AND active = 1"
            );
            $statement->execute([":id" => $studentId]);
            $student = $statement->fetch();
            if (!$student || !password_verify($currentPassword, $student["password_hash"])) {
                respond(401, ["error" => "The current password is incorrect."]);
            }

            $newPassword = (string)($data["new_password"] ?? "");
            $confirmPassword = (string)($data["confirm_password"] ?? "");
            if ($newPassword !== "") {
                if (strlen($newPassword) < 8 || strlen($newPassword) > 128) {
                    respond(422, ["error" => "New password must contain 8 to 128 characters."]);
                }
                if (!hash_equals($newPassword, $confirmPassword)) {
                    respond(422, ["error" => "New password confirmation does not match."]);
                }
                $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
            } else {
                if ($confirmPassword !== "") {
                    respond(422, ["error" => "Enter a new password before confirming it."]);
                }
                $passwordHash = $student["password_hash"];
            }

            $statement = $pdo->prepare(
                "UPDATE students
                 SET full_name = :full_name, email = :email, password_hash = :password_hash
                 WHERE id = :id AND active = 1"
            );
            try {
                $statement->execute([
                    ":full_name" => $fullName,
                    ":email" => $email,
                    ":password_hash" => $passwordHash,
                    ":id" => $studentId
                ]);
            } catch (PDOException $error) {
                if ($error->getCode() === "23000") {
                    respond(409, ["error" => "That email address is already in use."]);
                }
                throw $error;
            }

            if ($newPassword !== "") {
                session_regenerate_id(true);
                $_SESSION["csrf_token"] = bin2hex(random_bytes(32));
            }
            $_SESSION["student_name"] = $fullName;
            respond(200, [
                "message" => "Profile updated.",
                "student" => [
                    "studentId" => $_SESSION["student_id"] ?? "",
                    "fullName" => $fullName,
                    "email" => $email,
                    "department" => $_SESSION["student_department"] ?? "",
                    "profileImageUrl" => profile_picture_url($_SESSION["student_profile_image"] ?? null)
                ],
                "csrfToken" => $_SESSION["csrf_token"]
            ]);
        }

        header("Allow: GET, PUT, POST");
        respond(405, ["error" => "Method not allowed."]);
    }

    if ($action === "faculty/list") {
        require_method("GET");
        require_student();
        $statement = $pdo->prepare(
            "SELECT f.id, f.full_name, f.position, f.subject, f.department, f.profile_image,
                    e.rating, e.comments, e.submitted_at
             FROM faculty f
             LEFT JOIN evaluations e
               ON e.faculty_id = f.id AND e.student_id = :student_id
             ORDER BY f.full_name"
        );
        $statement->execute([":student_id" => (int)$_SESSION["student_db_id"]]);
        $rows = $statement->fetchAll();
        foreach ($rows as &$row) {
            $row["profileImageUrl"] = profile_picture_url($row["profile_image"] ?? null);
            unset($row["profile_image"]);
        }
        unset($row);
        respond(200, ["faculty" => $rows]);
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
