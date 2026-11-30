<?php
// DATABASE CONNECTION

$host = "localhost";
$dbname = "gnci_evaluation";
$username = "root";
$password = ""; // Default XAMPP MySQL password

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password
    );

    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

} catch (PDOException $e) {
    error_log("Database connection failed: " . $e->getMessage());

    http_response_code(500);
    if (defined("GNCI_API_REQUEST")) {
        header("Content-Type: application/json; charset=utf-8");
        echo json_encode([
            "error" => "Database connection failed. Check XAMPP MySQL and the gnci_evaluation database."
        ]);
        exit;
    }
    exit("Database connection failed. Please check your XAMPP MySQL settings.");
}
