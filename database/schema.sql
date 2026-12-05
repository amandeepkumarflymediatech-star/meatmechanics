CREATE TABLE IF NOT EXISTS pages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  path VARCHAR(512) NOT NULL,
  file_key VARCHAR(512) NOT NULL,
  slug_segments JSON NOT NULL,
  experience ENUM('landing', 'restaurant', 'catering') NOT NULL DEFAULT 'restaurant',
  main_class VARCHAR(255) NOT NULL DEFAULT '',
  main_style TEXT NULL,
  stylesheets JSON NOT NULL,
  scripts JSON NOT NULL,
  seo_title VARCHAR(512) NOT NULL,
  seo_description TEXT NOT NULL,
  seo_robots VARCHAR(128) NULL,
  seo_canonical VARCHAR(512) NULL,
  seo_open_graph JSON NOT NULL,
  seo_twitter JSON NOT NULL,
  seo_json_ld JSON NOT NULL,
  lastmod DATE NULL,
  main_html LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pages_path (path),
  UNIQUE KEY uq_pages_file_key (file_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  href VARCHAR(512) NOT NULL,
  title VARCHAR(512) NOT NULL,
  category VARCHAR(128) NOT NULL DEFAULT 'Journal',
  published_label VARCHAR(64) NOT NULL DEFAULT '',
  excerpt TEXT NOT NULL,
  read_time VARCHAR(64) NOT NULL DEFAULT '',
  image VARCHAR(512) NOT NULL DEFAULT '',
  image_alt VARCHAR(512) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  page_num INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_blog_posts_href (href),
  KEY idx_blog_posts_category (category),
  KEY idx_blog_posts_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS submissions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category VARCHAR(64) NOT NULL,
  page_path VARCHAR(512) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(64) NULL,
  booking_date VARCHAR(64) NULL,
  booking_time VARCHAR(64) NULL,
  event_date VARCHAR(64) NULL,
  event_time VARCHAR(64) NULL,
  guests VARCHAR(64) NULL,
  offer_code VARCHAR(64) NULL,
  order_total VARCHAR(64) NULL,
  message TEXT NULL,
  raw_payload JSON NOT NULL,
  email_sent TINYINT(1) NOT NULL DEFAULT 0,
  email_error TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_submissions_category (category),
  KEY idx_submissions_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(128) NOT NULL,
  setting_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
