CREATE DATABASE IF NOT EXISTS gnci_evaluation
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE gnci_evaluation;

CREATE TABLE IF NOT EXISTS admins (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(60) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_admins_username (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_id VARCHAR(30) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL,
    department VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_students_student_id (student_id),
    UNIQUE KEY uq_students_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS faculty (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    position VARCHAR(100) NOT NULL,
    subject VARCHAR(120) NOT NULL,
    schedule VARCHAR(120) NOT NULL,
    department VARCHAR(100) NOT NULL DEFAULT 'Information Technology',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS evaluations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_id INT UNSIGNED NOT NULL,
    faculty_id INT UNSIGNED NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comments VARCHAR(2000) NOT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_evaluations_student_faculty (student_id, faculty_id),
    CONSTRAINT fk_evaluations_student
        FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
    CONSTRAINT fk_evaluations_faculty
        FOREIGN KEY (faculty_id) REFERENCES faculty (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS evaluation_answers (
    evaluation_id INT UNSIGNED NOT NULL,
    section_key VARCHAR(30) NOT NULL,
    item_number TINYINT UNSIGNED NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (evaluation_id, section_key, item_number),
    CONSTRAINT fk_evaluation_answers_evaluation
        FOREIGN KEY (evaluation_id) REFERENCES evaluations (id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Maria Santos', 'Assistant Professor', 'Programming 1', 'Mon & Wed, 8:00 AM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Maria Santos' AND subject = 'Programming 1');

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Juan Dela Cruz', 'Instructor I', 'Database Management', 'Tue & Thu, 10:00 AM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Juan Dela Cruz' AND subject = 'Database Management');

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Ana Reyes', 'Assistant Professor', 'Web Development', 'Mon & Fri, 1:00 PM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Ana Reyes' AND subject = 'Web Development');

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Roberto Gomez', 'Instructor III', 'Networking 1', 'Tue & Thu, 1:00 PM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Roberto Gomez' AND subject = 'Networking 1');

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Liza Mendoza', 'Associate Professor', 'Information Systems', 'Wed & Fri, 8:00 AM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Liza Mendoza' AND subject = 'Information Systems');

INSERT INTO faculty (full_name, position, subject, schedule, department)
SELECT 'Mark Villanueva', 'Instructor II', 'Systems Analysis', 'Mon & Thu, 3:00 PM', 'Information Technology'
WHERE NOT EXISTS (SELECT 1 FROM faculty WHERE full_name = 'Mark Villanueva' AND subject = 'Systems Analysis');
