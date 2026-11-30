-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 30, 2026 at 03:20 PM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `gnci_evaluation`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(10) UNSIGNED NOT NULL,
  `username` varchar(60) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `recovery_code_hash` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `username`, `password_hash`, `recovery_code_hash`, `created_at`) VALUES
(2, 'gncadmin', '$2y$12$.Hu8STN2yoAPjgvKQ5n5SuSBRJg57LWD6t8hDrHQD5jV9L8yNggSG', NULL, '2026-11-30 14:18:30');

-- --------------------------------------------------------

--
-- Table structure for table `evaluations`
--

CREATE TABLE `evaluations` (
  `id` int(10) UNSIGNED NOT NULL,
  `student_id` int(10) UNSIGNED NOT NULL,
  `faculty_id` int(10) UNSIGNED NOT NULL,
  `rating` tinyint(3) UNSIGNED NOT NULL,
  `comments` varchar(2000) NOT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evaluations`
--

INSERT INTO `evaluations` (`id`, `student_id`, `faculty_id`, `rating`, `comments`, `submitted_at`) VALUES
(4, 1, 10, 4, 'awergbwerghwsrfqgarhsabergwarhgbafdb\naerhywsthdxrthj\nfghszwerhshfsexfhjd\ncyjrsdg', '2026-11-29 18:43:06'),
(5, 1, 7, 5, '123123123', '2026-11-30 13:12:26'),
(6, 1, 9, 1, 'ssssssssssssssssssssss', '2026-11-30 13:38:20');

-- --------------------------------------------------------

--
-- Table structure for table `evaluation_answers`
--

CREATE TABLE `evaluation_answers` (
  `evaluation_id` int(10) UNSIGNED NOT NULL,
  `section_key` varchar(30) NOT NULL,
  `item_number` tinyint(3) UNSIGNED NOT NULL,
  `rating` tinyint(3) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evaluation_answers`
--

INSERT INTO `evaluation_answers` (`evaluation_id`, `section_key`, `item_number`, `rating`) VALUES
(4, 'grading', 1, 5),
(4, 'grading', 2, 5),
(4, 'grading', 3, 5),
(4, 'grading', 4, 5),
(4, 'grading', 5, 5),
(4, 'lectures', 1, 1),
(4, 'lectures', 2, 2),
(4, 'lectures', 3, 3),
(4, 'lectures', 4, 4),
(4, 'lectures', 5, 5),
(4, 'mastery', 1, 1),
(4, 'mastery', 2, 2),
(4, 'mastery', 3, 3),
(4, 'mastery', 4, 3),
(4, 'mastery', 5, 2),
(4, 'relationships', 1, 5),
(4, 'relationships', 2, 5),
(4, 'relationships', 3, 5),
(4, 'relationships', 4, 5),
(4, 'relationships', 5, 5),
(4, 'time', 1, 5),
(4, 'time', 2, 5),
(4, 'time', 3, 5),
(4, 'time', 4, 5),
(4, 'time', 5, 5),
(5, 'grading', 1, 5),
(5, 'grading', 2, 5),
(5, 'grading', 3, 5),
(5, 'grading', 4, 5),
(5, 'grading', 5, 5),
(5, 'lectures', 1, 5),
(5, 'lectures', 2, 5),
(5, 'lectures', 3, 5),
(5, 'lectures', 4, 5),
(5, 'lectures', 5, 5),
(5, 'mastery', 1, 5),
(5, 'mastery', 2, 5),
(5, 'mastery', 3, 5),
(5, 'mastery', 4, 5),
(5, 'mastery', 5, 5),
(5, 'relationships', 1, 5),
(5, 'relationships', 2, 5),
(5, 'relationships', 3, 5),
(5, 'relationships', 4, 5),
(5, 'relationships', 5, 5),
(5, 'time', 1, 5),
(5, 'time', 2, 5),
(5, 'time', 3, 5),
(5, 'time', 4, 5),
(5, 'time', 5, 5),
(6, 'grading', 1, 1),
(6, 'grading', 2, 1),
(6, 'grading', 3, 1),
(6, 'grading', 4, 1),
(6, 'grading', 5, 1),
(6, 'lectures', 1, 1),
(6, 'lectures', 2, 1),
(6, 'lectures', 3, 1),
(6, 'lectures', 4, 1),
(6, 'lectures', 5, 1),
(6, 'mastery', 1, 1),
(6, 'mastery', 2, 1),
(6, 'mastery', 3, 1),
(6, 'mastery', 4, 1),
(6, 'mastery', 5, 1),
(6, 'relationships', 1, 1),
(6, 'relationships', 2, 1),
(6, 'relationships', 3, 1),
(6, 'relationships', 4, 1),
(6, 'relationships', 5, 1),
(6, 'time', 1, 1),
(6, 'time', 2, 1),
(6, 'time', 3, 1),
(6, 'time', 4, 1),
(6, 'time', 5, 1);

-- --------------------------------------------------------

--
-- Table structure for table `faculty`
--

CREATE TABLE `faculty` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `position` varchar(100) NOT NULL,
  `subject` varchar(120) NOT NULL,
  `department` varchar(100) NOT NULL DEFAULT 'Information Technology',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `faculty`
--

INSERT INTO `faculty` (`id`, `full_name`, `position`, `subject`, `department`, `created_at`, `profile_image`) VALUES
(7, 'Engr. Christian John Carino', 'Program Chair', 'Information Security', 'Information Technology', '2026-11-29 13:20:12', '2bdd9781879bc2a7e164b10dc3b8a472.jpg'),
(8, 'Michael P. Maglanque', 'Instructor', 'Network Security', 'Information Technology', '2026-11-29 13:21:11', NULL),
(9, 'Franz Mcklien Gragas', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:21:59', NULL),
(10, 'Arvie G. Rivera', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:22:23', 'aa82da9b6c82e69ddf74e730b5069269.jpg'),
(11, 'Prince Justine Y. David', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:22:43', NULL),
(12, 'Gian Franco P. Dizon', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:23:00', NULL),
(13, 'Joshua R. Tiongco', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:23:23', NULL),
(14, 'Mary Rose C. Valencia', 'Instructor', 'Information Security', 'Information Technology', '2026-11-29 13:23:45', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_requests`
--

CREATE TABLE `password_reset_requests` (
  `id` int(10) UNSIGNED NOT NULL,
  `student_db_id` int(10) UNSIGNED NOT NULL,
  `status` enum('pending','approved','denied','completed','cancelled','expired') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `decided_at` datetime DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `password_reset_requests`
--

INSERT INTO `password_reset_requests` (`id`, `student_db_id`, `status`, `created_at`, `decided_at`, `expires_at`) VALUES
(3, 1, 'approved', '2026-11-29 17:58:43', '2026-11-30 01:59:16', '2026-12-01 01:59:16'),
(4, 1, 'approved', '2026-11-29 18:00:21', '2026-11-30 02:00:47', '2026-12-01 02:00:47'),
(5, 1, 'denied', '2026-11-29 18:01:14', '2026-11-30 02:01:29', NULL),
(6, 1, 'denied', '2026-11-29 18:01:34', '2026-11-30 02:06:36', NULL),
(7, 1, 'approved', '2026-11-29 18:02:10', '2026-11-30 02:07:24', '2026-12-01 02:07:24'),
(8, 1, 'approved', '2026-11-29 18:07:08', '2026-11-30 02:07:22', '2026-12-01 02:07:22'),
(9, 1, 'denied', '2026-11-29 18:10:06', '2026-11-30 02:17:29', NULL),
(10, 1, 'denied', '2026-11-29 18:10:50', '2026-11-30 02:17:28', NULL),
(13, 1, 'denied', '2026-11-29 18:17:45', '2026-11-30 02:19:34', NULL),
(14, 2, 'pending', '2026-11-29 18:20:49', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` int(10) UNSIGNED NOT NULL,
  `student_id` varchar(30) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(120) NOT NULL,
  `department` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `student_id`, `full_name`, `email`, `department`, `password_hash`, `active`, `created_at`, `profile_image`) VALUES
(1, '20194529', 'Mark Cyrrus Querido', 'markcyrus.querido@gmail.com', 'Information Technology', '$2y$12$ZQ/0K02C8GgbA7QifczaCeRXRyQPXoMvJDN7WG/t.bdF336p/bzPC', 1, '2026-11-27 16:21:55', '93da283d041bb1985a1469ae814b67e9.jpg'),
(2, '20198044', 'tricia marie', 'triciamari@gmail.com', 'Information Technology', '$2y$12$/0BWU9RbCDSiqX0QL7S.0eMR1nBG3k6r9bzguooztjHurVtrxDF9a', 1, '2026-11-28 03:57:31', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admins_username` (`username`);

--
-- Indexes for table `evaluations`
--
ALTER TABLE `evaluations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_evaluations_student_faculty` (`student_id`,`faculty_id`),
  ADD KEY `fk_evaluations_faculty` (`faculty_id`);

--
-- Indexes for table `evaluation_answers`
--
ALTER TABLE `evaluation_answers`
  ADD PRIMARY KEY (`evaluation_id`,`section_key`,`item_number`);

--
-- Indexes for table `faculty`
--
ALTER TABLE `faculty`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_reset_requests`
--
ALTER TABLE `password_reset_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_password_reset_student_status` (`student_db_id`,`status`),
  ADD KEY `idx_password_reset_status_created` (`status`,`created_at`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_students_student_id` (`student_id`),
  ADD UNIQUE KEY `uq_students_email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `evaluations`
--
ALTER TABLE `evaluations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `faculty`
--
ALTER TABLE `faculty`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `password_reset_requests`
--
ALTER TABLE `password_reset_requests`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `evaluations`
--
ALTER TABLE `evaluations`
  ADD CONSTRAINT `fk_evaluations_faculty` FOREIGN KEY (`faculty_id`) REFERENCES `faculty` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_evaluations_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `evaluation_answers`
--
ALTER TABLE `evaluation_answers`
  ADD CONSTRAINT `fk_evaluation_answers_evaluation` FOREIGN KEY (`evaluation_id`) REFERENCES `evaluations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `password_reset_requests`
--
ALTER TABLE `password_reset_requests`
  ADD CONSTRAINT `fk_password_reset_student` FOREIGN KEY (`student_db_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
