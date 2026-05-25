-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Máy chủ: localhost
-- Thời gian đã tạo: Th3 03, 2026 lúc 03:19 AM
-- Phiên bản máy phục vụ: 5.7.41-cll-lve
-- Phiên bản PHP: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `uxwkezxs_qlsv_db`
--

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `attendance_records`
--

CREATE TABLE `attendance_records` (
  `id` int(11) NOT NULL,
  `session_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `status` enum('present','absent','late','excused','left_early') COLLATE utf8mb4_unicode_ci DEFAULT 'absent',
  `confidence_score` decimal(5,4) DEFAULT NULL,
  `detected_face_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `check_in_time` timestamp NULL DEFAULT NULL,
  `check_out_time` timestamp NULL DEFAULT NULL,
  `check_out_confidence_score` decimal(5,4) DEFAULT NULL,
  `duration_minutes` int(11) DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `attendance_sessions`
--

CREATE TABLE `attendance_sessions` (
  `id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `session_date` date NOT NULL,
  `session_time` time NOT NULL,
  `session_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `teacher_id` int(11) NOT NULL,
  `group_photo_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_students` int(11) DEFAULT '0',
  `present_count` int(11) DEFAULT '0',
  `absent_count` int(11) DEFAULT '0',
  `status` enum('pending','processing','completed','failed') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `classes`
--

CREATE TABLE `classes` (
  `id` int(11) NOT NULL,
  `class_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `semester` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `academic_year` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `schedule` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `max_students` int(11) DEFAULT '50',
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `class_students`
--

CREATE TABLE `class_students` (
  `id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `enrolled_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('active','dropped','completed') COLLATE utf8mb4_unicode_ci DEFAULT 'active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `email_verifications`
--

CREATE TABLE `email_verifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `verified_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `face_images`
--

CREATE TABLE `face_images` (
  `id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `image_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_verified` tinyint(1) DEFAULT '0',
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `forgot_password`
--

CREATE TABLE `forgot_password` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `used_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `students`
--

CREATE TABLE `students` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `student_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` enum('male','female','other') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` text COLLATE utf8mb4_unicode_ci,
  `enrollment_year` int(11) DEFAULT NULL,
  `major` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `teachers`
--

CREATE TABLE `teachers` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `teacher_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `specialization` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bio` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_id` int(11) NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '0',
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc đóng vai cho view `view_class_attendance_stats`
-- (See below for the actual view)
--
CREATE TABLE `view_class_attendance_stats` (
`class_id` int(11)
,`class_code` varchar(50)
,`class_name` varchar(255)
,`total_students` bigint(21)
,`total_sessions` bigint(21)
,`total_present` bigint(21)
,`total_absent` bigint(21)
,`attendance_rate` decimal(26,2)
);

-- --------------------------------------------------------

--
-- Cấu trúc đóng vai cho view `view_students_full_info`
-- (See below for the actual view)
--
CREATE TABLE `view_students_full_info` (
`student_id` int(11)
,`student_code` varchar(50)
,`user_id` int(11)
,`username` varchar(100)
,`email` varchar(255)
,`full_name` varchar(255)
,`phone` varchar(10)
,`avatar_url` varchar(500)
,`is_active` tinyint(1)
,`date_of_birth` date
,`gender` enum('male','female','other')
,`address` text
,`enrollment_year` int(11)
,`major` varchar(255)
,`account_created_at` timestamp
,`student_created_at` timestamp
,`last_login` timestamp
);

-- --------------------------------------------------------

--
-- Cấu trúc đóng vai cho view `view_student_attendance_stats`
-- (See below for the actual view)
--
CREATE TABLE `view_student_attendance_stats` (
`student_id` int(11)
,`student_code` varchar(50)
,`full_name` varchar(255)
,`class_id` int(11)
,`class_name` varchar(255)
,`total_records` bigint(21)
,`present_count` bigint(21)
,`absent_count` bigint(21)
,`late_count` bigint(21)
,`attendance_rate` decimal(26,2)
);

-- --------------------------------------------------------

--
-- Cấu trúc đóng vai cho view `view_teachers_full_info`
-- (See below for the actual view)
--
CREATE TABLE `view_teachers_full_info` (
`teacher_id` int(11)
,`teacher_code` varchar(50)
,`user_id` int(11)
,`username` varchar(100)
,`email` varchar(255)
,`full_name` varchar(255)
,`phone` varchar(10)
,`avatar_url` varchar(500)
,`is_active` tinyint(1)
,`department` varchar(255)
,`specialization` varchar(255)
,`bio` text
,`account_created_at` timestamp
,`teacher_created_at` timestamp
,`last_login` timestamp
);

-- --------------------------------------------------------

--
-- Cấu trúc cho view `view_class_attendance_stats`
--
DROP TABLE IF EXISTS `view_class_attendance_stats`;

CREATE ALGORITHM=UNDEFINED DEFINER=`uxwkezxs_qlsv_db`@`localhost` SQL SECURITY DEFINER VIEW `view_class_attendance_stats`  AS SELECT `c`.`id` AS `class_id`, `c`.`class_code` AS `class_code`, `c`.`class_name` AS `class_name`, count(distinct `cs`.`student_id`) AS `total_students`, count(distinct `ats`.`id`) AS `total_sessions`, count((case when (`ar`.`status` = 'present') then 1 end)) AS `total_present`, count((case when (`ar`.`status` = 'absent') then 1 end)) AS `total_absent`, round(((count((case when (`ar`.`status` = 'present') then 1 end)) * 100.0) / nullif(count(0),0)),2) AS `attendance_rate` FROM (((`classes` `c` left join `class_students` `cs` on((`c`.`id` = `cs`.`class_id`))) left join `attendance_sessions` `ats` on((`c`.`id` = `ats`.`class_id`))) left join `attendance_records` `ar` on((`ats`.`id` = `ar`.`session_id`))) WHERE (`cs`.`status` = 'active') GROUP BY `c`.`id`, `c`.`class_code`, `c`.`class_name``class_name`  ;

-- --------------------------------------------------------

--
-- Cấu trúc cho view `view_students_full_info`
--
DROP TABLE IF EXISTS `view_students_full_info`;

CREATE ALGORITHM=UNDEFINED DEFINER=`uxwkezxs_qlsv_db`@`localhost` SQL SECURITY DEFINER VIEW `view_students_full_info`  AS SELECT `s`.`id` AS `student_id`, `s`.`student_code` AS `student_code`, `u`.`id` AS `user_id`, `u`.`username` AS `username`, `u`.`email` AS `email`, `u`.`full_name` AS `full_name`, `u`.`phone` AS `phone`, `u`.`avatar_url` AS `avatar_url`, `u`.`is_active` AS `is_active`, `s`.`date_of_birth` AS `date_of_birth`, `s`.`gender` AS `gender`, `s`.`address` AS `address`, `s`.`enrollment_year` AS `enrollment_year`, `s`.`major` AS `major`, `u`.`created_at` AS `account_created_at`, `s`.`created_at` AS `student_created_at`, `u`.`last_login` AS `last_login` FROM ((`students` `s` join `users` `u` on((`s`.`user_id` = `u`.`id`))) join `roles` `r` on((`u`.`role_id` = `r`.`id`))) WHERE (`r`.`name` = 'student')  ;

-- --------------------------------------------------------

--
-- Cấu trúc cho view `view_student_attendance_stats`
--
DROP TABLE IF EXISTS `view_student_attendance_stats`;

CREATE ALGORITHM=UNDEFINED DEFINER=`uxwkezxs_qlsv_db`@`localhost` SQL SECURITY DEFINER VIEW `view_student_attendance_stats`  AS SELECT `s`.`id` AS `student_id`, `s`.`student_code` AS `student_code`, `u`.`full_name` AS `full_name`, `c`.`id` AS `class_id`, `c`.`class_name` AS `class_name`, count(`ar`.`id`) AS `total_records`, count((case when (`ar`.`status` = 'present') then 1 end)) AS `present_count`, count((case when (`ar`.`status` = 'absent') then 1 end)) AS `absent_count`, count((case when (`ar`.`status` = 'late') then 1 end)) AS `late_count`, round(((count((case when (`ar`.`status` = 'present') then 1 end)) * 100.0) / nullif(count(`ar`.`id`),0)),2) AS `attendance_rate` FROM (((((`students` `s` join `users` `u` on((`s`.`user_id` = `u`.`id`))) join `class_students` `cs` on((`s`.`id` = `cs`.`student_id`))) join `classes` `c` on((`cs`.`class_id` = `c`.`id`))) left join `attendance_sessions` `ats` on((`c`.`id` = `ats`.`class_id`))) left join `attendance_records` `ar` on(((`ats`.`id` = `ar`.`session_id`) and (`s`.`id` = `ar`.`student_id`)))) WHERE (`cs`.`status` = 'active') GROUP BY `s`.`id`, `s`.`student_code`, `u`.`full_name`, `c`.`id`, `c`.`class_name``class_name`  ;

-- --------------------------------------------------------

--
-- Cấu trúc cho view `view_teachers_full_info`
--
DROP TABLE IF EXISTS `view_teachers_full_info`;

CREATE ALGORITHM=UNDEFINED DEFINER=`uxwkezxs_qlsv_db`@`localhost` SQL SECURITY DEFINER VIEW `view_teachers_full_info`  AS SELECT `t`.`id` AS `teacher_id`, `t`.`teacher_code` AS `teacher_code`, `u`.`id` AS `user_id`, `u`.`username` AS `username`, `u`.`email` AS `email`, `u`.`full_name` AS `full_name`, `u`.`phone` AS `phone`, `u`.`avatar_url` AS `avatar_url`, `u`.`is_active` AS `is_active`, `t`.`department` AS `department`, `t`.`specialization` AS `specialization`, `t`.`bio` AS `bio`, `u`.`created_at` AS `account_created_at`, `t`.`created_at` AS `teacher_created_at`, `u`.`last_login` AS `last_login` FROM ((`teachers` `t` join `users` `u` on((`t`.`user_id` = `u`.`id`))) join `roles` `r` on((`u`.`role_id` = `r`.`id`))) WHERE (`r`.`name` = 'teacher')  ;

--
-- Chỉ mục cho các bảng đã đổ
--

--
-- Chỉ mục cho bảng `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_session_student` (`session_id`,`student_id`),
  ADD KEY `idx_session_id` (`session_id`),
  ADD KEY `idx_student_id` (`student_id`),
  ADD KEY `idx_status` (`status`);

--
-- Chỉ mục cho bảng `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `teacher_id` (`teacher_id`),
  ADD KEY `idx_class_session` (`class_id`,`session_date`),
  ADD KEY `idx_status` (`status`);

--
-- Chỉ mục cho bảng `classes`
--
ALTER TABLE `classes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `class_code` (`class_code`),
  ADD KEY `idx_class_code` (`class_code`),
  ADD KEY `idx_teacher_id` (`teacher_id`),
  ADD KEY `idx_semester` (`semester`,`academic_year`);

--
-- Chỉ mục cho bảng `class_students`
--
ALTER TABLE `class_students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_class_student` (`class_id`,`student_id`),
  ADD KEY `idx_class_id` (`class_id`),
  ADD KEY `idx_student_id` (`student_id`);

--
-- Chỉ mục cho bảng `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `user_id` (`user_id`);

--
-- Chỉ mục cho bảng `face_images`
--
ALTER TABLE `face_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_student_id` (`student_id`),
  ADD KEY `idx_is_verified` (`is_verified`);

--
-- Chỉ mục cho bảng `forgot_password`
--
ALTER TABLE `forgot_password`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `expires_at` (`expires_at`);

--
-- Chỉ mục cho bảng `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `idx_role_name` (`name`);

--
-- Chỉ mục cho bảng `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `student_code` (`student_code`),
  ADD KEY `idx_student_code` (`student_code`),
  ADD KEY `idx_enrollment_year` (`enrollment_year`),
  ADD KEY `idx_student_code_year` (`student_code`,`enrollment_year`);

--
-- Chỉ mục cho bảng `teachers`
--
ALTER TABLE `teachers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `teacher_code` (`teacher_code`),
  ADD KEY `idx_teacher_code` (`teacher_code`);

--
-- Chỉ mục cho bảng `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_role_id` (`role_id`),
  ADD KEY `idx_user_role` (`role_id`,`is_active`);

--
-- AUTO_INCREMENT cho các bảng đã đổ
--

--
-- AUTO_INCREMENT cho bảng `attendance_records`
--
ALTER TABLE `attendance_records`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `classes`
--
ALTER TABLE `classes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `class_students`
--
ALTER TABLE `class_students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `email_verifications`
--
ALTER TABLE `email_verifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `face_images`
--
ALTER TABLE `face_images`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `forgot_password`
--
ALTER TABLE `forgot_password`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `students`
--
ALTER TABLE `students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `teachers`
--
ALTER TABLE `teachers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT cho bảng `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Các ràng buộc cho các bảng đã đổ
--

--
-- Các ràng buộc cho bảng `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD CONSTRAINT `attendance_records_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attendance_records_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `attendance_sessions_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `classes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attendance_sessions_ibfk_2` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`id`);

--
-- Các ràng buộc cho bảng `classes`
--
ALTER TABLE `classes`
  ADD CONSTRAINT `classes_ibfk_1` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`id`);

--
-- Các ràng buộc cho bảng `class_students`
--
ALTER TABLE `class_students`
  ADD CONSTRAINT `class_students_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `classes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `class_students_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD CONSTRAINT `email_verifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `face_images`
--
ALTER TABLE `face_images`
  ADD CONSTRAINT `face_images_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `forgot_password`
--
ALTER TABLE `forgot_password`
  ADD CONSTRAINT `forgot_password_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `students_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `teachers`
--
ALTER TABLE `teachers`
  ADD CONSTRAINT `teachers_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Các ràng buộc cho bảng `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
