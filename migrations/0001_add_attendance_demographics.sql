-- Add demographic fields to services table
ALTER TABLE services 
  ADD COLUMN IF NOT EXISTS male_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS female_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS adult_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS youth_count INTEGER DEFAULT 0;

-- Add demographic fields to attendance table
ALTER TABLE attendance 
  ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('male', 'female')),
  ADD COLUMN IF NOT EXISTS age_group TEXT CHECK (age_group IN ('adult', 'youth'));

-- Create index for faster attendance queries
CREATE INDEX IF NOT EXISTS idx_attendance_event ON attendance(event_id);
CREATE INDEX IF NOT EXISTS idx_attendance_meeting ON attendance(meeting_id);
CREATE INDEX IF NOT EXISTS idx_attendance_member ON attendance(member_id);
CREATE INDEX IF NOT EXISTS idx_attendance_recorded ON attendance(recorded_at);