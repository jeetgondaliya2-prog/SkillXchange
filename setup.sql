CREATE DATABASE IF NOT EXISTS skillswap
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE skillswap;
CREATE TABLE IF NOT EXISTS users (
    id          INT          NOT NULL AUTO_INCREMENT,     
    name        VARCHAR(100) NOT NULL,                    
    email       VARCHAR(150) NOT NULL UNIQUE,             
    skill_have  VARCHAR(200) NOT NULL,                    
    skill_want  VARCHAR(200) NOT NULL,                   
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_skill_have (skill_have),                  
    INDEX idx_skill_want (skill_want),
    INDEX idx_email      (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (name, email, skill_have, skill_want) VALUES
  ('Jeet Gondaliya','jeetgondaliya2@gmail.com','Web Development', 'Digital Marketing'),
  ('Sai Sagar','sagar2@gmail.com','Guitar','Python Programming'),
  ('Srikar','23srikar@gmail.com','Digital Marketing','Yoga'),
  ('Joshi Chaitanya','jc69@gmail.com','C programming','Dancing'),
  ('Purushottam Naidu','pn07@gmail.com','UI/UX Design','Spanish Language'),
  ('Nirup','nirup21@gmail.com','c++ Language','UI/UX Design');

SELECT * FROM users ORDER BY created_at DESC;
