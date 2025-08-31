-- Cedar Ridge D1 Database Schema
-- Forms storage with proper indexing and constraints

-- Main forms table
CREATE TABLE IF NOT EXISTS forms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  preferred_contact TEXT DEFAULT 'email' CHECK (preferred_contact IN ('email', 'phone', 'either')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  source TEXT DEFAULT 'website',
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  spam_score INTEGER DEFAULT 0,
  ip_address TEXT,
  user_agent TEXT
);

-- Index for efficient queries
CREATE INDEX IF NOT EXISTS idx_forms_created_at ON forms(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_forms_status ON forms(status);
CREATE INDEX IF NOT EXISTS idx_forms_email ON forms(email);

-- Form analytics table (optional)
CREATE TABLE IF NOT EXISTS form_analytics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL, -- 'form_start', 'form_submit', 'form_abandon'
  form_id TEXT,
  session_id TEXT,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  data TEXT, -- JSON blob for additional data
  ip_address TEXT
);

CREATE INDEX IF NOT EXISTS idx_analytics_timestamp ON form_analytics(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_type ON form_analytics(event_type);

-- Spam submissions table (for analysis)
CREATE TABLE IF NOT EXISTS spam_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  subject TEXT,
  message TEXT,
  spam_score INTEGER,
  spam_reasons TEXT, -- JSON array of reasons
  blocked_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip_address TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_spam_blocked_at ON spam_submissions(blocked_at DESC);

-- Admin users table (for future admin interface)
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'admin' CHECK (role IN ('admin', 'viewer')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login TEXT,
  active INTEGER DEFAULT 1 CHECK (active IN (0, 1))
);

-- Form templates table (for future use)
CREATE TABLE IF NOT EXISTS form_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  active INTEGER DEFAULT 1 CHECK (active IN (0, 1))
);

-- Insert default admin user (password should be changed immediately)
-- Default password: 'cedar2024' (hashed with bcrypt)
INSERT OR IGNORE INTO admin_users (email, password_hash, name, role) 
VALUES (
  'admin@cedarridge.com', 
  '$2b$12$LQv3c1yqBFVyHv4L.2L8rOyXr6JZo9aKT9V8R6M8K.nU2X9o4yL.q', 
  'Cedar Ridge Admin', 
  'admin'
);

-- Insert default email templates
INSERT OR IGNORE INTO form_templates (name, subject, body) VALUES 
('auto_reply', 'Thank you for contacting Cedar Ridge', 
 'Hi {{name}},\n\nThank you for your message about "{{subject}}". We''ll get back to you within 24 hours.\n\nBest regards,\nCedar Ridge Team'),

('program_inquiry', 'Program Inquiry - {{subject}}', 
 'New program inquiry from {{name}} ({{email}}):\n\n{{message}}\n\nPreferred contact: {{preferred_contact}}'),

('general_contact', 'Contact Form - {{subject}}', 
 'New contact form submission from {{name}} ({{email}}):\n\n{{message}}');

-- Create triggers for automatic timestamps
CREATE TRIGGER IF NOT EXISTS update_forms_timestamp 
AFTER UPDATE ON forms
BEGIN
  UPDATE forms SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Data retention trigger (delete old spam submissions after 90 days)
CREATE TRIGGER IF NOT EXISTS cleanup_old_spam
AFTER INSERT ON spam_submissions
BEGIN
  DELETE FROM spam_submissions 
  WHERE blocked_at < datetime('now', '-90 days');
END;

-- Views for common queries
CREATE VIEW IF NOT EXISTS recent_forms AS
SELECT 
  id,
  name,
  email,
  subject,
  created_at,
  status,
  preferred_contact
FROM forms 
WHERE created_at > datetime('now', '-30 days')
ORDER BY created_at DESC;

CREATE VIEW IF NOT EXISTS unread_forms AS
SELECT 
  id,
  name,
  email,
  subject,
  created_at,
  preferred_contact
FROM forms 
WHERE status = 'new'
ORDER BY created_at DESC;

-- Statistics view
CREATE VIEW IF NOT EXISTS form_stats AS
SELECT 
  COUNT(*) as total_submissions,
  COUNT(CASE WHEN status = 'new' THEN 1 END) as unread_count,
  COUNT(CASE WHEN created_at > datetime('now', '-24 hours') THEN 1 END) as last_24h,
  COUNT(CASE WHEN created_at > datetime('now', '-7 days') THEN 1 END) as last_7d,
  COUNT(CASE WHEN created_at > datetime('now', '-30 days') THEN 1 END) as last_30d
FROM forms;
