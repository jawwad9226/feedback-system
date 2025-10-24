CREATE DATABASE IF NOT EXISTS feedback_system;
USE feedback_system;

-- Drop existing tables if they exist
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS faculty;
DROP TABLE IF EXISTS students;

-- Students table
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  approved TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Faculty table
CREATE TABLE faculty (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  approved TINYINT(1) NOT NULL DEFAULT 0,
  department VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admins table
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  approved TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Subjects table
CREATE TABLE subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) UNIQUE NOT NULL,
  description TEXT,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name),
  INDEX idx_created_by (created_by),
  FOREIGN KEY (created_by) REFERENCES faculty(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Feedback table
CREATE TABLE feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  suggestion TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  INDEX idx_student (student_id),
  INDEX idx_subject (subject_id),
  INDEX idx_rating (rating),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample subjects
INSERT INTO subjects (name, description) VALUES 
  ('Mathematics', 'Core mathematics including algebra, calculus, and statistics'),
  ('Physics', 'Fundamental physics concepts and laboratory work'),
  ('Chemistry', 'Organic and inorganic chemistry'),
  ('Computer Science', 'Programming, algorithms, and software engineering'),
  ('English Literature', 'Literary analysis and composition'),
  ('History', 'World history and civilization studies'),
  ('Biology', 'Life sciences and biological systems');

-- Insert default admin
-- Password: admin123 (hashed with bcrypt)
INSERT INTO admins (name, email, password, approved) VALUES 
  ('System Administrator', 'admin@college.com', '$2b$10$TTS1qvkVc5OMHkkzj..MZOykBYUI52ecgiY1pkr0uXPl1UcNX/n2e', 1);

-- Insert sample faculty members
-- Password: faculty123 for all
-- Faculty password (faculty123)
INSERT INTO faculty (name, email, password, department, approved) VALUES 
  ('Dr. John Smith', 'john.smith@college.com', '$2b$10$RT.WrMTsLcpm3FxeGcfTEeS3zWCOEhcUmwdi.yFoGP8DxfjhWrWP2', 'Mathematics', 1),
  ('Prof. Sarah Johnson', 'sarah.johnson@college.com', '$2b$10$RT.WrMTsLcpm3FxeGcfTEeS3zWCOEhcUmwdi.yFoGP8DxfjhWrWP2', 'Physics', 1);

-- Insert sample students
-- Password: student123 for all
-- Students password (student123)
INSERT INTO students (name, email, password, approved) VALUES 
  ('Alice Williams', 'alice@student.com', '$2b$10$qXO/yA6PFH5I2yUos8yqOefSJNMuChz3SmViZP8k3XBE8uX4vpx7a', 1),
  ('Bob Anderson', 'bob@student.com', '$2b$10$qXO/yA6PFH5I2yUos8yqOefSJNMuChz3SmViZP8k3XBE8uX4vpx7a', 1),
  ('Charlie Brown', 'charlie@student.com', '$2b$10$qXO/yA6PFH5I2yUos8yqOefSJNMuChz3SmViZP8k3XBE8uX4vpx7a', 1);

-- Insert sample feedback
INSERT INTO feedback (student_id, subject_id, rating, suggestion) VALUES
  (1, 1, 5, 'Excellent teaching methodology and clear explanations'),
  (1, 2, 4, 'Good content but could use more practical examples'),
  (2, 1, 5, 'Very helpful and approachable professor'),
  (2, 3, 3, 'Content is challenging, need more practice sessions'),
  (3, 4, 5, 'Amazing labs and hands-on projects'),
  (3, 1, 4, 'Great course structure and materials');

-- Create views for reporting
CREATE VIEW feedback_summary AS
SELECT 
  s.id AS subject_id,
  s.name AS subject_name,
  COUNT(f.id) AS total_feedbacks,
  ROUND(AVG(f.rating), 2) AS average_rating,
  SUM(CASE WHEN f.rating = 5 THEN 1 ELSE 0 END) AS five_star,
  SUM(CASE WHEN f.rating = 4 THEN 1 ELSE 0 END) AS four_star,
  SUM(CASE WHEN f.rating = 3 THEN 1 ELSE 0 END) AS three_star,
  SUM(CASE WHEN f.rating = 2 THEN 1 ELSE 0 END) AS two_star,
  SUM(CASE WHEN f.rating = 1 THEN 1 ELSE 0 END) AS one_star
FROM subjects s
LEFT JOIN feedback f ON s.id = f.subject_id
GROUP BY s.id, s.name;

-- Create stored procedure for getting student's feedback history
DELIMITER //
CREATE PROCEDURE GetStudentFeedbackHistory(IN student_id_param INT)
BEGIN
  SELECT 
    f.id,
    f.rating,
    f.suggestion,
    f.created_at,
    s.name AS subject_name
  FROM feedback f
  JOIN subjects s ON f.subject_id = s.id
  WHERE f.student_id = student_id_param
  ORDER BY f.created_at DESC;
END //
DELIMITER ;

-- Grant privileges (optional, adjust as needed)
-- GRANT ALL PRIVILEGES ON feedback_system.* TO 'feedback_user'@'%';
-- FLUSH PRIVILEGES;

-- Display setup completion message
SELECT 'Database initialization completed successfully!' AS Status;
